import type { Categoria, Configuracoes, Erro404, Estatisticas, GanhoDia, OnlineAgora, Post, PostResumo, Redirecionamento, StatusPost, TipoPost, EventoDia } from "../tipos";

export interface FiltroLista {
  categoriaId?: number;
  tag?: string;
  destaque?: boolean;
  limite?: number;
  deslocamento?: number;
  excluirIds?: number[];
  /** Só matérias desse redator (nome exato). */
  autor?: string;
  /** Várias editorias de uma vez (usado nas matérias relacionadas). */
  tagsQualquer?: string[];
  /** Usa a ordem escolhida no painel (fixadas, novas, depois a ordem manual). Só nas páginas de editoria. */
  ordemManual?: boolean;
}

export interface FiltroAdmin {
  busca?: string;
  /** Sem status: todas menos a lixeira. */
  status?: StatusPost;
  categoriaId?: number;
  ordenar?: "data" | "leituras";
  limite?: number;
  deslocamento?: number;
}

export type NovoPost = Omit<Post, "id" | "atualizadoEm" | "visualizacoes" | "fixado" | "posicao"> & { id?: number; /** Só a importação usa: mantém a data de atualização do WordPress. */ atualizadoEm?: string | null };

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
  /** Apaga de vez (só a partir da lixeira). */
  excluirPost(id: number): Promise<void>;
  moverParaLixeira(ids: number[]): Promise<void>;
  restaurarDaLixeira(ids: number[]): Promise<void>;
  /** Muda editoria e/ou situação de várias matérias de uma vez. */
  atualizarEmLote(ids: number[], mudar: { categoriaId?: number | null; status?: "rascunho" | "publicado" }): Promise<void>;
  /** Salva a ordem das matérias de uma editoria (na ordem da lista) e quais ficam fixadas. */
  salvarOrdemCategoria(itens: { id: number; fixado: boolean }[]): Promise<void>;
  /** Marca exatamente estas matérias como destaque / em alta (as outras deixam de ser). */
  definirMarcadas(campo: "destaque" | "emAlta", ids: number[]): Promise<void>;
  titulosPorCaminhos(caminhos: string[]): Promise<Map<string, string>>;
  registrarVisualizacao(id: number): Promise<void>;
  /** Usado na importação: traz o total de visualizações que o post já tinha no WordPress. */
  definirVisualizacoes(id: number, total: number): Promise<void>;
  paraSitemap(): Promise<{ caminho: string; atualizadoEm: string; publicadoEm: string | null; titulo: string; tipo: TipoPost }[]>;

  listarCategorias(): Promise<(Categoria & { total: number })[]>;
  salvarCategoria(c: Omit<Categoria, "id"> & { id?: number }): Promise<Categoria>;
  excluirCategoria(id: number): Promise<void>;
  salvarOrdemCategorias(ids: number[]): Promise<void>;

  obterRedirecionamento(origem: string): Promise<Redirecionamento | null>;
  listarRedirecionamentos(): Promise<Redirecionamento[]>;
  salvarRedirecionamento(origem: string, destino: string): Promise<void>;
  excluirRedirecionamento(origem: string): Promise<void>;

  lerConfiguracoes(): Promise<Partial<Configuracoes>>;
  salvarConfiguracoes(c: Partial<Configuracoes>): Promise<void>;
  /** Nomes de redator usados nas matérias, com quantas matérias cada um tem. */
  listarRedatores(): Promise<{ nome: string; total: number }[]>;
  /** Troca o nome do redator em todas as matérias dele. */
  renomearRedator(de: string, para: string): Promise<void>;

  assinarNewsletter(email: string): Promise<void>;
  listarNewsletter(): Promise<{ email: string; criadoEm: string }[]>;

  registrarAcesso(caminho: string, origem: string, dispositivo: string, novo: boolean, novoNaPagina: boolean): Promise<void>;
  marcarOnline(sessao: string, caminho: string): Promise<void>;
  /** Soma segundos de leitura ativa na página; nova = primeira parte desta abertura. */
  registrarTempo(caminho: string, segundos: number, nova: boolean): Promise<void>;
  /** Conta um clique/uso. novo = 1ª vez hoje deste aparelho neste alvo; novoTipo = 1ª vez hoje no tipo. */
  registrarEvento(tipo: string, alvo: string, novo: boolean, novoTipo: boolean): Promise<void>;
  /** Totais por dia dos últimos N dias (contando hoje). */
  eventos(dias: number): Promise<EventoDia[]>;
  onlineAgora(): Promise<OnlineAgora>;
  estatisticas(dias: number): Promise<Estatisticas>;

  enviarImagem(caminho: string, arquivo: Blob, tipo: string): Promise<string>;

  /** Ligações com serviços de fora (ex.: "adsense"). Só o servidor lê. */
  lerIntegracao(chave: string): Promise<Record<string, unknown> | null>;
  salvarIntegracao(chave: string, valor: Record<string, unknown> | null): Promise<void>;
  salvarGanhos(dias: GanhoDia[]): Promise<void>;
  /** Ganhos dos últimos N dias (contando hoje), do mais antigo para o mais novo. */
  ganhos(dias: number): Promise<GanhoDia[]>;
  registrar404(caminho: string, origem: string): Promise<void>;
  erros404(dias: number, limite: number): Promise<Erro404[]>;
}
