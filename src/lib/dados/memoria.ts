import type { Banco, NovoPost } from "./banco";
import type { Categoria, Configuracoes, Erro404, Estatisticas, GanhoDia, OnlineAgora, Post, PostResumo, Redirecionamento } from "../tipos";
import { CATEGORIAS_EXEMPLO, postsExemplo } from "./exemplo";

/**
 * Banco de DEMONSTRAÇÃO, em memória. Usado quando o Supabase não está configurado.
 * Tudo some quando o servidor reinicia. Nunca publicar o site assim.
 */

interface Memoria {
  posts: Map<number, Post>;
  categorias: Map<number, Categoria>;
  redirecionamentos: Map<string, Redirecionamento>;
  config: Partial<Configuracoes>;
  newsletter: Map<string, string>;
  viewsDia: Map<string, number>; // "id|AAAA-MM-DD"
  imagens: Map<string, { dados: Buffer; tipo: string }>;
  acessos: Map<string, { visualizacoes: number; visitantes: number; pessoas: number }>; // "dia|caminho|origem|dispositivo"
  online: Map<string, { caminho: string; em: number }>;
  tempo: Map<string, { leituras: number; segundos: number }>; // "dia|caminho"
  eventos: Map<string, { cliques: number; pessoas: number }>; // "dia|tipo|alvo"
  integracoes: Map<string, Record<string, unknown>>;
  ganhos: Map<string, GanhoDia>;
  erros404: Map<string, Erro404>;
  statusAntes: Map<number, "rascunho" | "publicado">;
  proximoId: number;
}

const g = globalThis as unknown as { __tecnotubeDemo?: Memoria };
export const mem: Memoria = (g.__tecnotubeDemo ??= (() => {
  const posts = postsExemplo();
  return {
    posts: new Map(posts.map((p) => [p.id, p])),
    categorias: new Map(CATEGORIAS_EXEMPLO.map((c) => [c.id, c])),
    redirecionamentos: new Map(),
    config: {},
    newsletter: new Map(),
    viewsDia: new Map(),
    imagens: new Map(),
    acessos: new Map(),
    online: new Map(),
    tempo: new Map(),
    eventos: new Map(),
    // Só para testar as telas de Ganhos sem AdSense (variável TT_DEMO_GANHOS=1).
    integracoes: new Map(process.env.TT_DEMO_GANHOS === "1" ? [["adsense", { token: "demo", conta: "accounts/pub-demo", contaNome: "Demonstração", ultimaSync: new Date().toISOString() }]] : []),
    ganhos: new Map(
      process.env.TT_DEMO_GANHOS === "1"
        ? Array.from({ length: 60 }, (_, i) => {
            const dia = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
            const v = 1200 + Math.round(Math.sin(i) * 300);
            return [dia, { dia, ganhos: (v / 1000) * 9.5 * (i === 0 ? 0.4 : 1), visualizacoes: v, impressoes: v * 3, cliques: Math.round(v * 0.012), moeda: "BRL" }];
          })
        : [],
    ),
    erros404: new Map(),
    statusAntes: new Map(),
    proximoId: 1000,
  };
})());

const resumo = (p: Post): PostResumo => {
  const { conteudo: _c, ...r } = p;
  return r;
};
const publicados = () =>
  [...mem.posts.values()]
    .filter((p) => p.status === "publicado" && p.publicadoEm && new Date(p.publicadoEm).getTime() <= Date.now())
    .sort((a, b) => (b.publicadoEm ?? "").localeCompare(a.publicadoEm ?? ""));
/** Fixadas primeiro; depois as novas (sem posição) por data; depois a ordem escolhida. */
const ordemManual = (a: Post, b: Post) =>
  Number(b.fixado) - Number(a.fixado) ||
  (a.posicao ?? -1) - (b.posicao ?? -1) ||
  (b.publicadoEm ?? "").localeCompare(a.publicadoEm ?? "");
