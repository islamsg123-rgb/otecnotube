export const SITE = {
  nome: "O Tecnotube",
  descricao: "Notícias de tecnologia, celulares, games, inteligência artificial, reviews e tutoriais.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  logo: "/logo.svg",
  /** Ícone da marca em PNG (512 px), que o Google aceita como logo da organização e do editor. */
  iconePng: "/icone-512.png",
};

/** Nome para usar depois de "o"/"do": "Sobre o Tecnotube", "Redator do Tecnotube". */
export const NOME_CURTO = SITE.nome.replace(/^O\s+/, "");

export const urlAbsoluta = (caminho: string) => (/^https?:\/\//.test(caminho) ? caminho : SITE.url + caminho);

/** Nome usado quando a matéria não tem autor. */
export const REDACAO = `Redação ${SITE.nome}`;

/** Endereço da página de um redator: "Islam Sousa" -> /autor/islam-sousa/. A Redação vai para a página Sobre. */
export function urlAutor(nome: string | null | undefined) {
  if (!nome || nome.trim().toLowerCase() === REDACAO.toLowerCase()) return "/sobre/";
  return `/autor/${slugAutor(nome)}/`;
}

export const slugAutor = (nome: string) =>
  nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Id único da organização nos dados estruturados (o Google junta tudo por ele). */
export const ID_ORG = `${SITE.url}/#org`;
