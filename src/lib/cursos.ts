import type { CursoParceiro } from "./tipos";

/** Sites de onde aceitamos imagem de curso (o site busca e guarda na CDN, para não depender da Tecpro no ar). */
export const HOSTS_IMAGEM_CURSO = /(^|\.)(eadaulas\.com|tecpromultiensino\.com\.br)$/i;

/** Endereço da imagem para usar na página: as externas passam pela rota própria com cache longo. */
export function imagemDoCurso(c: CursoParceiro): string | null {
  if (!c.imagem) return null;
  if (c.imagem.startsWith("/")) return c.imagem;
  try {
    const u = new URL(c.imagem);
    if (u.protocol === "https:" && HOSTS_IMAGEM_CURSO.test(u.hostname)) return `/imagem-curso/?u=${encodeURIComponent(u.href)}`;
  } catch {}
  return null;
}

/** Link com a marcação de origem, para a Tecpro saber que a pessoa veio do Tecnotube. */
export function linkComOrigem(url: string, onde: string): string {
  try {
    const u = new URL(url);
    if (!u.searchParams.has("utm_source")) {
      u.searchParams.set("utm_source", "otecnotube");
      u.searchParams.set("utm_medium", "parceria");
      u.searchParams.set("utm_campaign", onde);
    }
    return u.href;
  } catch {
    return url;
  }
}
