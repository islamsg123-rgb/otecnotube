"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { enviar, naoContar, quandoVisivel } from "@/lib/visita-cliente";
import { contarEvento } from "@/lib/evento-cliente";
import { TIPOS_EVENTO, type TipoEvento } from "@/lib/eventos";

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

function hojeSP() {
  return new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/** Primeira visita do dia neste aparelho = 1 visitante. */
function visitanteNovoHoje(): boolean {
  try {
    if (localStorage.getItem("tt-visita") === hojeSP()) return false;
    localStorage.setItem("tt-visita", hojeSP());
  } catch {}
  return true;
}

/** Primeira vez hoje que este aparelho abre esta página = 1 pessoa na página. */
function novoNaPagina(caminho: string): boolean {
  try {
    const salvo = JSON.parse(localStorage.getItem("tt-paginas") ?? "{}") as { dia?: string; lista?: string[] };
    const lista = salvo.dia === hojeSP() ? (salvo.lista ?? []) : [];
    if (lista.includes(caminho)) return false;
    localStorage.setItem("tt-paginas", JSON.stringify({ dia: hojeSP(), lista: [...lista, caminho].slice(-300) }));
  } catch {}
  return true;
}

/** Código aleatório do aparelho, só para o "Online agora" (não identifica a pessoa). */
function sessao(): string {
  try {
    let id = localStorage.getItem("tt-id");
    if (!id || !/^[a-z0-9]{8,40}$/i.test(id)) {
      id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem("tt-id", id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  }
}

export function Rastreador() {
  const caminho = usePathname();

  // Cliques em links marcados com data-evento (ex.: cursos da Tecpro, "Abrir no Instagram").
  useEffect(() => {
    const clique = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-evento]") as HTMLElement | null;
      const tipo = el?.dataset.evento as TipoEvento | undefined;
      if (el && tipo && (TIPOS_EVENTO as readonly string[]).includes(tipo)) contarEvento(tipo, el.dataset.alvo ?? "");
    };
    document.addEventListener("click", clique, true);
    return () => document.removeEventListener("click", clique, true);
  }, []);

  // Uma visualização por página aberta.
  useEffect(() => {
    if (!caminho || caminho.startsWith("/admin") || naoContar()) return;
    quandoVisivel(() =>
      enviar("/api/acesso/", {
        caminho,
        origem: origemDaVisita(),
        dispositivo: dispositivo(),
        novo: visitanteNovoHoje(),
        novoNaPagina: novoNaPagina(caminho),
        sessao: sessao(),
        erro404: Boolean(document.querySelector("[data-pagina-404]")),
      }),
    );
  }, [caminho]);

  // "Ainda estou aqui" a cada minuto enquanto a aba está aberta e à vista (para o Online agora).
  useEffect(() => {
    if (!caminho || caminho.startsWith("/admin") || naoContar()) return;
    const avisar = () => {
      if (document.visibilityState === "visible") enviar("/api/online/", { caminho, sessao: sessao() });
    };
    const t = setInterval(avisar, 60_000);
    document.addEventListener("visibilitychange", avisar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", avisar);
    };
  }, [caminho]);

  // Tempo ativo na página: só conta com a aba à vista e a pessoa mexendo (rolar, tocar, teclar)
  // nos últimos 2 minutos. Manda os segundos ao sair da página, trocar de aba ou fechar.
  useEffect(() => {
    if (!caminho || caminho.startsWith("/admin") || naoContar()) return;
    const PARADO = 120_000;
    const MAXIMO = 30 * 60_000;
    let ativoMs = 0;
    let enviadoMs = 0;
    let primeira = true;
    let foiVista = document.visibilityState === "visible";
    let ultimoTique = Date.now();
    let ultimaAcao = Date.now();
    const d = document as Document & { prerendering?: boolean };

    const somar = () => {
      const agora = Date.now();
      if (document.visibilityState === "visible" && !d.prerendering && agora - ultimaAcao < PARADO) {
        ativoMs = Math.min(MAXIMO, ativoMs + Math.min(agora - ultimoTique, 10_000));
      }
      ultimoTique = agora;
    };
    const mexeu = () => {
      somar();
      ultimaAcao = Date.now();
    };
    const mandar = () => {
      somar();
      if (d.prerendering || !foiVista) return; // aba aberta no fundo e nunca vista: não conta
      const segundos = Math.floor((ativoMs - enviadoMs) / 1000);
      if (segundos < 1 && !primeira) return;
      enviar("/api/tempo/", { caminho, segundos: Math.max(0, segundos), nova: primeira });
      enviadoMs += Math.max(0, segundos) * 1000;
      primeira = false;
    };
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "hidden") mandar();
      else {
        foiVista = true;
        ultimoTique = Date.now();
        ultimaAcao = Date.now();
      }
    };

    const t = setInterval(somar, 5_000);
    const eventos = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart", "wheel"] as const;
    for (const ev of eventos) window.addEventListener(ev, mexeu, { passive: true });
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    window.addEventListener("pagehide", mandar);
    return () => {
      clearInterval(t);
      for (const ev of eventos) window.removeEventListener(ev, mexeu);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("pagehide", mandar);
      mandar(); // trocou de página dentro do site
    };
  }, [caminho]);

  return null;
}
