import { XMLParser } from "fast-xml-parser";

/**
 * Leitor do arquivo de exportação do WordPress (WXR: Ferramentas > Exportar > Todo o conteúdo).
 * Não depende do site antigo estar no ar.
 */

export interface CategoriaWp {
  wpId: number;
  slug: string;
  nome: string;
  descricao: string | null;
  paiSlug: string | null;
}

export interface PostWp {
  wpId: number;
  tipo: "post" | "pagina";
  titulo: string;
  slug: string;
  /** Caminho exato do link antigo (ex.: /2024/05/meu-post/). null para rascunhos sem link bonito. */
  caminho: string | null;
  linkOriginal: string;
  conteudo: string;
  resumo: string | null;
  autor: string | null;
  status: "publicado" | "rascunho";
  publicadoEm: string | null;
  atualizadoEm: string | null;
  categorias: string[]; // slugs
  tags: string[]; // nomes
  capaUrl: string | null;
  capaAlt: string | null;
  seoTitulo: string | null;
  seoDescricao: string | null;
  categoriaPrincipalWpId: number | null;
  visualizacoes: number | null;
}

export interface ExportacaoWp {
  site: string;
  categorias: CategoriaWp[];
  posts: PostWp[];
  ignorados: { titulo: string; motivo: string }[];
}

const lista = <T>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texto = (v: unknown): string => {
  if (v == null) return "";
  if (typeof v === "object" && v && "#text" in v) return String((v as { "#text": unknown })["#text"] ?? "");
  return String(v);
};

/** Títulos do WordPress vêm com códigos HTML (&amp;, &#8211;…): vira texto normal. */
export function decodificarEntidades(t: string): string {
  // Algumas exportações vêm codificadas duas vezes (&amp;amp;): repete até estabilizar.
  for (let i = 0; i < 3; i++) {
    const d = decodificarUmaVez(t);
    if (d === t) break;
    t = d;
  }
  return t;
}

function decodificarUmaVez(t: string): string {
  const nomes: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c: string) => {
    if (c[0] === "#") {
      const n = c[1] === "x" || c[1] === "X" ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return nomes[c.toLowerCase()] ?? m;
  });
}

function dataGmt(gmt: string, local?: string): string | null {
  const g = gmt?.trim();
  if (g && g !== "0000-00-00 00:00:00") return new Date(g.replace(" ", "T") + "Z").toISOString();
  const l = local?.trim();
  if (l && l !== "0000-00-00 00:00:00") return new Date(l.replace(" ", "T") + "-03:00").toISOString();
  return null;
}

function caminhoDoLink(link: string): string | null {
  try {
    const u = new URL(link);
    if (u.searchParams.has("p") || u.searchParams.has("page_id")) return null;
    let c = decodeURI(u.pathname);
    if (!c.endsWith("/") && !c.split("/").pop()!.includes(".")) c += "/";
    return c;
  } catch {
    return null;
  }
}

/** Troca as variáveis do Yoast/Rank Math (%%title%%, %title%, %%sep%%…) pelo texto real. */
function variaveisSeo(t: string, titulo: string, nomeSite: string): string | null {
  if (!t.trim()) return null;
  const r = decodificarEntidades(t)
    .replace(/%%?title%%?/g, titulo)
    .replace(/%%?sitename%%?/g, nomeSite)
    .replace(/%%?sitedesc%%?/g, "")
    .replace(/%%?sep%%?/g, "-")
    .replace(/%%?page%%?/g, "")
    .replace(/%%?[a-z_]+%%?/g, "")
    .replace(/\s+-\s+-\s+/g, " - ")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s*-\s*|\s*-\s*$/g, "")
    .trim();
  return r || null;
}

