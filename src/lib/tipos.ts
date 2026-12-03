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
  /** "data-ad-layout-key" do bloco In-feed (vem junto com o código do bloco no AdSense). */
  adsenseFeedLayoutKey: string;
  /** Texto extra do ads.txt (outras redes). A linha do AdSense é gerada sozinha. */
  adsTxtExtra: string;
  youtubeCanalId: string;
  /** A aba Vídeos só mostra vídeos do YouTube publicados a partir deste dia (AAAA-MM-DD). */
  youtubeDesde: string;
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
  /** Mostrar a seção "Cursos gratuitos" (parceria Tecpro) no Explorar. */
  mostrarCursos: boolean;
  /** Cursos da Tecpro mostrados no Explorar (escolhidos no painel; nada é puxado da Tecpro na hora). */
  cursos: CursoParceiro[];
  /** Para onde vai o botão "Ver mais cursos". */
  cursosLinkTodos: string;
}

/** Curso de parceiro mostrado no Explorar. Ao tocar, abre a página do curso no site do parceiro. */
export interface CursoParceiro {
  nome: string;
  url: string;
  /** Link da imagem (do site do parceiro ou enviada pelo painel). */
  imagem: string;
  /** Carga horária, ex.: "26h". */
  horas: string;
}

const IMG_TECPRO = "https://curso.eadaulas.com/tecpromultiensino/metodo/imagemcursos";
const CURSO_TECPRO = "https://www.tecpromultiensino.com.br/cursos";

/** Chave usada para achar a foto do redator pelo nome. */
export const chaveRedator = (nome: string) => nome.trim().toLowerCase();

export const POSICOES_ANUNCIO = ["topo_lista", "artigo_1", "artigo_2", "artigo_3", "multiplex", "feed", "lateral"] as const;
export type PosicaoAnuncio = (typeof POSICOES_ANUNCIO)[number];

export const CONFIG_PADRAO: Configuracoes = {
  permalink: process.env.PERMALINK_PADRAO || "/%year%/%monthnum%/%day%/%postname%/",
  baseCategoria: "category",
  baseTag: "tag",
  // Conta e blocos de anúncio que o site antigo (WordPress) já usava. Dá para trocar no painel.
  adsenseCliente: process.env.NEXT_PUBLIC_ADSENSE_CLIENTE || "ca-pub-1004947120322150",
  adsenseSlots: {
    topo_lista: "2741529898", // "Anuncio meio da pagina inicial"
    artigo_1: "3121768495", // In-article "Novo site - materia in-article 1" (depois do 2º parágrafo)
    artigo_2: "6224388648", // In-article "Novo site - materia in-article 2 (meio)"
    artigo_3: "6633958899", // In-article "Novo site - materia in-article 3 (fim)"
    multiplex: "4606561355", // Multiplex "Novo site - fim da materia multiplex"
    feed: "8182523486", // In-feed "Novo site - listas in-feed"
    lateral: "3783478393", // "anuncio lateral esquerda"
  },
  adsenseFeedLayoutKey: "-fb+5w+4e-db+86",
  adsTxtExtra: "",
  youtubeCanalId: "UCY_xadtZDqFtUfd5LGsJLvw",
  youtubeDesde: "2026-12-03",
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
  mostrarCursos: true,
  // Escolhidos em 29/11/2026: Excel, Windows 10 e Atendente de Farmácia (pedidos pelo Islam) + os mais procurados da Tecpro.
  cursos: [
    { nome: "Excel Básico e Avançado", url: `${CURSO_TECPRO}/excel-basico-e-avancado-42`, imagem: `${IMG_TECPRO}/42.jpg`, horas: "26h" },
    { nome: "Windows 10", url: `${CURSO_TECPRO}/windows-10-46`, imagem: `${IMG_TECPRO}/46.jpg`, horas: "22h" },
    { nome: "Atendente de Farmácia", url: `${CURSO_TECPRO}/atendente-de-farmacia-26`, imagem: `${IMG_TECPRO}/26.jpg`, horas: "20h" },
    { nome: "Administração", url: `${CURSO_TECPRO}/administracao-mercado-de-trabalho-16`, imagem: `${IMG_TECPRO}/16.jpg`, horas: "20h" },
    { nome: "Elaboração de Currículo", url: `${CURSO_TECPRO}/elaboracao-de-curriculo-24`, imagem: `${IMG_TECPRO}/24.jpg`, horas: "3h" },
    { nome: "Photoshop CC", url: `${CURSO_TECPRO}/photoshop-cc-25`, imagem: `${IMG_TECPRO}/25.jpg`, horas: "22h" },
  ],
  cursosLinkTodos: CURSO_TECPRO,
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

/** Cliques e uso (Tecpro, Apps, Vídeos): totais por dia. alvo "" = total do tipo no dia. */
export interface EventoDia {
  dia: string;
  tipo: string;
  alvo: string;
  cliques: number;
  pessoas: number;
}

export interface Estatisticas {
  total: { visitantes: number; visualizacoes: number };
  anterior: { visitantes: number; visualizacoes: number };
  /** Tempo ativo na página: soma dos segundos e quantas aberturas mandaram tempo. */
  tempo: { leituras: number; segundos: number };
  tempoAnterior: { leituras: number; segundos: number };
  porDia: { dia: string; visitantes: number; visualizacoes: number }[];
  paginas: { caminho: string; visualizacoes: number; visitantes: number; leituras: number; segundos: number }[];
  /** Páginas com mais tempo médio (só as com 5 leituras ou mais). */
  prendem: { caminho: string; leituras: number; segundos: number }[];
  origens: { origem: string; visitantes: number; visualizacoes: number }[];
  dispositivos: { dispositivo: string; visitantes: number; visualizacoes: number }[];
}
