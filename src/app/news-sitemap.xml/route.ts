import { banco } from "@/lib/dados";
import { SITE, urlAbsoluta } from "@/lib/site";

export const revalidate = 600;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sitemap do Google Notícias: só matérias dos últimos 2 dias. */
export async function GET() {
  const limite = Date.now() - 2 * 86400000;
  const posts = (await banco.paraSitemap()).filter((p) => p.tipo === "post" && p.publicadoEm && new Date(p.publicadoEm).getTime() > limite).slice(0, 1000);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${posts
  .map(
    (p) => `<url><loc>${esc(urlAbsoluta(p.caminho))}</loc><news:news><news:publication><news:name>${esc(SITE.nome)}</news:name><news:language>pt</news:language></news:publication><news:publication_date>${p.publicadoEm}</news:publication_date><news:title>${esc(p.titulo)}</news:title></news:news></url>`,
  )
  .join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
