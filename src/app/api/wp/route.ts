import { banco } from "@/lib/dados";

/** Links antigos do WordPress no formato /?p=123 ou /?page_id=123 levam para a matéria certa (301). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = Number(u.searchParams.get("p") ?? u.searchParams.get("page_id"));
  const post = Number.isInteger(id) && id > 0 ? await banco.postPorWpId(id) : null;
  return Response.redirect(new URL(post?.status === "publicado" ? post.caminho : "/", u.origin), 301);
}
