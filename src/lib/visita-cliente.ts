/** Regras do lado do navegador para não contar quem não é leitor de verdade. */
const ROBOS = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|inspectiontool|mediapartners|google-|phantom|puppeteer|playwright|selenium/i;

export function naoContar(): boolean {
  if (typeof navigator === "undefined" || navigator.webdriver || ROBOS.test(navigator.userAgent)) return true;
  try {
    // Marcado quando alguém abre o painel neste aparelho: a equipe não entra nas estatísticas.
    if (localStorage.getItem("tt-equipe") === "1") return true;
  } catch {}
  return false;
}

/** Só conta quando a página aparece de verdade (o Chrome às vezes pré-carrega páginas que a pessoa nem abre). */
export function quandoVisivel(fn: () => void) {
  const d = document as Document & { prerendering?: boolean };
  if (d.prerendering) d.addEventListener("prerenderingchange", fn, { once: true });
  else fn();
}

export function enviar(url: string, dados: object) {
  const corpo = JSON.stringify(dados);
  if (!navigator.sendBeacon?.(url, corpo)) fetch(url, { method: "POST", body: corpo, keepalive: true }).catch(() => {});
}
