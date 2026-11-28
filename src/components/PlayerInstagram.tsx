"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoInstagram } from "@/lib/instagram";

/*
 * O Instagram não oferece um "player puro": o embed oficial sempre vem com
 * cabeçalho (perfil), barra de curtidas e "Ver mais no Instagram".
 * Aqui o embed é desenhado numa largura fixa e "recortado" para sobrar só o
 * vídeo em pé (9:16), como na aba Reels do Instagram.
 *
 * Medidas do embed na largura BASE: cabeçalho de 54px e área de mídia de 125% da largura,
 * com o vídeo 9:16 centralizado nela.
 */
const BASE = 540;
const CABECALHO = 54;
const ALTURA_MIDIA = BASE * 1.25;
const LARGURA_VIDEO = (ALTURA_MIDIA * 9) / 16;
const SOBRA = 4; // corta um pouquinho das bordas para não aparecer fio branco

function Recorte({ v, lazy = true }: { v: VideoInstagram; lazy?: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setEscala(el.clientWidth / (LARGURA_VIDEO - 2 * SOBRA));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const x = -((BASE - LARGURA_VIDEO) / 2 + SOBRA);
  const y = -(CABECALHO + SOBRA);

  return (
    <div className="insta-recorte" ref={caixa}>
      <iframe
        src={`https://www.instagram.com/${v.tipo}/${v.codigo}/embed/`}
        title="Vídeo do Instagram"
        loading={lazy ? "lazy" : "eager"}
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
        scrolling="no"
        style={{
          width: BASE,
          height: CABECALHO + ALTURA_MIDIA + 300,
          transform: `scale(${escala || 0.0001}) translate(${x}px, ${y}px)`,
        }}
      />
    </div>
  );
}

const IconeExpandir = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </svg>
);
const IconeFechar = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export function PlayerInstagram({ v }: { v: VideoInstagram }) {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  return (
    <div className="insta">
      {!aberto && <Recorte v={v} />}
      <button type="button" className="insta-expandir" aria-label="Ver o vídeo em tela grande" onClick={() => setAberto(true)}>
        <IconeExpandir />
      </button>
      {aberto && (
        <div className="insta-tela" role="dialog" aria-modal="true" aria-label="Vídeo do Instagram" onClick={() => setAberto(false)}>
          <div className="insta-grande" onClick={(e) => e.stopPropagation()}>
            <Recorte v={v} lazy={false} />
          </div>
          <button type="button" className="insta-fechar" aria-label="Fechar" onClick={() => setAberto(false)} autoFocus>
            <IconeFechar />
          </button>
        </div>
      )}
    </div>
  );
}
