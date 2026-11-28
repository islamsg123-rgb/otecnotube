import type { Categoria } from "@/lib/tipos";
import { Icone } from "./Icones";

const LARGURAS = [240, 400, 640, 828, 1080, 1200];

/** Versões menores da imagem (o próprio site reduz e guarda na CDN), para o celular não baixar a original. */
function versoes(src: string) {
  if (!/^\/(wp-content\/uploads|midia)\//.test(src) || /\.(gif|svg)(\?|$)/i.test(src) || src.includes("?")) return undefined;
  return LARGURAS.map((w) => `${src}?w=${w} ${w}w`).join(", ");
}

/** Imagem de capa. Sem imagem, mostra um fundo colorido com o ícone da editoria (como no protótipo). */
export function Capa({
  src,
  alt,
  categoria,
  prioridade,
  children,
  className = "",
  tamanhos = "(max-width: 700px) 92vw, 420px",
}: {
  src: string | null;
  alt?: string | null;
  categoria?: Categoria | null;
  prioridade?: boolean;
  children?: React.ReactNode;
  className?: string;
  /** Largura em que a imagem aparece (atributo sizes), para o navegador escolher a versão certa. */
  tamanhos?: string;
}) {
  const srcSet = src ? versoes(src) : undefined;
  const estilo = { "--c1": categoria?.cor ?? "#1d2a44", "--c2": categoria?.cor2 ?? "#4d8dff" } as React.CSSProperties;
  return (
    <div className={`thumb ${src ? "" : "gerada"} ${className}`} style={estilo}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} srcSet={srcSet} sizes={srcSet ? tamanhos : undefined} alt={alt ?? ""} loading={prioridade ? "eager" : "lazy"} decoding="async" {...(prioridade ? { fetchPriority: "high" as const } : {})} />
      ) : (
        <>
          <div className="grid-tex" />
          <div className="glyph">
            <Icone nome={categoria?.icone ?? "news"} />
          </div>
        </>
      )}
      {children}
    </div>
  );
}
