import { banco, categorias } from "@/lib/dados";
import { textoPuro } from "@/lib/formatar";
import { REDACAO, SITE, urlAbsoluta } from "@/lib/site";

export const revalidate = 600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const tipoImagem = (u: string) => {
  const ext = u.split("?")[0].split(".").pop()?.toLowerCase();
  return ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : ext === "avif" ? "image/avif" : "image/jpeg";
};

/** Feed RSS no mesmo endereço do WordPress (/feed/), para leitores de notícias e o Google News. */
export async function GET() {
  const [{ posts }, cats] = await Promise.all([banco.listarPublicados({ limite: 30 }), categorias()]);
  const nome = new Map(cats.map((c) => [c.id, c.nome]));
  const itens = posts
    .map(
      (p) => `<item>
<title>${esc(p.titulo)}</title>
<link>${esc(urlAbsoluta(p.caminho))}</link>
<guid isPermaLink="true">${esc(urlAbsoluta(p.caminho))}</guid>
<pubDate>${new Date(p.publicadoEm ?? p.atualizadoEm).toUTCString()}</pubDate>
${p.categoriaId && nome.get(p.categoriaId) ? `<category>${esc(nome.get(p.categoriaId)!)}</category>` : ""}
<dc:creator>${esc(p.autor || REDACAO)}</dc:creator>
<description>${esc(p.resumo || textoPuro(p.seoDescricao ?? ""))}</description>
${p.capaUrl ? `<media:content url="${esc(urlAbsoluta(p.capaUrl))}" medium="image" type="${tipoImagem(p.capaUrl)}"/>\n<enclosure url="${esc(urlAbsoluta(p.capaUrl))}" type="${tipoImagem(p.capaUrl)}" length="0"/>` : ""}
</item>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${esc(SITE.nome)}</title>
<link>${SITE.url}/</link>
<atom:link href="${SITE.url}/feed/" rel="self" type="application/rss+xml"/>
<description>${esc(SITE.descricao)}</description>
<language>pt-BR</language>
<lastBuildDate>${new Date(posts[0]?.publicadoEm ?? Date.now()).toUTCString()}</lastBuildDate>
<image><url>${SITE.url}${SITE.iconePng}</url><title>${esc(SITE.nome)}</title><link>${SITE.url}/</link></image>
${itens}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
