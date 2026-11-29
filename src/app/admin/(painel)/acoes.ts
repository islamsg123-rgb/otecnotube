"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/admin";
import { banco, categoriaPorId, configuracoes } from "@/lib/dados";
import type { NovoPost } from "@/lib/dados/banco";
import { deCampoData } from "@/lib/datas-form";
import { limparHtml } from "@/lib/html";
import { gerarCaminho, normalizarCaminho, slugificar } from "@/lib/permalink";
import { chaveRedator, POSICOES_ANUNCIO, type Configuracoes, type Post } from "@/lib/tipos";
import { importarWxr, type ResultadoImportacao } from "@/lib/wordpress/importar";
import { criarCopiadorDeImagens } from "@/lib/wordpress/imagens";
import { lerLinkInstagram, limparLinksInstagram } from "@/lib/instagram";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const ouNulo = (s: string) => s || null;

const MAX_FIXADAS = 3;

const TIPOS_IMAGEM: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

async function guardarImagem(arq: File, pasta: string, nome: string): Promise<string> {
  const ext = TIPOS_IMAGEM[arq.type];
  if (!ext) throw new Error("Formato de imagem não aceito. Use JPG, PNG, WebP, GIF ou AVIF.");
  if (arq.size > 8 * 1024 * 1024) throw new Error("Imagem grande demais (máximo 8 MB).");
  const agora = new Date();
  const caminho = `${pasta}/${agora.getFullYear()}/${String(agora.getMonth() + 1).padStart(2, "0")}/${slugificar(nome).slice(0, 50) || "imagem"}-${Date.now().toString(36)}.${ext}`;
  return banco.enviarImagem(caminho, arq, arq.type);
}

/** Limpa o cache das páginas afetadas para a mudança aparecer na hora. */
function atualizarSite(...caminhos: (string | null | undefined)[]) {
  for (const c of caminhos) if (c) revalidatePath(c);
  revalidatePath("/", "layout");
}

export interface EstadoPost {
  erro?: string;
}

