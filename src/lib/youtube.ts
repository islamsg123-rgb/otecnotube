import "server-only";

export interface Video {
  id: string;
  titulo: string;
  publicadoEm: string;
  url: string;
  thumb: string;
  /** Vídeo em pé (Shorts). */
  short: boolean;
  /** Descrição do vídeo no YouTube (vira a legenda na tela cheia). */
  descricao: string;
}

/** Canal do O Tecnotube no YouTube (usado se o painel estiver vazio). */
export const CANAL_PADRAO = "UCY_xadtZDqFtUfd5LGsJLvw";
/** A aba Vídeos começou com o vídeo publicado em 03/12/2026; os anteriores ficam de fora. */
export const DESDE_PADRAO = "2026-12-03";
/** Quantos vídeos a aba mostra (os mais recentes). */
export const MAX_VIDEOS = 10;

const entidades = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Início do dia escolhido no horário de Brasília (aceita "AAAA-MM-DD"). */
function inicioDoDia(desde: string): number {
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(desde) ? desde : DESDE_PADRAO;
  return Date.parse(`${dia}T00:00:00-03:00`);
}

/**
 * Últimos vídeos do canal, pelo feed público do YouTube (não precisa de chave).
 * Só entram os publicados a partir de `desde`, no máximo os 10 mais recentes:
 * chega um novo, sai o mais antigo. O feed é lido de novo a cada 15 minutos, no máximo.
 */
export async function videosDoCanal(canalId?: string, desde?: string): Promise<Video[]> {
  const canal = (canalId || CANAL_PADRAO).trim();
  const corte = inicioDoDia(desde || DESDE_PADRAO);
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(canal)}`, { next: { revalidate: 900 } });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .map(([, e]) => {
        const id = e.match(/<yt:videoId>([^<]+)/)?.[1] ?? "";
        const link = e.match(/<link rel="alternate" href="([^"]+)/)?.[1] ?? "";
        return {
          id,
          titulo: entidades(e.match(/<title>([^<]*)/)?.[1] ?? ""),
          publicadoEm: e.match(/<published>([^<]+)/)?.[1] ?? "",
          url: `https://www.youtube.com/watch?v=${id}`,
          thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          short: link.includes("/shorts/"),
          descricao: entidades(e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? "").trim(),
        };
      })
      .filter((v) => /^[\w-]{11}$/.test(v.id) && Date.parse(v.publicadoEm) >= corte)
      .sort((a, b) => Date.parse(b.publicadoEm) - Date.parse(a.publicadoEm))
      .slice(0, MAX_VIDEOS);
  } catch {
    return [];
  }
}
