import "server-only";
import { cache } from "react";
import { banco, categorias, configuracoes } from "./dados";
import { normalizarCaminho } from "./permalink";
import type { Categoria, Post } from "./tipos";

export type Rota =
  | { tipo: "post"; post: Post }
  | { tipo: "inicio"; pagina: number }
  | { tipo: "categoria"; categoria: Categoria; pagina: number }
  | { tipo: "tag"; tag: string; pagina: number }
  | { tipo: "redirecionar"; destino: string };

const decodificar = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** Descobre o que mostrar para um endereço: matéria, editoria, tag, página da lista ou redirecionamento. */
export const resolverRota = cache(async (segmentosBrutos: string[]): Promise<Rota | null> => {
  const segmentos = segmentosBrutos.map(decodificar);
  const caminho = normalizarCaminho("/" + segmentos.join("/"));

  // 1) Matéria com esse endereço exato.
  const post = await banco.postPorCaminho(caminho);
  if (post) return { tipo: "post", post };

  // 2) Redirecionamento cadastrado (URL antiga -> nova).
  const r = await banco.obterRedirecionamento(caminho);
  if (r) return { tipo: "redirecionar", destino: r.destino };

  // 3) Paginação no estilo WordPress: .../page/2/
  let pagina = 1;
  let partes = segmentos;
  const n = partes.length;
  if (n >= 2 && partes[n - 2] === "page" && /^\d+$/.test(partes[n - 1])) {
    pagina = Math.max(1, parseInt(partes[n - 1], 10));
    partes = partes.slice(0, -2);
  }
  if (!partes.length) return pagina > 1 ? { tipo: "inicio", pagina } : { tipo: "redirecionar", destino: "/" };

  const config = await configuracoes();
  if (partes[0] === config.baseCategoria && partes.length >= 2) {
    // Subcategorias do WordPress (/category/pai/filha/): vale a última.
    const slug = partes[partes.length - 1];
    const categoria = (await categorias()).find((c) => c.slug === slug);
    if (categoria) return { tipo: "categoria", categoria, pagina };
  }
  if (partes[0] === config.baseTag && partes.length === 2) return { tipo: "tag", tag: partes[1], pagina };

  // 4) Endereços que o WordPress criava a partir da matéria: /materia/amp/, /materia/feed/, /materia/2/
  const ultimo = partes[partes.length - 1];
  if (partes.length > 1 && (ultimo === "amp" || ultimo === "feed" || ultimo === "embed" || /^\d+$/.test(ultimo))) {
    const base = await banco.postPorCaminho(normalizarCaminho("/" + partes.slice(0, -1).join("/")));
    if (base) return { tipo: "redirecionar", destino: base.caminho };
  }
  return null;
});