export async function salvarPost(_: EstadoPost, f: FormData): Promise<EstadoPost> {
  await exigirAdmin();
  const id = Number(txt(f, "id")) || undefined;
  const antigo = id ? await banco.postPorId(id) : null;
  if (id && !antigo) return { erro: "Essa matéria não existe mais." };

  const titulo = txt(f, "titulo");
  if (!titulo) return { erro: "Escreva o título." };
  const conteudo = limparHtml(String(f.get("conteudo") ?? ""));
  const status = txt(f, "status") === "publicado" ? "publicado" : "rascunho";
  const categoriaId = Number(txt(f, "categoriaId")) || null;
  let publicadoEm = deCampoData(txt(f, "publicadoEm"));
  if (status === "publicado" && !publicadoEm) publicadoEm = antigo?.publicadoEm ?? new Date().toISOString();

  let capaUrl = ouNulo(txt(f, "capaUrl"));
  const arq = f.get("capaArquivo");
  if (arq instanceof File && arq.size > 0) {
    try {
      capaUrl = await guardarImagem(arq, "capas", titulo);
    } catch (e) {
      return { erro: (e as Error).message };
    }
  }

  const config = await configuracoes();
  const cat = await categoriaPorId(categoriaId);
  let slug = slugificar(txt(f, "slug") || titulo) || "materia";

  // Endereço: matéria já publicada (ou importada) mantém o endereço; só muda se o campo "endereço" for editado.
  const jaPublicada = Boolean(antigo && (antigo.wpId || antigo.status === "publicado"));
  const caminhoDigitado = txt(f, "caminho");
  let caminho: string;
  if (antigo && jaPublicada) {
    caminho = caminhoDigitado ? normalizarCaminho(caminhoDigitado) : antigo.caminho;
  } else {
    const usaId = config.permalink.includes("%post_id%");
    const gerar = (s: string) => gerarCaminho(config.permalink, { slug: s, id: id ?? 0, publicadoEm, categoriaSlug: cat?.slug, autor: txt(f, "autor") });
    caminho = caminhoDigitado && antigo && caminhoDigitado !== antigo.caminho ? normalizarCaminho(caminhoDigitado) : gerar(slug);
    if (usaId && !id) caminho = `/rascunho-${Date.now().toString(36)}/`; // trocado logo abaixo, quando o id existir
    for (let n = 2; !usaId && (await banco.caminhoEmUso(caminho, id)); n++) {
      slug = `${slugificar(txt(f, "slug") || titulo)}-${n}`;
      caminho = gerar(slug);
    }
  }
  if (await banco.caminhoEmUso(caminho, id)) return { erro: `Já existe outra matéria no endereço ${caminho}.` };

  const dados: NovoPost = {
    id,
    wpId: antigo?.wpId ?? null,
    tipo: txt(f, "tipo") === "pagina" ? "pagina" : "post",
    titulo,
    slug,
    caminho,
    resumo: ouNulo(txt(f, "resumo")),
    conteudo,
    capaUrl,
    capaAlt: ouNulo(txt(f, "capaAlt")),
    categoriaId,
    tags: txt(f, "tags").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20),
    autor: ouNulo(txt(f, "autor")),
    status,
    publicadoEm,
    destaque: f.get("destaque") === "on",
    emAlta: f.get("emAlta") === "on",
    seoTitulo: ouNulo(txt(f, "seoTitulo")),
    seoDescricao: ouNulo(txt(f, "seoDescricao")),
    videoUrl: ouNulo(txt(f, "videoUrl")),
  };

  let salvo: Post;
  try {
    salvo = await banco.salvarPost(dados);
    if (salvo.caminho.startsWith("/rascunho-")) {
      salvo = await banco.salvarPost({ ...salvo, caminho: gerarCaminho(config.permalink, { slug, id: salvo.id, publicadoEm, categoriaSlug: cat?.slug, autor: dados.autor }) });
    }
    // Endereço mudou depois de publicado: o antigo passa a levar para o novo (301), sem perder o Google.
    if (antigo && jaPublicada && antigo.caminho !== salvo.caminho) await banco.salvarRedirecionamento(antigo.caminho, salvo.caminho);
  } catch (e) {
    console.error("[salvarPost]", e);
    return { erro: "Não foi possível salvar. Tente de novo." };
  }

  atualizarSite(salvo.caminho, antigo?.caminho, cat ? `/${config.baseCategoria}/${cat.slug}/` : null);
  redirect(`/admin/posts/${salvo.id}/?salvo=1`);
}

/** "Excluir" no editor: vai para a lixeira (dá para restaurar). */
export async function excluirPost(f: FormData) {
  await exigirAdmin();
  const id = Number(f.get("id"));
  const p = await banco.postPorId(id);
  if (p) {
    await banco.moverParaLixeira([id]);
    atualizarSite(p.caminho);
  }
  redirect("/admin/materias/?feito=lixeira");
}

export async function restaurarPost(f: FormData) {
  await exigirAdmin();
  const id = Number(f.get("id"));
  await banco.restaurarDaLixeira([id]);
  const p = await banco.postPorId(id);
  atualizarSite(p?.caminho);
  redirect(`/admin/posts/${id}/?restaurado=1`);
}

/** Lê a lista enviada pela ListaOrdenavel. */
function lerOrdem(f: FormData, nome: string): { id: number; fixado: boolean }[] {
  try {
    const l = JSON.parse(String(f.get(nome) ?? "[]"));
    if (!Array.isArray(l)) return [];
    return l
      .map((x) => ({ id: Number(x?.id), fixado: Boolean(x?.fixado) }))
      .filter((x) => Number.isInteger(x.id) && x.id > 0)
      .slice(0, 1000);
  } catch {
    return [];
  }
}

const ACOES_LOTE = ["lixeira", "publicar", "rascunho", "editoria", "restaurar", "excluir"] as const;

