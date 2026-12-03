import Link from "next/link";
import type { Video } from "@/lib/youtube";
import { Triangulo } from "./Icones";

/** Cartão da página inicial: abre o vídeo dentro do site, na aba Vídeos. */
export function CartaoVideo({ v }: { v: Video }) {
  return (
    <Link href={`/videos/?v=${v.id}`} className="mini vid">
      <div className="thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumb} alt="" loading="lazy" decoding="async" />
        <span className="play">
          <Triangulo />
        </span>
      </div>
      <h3>{v.titulo}</h3>
    </Link>
  );
}

export { GradeVideos } from "./PlayerYoutube";
