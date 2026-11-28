import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import type { Categoria, PostResumo } from "@/lib/tipos";
import { numeroCurto, tempoRelativo } from "@/lib/formatar";
import { Capa } from "./Capa";
import { Icone } from "./Icones";
import { Carrossel } from "./Carrossel";

export type MapaCategorias = Map<number, Categoria>;

const nomeCat = (c?: Categoria | null) => c?.curto || c?.nome || "Notícias";
const cat = (p: PostResumo, cats: MapaCategorias) => (p.categoriaId ? cats.get(p.categoriaId) ?? null : null);

export function Meta({ p }: { p: PostResumo }) {
  return (
    <div className="meta">
      <time dateTime={p.publicadoEm ?? undefined}>{tempoRelativo(p.publicadoEm)}</time>
      {p.autor && (
        <>
          <span>·</span>
          <span>{p.autor}</span>
        </>
      )}
    </div>
  );
}

export function LinhaPost({ p, cats, fixado = false }: { p: PostResumo; cats: MapaCategorias; fixado?: boolean }) {
  const c = cat(p, cats);
  return (
    <Link href={p.caminho} className={`row ${fixado ? "fixado" : ""}`}>
      <div className="body">
        {fixado ? (
          <span className="cat-pill fixo">
            <Icone nome="pin" /> Fixado
          </span>
        ) : (
          <span className="cat-pill">{nomeCat(c)}</span>
        )}
        <h3>{p.titulo}</h3>
        <Meta p={p} />
      </div>
      <Capa src={p.capaUrl} alt={p.capaAlt} categoria={c} tamanhos="(max-width: 700px) 130px, 300px" />
    </Link>
  );
}

/** Um anúncio In-feed a cada tantas matérias nas listas (nunca no começo nem no fim da lista). */
const FEED_A_CADA = 5;

export function ListaPosts({
  posts,
  cats,
  mostrarFixados = false,
  anuncio,
}: {
  posts: PostResumo[];
  cats: MapaCategorias;
  mostrarFixados?: boolean;
  /** Anúncio In-feed intercalado na lista (ex.: <Anuncio posicao="feed" />). Fica fora daqui para este arquivo servir também a telas do navegador. */
  anuncio?: ReactNode;
}) {
  return (
    <div className="list">
      {posts.map((p, i) => (
        <Fragment key={p.id}>
          <LinhaPost p={p} cats={cats} fixado={mostrarFixados && p.fixado} />
          {anuncio && (i + 1) % FEED_A_CADA === 0 && i < posts.length - 1 && anuncio}
        </Fragment>
      ))}
    </div>
  );
}

export function MiniPost({ p, cats, className = "" }: { p: PostResumo; cats: MapaCategorias; className?: string }) {
  const c = cat(p, cats);
  return (
    <Link href={p.caminho} className={`mini ${className}`}>
      <Capa src={p.capaUrl} alt={p.capaAlt} categoria={c} tamanhos="(max-width: 700px) 50vw, 260px" />
      <span className="cat-pill">{nomeCat(c)}</span>
      <h3>{p.titulo}</h3>
    </Link>
  );
}

export function Destaques({ posts, cats }: { posts: PostResumo[]; cats: MapaCategorias }) {
  return (
    <Carrossel total={posts.length}>
      {posts.map((p, i) => {
        const c = cat(p, cats);
        return (
          <Link key={p.id} href={p.caminho} className="hero-card">
            <Capa src={p.capaUrl} alt={p.capaAlt} categoria={c} prioridade={i === 0} tamanhos="(max-width: 900px) 100vw, 900px" />
            <div className="shade" />
            <div className="txt">
              <span className="cat-pill">{nomeCat(c)}</span>
              <h2>{p.titulo}</h2>
              <Meta p={p} />
            </div>
          </Link>
        );
      })}
    </Carrossel>
  );
}

export function Ranking({ posts, cats }: { posts: PostResumo[]; cats: MapaCategorias }) {
  return (
    <div className="rank">
      {posts.map((p, i) => (
        <Link key={p.id} href={p.caminho} className="rank-item">
          <span className="rank-num">{i + 1}</span>
          <div>
            <h3>{p.titulo}</h3>
            <div className="meta">
              {p.visualizacoes > 0 && (
                <>
                  <span className="views">
                    <Icone nome="eye" />
                    {numeroCurto(p.visualizacoes)}
                  </span>
                  <span>·</span>
                </>
              )}
              <span>{nomeCat(cat(p, cats))}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function Vazio({ titulo, texto, icone = "grid" }: { titulo: string; texto: string; icone?: string }) {
  return (
    <div className="panel empty">
      <Icone nome={icone} />
      <h3>{titulo}</h3>
      <p>{texto}</p>
    </div>
  );
}

export function CabecalhoSecao({ titulo, quente, link, h1 }: { titulo: string; quente?: boolean; link?: { href: string; texto: string }; h1?: boolean }) {
  const H = h1 ? "h1" : "h2";
  return (
    <div className="sec-head">
      <H>
        <span className={`dot ${quente ? "hot" : ""}`} />
        {titulo}
      </H>
      {link && <Link href={link.href}>{link.texto}</Link>}
    </div>
  );
}
