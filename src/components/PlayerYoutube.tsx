"use client";
import { contarEvento } from "@/lib/evento-cliente";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Triangulo } from "./Icones";

/** O que a tela precisa de cada vídeo (vem de src/lib/youtube.ts, no servidor). */
export interface VideoYoutube {
  id: string;
  titulo: string;
  publicadoEm: string;
  short: boolean;
  descricao: string;
}

const linkYoutube = (v: VideoYoutube) => (v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);
const capa = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

function quando(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dias = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 7) return `há ${dias} dias`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });
}

const Svg = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

function Legenda({ texto }: { texto: string }) {
  const [aberta, setAberta] = useState(false);
  const primeira = texto.split("\n").find((l) => l.trim()) ?? "";
  const longa = primeira.length > 45 || texto.trim() !== primeira.trim();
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
      <p>{primeira}</p>
      {longa && (
        <button type="button" onClick={() => setAberta(true)}>
          mais
        </button>
      )}
    </div>
  );
}

/**
 * Tela cheia: um vídeo por tela, arrasta para cima para o próximo (como Shorts/Reels).
 * Só o vídeo que está na tela carrega o player; os outros mostram a capa. Ao sair da tela, o vídeo para.
 */
function VisorVideos({ itens, inicial, onFechar }: { itens: VideoYoutube[]; inicial: number; onFechar: () => void }) {
  const lista = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState(inicial);

  useLayoutEffect(() => {
    (lista.current?.children[inicial] as HTMLElement | undefined)?.scrollIntoView({ block: "start" });
  }, [inicial]);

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
    const v = itens[ativo];
    if (v) contarEvento("video", v.id);
  }, [ativo, itens]);

  const ir = useCallback((i: number) => {
    (lista.current?.children[i] as HTMLElement | undefined)?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    <div className="reels yt" role="dialog" aria-modal="true" aria-label="Vídeos do YouTube">
      <div className="reels-lista" ref={lista}>
        {itens.map((v, i) => (
          <section className="reel" data-i={i} key={v.id}>
            <div className={`yt-item${v.short ? " em-pe" : ""}`}>
              <div className="yt-player">
                {i === ativo ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
                    title={v.titulo}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={capa(v.id)} alt="" loading="lazy" />
                )}
              </div>
              <div className="yt-info">
                <h2>{v.titulo}</h2>
                <div className="reel-autor">
                  <span className="yt-quando">{quando(v.publicadoEm)}</span>
                  <a className="reel-ig" href={linkYoutube(v)} target="_blank" rel="noopener" data-evento="video_yt" data-alvo={v.id}>
                    Abrir no YouTube
                  </a>
                </div>
                {v.descricao && <Legenda texto={v.descricao} />}
              </div>
            </div>
          </section>
        ))}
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

/** Grade da aba Vídeos. O toque abre a tela cheia; /videos/?v=ID já abre naquele vídeo (links da página inicial). */
export function GradeVideos({ itens }: { itens: VideoYoutube[] }) {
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

  const abrir = useCallback((i: number) => {
    window.history.pushState(window.history.state, "", window.location.href);
    empilhou.current = true;
    setAberto(i);
  }, []);
  const fechar = useCallback(() => {
    if (empilhou.current) window.history.back();
    else setAberto(null);
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("v");
    if (!id) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("v");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
    const i = itens.findIndex((v) => v.id === id);
    if (i >= 0) abrir(i);
  }, [itens, abrir]);

  return (
    <>
      <div className="yt-grid">
        {itens.map((v, i) => (
          <button key={v.id} type="button" className="mini vid yt-cartao" onClick={() => abrir(i)}>
            <span className="thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={capa(v.id)} alt="" loading={i < 4 ? "eager" : "lazy"} decoding="async" />
              <span className="play">
                <Triangulo />
              </span>
            </span>
            <h3>{v.titulo}</h3>
            <small suppressHydrationWarning>{quando(v.publicadoEm)}</small>
          </button>
        ))}
      </div>
      {aberto !== null && <VisorVideos itens={itens} inicial={aberto} onFechar={fechar} />}
    </>
  );
}
