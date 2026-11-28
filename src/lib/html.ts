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

/** Divide o texto depois do 2º parágrafo, para encaixar o anúncio no meio da matéria. */
export function dividirParaAnuncio(html: string): [string, string] {
  let pos = -1;
  const re = /<\/p>/gi;
  for (let i = 0; i < 2; i++) {
    const m = re.exec(html);
    if (!m) return [html, ""];
    pos = m.index + m[0].length;
  }
  const resto = html.slice(pos);
  // Só vale a pena se ainda houver texto depois.
  if (resto.replace(/<[^>]+>/g, "").trim().length < 200) return [html, ""];
  return [html.slice(0, pos), resto];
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