/** Ações em várias matérias de uma vez (lista do painel). */
export async function acaoEmLote(f: FormData) {
  await exigirAdmin();
  const ids = f.getAll("ids").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const acao = txt(f, "acao") as (typeof ACOES_LOTE)[number];
  const voltar = txt(f, "voltar").startsWith("/admin/") ? txt(f, "voltar") : "/admin/materias/";
  if (!ids.length || !ACOES_LOTE.includes(acao)) redirect(voltar);
  if (acao === "lixeira") await banco.moverParaLixeira(ids);
  else if (acao === "restaurar") await banco.restaurarDaLixeira(ids);
  else if (acao === "publicar") await banco.atualizarEmLote(ids, { status: "publicado" });
  else if (acao === "rascunho") await banco.atualizarEmLote(ids, { status: "rascunho" });
  else if (acao === "editoria") {
    const cat = Number(txt(f, "categoriaId"));
    await banco.atualizarEmLote(ids, { categoriaId: cat > 0 ? cat : null });
  } else if (acao === "excluir") {
    // Apagar de vez só vale para o que já está na lixeira.
    for (const id of ids) {
      const p = await banco.postPorId(id);
      if (p?.status === "lixeira") await banco.excluirPost(id);
    }
  }
  atualizarSite();
  const sep = voltar.includes("?") ? "&" : "?";
  redirect(`${voltar}${sep}feito=${acao}&n=${ids.length}`);
}

/* ---------- Ordem ---------- */

export async function salvarOrdemMaterias(f: FormData) {
  await exigirAdmin();
  const catId = Number(txt(f, "categoriaId"));
  const cat = await categoriaPorId(catId);
  if (!cat) redirect("/admin/categorias/");
  // No máximo 3 fixadas por editoria (as primeiras da lista).
  let fixadas = 0;
  const ordem = lerOrdem(f, "ordem").map((x) => ({ ...x, fixado: x.fixado && ++fixadas <= MAX_FIXADAS }));
  await banco.salvarOrdemCategoria(ordem);
  const config = await configuracoes();
  atualizarSite(`/${config.baseCategoria}/${cat.slug}/`);
  redirect(`/admin/categorias/${catId}/?salvo=1`);
}

export async function salvarOrdemEditorias(f: FormData) {
  await exigirAdmin();
  await banco.salvarOrdemCategorias(lerOrdem(f, "ordem").map((x) => x.id));
  atualizarSite();
  redirect("/admin/categorias/?salvo=1");
}

export async function salvarPaginaInicial(f: FormData) {
  await exigirAdmin();
  const destaques = lerOrdem(f, "destaques").map((x) => x.id).slice(0, 20);
  const emAlta = lerOrdem(f, "emAlta").map((x) => x.id).slice(0, 20);
  await banco.definirMarcadas("destaque", destaques);
  await banco.definirMarcadas("emAlta", emAlta);
  await banco.salvarConfiguracoes({ ordemDestaques: destaques, ordemEmAlta: emAlta });
  atualizarSite("/", "/em-alta/");
  redirect("/admin/inicio/?salvo=1");
}

