import type { Metadata } from "next";
import Link from "next/link";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { CabecalhoSecao, Ranking, Vazio } from "@/components/CartoesPost";
import { Anuncio } from "@/components/Anuncio";
import { Newsletter } from "@/components/Newsletter";

export const revalidate = 300;
export const metadata: Metadata = { title: "Em alta: as mais lidas", alternates: { canonical: "/em-alta/" } };

export default async function EmAlta() {
  const [lista, cats, config] = await Promise.all([banco.maisLidos(1, 10), categorias(), configuracoes()]);
  const mapa = new Map(cats.map((c) => [c.id, c]));
  const tags = [...new Set(lista.flatMap((p) => p.tags))].slice(0, 10);
  return (
    <div className="layout two">
      <div className="col">
        <section>
          <CabecalhoSecao titulo="Mais lidas nas últimas 24 horas" quente h1 />
          {lista.length ? (
            <div className="panel">
              <Ranking posts={lista} cats={mapa} />
            </div>
          ) : (
            <Vazio titulo="Ainda sem ranking" texto="Assim que as matérias forem lidas, as mais vistas aparecem aqui." icone="fire" />
          )}
          <p className="nota">Ranking calculado pelas visualizações de cada matéria.</p>
        </section>
      </div>
      <aside className="col aside">
        {tags.length > 0 && (
          <section>
            <CabecalhoSecao titulo="Assuntos do momento" />
            <div className="tags">
              {tags.map((t) => (
                <Link key={t} href={`/${config.baseTag}/${encodeURIComponent(t.toLowerCase().replace(/\s+/g, "-"))}/`}>
                  #{t.replace(/\s/g, "")}
                </Link>
              ))}
            </div>
          </section>
        )}
        <Anuncio posicao="lateral" />
        <Newsletter />
      </aside>
    </div>
  );
}
