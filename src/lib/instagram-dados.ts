import "server-only";
import type { VideoInstagram } from "./instagram";

/**
 * Dados públicos de um Reel (usuário, foto do perfil, legenda e capa), lidos da
 * página de incorporação do próprio Instagram. Não precisa de chave nem de login.
 * Se o Instagram não responder, tudo fica vazio e o site continua funcionando.
 */
export interface DadosInstagram {
  usuario?: string;
  foto?: string;
  legenda?: string;
  capa?: string;
  /** Por que não deu para ler (só para diagnóstico). */
  erro?: string;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function dadosInstagram(v: Pick<VideoInstagram, "tipo" | "codigo">): Promise<DadosInstagram> {
  try {
    const r = await fetch(`https://www.instagram.com/${v.tipo}/${v.codigo}/embed/captioned/`, {
      headers: { "user-agent": UA, "accept-language": "pt-BR,pt;q=0.9" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return { erro: `status ${r.status}` };
    const h = await r.text();
    const d = lerEmbed(h);
    if (!d.capa) {
      const amostra = (m: string) => {
        const i = h.indexOf(m);
        return i < 0 ? "-" : h.slice(Math.max(0, i - 60), i + 160).replace(/\s+/g, " ");
      };
      d.erro = `sem capa (${h.length} bytes) | Caption: ${amostra('class="Caption"')} | Media: ${amostra("EmbeddedMedia")} | display_url: ${amostra("display_url")} | username: ${amostra("username")} | title: ${amostra("<title")}`;
    }
    return d;
  } catch (e) {
    return { erro: String(e).slice(0, 120) };
  }
}

function decodificar(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

export function lerEmbed(h: string): DadosInstagram {
  const usuario = h.match(/class="UsernameText"[^>]*>([^<]+)</)?.[1]?.trim();
  const foto = h.match(/class="Avatar[^"]*"[^>]*>\s*<img[^>]*?src="([^"]+)"/)?.[1];
  const capa = h.match(/<img[^>]*class="EmbeddedMediaImage"[^>]*?src="([^"]+)"/)?.[1];
  let legenda: string | undefined;
  const c = h.match(/class="Caption">([\s\S]*?)(?:<div class="CaptionComments"|<\/div>)/)?.[1];
  if (c) {
    legenda = decodificar(
      c
        .replace(/<a class="CaptionUsername"[\s\S]*?<\/a>/, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, ""),
    )
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return {
    usuario: usuario ? decodificar(usuario) : undefined,
    foto: foto ? decodificar(foto) : undefined,
    capa: capa ? decodificar(capa) : undefined,
    legenda: legenda || undefined,
  };
}

/** Só imagens dos servidores do Instagram/Facebook passam pelo site. */
export function imagemDoInstagram(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname.endsWith(".cdninstagram.com") || u.hostname.endsWith(".fbcdn.net"));
  } catch {
    return false;
  }
}
