"use client";
import { contarEvento } from "@/lib/evento-cliente";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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

export interface ItemReel {
  v: VideoInstagram;
  legenda?: string;
}

export interface PerfilInstagram {
  usuario?: string;
  foto?: string;
}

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

const Svg = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Miniatura na grade: a capa vem do próprio player recortado; o toque abre a tela cheia. */
function CartaoReel({ it, onAbrir }: { it: ItemReel; onAbrir: () => void }) {
  return (
    <div className="insta">
      <Recorte v={it.v} />
      <button type="button" className="insta-abrir" aria-label={`Assistir: ${it.legenda?.split("\n")[0].slice(0, 80) || "vídeo do Instagram"}`} onClick={onAbrir} />
    </div>
  );
}

function Legenda({ texto }: { texto: string }) {
  const [aberta, setAberta] = useState(false);
  const longa = texto.length > 45 || texto.includes("\n");
  if (aberta)
    return (
      <div className="reel-legenda aberta">
        <p>{texto}</p>
        <button type="button" onClick={() => setAberta(false)}>
          menos
        </button>
      </div>
    );
  return (
    <div className="reel-legenda">
      <p>{texto.split("\n")[0]}</p>
      {longa && (
        <button type="button" onClick={() => setAberta(true)}>
          mais
        </button>
      )}
    </div>
  );
}

/** Tela cheia estilo aba Reels: um vídeo por tela, arrasta para cima para o próximo. */
function VisorReels({ itens, perfil, inicial, onFechar }: { itens: ItemReel[]; perfil: PerfilInstagram; inicial: number; onFechar: () => void }) {
  const lista = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState(inicial);
  const [geracao, setGeracao] = useState(() => itens.map(() => 0));
  const anterior = useRef(inicial);

  useLayoutEffect(() => {
    (lista.current?.children[inicial] as HTMLElement | undefined)?.scrollIntoView({ block: "start" });
  }, [inicial]);

  // Descobre qual vídeo está na tela.
  useEffect(() => {
    const raiz = lista.current;
    if (!raiz) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setAtivo(Number((e.target as HTMLElement).dataset.i));
      },
      { root: raiz, threshold: 0.6 },
    );
    for (const el of Array.from(raiz.children)) io.observe(el);
    return () => io.disconnect();
  }, []);

  // Conta cada vídeo que aparece na tela cheia (o tocado e os que a pessoa arrasta).
  useEffect(() => {
    const it = itens[ativo];
    if (it) contarEvento("video", it.v.codigo);
  }, [ativo, itens]);

  // O vídeo que saiu da tela é recarregado, para parar de tocar.
  useEffect(() => {
    const a = anterior.current;
    if (a !== ativo) {
      setGeracao((g) => g.map((x, i) => (i === a ? x + 1 : x)));
      anterior.current = ativo;
    }
  }, [ativo]);

  const ir = useCallback((i: number) => {
    const el = lista.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      else if (e.key === "ArrowDown" || e.key === "PageDown") (e.preventDefault(), ir(Math.min(ativo + 1, itens.length - 1)));
      else if (e.key === "ArrowUp" || e.key === "PageUp") (e.preventDefault(), ir(Math.max(ativo - 1, 0)));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ativo, ir, itens.length, onFechar]);

  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, []);

  return (
    <div className="reels" role="dialog" aria-modal="true" aria-label="Vídeos do Instagram">
      <div className="reels-lista" ref={lista}>
        {itens.map((it, i) => {
          const linkPerfil = perfil.usuario ? `https://www.instagram.com/${perfil.usuario}/` : it.v.url;
          return (
            <section className="reel" data-i={i} key={it.v.codigo}>
              <div className="reel-video">
                {Math.abs(i - ativo) <= 1 && <Recorte key={geracao[i]} v={it.v} lazy={false} />}
                <div className="reel-info">
                  <div className="reel-autor">
                    {perfil.usuario && (
                      <a className="reel-perfil" href={linkPerfil} target="_blank" rel="noopener" data-evento="video_ig" data-alvo="perfil">
                        {perfil.foto && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={perfil.foto} alt="" width={32} height={32} />
                        )}
                        <span>{perfil.usuario}</span>
                      </a>
                    )}
                    <a className="reel-ig" href={it.v.url} target="_blank" rel="noopener" data-evento="video_ig" data-alvo={it.v.codigo}>
                      Abrir no Instagram
                    </a>
                  </div>
                  {it.legenda && <Legenda texto={it.legenda} />}
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <button type="button" className="reels-fechar" aria-label="Fechar" onClick={onFechar} autoFocus>
        <Svg d="M6 6l12 12M18 6L6 18" />
      </button>
      <div className="reels-setas">
        <button type="button" aria-label="Vídeo anterior" disabled={ativo === 0} onClick={() => ir(ativo - 1)}>
          <Svg d="M6 15l6-6 6 6" />
        </button>
        <button type="button" aria-label="Próximo vídeo" disabled={ativo === itens.length - 1} onClick={() => ir(ativo + 1)}>
          <Svg d="M6 9l6 6 6-6" />
        </button>
      </div>
    </div>
  );
}

export function GradeReels({ itens, perfil }: { itens: ItemReel[]; perfil: PerfilInstagram }) {
  const [aberto, setAberto] = useState<number | null>(null);
  const empilhou = useRef(false);

  // O botão "voltar" do celular fecha a tela cheia em vez de sair da página.
  useEffect(() => {
    const voltar = () => {
      if (empilhou.current) {
        empilhou.current = false;
        setAberto(null);
      }
    };
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, []);

  const abrir = (i: number) => {
    window.history.pushState(window.history.state, "", window.location.href);
    empilhou.current = true;
    setAberto(i);
  };
  const fechar = useCallback(() => {
    if (empilhou.current) window.history.back();
    else setAberto(null);
  }, []);

  return (
    <>
      <div className="insta-grid">
        {itens.map((it, i) => (
          <CartaoReel key={it.v.codigo} it={it} onAbrir={() => abrir(i)} />
        ))}
      </div>
      {aberto !== null && <VisorReels itens={itens} perfil={perfil} inicial={aberto} onFechar={fechar} />}
    </>
  );
}
