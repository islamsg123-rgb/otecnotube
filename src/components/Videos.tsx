import type { Video } from "@/lib/youtube";
import type { VideoInstagram } from "@/lib/instagram";
import { Triangulo } from "./Icones";

export function CartaoVideo({ v }: { v: Video }) {
  return (
    <a href={v.url} target="_blank" rel="noopener" className="mini vid">
      <div className="thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumb} alt="" loading="lazy" decoding="async" />
        <span className="play">
          <Triangulo />
        </span>
      </div>
      <h3>{v.titulo}</h3>
    </a>
  );
}

/** Reel/post do Instagram tocando dentro do site (player oficial do Instagram, carrega só quando aparece na tela). */
export function CartaoInstagram({ v }: { v: VideoInstagram }) {
  return (
    <div className="insta">
      <iframe
        src={`https://www.instagram.com/${v.tipo}/${v.codigo}/embed/`}
        title="Vídeo do Instagram"
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
        scrolling="no"
      />
    </div>
  );
}
