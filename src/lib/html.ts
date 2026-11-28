import sanitizeHtml from "sanitize-html";

/** Limpa o HTML das matérias: mantém formatação, imagens, tabelas e vídeos do YouTube/Vimeo; remove scripts. */
export function limparHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "figure", "figcaption", "iframe", "h1", "h2", "video", "source", "picture", "del", "ins", "mark", "sup", "sub"]),
    allowedAttributes: {
      "*": ["class", "id", "style"],
      a: ["href", "name", "target", "rel", "title"],
      img: ["src", "srcset", "sizes", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "title", "loading"],
      video: ["src", "controls", "poster", "width", "height"],
      source: ["src", "srcset", "type", "media"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
    },
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.vimeo.com", "www.instagram.com", "platform.twitter.com", "www.tiktok.com", "open.spotify.com"],
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/] } },
  });
}

const textoDe = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().length;

/** Distância mínima de texto (caracteres) entre dois anúncios dentro da matéria. */
const ESPACO_ENTRE_ANUNCIOS = 900;

/**
 * Divide o texto da matéria nos pontos onde entram os anúncios In-article, conforme o tamanho:
 * - 1º: depois do 2º parágrafo (se ainda houver texto depois);
 * - 3º: antes do fim, em textos a partir de ~2.500 caracteres;
 * - 2º: no meio, entre os dois, em textos a partir de ~4.500 caracteres.
 * Só corta depois de um parágrafo "solto" (fora de listas, tabelas, citações e caixas), nunca colado
 * na caixa "Leia também", e sempre com bastante texto entre um anúncio e outro.
 * Devolve os pedaços do texto e quais anúncios vão entre eles (anuncios[i] fica entre partes[i] e partes[i+1]).
 */
export function dividirParaAnuncios(html: string): { partes: string[]; anuncios: ("artigo_1" | "artigo_2" | "artigo_3")[] } {
  const re = /<(\/?)(div|blockquote|ul|ol|table|figure|aside|section|details|pre)\b[^>]*>|<\/p>/gi;
  let nivel = 0;
  const cortes: { pos: number; antes: number }[] = [];
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[2]) {
      nivel = Math.max(0, nivel + (m[1] ? -1 : 1));
      continue;
    }
    if (nivel > 0) continue;
    const pos = m.index + m[0].length;
    if (/^\s*<aside\b/i.test(html.slice(pos, pos + 40))) continue;
    cortes.push({ pos, antes: textoDe(html.slice(0, pos)) });
  }
  const total = textoDe(html);
  const escolhidos: { pos: number; antes: number; nome: "artigo_1" | "artigo_2" | "artigo_3" }[] = [];

  const c1 = cortes[1];
  if (!c1 || total - c1.antes < 200) return { partes: [html], anuncios: [] };
  escolhidos.push({ ...c1, nome: "artigo_1" });

  let c3: { pos: number; antes: number } | undefined;
  if (total >= 2500) {
    c3 = [...cortes].reverse().find((c) => total - c.antes >= 250 && c.antes - c1.antes >= ESPACO_ENTRE_ANUNCIOS);
  }
  if (c3 && total >= 4500) {
    const alvo = (c1.antes + c3.antes) / 2;
    const c2 = cortes
      .filter((c) => c.antes - c1.antes >= ESPACO_ENTRE_ANUNCIOS && c3!.antes - c.antes >= ESPACO_ENTRE_ANUNCIOS)
      .sort((a, b) => Math.abs(a.antes - alvo) - Math.abs(b.antes - alvo))[0];
    if (c2) escolhidos.push({ ...c2, nome: "artigo_2" });
  }
  if (c3) escolhidos.push({ ...c3, nome: "artigo_3" });

  escolhidos.sort((a, b) => a.pos - b.pos);
  const partes: string[] = [];
  let inicio = 0;
  for (const e of escolhidos) {
    partes.push(html.slice(inicio, e.pos));
    inicio = e.pos;
  }
  partes.push(html.slice(inicio));
  return { partes, anuncios: escolhidos.map((e) => e.nome) };
}

/** Carregamento preguiçoso nas imagens do texto (deixa a página mais rápida). */
export function imagensPreguicosas(html: string): string {
  return html.replace(/<img(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"').replace(/<iframe(?![^>]*\bloading=)/gi, '<iframe loading="lazy"');
}

/** Imagens do texto guardadas no site ganham versões menores (?w=), para o celular baixar menos. */
export function imagensResponsivas(html: string): string {
  return html.replace(/<img\b([^>]*?)\ssrc="(\/(?:wp-content\/uploads|midia)\/[^"?]+\.(?:jpe?g|png|webp|avif))"([^>]*)>/gi, (tudo, antes: string, src: string, depois: string) => {
    if (/\ssrcset=/i.test(antes + depois)) return tudo;
    const ws = [400, 640, 828, 1080, 1200];
    return `<img${antes} src="${src}" srcset="${ws.map((w) => `${src}?w=${w} ${w}w`).join(", ")}" sizes="(max-width: 820px) 100vw, 820px"${depois}>`;
  });
}
