import type { Categoria } from "@/lib/tipos";
import { Icone } from "./Icones";

/** Imagem de capa. Sem imagem, mostra um fundo colorido com o ícone da editoria (como no protótipo). */
export function Capa({
  src,
  alt,
  categoria,
  prioridade,
  children,
  className = "",
}: {
  src: string | null;
  alt?: string | null;
  categoria?: Categoria | null;
  prioridade?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  const estilo = { "--c1": categoria?.cor ?? "#1d2a44", "--c2": categoria?.cor2 ?? "#4d8dff" } as React.CSSProperties;
  return (
    <div className={`thumb ${src ? "" : "gerada"} ${className}`} style={estilo}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt ?? ""} loading={prioridade ? "eager" : "lazy"} decoding="async" {...(prioridade ? { fetchPriority: "high" as const } : {})} />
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