export async function enviarImagemEditor(f: FormData): Promise<{ url?: string; erro?: string }> {
  await exigirAdmin();
  const arq = f.get("arquivo");
  if (!(arq instanceof File) || !arq.size) return { erro: "Nenhuma imagem escolhida." };
  try {
    return { url: await guardarImagem(arq, "materias", arq.name.replace(/\.[^.]+$/, "")) };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

/* ---------- Editorias ---------- */

export async function salvarCategoria(f: FormData) {
  await exigirAdmin();
  const nome = txt(f, "nome");
  if (!nome) return;
  const id = Number(txt(f, "id")) || undefined;
  const atual = id ? (await banco.listarCategorias()).find((c) => c.id === id) : undefined;
  await banco.salvarCategoria({
    id,
    nome,
    slug: slugificar(txt(f, "slug") || nome),
    curto: ouNulo(txt(f, "curto")),
    descricao: ouNulo(txt(f, "descricao")),
    cor: txt(f, "cor") || "#0b63f6",
    cor2: txt(f, "cor2") || "#5fd0ff",
    icone: txt(f, "icone") || "news",
    ordem: Number(txt(f, "ordem")) || 0,
    wpId: atual?.wpId ?? null,
  });
  atualizarSite();
  redirect("/admin/categorias/?salvo=1");
}

export async function excluirCategoria(f: FormData) {
  await exigirAdmin();
  await banco.excluirCategoria(Number(f.get("id")));
  atualizarSite();
  redirect("/admin/categorias/");
}

/* ---------- Redirecionamentos ---------- */

export async function salvarRedirecionamento(f: FormData) {
  await exigirAdmin();
  const origem = normalizarCaminho(txt(f, "origem"));
  const destinoBruto = txt(f, "destino");
  if (!origem || origem === "/" || !destinoBruto) return;
  const destino = /^https?:\/\//.test(destinoBruto) ? destinoBruto : normalizarCaminho(destinoBruto);
  await banco.salvarRedirecionamento(origem, destino);
  revalidatePath(origem);
  redirect("/admin/redirecionamentos/?salvo=1");
}

export async function excluirRedirecionamento(f: FormData) {
  await exigirAdmin();
  const origem = String(f.get("origem"));
  await banco.excluirRedirecionamento(origem);
  revalidatePath(origem);
  redirect("/admin/redirecionamentos/");
}

/* ---------- Configurações ---------- */

export async function salvarConfiguracoes(f: FormData) {
  await exigirAdmin();
  const limpaBase = (s: string, padrao: string) => slugificar(s) || padrao;
  let permalink = txt(f, "permalink") === "personalizado" ? txt(f, "permalinkPersonalizado") : txt(f, "permalink");
  if (!permalink.includes("%postname%") && !permalink.includes("%post_id%")) permalink = "/%postname%/";
  if (!permalink.startsWith("/")) permalink = "/" + permalink;
  const cliente = txt(f, "adsenseCliente").replace(/\s/g, "");
  const c: Partial<Configuracoes> = {
    permalink,
    baseCategoria: limpaBase(txt(f, "baseCategoria"), "category"),
    baseTag: limpaBase(txt(f, "baseTag"), "tag"),
    adsenseCliente: cliente && !cliente.startsWith("ca-") ? `ca-${cliente}` : cliente,
    adsenseSlots: Object.fromEntries(POSICOES_ANUNCIO.map((p) => [p, txt(f, `slot_${p}`).replace(/\D/g, "")])),
    adsenseFeedLayoutKey: txt(f, "adsenseFeedLayoutKey").replace(/[^\w+-]/g, "").slice(0, 40),
    adsTxtExtra: String(f.get("adsTxtExtra") ?? "").slice(0, 5000),
    youtubeCanalId: txt(f, "youtubeCanalId"),
    googleTag: txt(f, "googleTag").replace(/[^\w-]/g, "").toUpperCase().slice(0, 30),
    instagramVideos: limparLinksInstagram(String(f.get("instagramVideos") ?? "")),
    instagramUsuario: txt(f, "instagramUsuario").replace(/^@/, "").replace(/[^\w.]/g, "").slice(0, 30),
    instagramLegendas: {},
    mostrarTicker: f.get("mostrarTicker") === "on",
    sobreTexto: String(f.get("sobreTexto") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 5000),
    principiosTexto: String(f.get("principiosTexto") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 5000),
    contatoEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(txt(f, "contatoEmail")) ? txt(f, "contatoEmail").toLowerCase() : "",
    redesSociais: String(f.get("redesSociais") ?? "")
      .split(/\s+/)
      .map((u) => u.trim())
      .filter((u) => /^https:\/\/[^\s]+$/.test(u))
      .slice(0, 10),
  };
  // Legendas: só dos vídeos que continuam na lista.
  for (const url of c.instagramVideos ?? []) {
    const v = lerLinkInstagram(url);
    const leg = v ? String(f.get(`legenda_${v.codigo}`) ?? "").replace(/\r\n/g, "\n").trim().slice(0, 2200) : "";
    if (v && leg) c.instagramLegendas![v.codigo] = leg;
  }
  // Cursos gratuitos do Explorar (parceria Tecpro).
  const https = (u: string) => (/^https:\/\/[^\s"'<>]+$/.test(u) ? u : "");
  c.mostrarCursos = f.get("mostrarCursos") === "on";
  c.cursosLinkTodos = https(txt(f, "cursosLinkTodos"));
  c.cursos = [];
  for (let i = 0; i < 6; i++) {
    const nome = txt(f, `curso_nome_${i}`).slice(0, 80);
    const url = https(txt(f, `curso_url_${i}`));
    if (!nome || !url) continue;
    let imagem = txt(f, `curso_img_${i}`);
    imagem = imagem.startsWith("/") ? imagem.replace(/[^\w\-./%]/g, "") : https(imagem);
    const arq = f.get(`curso_foto_${i}`);
    if (arq instanceof File && arq.size > 0) imagem = await guardarImagem(arq, "cursos", nome);
    c.cursos.push({ nome, url, imagem, horas: txt(f, `curso_horas_${i}`).slice(0, 12) });
  }
  const foto = f.get("instagramFoto");
  if (foto instanceof File && foto.size > 0) c.instagramFoto = await guardarImagem(foto, "instagram", "perfil");
  else if (f.get("instagramFotoRemover") === "on") c.instagramFoto = "";
  await banco.salvarConfiguracoes(c);
  atualizarSite();
  revalidatePath("/ads.txt");
  redirect("/admin/configuracoes/?salvo=1");
}

/* ---------- Redatores ---------- */

/** Salva foto e nome de um redator. Trocar o nome muda em todas as matérias dele. */
export async function salvarRedator(f: FormData) {
  await exigirAdmin();
  const nome = txt(f, "nome");
  const novoNome = txt(f, "novoNome").slice(0, 80) || nome;
  if (!nome) redirect("/admin/redatores/");
  const config = await configuracoes();
  const fotos = { ...(config.fotosRedatores ?? {}) };
  let foto = fotos[chaveRedator(nome)] ?? "";
  const arq = f.get("foto");
  if (arq instanceof File && arq.size > 0) foto = await guardarImagem(arq, "redatores", novoNome);
  else if (f.get("removerFoto") === "on") foto = "";
  delete fotos[chaveRedator(nome)];
  if (foto) fotos[chaveRedator(novoNome)] = foto;
  const bios = { ...(config.biosRedatores ?? {}) };
  const bio = f.has("bio") ? String(f.get("bio") ?? "").replace(/\s+/g, " ").trim().slice(0, 600) : bios[chaveRedator(nome)] ?? "";
  delete bios[chaveRedator(nome)];
  if (bio) bios[chaveRedator(novoNome)] = bio;
  if (novoNome !== nome && f.get("padrao") !== "1") await banco.renomearRedator(nome, novoNome);
  await banco.salvarConfiguracoes({ fotosRedatores: fotos, biosRedatores: bios });
  atualizarSite();
  redirect("/admin/redatores/?salvo=1");
}

/* ---------- Importação do WordPress ---------- */

export async function importarWordpress(_: ResultadoImportacao | null, f: FormData): Promise<ResultadoImportacao> {
  await exigirAdmin();
  const arq = f.get("arquivo");
  if (!(arq instanceof File) || !arq.size) return { ok: false, mensagens: ["Escolha o arquivo .xml exportado do WordPress."], posts: 0, categorias: 0, ignorados: 0 };
  const simular = f.get("simular") === "on";
  const avisos: string[] = [];
  const copiador = !simular && f.get("imagens") === "on" ? criarCopiadorDeImagens(banco, (m) => avisos.push(m)) : null;
  const r = await importarWxr(await arq.text(), banco, { simular, trocarUrlImagem: copiador?.trocar });
  if (copiador) r.mensagens.push(`${copiador.total()} imagens copiadas para o site novo.`, ...avisos);
  if (r.ok && !simular) atualizarSite();
  return r;
}
