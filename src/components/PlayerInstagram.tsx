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

export function PlayerInstagram({ v }: { v: VideoInstagram }) {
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
    <div className="insta" ref={caixa}>
      <iframe
        src={`https://www.instagram.com/${v.tipo}/${v.codigo}/embed/`}
        title="Vídeo do Instagram"
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
        scrolling="no"
        style={{
          width: BASE,
          height: CABECALHO + ALTURA_MIDIA + 300,
          transform: `scale(${escala}) translate(${x}px, ${y}px)`,
          visibility: escala ? "visible" : "hidden",
        }}
      />
    </div>
  );
}
