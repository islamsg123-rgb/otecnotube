import type { Video } from "@/lib/youtube";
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

export { PlayerInstagram as CartaoInstagram } from "./PlayerInstagram";
