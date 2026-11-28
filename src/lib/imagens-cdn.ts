/**
 * Entrega as imagens guardadas no Supabase pelo próprio site, com cache longo na CDN da Vercel.
 * Assim cada imagem sai do Supabase uma vez só, e não a cada visita (o plano grátis tem limite de tráfego).
 */
const LIMITE = 4 * 1024 * 1024; // funções da Vercel não devolvem respostas acima de ~4,5 MB

function origem(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
}

export async function entregarImagem(caminho: string[]): Promise<Response> {
  const partes = caminho.map((p) => decodeURIComponent(p));
  if (!origem() || partes.some((p) => !p || p === "." || p === ".." || p.includes("/"))) {
    return new Response("Não encontrada", { status: 404 });
  }
  const url = `${origem()}/storage/v1/object/public/imagens/${partes.map(encodeURIComponent).join("/")}`;
  let r: Response;
  try {
    r = await fetch(url, { cache: "no-store" });
  } catch {
    return new Response("Imagem indisponível", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  if (!r.ok) {
    return new Response("Não encontrada", { status: r.status === 404 || r.status === 400 ? 404 : 502, headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
  }
  const tamanho = Number(r.headers.get("content-length") ?? 0);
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
