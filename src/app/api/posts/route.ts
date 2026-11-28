import { banco, categorias } from "@/lib/dados";

/** Dados resumidos das matérias salvas pelo leitor (tela "Salvos"). */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 200);
  const [posts, cats] = await Promise.all([banco.postsPorIds(ids), categorias()]);
  const nome = new Map(cats.map((c) => [c.id, c.curto || c.nome]));
  return Response.json({
    posts: posts.map((p) => ({ id: p.id, titulo: p.titulo, caminho: p.caminho, capaUrl: p.capaUrl, categoria: p.categoriaId ? nome.get(p.categoriaId) ?? null : null })),
  });
}
