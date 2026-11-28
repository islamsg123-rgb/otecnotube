/** Links de Reels/posts do Instagram colados no painel. Não precisa de chave nem de conta ligada. */
export interface VideoInstagram {
  tipo: "reel" | "p" | "tv";
  codigo: string;
  url: string;
}

const RE = /instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]{5,40})/i;

/** Aceita qualquer link de Reel, post ou IGTV e devolve no formato padrão (ou null se não for do Instagram). */
export function lerLinkInstagram(link: string): VideoInstagram | null {
  const m = link.trim().match(RE);
  if (!m) return null;
  const tipo = (m[1].toLowerCase().startsWith("reel") ? "reel" : m[1].toLowerCase()) as VideoInstagram["tipo"];
  return { tipo, codigo: m[2], url: `https://www.instagram.com/${tipo}/${m[2]}/` };
}

/** Lista limpa, sem repetidos, na ordem em que foi colada (no máximo 30). */
export function limparLinksInstagram(texto: string): string[] {
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const linha of texto.split(/[\s,]+/)) {
    const v = lerLinkInstagram(linha);
    if (v && !vistos.has(v.codigo)) {
      vistos.add(v.codigo);
      saida.push(v.url);
    }
  }
  return saida.slice(0, 30);
}
