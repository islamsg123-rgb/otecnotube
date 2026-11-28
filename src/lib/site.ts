export const SITE = {
  nome: "O Tecnotube",
  descricao: "Notícias de tecnologia, celulares, games, inteligência artificial, reviews e tutoriais.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  logo: "/logo.svg",
};

export const urlAbsoluta = (caminho: string) => (/^https?:\/\//.test(caminho) ? caminho : SITE.url + caminho);
