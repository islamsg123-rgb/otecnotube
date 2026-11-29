import Link from "next/link";
import { Anuncio } from "@/components/Anuncio";
import { FotoDocumento } from "./FotoDocumento";
import "../curriculo/curriculo.css";
import "./foto.css";

/** Páginas 2 e 3 (ajustar e baixar). Só o app, sem o texto de apoio. */
export function PaginaParte({ parte, titulo }: { parte: number; titulo: string }) {
  return (
    <div className="layout two">
      <div className="col cv-pagina">
        <nav className="cvg-trilha" aria-label="Trilha">
          <Link href="/apps/">Apps</Link> <span>›</span> <Link href="/apps/foto-3x4/">Foto 3x4</Link> <span>›</span> <span>{titulo}</span>
        </nav>
        <header className="cvg-cabeca">
          <h1>Foto 3x4 pelo celular</h1>
        </header>
        <Anuncio posicao="topo_lista" horizontal />
        <FotoDocumento parte={parte} anuncio={<Anuncio posicao="topo_lista" />} />
        <Anuncio posicao="multiplex" />
      </div>
      <aside className="col cvg-lateral">
        <Anuncio posicao="lateral" />
      </aside>
    </div>
  );
}
