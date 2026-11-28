"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const BUSCADORES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)yahoo\./, "Yahoo"],
  [/duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "Facebook"],
  [/(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(youtube\.com|youtu\.be)$/, "YouTube"],
  [/tiktok\.com$/, "TikTok"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X (Twitter)"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)(t\.me|telegram\.org)$/, "Telegram"],
  [/(^|\.)reddit\.com$/, "Reddit"],
  [/(chatgpt\.com|openai\.com)$/, "ChatGPT"],
];

function nomeDaOrigem(texto: string): string {
  const t = texto.toLowerCase().replace(/^www\./, "");
  for (const [re, nome] of BUSCADORES) if (re.test(t)) return nome;
  // utm_source sem domínio (ex.: "instagram", "whatsapp")
  for (const [, nome] of BUSCADORES) if (t.startsWith(nome.toLowerCase().split(" ")[0])) return nome;
  return t.slice(0, 60) || "Direto";
}

/** De onde a pessoa veio, guardado só durante a visita (sessão), para não contar a navegação interna como origem. */
function origemDaVisita(): string {
  try {
    const salva = sessionStorage.getItem("tt-origem");
    if (salva) return salva;
  } catch {}
  let origem = "Direto";
  const utm = new URLSearchParams(location.search).get("utm_source");
  if (utm) origem = nomeDaOrigem(utm);
  else if (document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host && host !== location.hostname) origem = nomeDaOrigem(host);
    } catch {}
  }
  try {
    sessionStorage.setItem("tt-origem", origem);
  } catch {}
  return origem;
}

function dispositivo(): string {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "celular";
  return "computador";
}

/** Primeira visita do dia neste aparelho = 1 visitante. */
function visitanteNovoHoje(): boolean {
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  try {
    if (localStorage.getItem("tt-visita") === hoje) return false;
    localStorage.setItem("tt-visita", hoje);
  } catch {}
  return true;
}

export function Rastreador() {
  const caminho = usePathname();
  useEffect(() => {
    if (!caminho || caminho.startsWith("/admin") || navigator.webdriver) return;
    if (/bot|crawl|spider|slurp|preview/i.test(navigator.userAgent)) return;
    const dados = JSON.stringify({ caminho, origem: origemDaVisita(), dispositivo: dispositivo(), novo: visitanteNovoHoje() });
    if (!navigator.sendBeacon?.("/api/acesso/", dados)) fetch("/api/acesso/", { method: "POST", body: dados, keepalive: true }).catch(() => {});
  }, [caminho]);
  return null;
}
