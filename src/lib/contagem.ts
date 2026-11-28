import "server-only";

/** Robôs, ferramentas de teste e pré-visualizações que não são pessoas lendo o site. */
export const ROBOS = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|inspectiontool|mediapartners|adsbot|google-|facebookexternalhit|bytespider|petalbot|phantom|puppeteer|playwright|selenium/i;

/**
 * Decide se um pedido de contagem vem de uma visita de verdade.
 * Fica de fora: o endereço de teste da Vercel, robôs, pré-carregamentos do navegador
 * e quem está logado no painel (você e a equipe).
 */
export function contaComoVisita(req: Request): boolean {
  const h = req.headers;
  if (process.env.NODE_ENV === "production") {
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(":")[0].toLowerCase();
    if (!/(^|\.)otecnotube\.com$/.test(host)) return false;
  }
  if (ROBOS.test(h.get("user-agent") ?? "")) return false;
  const proposito = `${h.get("purpose") ?? ""} ${h.get("sec-purpose") ?? ""}`;
  if (/prefetch|prerender/i.test(proposito)) return false;
  // Sessão do painel (cookie de login do Supabase) = equipe, não conta.
  if (/(^|;\s*)sb-[^=]*-auth-token/.test(h.get("cookie") ?? "")) return false;
  return true;
}

export function limparCaminho(bruto: unknown): string | null {
  let caminho = String(bruto ?? "").split("?")[0].split("#")[0];
  if (!caminho.endsWith("/") && !/\.[a-z0-9]+$/i.test(caminho)) caminho += "/";
  if (!caminho.startsWith("/") || caminho.length > 300 || caminho.startsWith("/admin") || caminho.startsWith("/api")) return null;
  return caminho;
}

export function limparSessao(bruto: unknown): string | null {
  const s = String(bruto ?? "");
  return /^[a-z0-9]{8,40}$/i.test(s) ? s : null;
}
