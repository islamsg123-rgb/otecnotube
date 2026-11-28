import type { Banco, NovoPost } from "./banco";
import type { Categoria, Configuracoes, Post, PostResumo, Redirecionamento } from "../tipos";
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
const hoje = (deslocDias = 0) => new Date(Date.now() - deslocDias * 86400000).toISOString().slice(0, 10);
const sem = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const bancoMemoria: Banco = {
  async listarPublicados(f) {
    let l = publicados().filter((p) => p.tipo === "post");
    if (f.categoriaId) l = l.filter((p) => p.categoriaId === f.categoriaId);
    if (f.tag) l = l.filter((p) => p.tags.some((t) => sem(t) === sem(f.tag!)));
    if (f.destaque !== undefined) l = l.filter((p) => p.destaque === f.destaque);
    if (f.excluirIds?.length) l = l.filter((p) => !f.excluirIds!.includes(p.id));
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
    if (f.status) l = l.filter((p) => p.status === f.status);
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
    const novo: Post = { ...p, id, visualizacoes: antigo?.visualizacoes ?? 0, atualizadoEm: new Date().toISOString() };
    mem.posts.set(id, novo);
    return novo;
  },
  async excluirPost(id) {
    mem.posts.delete(id);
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
    return publicados().map((p) => ({ caminho: p.caminho, atualizadoEm: p.atualizadoEm, publicadoEm: p.publicadoEm, titulo: p.titulo }));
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
  async salvarConfiguracoes(c) {
    Object.assign(mem.config, c);
  },

  async assinarNewsletter(email) {
    if (!mem.newsletter.has(email)) mem.newsletter.set(email, new Date().toISOString());
  },
  async listarNewsletter() {
    return [...mem.newsletter].map(([email, criadoEm]) => ({ email, criadoEm }));
  },

  async enviarImagem(caminho, arquivo, tipo) {
    mem.imagens.set(caminho, { dados: Buffer.from(await arquivo.arrayBuffer()), tipo });
    return `/api/imagem-demo/${caminho}`;
  },
};
