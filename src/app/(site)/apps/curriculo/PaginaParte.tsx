import Link from "next/link";
import { Anuncio } from "@/components/Anuncio";
import { GeradorCurriculo } from "./GeradorCurriculo";
import "./curriculo.css";

/** Páginas 2 e 3 do gerador (vaga + IA, e modelo + PDF). Só o formulário, sem o texto de apoio. */
export function PaginaParte({ parte, titulo }: { parte: number; titulo: string }) {
  return (
    <div className="layout two">
      <div className="col cv-pagina">
        <nav className="cvg-trilha" aria-label="Trilha">
          <Link href="/apps/">Apps</Link> <span>›</span> <Link href="/apps/curriculo/">Currículo</Link> <span>›</span> <span>{titulo}</span>
        </nav>
        <header className="cvg-cabeca">
          <h1>Gerador de currículo grátis com IA</h1>
        </header>
        <Anuncio posicao="topo_lista" horizontal />
        <GeradorCurriculo parte={parte} anuncio={<Anuncio posicao="topo_lista" />} />
        <Anuncio posicao="multiplex" />
      </div>
      <aside className="col cvg-lateral">
        <Anuncio posicao="lateral" />
      </aside>
    </div>
  );
}