const hoje = (deslocDias = 0) => new Date(Date.now() - deslocDias * 86400000).toISOString().slice(0, 10);
const sem = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const bancoMemoria: Banco = {
  async listarPublicados(f) {
    let l = publicados().filter((p) => p.tipo === "post");
    if (f.categoriaId) l = l.filter((p) => p.categoriaId === f.categoriaId);
    if (f.tag) l = l.filter((p) => p.tags.some((t) => sem(t) === sem(f.tag!)));
    if (f.tagsQualquer?.length) l = l.filter((p) => p.tags.some((t) => f.tagsQualquer!.includes(t)));
    if (f.autor) l = l.filter((p) => p.autor === f.autor);
    if (f.destaque !== undefined) l = l.filter((p) => p.destaque === f.destaque);
    if (f.excluirIds?.length) l = l.filter((p) => !f.excluirIds!.includes(p.id));
    if (f.ordemManual) l = [...l].sort(ordemManual);
    const ini = f.deslocamento ?? 0;
    return { posts: l.slice(ini, ini + (f.limite ?? 20)).map(resumo), total: l.length };
  },
  async postPorCaminho(caminho) {
    return publicados().find((p) => p.caminho === caminho) ?? null;
  },
  async postPorId(id) {
    return mem.posts.get(id) ?? null;
  },
  async postPorWpId(wpId) {
    const p = [...mem.posts.values()].find((x) => x.wpId === wpId);
    return p ? resumo(p) : null;
  },
  async postsPorIds(ids) {
    return publicados().filter((p) => ids.includes(p.id)).map(resumo);
  },
  async buscar(termo, limite) {
    const t = sem(termo);
    return publicados()
      .filter((p) => p.tipo === "post" && sem(`${p.titulo} ${p.resumo ?? ""} ${p.tags.join(" ")}`).includes(t))
      .slice(0, limite)
      .map(resumo);
  },
  async maisLidos(dias, limite) {
    const desde = hoje(dias - 1);
    const soma = new Map<number, number>();
    for (const [k, v] of mem.viewsDia) {
      const [id, dia] = k.split("|");
      if (dia >= desde) soma.set(+id, (soma.get(+id) ?? 0) + v);
    }
    const l = publicados().filter((p) => p.tipo === "post");
    // Sem visualizações recentes (demonstração), usa o total.
    const pontos = (p: Post) => (p.emAlta ? 1e12 : 0) + (soma.get(p.id) ?? 0) * 1e6 + p.visualizacoes;
    return l.sort((a, b) => pontos(b) - pontos(a)).slice(0, limite).map(resumo);
  },
  async listarAdmin(f) {
    let l = [...mem.posts.values()].sort((a, b) => (b.publicadoEm ?? b.atualizadoEm).localeCompare(a.publicadoEm ?? a.atualizadoEm));
    l = f.status ? l.filter((p) => p.status === f.status) : l.filter((p) => p.status !== "lixeira");
    if (f.categoriaId) l = l.filter((p) => p.categoriaId === f.categoriaId);
    if (f.ordenar === "leituras") l = [...l].sort((a, b) => b.visualizacoes - a.visualizacoes);
    if (f.busca) l = l.filter((p) => sem(p.titulo).includes(sem(f.busca!)));
    const ini = f.deslocamento ?? 0;
    return { posts: l.slice(ini, ini + (f.limite ?? 30)).map(resumo), total: l.length };
  },
  async caminhoEmUso(caminho, excetoId) {
    return [...mem.posts.values()].some((p) => p.caminho === caminho && p.id !== excetoId);
  },
  async salvarPost(p: NovoPost) {
    const id = p.id ?? mem.proximoId++;
    const antigo = mem.posts.get(id);
    const novo: Post = { ...p, id, visualizacoes: antigo?.visualizacoes ?? 0, fixado: antigo?.fixado ?? false, posicao: antigo?.posicao ?? null, atualizadoEm: new Date().toISOString() };
    mem.posts.set(id, novo);
    return novo;
  },
  async excluirPost(id) {
    mem.posts.delete(id);
  },
  async moverParaLixeira(ids) {
    for (const id of ids) {
      const p = mem.posts.get(id);
      if (p && p.status !== "lixeira") {
        mem.statusAntes.set(id, p.status);
        p.status = "lixeira";
      }
    }
  },
  async restaurarDaLixeira(ids) {
    for (const id of ids) {
      const p = mem.posts.get(id);
      if (p?.status === "lixeira") p.status = mem.statusAntes.get(id) ?? "rascunho";
    }
  },
  async atualizarEmLote(ids, mudar) {
    for (const id of ids) {
      const p = mem.posts.get(id);
      if (!p || p.status === "lixeira") continue;
      if (mudar.categoriaId !== undefined) p.categoriaId = mudar.categoriaId;
      if (mudar.status) p.status = mudar.status;
      if (mudar.status === "publicado" && !p.publicadoEm) p.publicadoEm = new Date().toISOString();
    }
  },
  async salvarOrdemCategoria(itens) {
    itens.forEach((it, i) => {
      const p = mem.posts.get(it.id);
      if (p) Object.assign(p, { posicao: i + 1, fixado: it.fixado });
    });
  },
  async definirMarcadas(campo, ids) {
    for (const p of mem.posts.values()) p[campo] = ids.includes(p.id);
  },
  async titulosPorCaminhos(caminhos) {
    return new Map([...mem.posts.values()].filter((p) => caminhos.includes(p.caminho)).map((p) => [p.caminho, p.titulo]));
  },
  async registrarVisualizacao(id) {
    const p = mem.posts.get(id);
    if (!p) return;
    p.visualizacoes++;
    const k = `${id}|${hoje()}`;
    mem.viewsDia.set(k, (mem.viewsDia.get(k) ?? 0) + 1);
  },
  async definirVisualizacoes(id, total) {
    const p = mem.posts.get(id);
    if (p) p.visualizacoes = Math.max(p.visualizacoes, total);
  },
  async paraSitemap() {
    return publicados().map((p) => ({ caminho: p.caminho, atualizadoEm: p.atualizadoEm, publicadoEm: p.publicadoEm, titulo: p.titulo, tipo: p.tipo }));
  },

  async listarCategorias() {
    const l = publicados();
    return [...mem.categorias.values()]
      .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))
      .map((c) => ({ ...c, total: l.filter((p) => p.tipo === "post" && p.categoriaId === c.id).length }));
  },
  async salvarCategoria(c) {
    const id = c.id ?? mem.proximoId++;
    const nova = { ...c, id };
    mem.categorias.set(id, nova);
    return nova;
  },
  async salvarOrdemCategorias(ids) {
    ids.forEach((id, i) => {
      const c = mem.categorias.get(id);
      if (c) c.ordem = i + 1;
    });
  },
  async excluirCategoria(id) {
    mem.categorias.delete(id);
    for (const p of mem.posts.values()) if (p.categoriaId === id) p.categoriaId = null;
  },

  async obterRedirecionamento(origem) {
    return mem.redirecionamentos.get(origem) ?? null;
  },
  async listarRedirecionamentos() {
    return [...mem.redirecionamentos.values()].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  },
  async salvarRedirecionamento(origem, destino) {
    mem.redirecionamentos.set(origem, { origem, destino, criadoEm: new Date().toISOString() });
  },
  async excluirRedirecionamento(origem) {
    mem.redirecionamentos.delete(origem);
  },

  async lerConfiguracoes() {
    return mem.config;
  },
  async listarRedatores() {
    const conta = new Map<string, number>();
    for (const p of mem.posts.values()) {
      const nome = (p.autor ?? "").trim();
      if (nome && p.status !== "lixeira") conta.set(nome, (conta.get(nome) ?? 0) + 1);
    }
    return [...conta].map(([nome, total]) => ({ nome, total })).sort((a, b) => b.total - a.total);
  },
  async renomearRedator(de, para) {
    for (const p of mem.posts.values()) if (p.autor === de) p.autor = para || null;
  },
  async salvarConfiguracoes(c) {
    Object.assign(mem.config, c);
  },

  async assinarNewsletter(email) {
    if (!mem.newsletter.has(email)) mem.newsletter.set(email, new Date().toISOString());
  },
  async listarNewsletter() {
    return [...mem.newsletter].map(([email, criadoEm]) => ({ email, criadoEm }));
  },

  async registrarAcesso(caminho, origem, dispositivo, novo, novoNaPagina) {
    const k = [hoje(), caminho, origem, dispositivo].join("|");
    const a = mem.acessos.get(k) ?? { visualizacoes: 0, visitantes: 0, pessoas: 0 };
    a.visualizacoes++;
    if (novo) a.visitantes++;
    if (novoNaPagina) a.pessoas++;
    mem.acessos.set(k, a);
  },
  async marcarOnline(sessao, caminho) {
    mem.online.set(sessao, { caminho, em: Date.now() });
  },
  async registrarEvento(tipo, alvo, novo, novoTipo) {
    for (const [a, n] of [[alvo, novo], ["", novoTipo]] as const) {
      const k = [hoje(), tipo, a].join("|");
      const e = (mem.eventos ??= new Map()).get(k) ?? { cliques: 0, pessoas: 0 };
      e.cliques++;
      if (n) e.pessoas++;
      mem.eventos.set(k, e);
    }
  },
  async eventos(dias) {
    const desde = new Date(Date.now() - (dias - 1) * 864e5).toISOString().slice(0, 10);
    return [...(mem.eventos ?? new Map())]
      .map(([k, v]) => {
        const [dia, tipo, ...resto] = k.split("|");
        return { dia, tipo, alvo: resto.join("|"), ...v };
      })
      .filter((e) => e.dia >= desde);
  },
  async registrarTempo(caminho, segundos, nova) {
    const k = [hoje(), caminho].join("|");
    const t = mem.tempo.get(k) ?? { leituras: 0, segundos: 0 };
    if (nova) t.leituras++;
    t.segundos += Math.min(Math.max(segundos, 0), 1800);
    mem.tempo.set(k, t);
  },
  async onlineAgora(): Promise<OnlineAgora> {
    const limite = Date.now() - 3 * 60_000;
    const m = new Map<string, number>();
    for (const o of mem.online.values()) if (o.em > limite) m.set(o.caminho, (m.get(o.caminho) ?? 0) + 1);
    const paginas = [...m].map(([caminho, pessoas]) => ({ caminho, pessoas })).sort((a, b) => b.pessoas - a.pessoas);
    return { total: paginas.reduce((a, p) => a + p.pessoas, 0), paginas };
  },
  async estatisticas(dias) {
    const desde = hoje(dias - 1);
    const antesDe = hoje(2 * dias - 1);
    const soma = <K extends string>(chave: (p: string[]) => string, nome: K, porPessoas = false) => {
      const m = new Map<string, { visitantes: number; visualizacoes: number }>();
      for (const [k, v] of mem.acessos) {
        const p = k.split("|");
        if (p[0] < desde) continue;
        const c = chave(p);
        const a = m.get(c) ?? { visitantes: 0, visualizacoes: 0 };
        a.visitantes += porPessoas ? v.pessoas : v.visitantes;
        a.visualizacoes += v.visualizacoes;
        m.set(c, a);
      }
      return [...m].map(([c, v]) => ({ [nome]: c, ...v }) as Record<K, string> & { visitantes: number; visualizacoes: number });
    };
    const total = { visitantes: 0, visualizacoes: 0 };
    const anterior = { visitantes: 0, visualizacoes: 0 };
    for (const [k, v] of mem.acessos) {
      const dia = k.split("|")[0];
      const alvo = dia >= desde ? total : dia >= antesDe ? anterior : null;
      if (alvo) {
        alvo.visitantes += v.visitantes;
        alvo.visualizacoes += v.visualizacoes;
      }
    }
    const porVis = (a: { visualizacoes: number }, b: { visualizacoes: number }) => b.visualizacoes - a.visualizacoes;
    const tempoPag = new Map<string, { leituras: number; segundos: number }>();
    const tempo = { leituras: 0, segundos: 0 };
    const tempoAnterior = { leituras: 0, segundos: 0 };
    for (const [k, v] of mem.tempo) {
      const [dia, caminho] = k.split("|");
      const alvo = dia >= desde ? tempo : dia >= antesDe ? tempoAnterior : null;
      if (!alvo) continue;
      alvo.leituras += v.leituras;
      alvo.segundos += v.segundos;
      if (alvo === tempo) {
        const t = tempoPag.get(caminho) ?? { leituras: 0, segundos: 0 };
        t.leituras += v.leituras;
        t.segundos += v.segundos;
        tempoPag.set(caminho, t);
      }
    }
    const r: Estatisticas = {
      total,
      anterior,
      tempo,
      tempoAnterior,
      prendem: [...tempoPag]
        .filter(([, t]) => t.leituras >= 5)
        .map(([caminho, t]) => ({ caminho, ...t }))
        .sort((a, b) => b.segundos / b.leituras - a.segundos / a.leituras)
        .slice(0, 100),
      porDia: soma((p) => p[0], "dia").sort((a, b) => a.dia.localeCompare(b.dia)),
      paginas: soma((p) => p[1], "caminho", true)
        .sort(porVis)
        .slice(0, 200)
        .map((p) => ({ ...p, leituras: tempoPag.get(p.caminho)?.leituras ?? 0, segundos: tempoPag.get(p.caminho)?.segundos ?? 0 })),
      origens: soma((p) => p[2], "origem").sort((a, b) => b.visitantes - a.visitantes),
      dispositivos: soma((p) => p[3], "dispositivo").sort((a, b) => b.visitantes - a.visitantes),
    };
    return r;
  },

  async lerIntegracao(chave) {
    return mem.integracoes.get(chave) ?? null;
  },
  async salvarIntegracao(chave, valor) {
    if (valor === null) mem.integracoes.delete(chave);
    else mem.integracoes.set(chave, valor);
  },
  async salvarGanhos(dias) {
    for (const d of dias) mem.ganhos.set(d.dia, d);
  },
  async ganhos(dias) {
    const desde = hoje(dias - 1);
    return [...mem.ganhos.values()].filter((g) => g.dia >= desde).sort((a, b) => a.dia.localeCompare(b.dia));
  },
  async registrar404(caminho, origem) {
    const e = mem.erros404.get(caminho) ?? { caminho, vezes: 0, origem, ultimoEm: "" };
    e.vezes++;
    e.origem = origem;
    e.ultimoEm = new Date().toISOString();
    mem.erros404.set(caminho, e);
  },
  async erros404(dias, limite) {
    const desde = new Date(Date.now() - dias * 864e5).toISOString();
    return [...mem.erros404.values()].filter((e) => e.ultimoEm >= desde).sort((a, b) => b.vezes - a.vezes).slice(0, limite);
  },

  async enviarImagem(caminho, arquivo, tipo) {
    mem.imagens.set(caminho, { dados: Buffer.from(await arquivo.arrayBuffer()), tipo });
    return `/api/imagem-demo/${caminho}`;
  },
};
