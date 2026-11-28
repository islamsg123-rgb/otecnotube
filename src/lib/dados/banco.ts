import type { Categoria, Configuracoes, Post, PostResumo, Redirecionamento } from "../tipos";

export interface FiltroLista {
  categoriaId?: number;
  tag?: string;
  destaque?: boolean;
  limite?: number;
  deslocamento?: number;
  excluirIds?: number[];
}

export interface FiltroAdmin {
  busca?: string;
  status?: "rascunho" | "publicado";
  limite?: number;
  deslocamento?: number;
}

export type NovoPost = Omit<Post, "id" | "atualizadoEm" | "visualizacoes"> & { id?: number };

/** O que o site precisa de um banco. Há duas versões: Supabase (real) e memória (demonstração). */
export interface Banco {
  listarPublicados(f: FiltroLista): Promise<{ posts: PostResumo[]; total: number }>;
  postPorCaminho(caminho: string): Promise<Post | null>;
  postPorId(id: number): Promise<Post | null>;
  postPorWpId(wpId: number): Promise<PostResumo | null>;
  postsPorIds(ids: number[]): Promise<PostResumo[]>;
  buscar(termo: string, limite: number): Promise<PostResumo[]>;
  maisLidos(dias: number, limite: number): Promise<PostResumo[]>;
  listarAdmin(f: FiltroAdmin): Promise<{ posts: PostResumo[]; total: number }>;
  caminhoEmUso(caminho: string, excetoId?: number): Promise<boolean>;
  salvarPost(p: NovoPost): Promise<Post>;
  excluirPost(id: number): Promise<void>;
  registrarVisualizacao(id: number): Promise<void>;
  /** Usado na importação: traz o total de visualizações que o post já tinha no WordPress. */
  definirVisualizacoes(id: number, total: number): Promise<void>;
  paraSitemap(): Promise<{ caminho: string; atualizadoEm: string; publicadoEm: string | null; titulo: string }[]>;

  listarCategorias(): Promise<(Categoria & { total: number })[]>;
  salvarCategoria(c: Omit<Categoria, "id"> & { id?: number }): Promise<Categoria>;
  excluirCategoria(id: number): Promise<void>;

  obterRedirecionamento(origem: string): Promise<Redirecionamento | null>;
  listarRedirecionamentos(): Promise<Redirecionamento[]>;
  salvarRedirecionamento(origem: string, destino: string): Promise<void>;
  excluirRedirecionamento(origem: string): Promise<void>;

  lerConfiguracoes(): Promise<Partial<Configuracoes>>;
  salvarConfiguracoes(c: Partial<Configuracoes>): Promise<void>;

  assinarNewsletter(email: string): Promise<void>;
  listarNewsletter(): Promise<{ email: string; criadoEm: string }[]>;

  enviarImagem(caminho: string, arquivo: Blob, tipo: string): Promise<string>;
}