/** Converte o texto do WordPress em HTML limpo: parágrafos (wpautop), legendas e vídeos. */
export function converterConteudo(bruto: string): string {
  let h = bruto.replace(/\r\n/g, "\n");
  h = h.replace(/<!--\s*\/?wp:[\s\S]*?-->/g, ""); // comentários do editor de blocos
  h = h.replace(/<!--more-->|<!--nextpage-->/g, "");

  // [caption]<img ...> Legenda[/caption]
  h = h.replace(/\[caption[^\]]*\]([\s\S]*?)\[\/caption\]/g, (_, dentro: string) => {
    const m = dentro.match(/^\s*((?:<a[^>]*>)?\s*<img[^>]*>\s*(?:<\/a>)?)([\s\S]*)$/);
    return m ? `<figure>${m[1].trim()}<figcaption>${m[2].trim()}</figcaption></figure>` : dentro;
  });
  // [embed]url[/embed] e links do YouTube sozinhos numa linha
  h = h.replace(/\[embed[^\]]*\]([\s\S]*?)\[\/embed\]/g, (_, u: string) => `\n${u.trim()}\n`);
  h = h.replace(/^\s*(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})\S*)\s*$/gm, (_, _u, id: string) => youtube(id));
  h = h.replace(/\[youtube[^\]]*\]\s*(?:https?:\/\/\S*?(?:v=|youtu\.be\/))?([\w-]{11})\S*\s*\[\/youtube\]/g, (_, id: string) => youtube(id));
  // Bloco de vídeo do editor novo: <figure class="wp-block-embed ..."><div ...>URL</div></figure>
  h = h.replace(/<figure[^>]*wp-block-embed[^>]*>[\s\S]*?(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})[^\s<]*)[\s\S]*?<\/figure>/g, (_, _u, id: string) => youtube(id));
  // Anúncios colados à mão no texto: o site novo coloca os anúncios sozinho (Configurações > Anúncios).
  h = h.replace(/(?:<!--[^>]*?-->\s*)?<script[^>]*adsbygoogle[^>]*>\s*<\/script>/gi, "");
  h = h.replace(/(?:<!--[^>]*?-->\s*)?<ins[^>]*adsbygoogle[\s\S]*?<\/ins>/gi, "");
  h = h.replace(/<script[^>]*>\s*\(adsbygoogle\s*=[\s\S]*?<\/script>/gi, "");
  // Outros shortcodes ([gallery], [ad], etc.) não existem fora do WordPress: some só a marcação.
  h = h.replace(/\[\/?(?:gallery|ad|ads|adsense|wpforms|contact-form-7|toc|button|su_[a-z_]+|et_pb_[a-z_]+|vc_[a-z_]+)[^\]]*\]/g, "");

  if (!/<p[\s>]/i.test(h)) h = wpautop(h);
  return h.trim();
}

const youtube = (id: string) =>
  `\n<div class="video"><iframe src="https://www.youtube.com/embed/${id}" title="Vídeo do YouTube" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>\n`;

/** Versão simplificada do wpautop do WordPress: linhas em branco viram parágrafos. */
function wpautop(t: string): string {
  const blocos = "table|thead|tfoot|caption|col|colgroup|tbody|tr|td|th|div|dl|dd|dt|ul|ol|li|pre|form|map|area|blockquote|address|math|style|p|h[1-6]|hr|fieldset|legend|section|article|aside|hgroup|header|footer|nav|figure|figcaption|details|menu|summary|iframe";
  t = t.replace(new RegExp(`(<(?:${blocos})[\\s/>])`, "gi"), "\n\n$1");
  t = t.replace(new RegExp(`(</(?:${blocos})>)`, "gi"), "$1\n\n");
  return t
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => (new RegExp(`^</?(?:${blocos})[\\s/>]`, "i").test(b) ? b : `<p>${b.replace(/\n/g, "<br>\n")}</p>`))
    .join("\n");
}

