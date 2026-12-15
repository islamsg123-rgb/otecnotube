/**
 * Diz o que é cada endereço do site para a tabela de ganhos por página:
 * matéria, app, início, editoria etc. Endereços de um mesmo app (as etapas) viram uma linha só.
 */
export type TipoPagina = "Matéria" | "App" | "Início" | "Editoria" | "Tag" | "Lista" | "Página" | "Outra";

export interface PaginaClassificada {
  /** Chave da linha na tabela (as etapas de um app ficam juntas). */
  chave: string;
  tipo: TipoPagina;
  nome: string;
  /** Endereço para abrir a página. */
  link: string;
}

const APPS: { prefixo: string; nome: string }[] = [
  { prefixo: "/apps/curriculo/", nome: "Currículo com IA (3 etapas)" },
  { prefixo: "/apps/foto-3x4/", nome: "Foto 3x4 (3 etapas)" },
];

const FIXAS: Record<string, { tipo: TipoPagina; nome: string }> = {
  "/": { tipo: "Início", nome: "Página inicial" },
  "/apps/": { tipo: "App", nome: "Vitrine de apps" },
  "/em-alta/": { tipo: "Lista", nome: "Em alta" },
  "/explorar/": { tipo: "Lista", nome: "Explorar" },
  "/videos/": { tipo: "Lista", nome: "Vídeos" },
  "/salvos/": { tipo: "Lista", nome: "Salvos" },
  "/busca/": { tipo: "Lista", nome: "Busca" },
  "/sobre/": { tipo: "Página", nome: "Sobre" },
  "/guia/curriculo/": { tipo: "Matéria", nome: "Matéria do app: Currículo" },
  "/guia/foto-3x4/": { tipo: "Matéria", nome: "Matéria do app: Foto 3x4" },
};

export function classificarPagina(
  caminho: string,
  titulos: Map<string, string>,
  opcoes: { baseCategoria: string; baseTag: string; nomesCategorias: Map<string, string> },
): PaginaClassificada {
  const titulo = titulos.get(caminho);
  if (titulo) return { chave: caminho, tipo: "Matéria", nome: titulo, link: caminho };

  for (const a of APPS) if (caminho.startsWith(a.prefixo)) return { chave: a.prefixo, tipo: "App", nome: a.nome, link: a.prefixo };

  // Páginas 2, 3... de uma lista contam junto com a primeira.
  const base = caminho.replace(/page\/\d+\/$/, "");
  if (base !== caminho && base === "/") return { chave: "/", ...FIXAS["/"], link: "/" };
  const fixa = FIXAS[base];
  if (fixa) return { chave: base, ...fixa, link: base };

  const p = base.split("/").filter(Boolean);
  if (p[0] === opcoes.baseCategoria && p.length >= 2) {
    const slug = p[p.length - 1];
    return { chave: base, tipo: "Editoria", nome: opcoes.nomesCategorias.get(slug) ?? slug, link: base };
  }
  if (p[0] === opcoes.baseTag && p.length === 2) return { chave: base, tipo: "Tag", nome: `#${p[1]}`, link: base };
  if (p[0] === "autor" && p.length === 2) return { chave: base, tipo: "Página", nome: `Redator: ${p[1]}`, link: base };
  return { chave: caminho, tipo: "Outra", nome: caminho, link: caminho };
}
