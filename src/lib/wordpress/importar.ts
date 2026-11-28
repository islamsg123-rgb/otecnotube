import type { Banco } from "../dados/banco";
import { CATEGORIAS_EXEMPLO } from "../dados/exemplo";
import { lerWxr, type PostWp } from "./wxr";
import { limparHtml } from "../html";
import { normalizarCaminho, slugificar } from "../permalink";

export interface ResultadoImportacao {
  ok: boolean;
  mensagens: string[];
  posts: number;
  categorias: number;
  ignorados: number;
  /** Estrutura de link que o arquivo parece usar (para conferir com a configuração). */
  estruturaDetectada?: string;
}

/** Endereços que o site novo usa e que uma matéria antiga não pode ocupar. */
const RESERVADOS = ["/em-alta/", "/explorar/", "/videos/", "/apps/", "/salvos/", "/busca/", "/admin/", "/api/", "/feed/"];

export function detectarEstrutura(caminhos: string[]): string {
  const amostra = caminhos.slice(0, 200);
  const conta = (re: RegExp) => amostra.filter((c) => re.test(c)).length;
  const n = amostra.length || 1;
  if (conta(/^\/\d{4}\/\d{2}\/\d{2}\/[^/]+\/$/) / n > 0.8) return "/%year%/%monthnum%/%day%/%postname%/";
  if (conta(/^\/\d{4}\/\d{2}\/[^/]+\/$/) / n > 0.8) return "/%year%/%monthnum%/%postname%/";
  if (conta(/^\/archives\/\d+\/?$/) / n > 0.8) return "/archives/%post_id%";
  if (conta(/^\/[^/]+\/[^/]+\/$/) / n > 0.8) return "/%category%/%postname%/";
  if (conta(/^\/[^/]+\/$/) / n > 0.8) return "/%postname%/";
  return "(misturada)";
}

async function emLotes<T>(itens: T[], tamanho: number, fn: (t: T) => Promise<void>) {
  for (let i = 0; i < itens.length; i += tamanho) await Promise.all(itens.slice(i, i + tamanho).map(fn));
}

/**
 * Importa matérias, páginas e editorias do WordPress mantendo o MESMO endereço de cada matéria.
 * Pode rodar mais de uma vez: quem já foi importado é atualizado (pelo número do post no WordPress).
 */
