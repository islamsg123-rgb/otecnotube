import { dadosInstagram, imagemDoInstagram } from "@/lib/instagram-dados";

/*
 * Entrega a capa ou a foto de perfil de um Reel pelo próprio site.
 * O Instagram bloqueia essas imagens quando são abertas direto de outro site,
 * e os endereços delas expiram; aqui elas são buscadas na hora e ficam em cache.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ codigo: string; tipo: string }> }) {
  const { codigo, tipo } = await params;
  if (!/^[\w-]{5,40}$/.test(codigo) || (tipo !== "capa" && tipo !== "foto")) return new Response(null, { status: 404 });

  const dados = await dadosInstagram({ tipo: "p", codigo });
  const url = tipo === "capa" ? dados.capa : dados.foto;
  if (!url || !imagemDoInstagram(url)) return new Response(null, { status: 404, headers: { "x-motivo": encodeURIComponent(dados.erro ?? "sem imagem") } });

  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    const ct = r.headers.get("content-type") ?? "";
    if (!r.ok || !ct.startsWith("image/")) return new Response(null, { status: 404 });
    const corpo = await r.arrayBuffer();
    if (corpo.byteLength > 5 * 1024 * 1024) return new Response(null, { status: 404 });
    return new Response(corpo, {
      headers: { "content-type": ct, "cache-control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
