/**
 * Entrega as imagens guardadas no Supabase pelo próprio site, com cache longo na CDN da Vercel.
 * Assim cada imagem sai do Supabase uma vez só, e não a cada visita (o plano grátis tem limite de tráfego).
 */
const LIMITE = 4 * 1024 * 1024; // funções da Vercel não devolvem respostas acima de ~4,5 MB

function origem(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
}

/** Larguras que o site pede (?w=) para mandar ao celular uma imagem do tamanho da tela, e não a original. */
export const LARGURAS = [240, 400, 640, 828, 1080, 1200] as const;
const REDIMENSIONAVEL = /^image\/(jpeg|png|webp|avif)$/;

export async function entregarImagem(caminho: string[], pedido?: Request): Promise<Response> {
  const w = Number(pedido ? new URL(pedido.url).searchParams.get("w") : 0);
  const largura = (LARGURAS as readonly number[]).includes(w) ? w : 0;
  const partes = caminho.map((p) => decodeURIComponent(p));
  if (!origem() || partes.some((p) => !p || p === "." || p === ".." || p.includes("/"))) {
    return new Response("Não encontrada", { status: 404 });
  }
  const url = `${origem()}/storage/v1/object/public/imagens/${partes.map(encodeURIComponent).join("/")}`;
  let r: Response;
  try {
    // Guarda a original no cache de dados da Vercel (compartilhado entre regiões): assim cada imagem sai do
    // Supabase uma vez só, mesmo quando a CDN de uma região ainda não tem aquela largura (?w=).
    // Arquivos acima de ~2 MB não entram nesse cache e continuam vindo do Supabase.
    r = await fetch(url, { next: { revalidate: 31536000, tags: ["imagens"] } });
  } catch {
    return new Response("Imagem indisponível", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  if (!r.ok) {
    return new Response("Não encontrada", { status: r.status === 404 || r.status === 400 ? 404 : 502, headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
  }
  const tamanho = Number(r.headers.get("content-length") ?? 0);
  const tipoOriginal = r.headers.get("content-type") ?? "";
  if (largura && REDIMENSIONAVEL.test(tipoOriginal) && tamanho < 30 * 1024 * 1024) {
    try {
      const sharp = (await import("sharp")).default;
      const menor = await sharp(Buffer.from(await r.arrayBuffer()), { failOn: "none" })
        .rotate()
        .resize({ width: largura, withoutEnlargement: true })
        .webp({ quality: 72 })
        .toBuffer();
      return new Response(new Uint8Array(menor), {
        headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
      });
    } catch {
      // Se não der para reduzir, manda o endereço original.
      return Response.redirect(new URL(pedido!.url).pathname, 302);
    }
  }
  if (tamanho > LIMITE) {
    await r.body?.cancel();
    return Response.redirect(url, 302);
  }
  const tipo = r.headers.get("content-type") ?? "application/octet-stream";
  if (!tipo.startsWith("image/")) return new Response("Não encontrada", { status: 404 });
  return new Response(await r.arrayBuffer(), {
    headers: {
      "Content-Type": tipo,
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
