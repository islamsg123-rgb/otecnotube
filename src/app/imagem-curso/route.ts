import { HOSTS_IMAGEM_CURSO } from "@/lib/cursos";

/** Imagem dos cursos parceiros: busca uma vez no site do parceiro, reduz e fica 1 ano na CDN da Vercel. */
export async function GET(req: Request) {
  const bruto = new URL(req.url).searchParams.get("u") ?? "";
  let alvo: URL;
  try {
    alvo = new URL(bruto);
  } catch {
    return new Response("Não encontrada", { status: 404 });
  }
  if (alvo.protocol !== "https:" || !HOSTS_IMAGEM_CURSO.test(alvo.hostname)) return new Response("Não encontrada", { status: 404 });
  const erro = (status: number) => new Response("Imagem indisponível", { status, headers: { "Cache-Control": "public, max-age=60, s-maxage=600" } });
  let r: Response;
  try {
    r = await fetch(alvo, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    return erro(502);
  }
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || !tipo.startsWith("image/")) return erro(r.status === 404 ? 404 : 502);
  const original = Buffer.from(await r.arrayBuffer());
  if (original.length > 10 * 1024 * 1024) return erro(502);
  try {
    const sharp = (await import("sharp")).default;
    const menor = await sharp(original, { failOn: "none" }).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
    return new Response(new Uint8Array(menor), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
  } catch {
    return new Response(new Uint8Array(original), { headers: { "Content-Type": tipo, "Cache-Control": "public, max-age=86400, s-maxage=31536000" } });
  }
}
