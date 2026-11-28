import type { Metadata } from "next";
import Link from "next/link";
import { banco, categorias } from "@/lib/dados";
import { Anuncio } from "@/components/Anuncio";
import { ListaPosts, Vazio } from "@/components/CartoesPost";

export const metadata: Metadata = { title: "Buscar", robots: { index: false } };

const SUGESTOES = ["Android", "iPhone", "WhatsApp", "IA", "games", "placa de vídeo"];

export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = String((await searchParams).q ?? "").trim().slice(0, 80);
  const [resultados, cats] = await Promise.all([q ? banco.buscar(q, 30) : Promise.resolve([]), categorias()]);
  return (
    <div className="col" style={{ maxWidth: 760, margin: "0 auto", width: "100%" }}>
      <h1 className="sr-only">Buscar</h1>
      <form className="search-bar" action="/busca/" role="search">
        <input name="q" type="search" defaultValue={q} placeholder="Buscar celulares, games, IA…" autoFocus={!q} aria-label="O que você procura?" />
        <button type="submit">Buscar</button>
      </form>
      {!q ? (
        <div>
          <div className="hint">Buscas populares</div>
          <div className="sugg">
            {SUGESTOES.map((s) => (
              <Link key={s} href={`/busca/?q=${encodeURIComponent(s)}`}>
                {s}
              </Link>
            ))}
          </div>
        </div>
      ) : resultados.length ? (
        <div>
          <div className="hint" style={{ marginBottom: 10 }}>
            {resultados.length} resultado{resultados.length > 1 ? "s" : ""}
          </div>
          <ListaPosts posts={resultados} cats={new Map(cats.map((c) => [c.id, c]))} anuncio={<Anuncio posicao="feed" />} />
        </div>
      ) : (
        <Vazio titulo={`Nada encontrado para “${q}”`} texto="Tente outro termo, como “celular” ou “games”." icone="search" />
      )}
    </div>
  );
}