export async function importarWxr(
  xml: string,
  banco: Banco,
  opcoes: { simular?: boolean; trocarUrlImagem?: (url: string) => Promise<string> } = {},
): Promise<ResultadoImportacao> {
  const msgs: string[] = [];
  let exp;
  try {
    exp = lerWxr(xml);
  } catch (e) {
    return { ok: false, mensagens: [(e as Error).message], posts: 0, categorias: 0, ignorados: 0 };
  }
  const publicados = exp.posts.filter((p) => p.status === "publicado" && p.caminho);
  const estrutura = detectarEstrutura(publicados.filter((p) => p.tipo === "post").map((p) => p.caminho!));
  msgs.push(`Arquivo do site ${exp.site || "(sem endereço)"}: ${exp.posts.length} itens, ${exp.categorias.length} editorias.`);
  msgs.push(`Estrutura de link detectada: ${estrutura}`);

  for (const p of publicados) if (RESERVADOS.some((r) => p.caminho!.startsWith(r))) msgs.push(`Atenção: "${p.titulo}" usa o endereço ${p.caminho}, que o site novo usa para outra coisa.`);
  const repetidos = publicados.filter((p, i) => publicados.findIndex((x) => x.caminho === p.caminho) !== i);
  for (const p of repetidos) msgs.push(`Atenção: endereço repetido ${p.caminho} ("${p.titulo}"); só o primeiro foi mantido.`);

  if (opcoes.simular) {
    msgs.push("Simulação: nada foi gravado.");
    return { ok: true, mensagens: msgs, posts: exp.posts.length, categorias: exp.categorias.length, ignorados: exp.ignorados.length, estruturaDetectada: estrutura };
  }

  // Editorias (por slug). As de exemplo do modo demonstração são substituídas.
  const existentes = await banco.listarCategorias();
  const exemplo = new Set(CATEGORIAS_EXEMPLO.map((c) => c.slug));
  const porSlug = new Map(existentes.map((c) => [c.slug, c]));
  const porWpId = new Map<number, number>();
  let ordem = existentes.length;
  for (const c of exp.categorias) {
    if (!c.slug || c.slug === "uncategorized" || c.slug === "sem-categoria") continue;
    const atual = porSlug.get(c.slug);
    const cor = CATEGORIAS_EXEMPLO[ordem % CATEGORIAS_EXEMPLO.length];
    const salva = await banco.salvarCategoria({
      id: atual?.id,
      slug: c.slug,
      nome: c.nome,
      curto: atual?.curto ?? null,
      descricao: c.descricao ?? atual?.descricao ?? null,
      cor: atual?.cor ?? cor.cor,
      cor2: atual?.cor2 ?? cor.cor2,
      icone: atual?.icone ?? cor.icone,
      ordem: atual?.ordem ?? ordem++,
      wpId: c.wpId,
    });
    porSlug.set(c.slug, { ...salva, total: 0 });
    porWpId.set(c.wpId, salva.id);
  }
  const slugsWp = new Set(exp.categorias.map((c) => c.slug));
  for (const c of existentes) if (exemplo.has(c.slug) && !slugsWp.has(c.slug) && c.wpId == null) await banco.excluirCategoria(c.id);

  // A página inicial do tema e páginas vazias não viram páginas do site novo (ele tem a própria capa).
  const paginaDeTema = (p: PostWp) => p.tipo === "pagina" && (p.caminho === "/" || !p.conteudo.replace(/<[^>]+>/g, "").trim());
  for (const p of exp.posts.filter(paginaDeTema)) msgs.push(`Pulado: página "${p.titulo}" (${p.caminho === "/" ? "era a página inicial do tema" : "está vazia"}).`);
  const usados = new Set<string>();
  let gravados = 0;
  let erros = 0;
  const salvar = async (p: PostWp) => {
    try {
      let caminho = p.caminho ? normalizarCaminho(p.caminho) : `/rascunho-wp-${p.wpId}/`;
      if (usados.has(caminho)) return;
      usados.add(caminho);
      const existente = await banco.postPorWpId(p.wpId);
      const categoriaId =
        (p.categoriaPrincipalWpId && porWpId.get(p.categoriaPrincipalWpId)) || p.categorias.map((s) => porSlug.get(s)?.id).find(Boolean) || null;
      let conteudo = limparHtml(p.conteudo);
      let capaUrl = p.capaUrl;
      if (opcoes.trocarUrlImagem) {
        const urls = new Set([...conteudo.matchAll(/https?:\/\/[^"'\s)]+\/wp-content\/uploads\/[^"'\s)]+/g)].map((m) => m[0]));
        if (capaUrl) urls.add(capaUrl);
        const troca = new Map<string, string>();
        for (const u of urls) troca.set(u, await opcoes.trocarUrlImagem(u));
        for (const [de, para] of troca) conteudo = conteudo.split(de).join(para);
        if (capaUrl) capaUrl = troca.get(capaUrl) ?? capaUrl;
      }
      if (!p.caminho && (await banco.caminhoEmUso(caminho, existente?.id))) caminho = `/rascunho-wp-${p.wpId}-${Date.now().toString(36)}/`;
      const salvo = await banco.salvarPost({
        id: existente?.id,
        wpId: p.wpId,
        tipo: p.tipo,
        titulo: p.titulo,
        slug: p.slug || slugificar(p.titulo),
        caminho,
        resumo: p.resumo,
        conteudo,
        capaUrl,
        capaAlt: p.capaAlt,
        categoriaId,
        tags: p.tags,
        autor: p.autor,
        // O que foi para a lixeira no painel continua lá, mesmo importando de novo.
        status: existente?.status === "lixeira" ? "lixeira" : p.status,
        publicadoEm: p.publicadoEm,
        atualizadoEm: p.atualizadoEm ?? p.publicadoEm,
        destaque: existente?.destaque ?? false,
        emAlta: existente?.emAlta ?? false,
        seoTitulo: p.seoTitulo,
        seoDescricao: p.seoDescricao,
        videoUrl: null,
      });
      if (p.visualizacoes) await banco.definirVisualizacoes(salvo.id, p.visualizacoes);
      gravados++;
    } catch (e) {
      erros++;
      if (erros <= 10) msgs.push(`Erro em "${p.titulo}": ${(e as Error).message ?? e}`);
    }
  };
  // Mais antigos primeiro, para endereços repetidos ficarem com o original.
  const ordenados = exp.posts.filter((p) => !paginaDeTema(p)).sort((a, b) => (a.publicadoEm ?? "").localeCompare(b.publicadoEm ?? ""));
  await emLotes(ordenados, 8, salvar);

  msgs.push(`${gravados} matérias/páginas gravadas${erros ? `, ${erros} com erro` : ""}.`);
  for (const ig of exp.ignorados.slice(0, 10)) msgs.push(`Ignorado: "${ig.titulo}" (${ig.motivo}).`);
  return { ok: erros === 0, mensagens: msgs, posts: gravados, categorias: porWpId.size, ignorados: exp.ignorados.length, estruturaDetectada: estrutura };
}
