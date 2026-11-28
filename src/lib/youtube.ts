import "server-only";

export interface Video {
  id: string;
  titulo: string;
  publicadoEm: string;
  url: string;
  thumb: string;
}

/** Últimos vídeos do canal, pelo feed público do YouTube (não precisa de chave). Atualiza a cada hora. */
export async function videosDoCanal(canalId: string): Promise<Video[]> {
  if (!canalId) return [];
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(canalId)}`, { next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 15).map(([, e]) => {
      const id = e.match(/<yt:videoId>([^<]+)/)?.[1] ?? "";
      const titulo = (e.match(/<title>([^<]*)/)?.[1] ?? "")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      return {
        id,
        titulo,
        publicadoEm: e.match(/<published>([^<]+)/)?.[1] ?? "",
        url: `https://www.youtube.com/watch?v=${id}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    });
  } catch {
    return [];
  }
}