export function lerWxr(xml: string, nomeSite = "O Tecnotube"): ExportacaoWp {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@",
    cdataPropName: false,
    processEntities: true,
    htmlEntities: true,
    trimValues: false,
    parseTagValue: false,
    isArray: (nome) => ["item", "category", "wp:postmeta", "wp:category", "wp:tag", "wp:author"].includes(nome),
  });
  const doc = parser.parse(xml);
  const canal = doc?.rss?.channel;
  if (!canal) throw new Error("Esse arquivo não parece uma exportação do WordPress (WXR).");

  const site = texto(canal["wp:base_blog_url"] || canal.link).trim();
  const categorias: CategoriaWp[] = lista(canal["wp:category"]).map((c: Record<string, unknown>) => ({
    wpId: Number(texto(c["wp:term_id"])),
    slug: decodeURIComponent(texto(c["wp:category_nicename"]).trim()),
    nome: decodificarEntidades(texto(c["wp:cat_name"]).trim()),
    descricao: texto(c["wp:category_description"]).trim() || null,
    paiSlug: texto(c["wp:category_parent"]).trim() || null,
  }));

  // Nome de exibição dos autores; logins genéricos ("admin") viram "Redação" no site novo.
  const autores = new Map<string, string>();
  for (const a of lista(canal["wp:author"]) as Record<string, unknown>[]) {
    const nome = decodificarEntidades(texto(a["wp:author_display_name"]).trim());
    autores.set(texto(a["wp:author_login"]).trim(), nome);
  }
  const nomeAutor = (login: string): string | null => {
    const n = (autores.get(login) || login).trim();
    return !n || /^(admin|administrador|administrator|root)$/i.test(n) ? null : n;
  };

  const itens = lista(canal.item) as Record<string, unknown>[];
  const meta = (it: Record<string, unknown>) =>
    new Map(lista(it["wp:postmeta"] as Record<string, unknown>[]).map((m) => [texto(m["wp:meta_key"]), texto(m["wp:meta_value"])]));

  // Imagens destacadas: anexos por id
  const anexos = new Map<number, { url: string; alt: string | null }>();
  for (const it of itens) {
    if (texto(it["wp:post_type"]) !== "attachment") continue;
    const m = meta(it);
    anexos.set(Number(texto(it["wp:post_id"])), { url: texto(it["wp:attachment_url"]).trim(), alt: m.get("_wp_attachment_image_alt")?.trim() || null });
  }

  const posts: PostWp[] = [];
  const ignorados: ExportacaoWp["ignorados"] = [];
  for (const it of itens) {
    const tipoWp = texto(it["wp:post_type"]);
    const titulo = decodificarEntidades(texto(it.title).trim()) || "(sem título)";
    if (tipoWp === "attachment" || tipoWp === "nav_menu_item" || tipoWp.startsWith("wp_") || tipoWp === "custom_css" || tipoWp === "oembed_cache") continue;
    if (tipoWp !== "post" && tipoWp !== "page") {
      ignorados.push({ titulo, motivo: `tipo "${tipoWp}" não é matéria nem página` });
      continue;
    }
    const st = texto(it["wp:status"]);
    if (st === "trash" || st === "auto-draft" || st === "inherit") continue;
    const m = meta(it);
    const cats = lista(it.category as unknown[]).map((c) => c as Record<string, string>);
    const thumbId = Number(m.get("_thumbnail_id") || 0);
    const capa = thumbId ? anexos.get(thumbId) : undefined;
    const link = texto(it.link).trim();
    const publicado = st === "publish";
    // Contadores de visualização de plugins comuns (o primeiro que existir).
    const views = Math.max(
      0,
      ...["_mzb_post_view_count", "total_number_of_views", "post_views_count", "views", "_post_views"].map((k) => Number(m.get(k) || 0) || 0),
    );
    posts.push({
      wpId: Number(texto(it["wp:post_id"])),
      tipo: tipoWp === "page" ? "pagina" : "post",
      titulo,
      slug: decodeURIComponent(texto(it["wp:post_name"]).trim()),
      caminho: publicado ? caminhoDoLink(link) : null,
      linkOriginal: link,
      conteudo: converterConteudo(texto(it["content:encoded"])),
      resumo: decodificarEntidades(texto(it["excerpt:encoded"]).replace(/<[^>]+>/g, "").trim()) || null,
      autor: nomeAutor(texto(it["dc:creator"])),
      status: publicado ? "publicado" : "rascunho",
      publicadoEm: dataGmt(texto(it["wp:post_date_gmt"]), texto(it["wp:post_date"])),
      atualizadoEm: dataGmt(texto(it["wp:post_modified_gmt"]), texto(it["wp:post_modified"])),
      categorias: cats.filter((c) => c["@domain"] === "category").map((c) => decodeURIComponent(String(c["@nicename"] ?? ""))),
      tags: cats.filter((c) => c["@domain"] === "post_tag").map((c) => decodificarEntidades(texto(c).trim())),
      capaUrl: capa?.url || null,
      capaAlt: capa?.alt || null,
      seoTitulo: variaveisSeo(m.get("_yoast_wpseo_title") || m.get("rank_math_title") || m.get("_aioseo_title") || "", titulo, nomeSite),
      seoDescricao: variaveisSeo(m.get("_yoast_wpseo_metadesc") || m.get("rank_math_description") || m.get("_aioseo_description") || "", titulo, nomeSite),
      categoriaPrincipalWpId: Number(m.get("_yoast_wpseo_primary_category") || m.get("rank_math_primary_category") || 0) || null,
      visualizacoes: Number.isFinite(views) && views > 0 ? views : null,
    });
  }
  return { site, categorias, posts, ignorados };
}
