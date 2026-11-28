/** "lixeira" = excluída pelo painel; pode ser restaurada. */
export type StatusPost = "rascunho" | "publicado" | "lixeira";
/** "post" = matéria (aparece nas listas); "pagina" = página fixa, como Sobre ou Política de Privacidade. */
export type TipoPost = "post" | "pagina";

export interface Categoria {
  id: number;
  slug: string;
  nome: string;
  /** Nome curto para os chips (ex.: "IA"). */
  curto: string | null;
  descricao: string | null;
  /** Cores do fundo usado quando o post não tem imagem de capa. */
  cor: string;
  cor2: string;
  icone: string;
  ordem: number;
  wpId: number | null;
}

export interface Post {
  id: number;
  wpId: number | null;
  tipo: TipoPost;
  titulo: string;
  slug: string;
  /** Endereço exato da matéria no site, ex.: "/2024/05/meu-post/". Nunca muda depois de publicado. */
  caminho: string;
  resumo: string | null;
  conteudo: string;
  capaUrl: string | null;
  capaAlt: string | null;
  categoriaId: number | null;
  tags: string[];
  autor: string | null;
  status: StatusPost;
  publicadoEm: string | null;
  atualizadoEm: string;
  destaque: boolean;
  emAlta: boolean;
  seoTitulo: string | null;
  seoDescricao: string | null;
  videoUrl: string | null;
  visualizacoes: number;
  /** Fica sempre no topo da editoria. */
  fixado: boolean;
  /** Posição escolhida no painel dentro da editoria (vazio = matéria nova, entra logo abaixo das fixadas). */
  posicao: number | null;
}

/** Versão leve usada em listas (sem o texto completo). */
export type PostResumo = Omit<Post, "conteudo">;

export interface Redirecionamento {
  origem: string;
  destino: string;
  criadoEm: string;
}

export interface Configuracoes {
  /** Estrutura de link permanente, no mesmo formato do WordPress (ex.: "/%postname%/"). */
  permalink: string;
  baseCategoria: string;
  baseTag: string;
  adsenseCliente: string;
  adsenseSlots: Partial<Record<PosicaoAnuncio, string>>;
  /** Texto extra do ads.txt (outras redes). A linha do AdSense é gerada sozinha. */
  adsTxtExtra: string;
  youtubeCanalId: string;
  /** Links de Reels/posts do Instagram que aparecem na aba Vídeos, na ordem colada. */
  instagramVideos: string[];
  /** Usuário do Instagram (sem @) mostrado em cima da legenda na tela cheia. */
  instagramUsuario: string;
  /** Foto de perfil mostrada na tela cheia (enviada pelo painel). */
  instagramFoto: string;
  /** Legenda de cada vídeo, pelo código do Reel. */
  instagramLegendas: Record<string, string>;
  /** Ordem dos destaques do topo da página inicial (ids das matérias). */
  ordemDestaques: number[];
  /** Ordem das matérias marcadas "em alta" (ids). */
  ordemEmAlta: number[];
  mostrarTicker: boolean;
  /** Foto de cada redator, pela chave do nome (minúsculo, sem espaços nas pontas). */
  fotosRedatores: Record<string, string>;
  /** Pequena apresentação de cada redator (página do autor), pela chave do nome. */
  biosRedatores: Record<string, string>;
  /** Texto da página Sobre (parágrafos separados por linha em branco). Vazio = texto padrão. */
  sobreTexto: string;
  /** Princípios editoriais (página Sobre). Vazio = texto padrão. */
  principiosTexto: string;
  /** E-mail de contato mostrado na página Sobre. */
  contatoEmail: string;
  /** Perfis oficiais do site (Instagram, YouTube…), um por linha. Ajuda o Google a reconhecer a marca. */
  redesSociais: string[];
  /** Tag do Google (Analytics), a mesma que o WordPress usava pelo Site Kit. Ex.: GT-XXXX ou G-XXXX. */
  googleTag: string;
}

/** Chave usada para achar a foto do redator pelo nome. */
export const chaveRedator = (nome: string) => nome.trim().toLowerCase();

export const POSICOES_ANUNCIO = ["topo_lista", "meio_artigo", "fim_artigo", "lateral"] as const;
export type PosicaoAnuncio = (typeof POSICOES_ANUNCIO)[number];

export const CONFIG_PADRAO: Configuracoes = {
  permalink: process.env.PERMALINK_PADRAO || "/%year%/%monthnum%/%day%/%postname%/",
  baseCategoria: "category",
  baseTag: "tag",
  // Conta e blocos de anúncio que o site antigo (WordPress) já usava. Dá para trocar no painel.
  adsenseCliente: process.env.NEXT_PUBLIC_ADSENSE_CLIENTE || "ca-pub-1004947120322150",
  adsenseSlots: {
    topo_lista: "2741529898", // "Anuncio meio da pagina inicial"
    meio_artigo: "1377165690", // "Novo site meio do post"
    lateral: "3783478393", // "anuncio lateral esquerda"
  },
  adsTxtExtra: "",
  youtubeCanalId: "",
  instagramVideos: [],
  instagramUsuario: "",
  instagramFoto: "",
  instagramLegendas: {},
  ordemDestaques: [],
  ordemEmAlta: [],
  mostrarTicker: true,
  fotosRedatores: {},
  biosRedatores: {},
  sobreTexto: "",
  principiosTexto: "",
  contatoEmail: "",
  redesSociais: [],
  // Tag do Google que o WordPress (Site Kit) usava; mantém o mesmo Google Analytics.
  googleTag: "GT-5R4ND6Q",
};

export interface GanhoDia {
  dia: string; // AAAA-MM-DD
  ganhos: number;
  visualizacoes: number;
  impressoes: number;
  cliques: number;
  moeda: string;
}

export interface Erro404 {
  caminho: string;
  vezes: number;
  origem: string | null;
  ultimoEm: string;
}

export interface OnlineAgora {
  total: number;
  paginas: { caminho: string; pessoas: number }[];
}

export interface Estatisticas {
  total: { visitantes: number; visualizacoes: number };
  anterior: { visitantes: number; visualizacoes: number };
  porDia: { dia: string; visitantes: number; visualizacoes: number }[];
  paginas: { caminho: string; visualizacoes: number; visitantes: number }[];
  origens: { origem: string; visitantes: number; visualizacoes: number }[];
  dispositivos: { dispositivo: string; visitantes: number; visualizacoes: number }[];
}
