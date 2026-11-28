"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";
import { EVENTO_SALVOS, lerSalvos } from "@/components/salvos";

interface Item {
  id: number;
  titulo: string;
  caminho: string;
  categoria: string | null;
  capaUrl: string | null;
}

export function ListaSalvos() {
  const [itens, setItens] = useState<Item[] | null>(null);
  const [escuro, setEscuro] = useState(false);

  useEffect(() => {
    const carregar = async () => {
      const ids = lerSalvos();
      if (!ids.length) return setItens([]);
      const r = await fetch(`/api/posts/?ids=${ids.join(",")}`).then((x) => x.json()).catch(() => ({ posts: [] }));
      const porId = new Map((r.posts as Item[]).map((p) => [p.id, p]));
      setItens(ids.map((id) => porId.get(id)).filter(Boolean) as Item[]);
    };
    carregar();
    addEventListener(EVENTO_SALVOS, carregar);
    const tema = () => {
      const t = document.documentElement.dataset.theme;
      setEscuro(t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
    };
    tema();
    addEventListener("tt-tema", tema);
    return () => {
      removeEventListener(EVENTO_SALVOS, carregar);
      removeEventListener("tt-tema", tema);
    };
  }, []);

  const trocarTema = () => {
    const novo = escuro ? "light" : "dark";
    document.documentElement.dataset.theme = novo;
    try {
      localStorage.setItem("tt_tema", novo);
    } catch {}
    setEscuro(!escuro);
  };

  return (
    <div className="layout two">
      <div className="col">
        <section>
          <CabecalhoSecao titulo="Salvos para ler depois" h1 />
          {itens === null ? null : itens.length ? (
            <div className="list">
              {itens.map((p) => (
                <Link key={p.id} href={p.caminho} className="row">
                  <div className="body">
                    {p.categoria && <span className="cat-pill">{p.categoria}</span>}
                    <h3>{p.titulo}</h3>
                  </div>
                  <div className="thumb" style={{ background: "var(--surface-2)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.capaUrl && <img src={p.capaUrl} alt="" loading="lazy" />}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Vazio titulo="Nenhuma matéria salva" texto="Toque no ícone de marcador dentro de uma matéria para guardá-la aqui." icone="bookmark" />
          )}
          <p className="nota">As matérias salvas ficam guardadas só neste aparelho.</p>
        </section>
      </div>
      <aside className="col aside">
        <section className="panel">
          <CabecalhoSecao titulo="Preferências" />
          <div className="menu-list">
            <button onClick={trocarTema}>
              Modo escuro <span className={`switch ${escuro ? "on" : ""}`} />
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
