import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Banco } from "./banco";
import type { Categoria, Configuracoes, Erro404, Estatisticas, GanhoDia, Post, PostResumo, TipoPost } from "../tipos";
import { urlSupabase } from "../supabase-url";

let cliente: SupabaseClient | null = null;
export function db(): SupabaseClient {
  cliente ??= createClient(urlSupabase()!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  return cliente;
}

const CAMPOS_RESUMO =
  "id, wp_id, tipo, titulo, slug, caminho, resumo, capa_url, capa_alt, categoria_id, tags, autor, status, publicado_em, atualizado_em, destaque, em_alta, seo_titulo, seo_descricao, video_url, visualizacoes, fixado, posicao";

type Linha = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function paraResumo(l: Linha): PostResumo {
  return {
    id: Number(l.id),
    wpId: l.wp_id == null ? null : Number(l.wp_id),
    tipo: l.tipo ?? "post",
    titulo: l.titulo,
    slug: l.slug,
    caminho: l.caminho,
    resumo: l.resumo,
    capaUrl: l.capa_url,
    capaAlt: l.capa_alt,
    categoriaId: l.categoria_id == null ? null : Number(l.categoria_id),
    tags: l.tags ?? [],
    autor: l.autor,
    status: l.status,
    publicadoEm: l.publicado_em,
    atualizadoEm: l.atualizado_em,
    destaque: l.destaque,
    emAlta: l.em_alta,
    seoTitulo: l.seo_titulo,
    seoDescricao: l.seo_descricao,
    videoUrl: l.video_url,
    visualizacoes: Number(l.visualizacoes ?? 0),
    fixado: Boolean(l.fixado),
    posicao: l.posicao == null ? null : Number(l.posicao),
  };
}
const paraPost = (l: Linha): Post => ({ ...paraResumo(l), conteudo: l.conteudo ?? "" });
const paraCategoria = (l: Linha): Categoria => ({
  id: Number(l.id),
  slug: l.slug,
  nome: l.nome,
  curto: l.curto,
  descricao: l.descricao,
  cor: l.cor,
  cor2: l.cor2,
  icone: l.icone,
  ordem: l.ordem,
  wpId: l.wp_id == null ? null : Number(l.wp_id),
});

/** Página além do fim (ex.: banco ainda vazio) não é erro: só não há linhas. */
function faixa<T>(r: { data: T[] | null; error: unknown; count?: number | null }): T[] {
  if ((r.error as { code?: string } | null)?.code === "PGRST103") return [];
  return ok(r) ?? [];
}

function ok<T>(r: { data: T; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data;
}

/** Data de N dias atrás (AAAA-MM-DD) no fuso em que o banco agrupa as leituras. */
const diaNoFuso = (diasAtras: number) => new Date(Date.now() - diasAtras * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

const publicados = () =>
  db().from("posts").select(CAMPOS_RESUMO, { count: "exact" }).eq("status", "publicado").lte("publicado_em", new Date().toISOString());

/** Tira do termo de busca os caracteres que têm significado especial no filtro do Supabase. */
const limparTermo = (t: string) => t.replace(/[%,()*\\:."']/g, " ").trim();

export const bancoSupabase: Banco = {
  async listarPublicados(f) {
    let q = publicados().eq("tipo", "post");
    if (f.categoriaId) q = q.eq("categoria_id", f.categoriaId);
    if (f.tag) q = q.contains("tags", [f.tag]);
    if (f.tagsQualquer?.length) q = q.overlaps("tags", f.tagsQualquer);
    if (f.autor) q = q.eq("autor", f.autor);
    if (f.destaque !== undefined) q = q.eq("destaque", f.destaque);
    if (f.excluirIds?.length) q = q.not("id", "in", `(${f.excluirIds.join(",")})`);
    const ini = f.deslocamento ?? 0;
    if (f.ordemManual) q = q.order("fixado", { ascending: false }).order("posicao", { ascending: true, nullsFirst: true });
    const r = await q.order("publicado_em", { ascending: false }).range(ini, ini + (f.limite ?? 20) - 1);
    return { posts: faixa(r).map(paraResumo), total: r.count ?? 0 };
  },
  async postPorCaminho(caminho) {
    const r = await db().from("posts").select("*").eq("caminho", caminho).eq("status", "publicado").lte("publicado_em", new Date().toISOString()).maybeSingle();
    const l = ok(r);
    return l ? paraPost(l) : null;
  },
  async postPorId(id) {
    const l = ok(await db().from("posts").select("*").eq("id", id).maybeSingle());
    return l ? paraPost(l) : null;
  },
  async postPorWpId(wpId) {
    const l = ok(await db().from("posts").select(CAMPOS_RESUMO).eq("wp_id", wpId).maybeSingle());
    return l ? paraResumo(l) : null;
  },
  async postsPorIds(ids) {
    if (!ids.length) return [];
    return (ok(await publicados().in("id", ids)) ?? []).map(paraResumo);
  },
  async buscar(termo, limite) {
    const t = limparTermo(termo);
    if (!t) return [];
    const r = await publicados()
      .eq("tipo", "post")
      .or(`titulo.ilike.%${t}%,resumo.ilike.%${t}%`)
      .order("publicado_em", { ascending: false })
      .limit(limite);
    return (ok(r) ?? []).map(paraResumo);
  },
  async maisLidos(dias, limite) {
    // Não usa a função mais_lidos do banco: ela só aceita matérias publicadas nos últimos 7 dias,
    // e o ranking ficava vazio quando o site passava uma semana sem publicar.
    const desde = diaNoFuso(dias - 1);
    const [leituras, marcadas, maisVistas] = await Promise.all([
      db().from("visualizacoes_dia").select("post_id, dia, total").gte("dia", diaNoFuso(Math.max(dias, 7) - 1)).order("total", { ascending: false }).limit(1000),
      publicados().eq("tipo", "post").eq("em_alta", true),
      publicados().eq("tipo", "post").order("visualizacoes", { ascending: false }).limit(limite),
    ]);
    const recentes = new Map<number, number>();
    const semana = new Map<number, number>();
    for (const l of (ok(leituras) ?? []) as Linha[]) {
      const id = Number(l.post_id);
      semana.set(id, (semana.get(id) ?? 0) + l.total);
      if (l.dia >= desde) recentes.set(id, (recentes.get(id) ?? 0) + l.total);
    }
    const ordem = (a: number, b: number) => (recentes.get(b) ?? 0) - (recentes.get(a) ?? 0) || (semana.get(b) ?? 0) - (semana.get(a) ?? 0);
    // Folga no corte: a lista de leituras pode ter páginas ou matérias que já saíram do ar.
    const lidas = await this.postsPorIds([...semana.keys()].sort(ordem).slice(0, limite + 20));
    const fixas = ((ok(marcadas) ?? []) as Linha[]).map(paraResumo).sort((a, b) => ordem(a.id, b.id));
    const doPeriodo = lidas.filter((p) => p.tipo === "post").sort((a, b) => ordem(a.id, b.id));
    const doTotal = ((ok(maisVistas) ?? []) as Linha[]).map(paraResumo);
    const unicos = new Map<number, PostResumo>();
    for (const p of [...fixas, ...doPeriodo, ...doTotal]) if (!unicos.has(p.id)) unicos.set(p.id, p);
    return [...unicos.values()].slice(0, limite);
  },
  async listarAdmin(f) {
    let q = db().from("posts").select(CAMPOS_RESUMO, { count: "exact" });
    q = f.status ? q.eq("status", f.status) : q.neq("status", "lixeira");
    if (f.categoriaId) q = q.eq("categoria_id", f.categoriaId);
    if (f.busca && limparTermo(f.busca)) q = q.ilike("titulo", `%${limparTermo(f.busca)}%`);
    const ini = f.deslocamento ?? 0;
    if (f.ordenar === "leituras") q = q.order("visualizacoes", { ascending: false });
    if (f.status === "lixeira") q = q.order("excluido_em", { ascending: false });
    const r = await q
      .order("publicado_em", { ascending: false, nullsFirst: true })
      .order("atualizado_em", { ascending: false })
      .range(ini, ini + (f.limite ?? 30) - 1);
    return { posts: faixa(r).map(paraResumo), total: r.count ?? 0 };
  },
  async caminhoEmUso(caminho, excetoId) {
    let q = db().from("posts").select("id").eq("caminho", caminho);
    if (excetoId) q = q.neq("id", excetoId);
    return (ok(await q.limit(1)) ?? []).length > 0;
  },
  async salvarPost(p) {
    const linha: Linha = {
      wp_id: p.wpId,
      tipo: p.tipo,
      titulo: p.titulo,
      slug: p.slug,
      caminho: p.caminho,
      resumo: p.resumo,
      conteudo: p.conteudo,
      capa_url: p.capaUrl,
      capa_alt: p.capaAlt,
      categoria_id: p.categoriaId,
      tags: p.tags,
      autor: p.autor,
      status: p.status,
      publicado_em: p.publicadoEm,
      atualizado_em: p.atualizadoEm || new Date().toISOString(),
      destaque: p.destaque,
      em_alta: p.emAlta,
      seo_titulo: p.seoTitulo,
      seo_descricao: p.seoDescricao,
      video_url: p.videoUrl,
    };
    const r = p.id
      ? await db().from("posts").update(linha).eq("id", p.id).select("*").single()
      : await db().from("posts").insert(linha).select("*").single();
    return paraPost(ok(r));
  },
  async excluirPost(id) {
    ok(await db().from("posts").delete().eq("id", id));
  },
  async moverParaLixeira(ids) {
    if (!ids.length) return;
    const linhas = (ok(await db().from("posts").select("id, status").in("id", ids).neq("status", "lixeira")) ?? []) as Linha[];
    const agora = new Date().toISOString();
    for (const st of ["rascunho", "publicado"]) {
      const grupo = linhas.filter((l) => l.status === st).map((l) => l.id);
      if (grupo.length) ok(await db().from("posts").update({ status: "lixeira", status_antes: st, excluido_em: agora }).in("id", grupo));
    }
  },
  async restaurarDaLixeira(ids) {
    if (!ids.length) return;
    const linhas = (ok(await db().from("posts").select("id, status_antes").in("id", ids).eq("status", "lixeira")) ?? []) as Linha[];
    for (const st of ["rascunho", "publicado"]) {
      const grupo = linhas.filter((l) => (l.status_antes === "publicado" ? "publicado" : "rascunho") === st).map((l) => l.id);
      if (grupo.length) ok(await db().from("posts").update({ status: st, status_antes: null, excluido_em: null }).in("id", grupo));
    }
  },
  async atualizarEmLote(ids, mudar) {
    if (!ids.length) return;
    const linha: Linha = {};
    if (mudar.categoriaId !== undefined) linha.categoria_id = mudar.categoriaId;
    if (mudar.status) linha.status = mudar.status;
    if (!Object.keys(linha).length) return;
    linha.atualizado_em = new Date().toISOString();
    ok(await db().from("posts").update(linha).in("id", ids).neq("status", "lixeira"));
    // Publicadas agora, sem data: entram com a data de hoje.
    if (mudar.status === "publicado") ok(await db().from("posts").update({ publicado_em: new Date().toISOString() }).in("id", ids).is("publicado_em", null));
  },
  async salvarOrdemCategoria(itens) {
    await Promise.all(itens.map((it, i) => db().from("posts").update({ posicao: i + 1, fixado: it.fixado }).eq("id", it.id).then(ok)));
  },
  async definirMarcadas(campo, ids) {
    const col = campo === "destaque" ? "destaque" : "em_alta";
    ok(await db().from("posts").update({ [col]: false }).eq(col, true));
    if (ids.length) ok(await db().from("posts").update({ [col]: true }).in("id", ids));
  },
  async titulosPorCaminhos(caminhos) {
    if (!caminhos.length) return new Map();
    // Em partes, para o endereço da consulta não ficar grande demais.
    const partes: string[][] = [];
    for (let i = 0; i < caminhos.length; i += 60) partes.push(caminhos.slice(i, i + 60));
    const linhas = await Promise.all(partes.map(async (p) => (ok(await db().from("posts").select("caminho, titulo").in("caminho", p)) ?? []) as Linha[]));
    return new Map(linhas.flat().map((l) => [l.caminho as string, l.titulo as string]));
  },
  async registrarVisualizacao(id) {
    ok(await db().rpc("registrar_visualizacao", { p_post: id }));
  },
  async definirVisualizacoes(id, total) {
    // Nunca diminui: se o site novo já contou mais, fica o maior.
    ok(await db().from("posts").update({ visualizacoes: total }).eq("id", id).lt("visualizacoes", total));
  },
  async paraSitemap() {
    const todos: { caminho: string; atualizadoEm: string; publicadoEm: string | null; titulo: string; tipo: TipoPost }[] = [];
    for (let ini = 0; ; ini += 1000) {
      const r = faixa(
        await db()
          .from("posts")
          .select("caminho, atualizado_em, publicado_em, titulo, tipo")
          .eq("status", "publicado")
          .lte("publicado_em", new Date().toISOString())
          .order("publicado_em", { ascending: false })
          .range(ini, ini + 999),
      ) as Linha[];
      todos.push(...r.map((l) => ({ caminho: l.caminho, atualizadoEm: l.atualizado_em, publicadoEm: l.publicado_em, titulo: l.titulo, tipo: (l.tipo === "pagina" ? "pagina" : "post") as TipoPost })));
      if (r.length < 1000) break;
    }
    return todos;
  },

  async listarCategorias() {
    const cats = (ok(await db().from("categorias").select("*").order("ordem").order("nome")) as Linha[]).map(paraCategoria);
    const contagens = await Promise.all(
      cats.map(async (c) => {
        const r = await db().from("posts").select("id", { count: "exact", head: true }).eq("categoria_id", c.id).eq("status", "publicado").eq("tipo", "post");
        return r.count ?? 0;
      }),
    );
    return cats.map((c, i) => ({ ...c, total: contagens[i] }));
  },
  async salvarCategoria(c) {
    const linha = { slug: c.slug, nome: c.nome, curto: c.curto, descricao: c.descricao, cor: c.cor, cor2: c.cor2, icone: c.icone, ordem: c.ordem, wp_id: c.wpId };
    const r = c.id
      ? await db().from("categorias").update(linha).eq("id", c.id).select("*").single()
      : await db().from("categorias").insert(linha).select("*").single();
    return paraCategoria(ok(r));
  },
  async excluirCategoria(id) {
    ok(await db().from("categorias").delete().eq("id", id));
  },
  async salvarOrdemCategorias(ids) {
    await Promise.all(ids.map((id, i) => db().from("categorias").update({ ordem: i + 1 }).eq("id", id).then(ok)));
  },

  async obterRedirecionamento(origem) {
    const l = ok(await db().from("redirecionamentos").select("*").eq("origem", origem).maybeSingle()) as Linha | null;
    return l ? { origem: l.origem, destino: l.destino, criadoEm: l.criado_em } : null;
  },
  async listarRedirecionamentos() {
    const r = ok(await db().from("redirecionamentos").select("*").order("criado_em", { ascending: false }).limit(2000)) as Linha[];
    return r.map((l) => ({ origem: l.origem, destino: l.destino, criadoEm: l.criado_em }));
  },
  async salvarRedirecionamento(origem, destino) {
    ok(await db().from("redirecionamentos").upsert({ origem, destino }, { onConflict: "origem" }));
  },
  async excluirRedirecionamento(origem) {
    ok(await db().from("redirecionamentos").delete().eq("origem", origem));
  },

  async lerConfiguracoes() {
    const r = ok(await db().from("configuracoes").select("chave, valor")) as Linha[];
    return Object.fromEntries(r.map((l) => [l.chave, l.valor])) as Partial<Configuracoes>;
  },
  async listarRedatores() {
    const conta = new Map<string, number>();
    for (let ini = 0; ; ini += 1000) {
      const r = (ok(await db().from("posts").select("autor").neq("status", "lixeira").range(ini, ini + 999)) ?? []) as Linha[];
      for (const l of r) {
        const nome = String(l.autor ?? "").trim();
        if (nome) conta.set(nome, (conta.get(nome) ?? 0) + 1);
      }
      if (r.length < 1000) break;
    }
    return [...conta].map(([nome, total]) => ({ nome, total })).sort((a, b) => b.total - a.total);
  },
  async renomearRedator(de, para) {
    ok(await db().from("posts").update({ autor: para || null }).eq("autor", de));
  },
  async salvarConfiguracoes(c) {
    const linhas = Object.entries(c).map(([chave, valor]) => ({ chave, valor }));
    if (linhas.length) ok(await db().from("configuracoes").upsert(linhas, { onConflict: "chave" }));
  },

  async listarNewsletter() {
    const r = ok(await db().from("newsletter").select("*").order("criado_em", { ascending: false })) as Linha[];
    return r.map((l) => ({ email: l.email, criadoEm: l.criado_em }));
  },

  async registrarAcesso(caminho, origem, dispositivo, novo, novoNaPagina) {
    ok(await db().rpc("registrar_acesso", { p_caminho: caminho, p_origem: origem, p_dispositivo: dispositivo, p_novo: novo, p_novo_pagina: novoNaPagina }));
  },
  async registrarTempo(caminho, segundos, nova) {
    ok(await db().rpc("registrar_tempo", { p_caminho: caminho, p_segundos: segundos, p_nova: nova }));
  },
  async registrarEvento(tipo, alvo, novo, novoTipo) {
    ok(await db().rpc("registrar_evento", { p_tipo: tipo, p_alvo: alvo, p_novo: novo, p_novo_tipo: novoTipo }));
  },
  async eventos(dias) {
    const desde = new Date(Date.now() - (dias - 1) * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const r = await db().from("eventos").select("dia, tipo, alvo, cliques, pessoas").gte("dia", desde).limit(20000);
    if (r.error) return []; // tabela ainda não criada (migração 0007)
    return (r.data as Linha[]).map((l) => ({ dia: String(l.dia).slice(0, 10), tipo: l.tipo, alvo: l.alvo, cliques: Number(l.cliques), pessoas: Number(l.pessoas) }));
  },
  async estatisticas(dias) {
    const r = ok(await db().rpc("estatisticas", { p_dias: dias })) as Estatisticas;
    const n = (x: unknown) => Number(x ?? 0);
    return {
      total: { visitantes: n(r.total?.visitantes), visualizacoes: n(r.total?.visualizacoes) },
      anterior: { visitantes: n(r.anterior?.visitantes), visualizacoes: n(r.anterior?.visualizacoes) },
      tempo: { leituras: n(r.tempo?.leituras), segundos: n(r.tempo?.segundos) },
      tempoAnterior: { leituras: n(r.tempoAnterior?.leituras), segundos: n(r.tempoAnterior?.segundos) },
      porDia: (r.porDia ?? []).map((d) => ({ dia: d.dia, visitantes: n(d.visitantes), visualizacoes: n(d.visualizacoes) })),
      paginas: (r.paginas ?? []).map((d) => ({
        caminho: d.caminho,
        visitantes: n(d.visitantes),
        visualizacoes: n(d.visualizacoes),
        leituras: n(d.leituras),
        segundos: n(d.segundos),
      })),
      prendem: (r.prendem ?? []).map((d) => ({ caminho: d.caminho, leituras: n(d.leituras), segundos: n(d.segundos) })),
      origens: (r.origens ?? []).map((d) => ({ origem: d.origem, visitantes: n(d.visitantes), visualizacoes: n(d.visualizacoes) })),
      dispositivos: (r.dispositivos ?? []).map((d) => ({ dispositivo: d.dispositivo, visitantes: n(d.visitantes), visualizacoes: n(d.visualizacoes) })),
    };
  },

  async lerIntegracao(chave) {
    const r = ok(await db().from("integracoes").select("valor").eq("chave", chave).maybeSingle()) as { valor: Record<string, unknown> } | null;
    return r?.valor ?? null;
  },
  async salvarIntegracao(chave, valor) {
    if (valor === null) ok(await db().from("integracoes").delete().eq("chave", chave));
    else ok(await db().from("integracoes").upsert({ chave, valor, atualizado_em: new Date().toISOString() }));
  },
  async salvarGanhos(dias) {
    if (!dias.length) return;
    const agora = new Date().toISOString();
    ok(await db().from("ganhos_dia").upsert(dias.map((d) => ({ ...d, atualizado_em: agora }))));
  },
  async ganhos(dias) {
    const desde = new Date(Date.now() - (dias - 1) * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const r = (ok(await db().from("ganhos_dia").select("*").gte("dia", desde).order("dia")) ?? []) as Linha[];
    return r.map((l) => ({
      dia: String(l.dia).slice(0, 10),
      ganhos: Number(l.ganhos ?? 0),
      visualizacoes: Number(l.visualizacoes ?? 0),
      impressoes: Number(l.impressoes ?? 0),
      cliques: Number(l.cliques ?? 0),
      moeda: String(l.moeda ?? "BRL"),
    }));
  },
  async registrar404(caminho, origem) {
    ok(await db().rpc("registrar_404", { p_caminho: caminho, p_origem: origem }));
  },
  async erros404(dias, limite) {
    const desde = new Date(Date.now() - dias * 864e5).toISOString();
    const r = (ok(await db().from("erros_404").select("*").gte("ultimo_em", desde).order("vezes", { ascending: false }).limit(limite)) ?? []) as Linha[];
    return r.map((l) => ({ caminho: String(l.caminho), vezes: Number(l.vezes), origem: (l.origem as string) ?? null, ultimoEm: String(l.ultimo_em) }));
  },

  async enviarImagem(caminho, arquivo, tipo) {
    ok(await db().storage.from("imagens").upload(caminho, arquivo, { contentType: tipo, upsert: true, cacheControl: "31536000" }));
    // Endereço do próprio site (rota /midia/), que guarda a imagem na CDN da Vercel.
    return "/midia/" + caminho.split("/").map(encodeURIComponent).join("/");
  },
};
