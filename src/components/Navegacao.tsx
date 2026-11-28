"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icone } from "./Icones";
import { lerSalvos, EVENTO_SALVOS } from "./salvos";

export const ABAS = [
  { href: "/", nome: "Início", icone: "home" },
  { href: "/em-alta/", nome: "Em alta", icone: "fire" },
  { href: "/explorar/", nome: "Explorar", icone: "grid" },
  { href: "/apps/", nome: "Apps", icone: "apps" },
  { href: "/videos/", nome: "Vídeos", icone: "play" },
];

function abaAtiva(caminho: string) {
  if (caminho === "/" || caminho.startsWith("/page/")) return "/";
  return ABAS.find((a) => a.href !== "/" && caminho.startsWith(a.href))?.href ?? null;
}

export function MenuTopo() {
  const ativa = abaAtiva(usePathname());
  return (
    <nav className="top-nav" aria-label="Menu">
      {ABAS.map((a) => (
        <Link key={a.href} href={a.href} className={a.href === ativa ? "on" : ""}>
          {a.nome}
        </Link>
      ))}
    </nav>
  );
}

function useTotalSalvos() {
  const [salvos, setSalvos] = useState(0);
  useEffect(() => {
    const atualizar = () => setSalvos(lerSalvos().length);
    atualizar();
    addEventListener(EVENTO_SALVOS, atualizar);
    addEventListener("storage", atualizar);
    return () => {
      removeEventListener(EVENTO_SALVOS, atualizar);
      removeEventListener("storage", atualizar);
    };
  }, []);
  return salvos;
}

export function AbasInferiores() {
  const ativa = abaAtiva(usePathname());
  return (
    <nav className="tabbar" aria-label="Navegação principal">
      <div className="in">
        {ABAS.map((a) => (
          <Link key={a.href} href={a.href} className={`tab ${a.href === ativa ? "on" : ""}`} aria-current={a.href === ativa ? "page" : undefined}>
            <Icone nome={a.icone} />
            <span>{a.nome}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Salvos fica no topo, ao lado do botão de modo escuro. */
export function BotaoSalvos() {
  const salvos = useTotalSalvos();
  const ativo = usePathname().startsWith("/salvos/");
  return (
    <Link href="/salvos/" className={`icon-btn salvos-btn${ativo ? " on" : ""}`} aria-label={salvos ? `Salvos (${salvos})` : "Salvos"} aria-current={ativo ? "page" : undefined}>
      <Icone nome="bookmark" />
      {salvos > 0 && <span className="badge">{salvos}</span>}
    </Link>
  );
}

export function Chips({ itens }: { itens: { href: string; nome: string }[] }) {
  const caminho = usePathname();
  if (caminho !== "/" && !itens.some((i) => i.href === caminho)) return null;
  return (
    <div className="chips">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} className={`chip ${i.href === caminho ? "on" : ""}`}>
          {i.nome}
        </Link>
      ))}
    </div>
  );
}

export function Ticker({ titulos }: { titulos: { titulo: string; caminho: string }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (titulos.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % titulos.length), 4500);
    return () => clearInterval(t);
  }, [titulos.length]);
  if (!titulos.length) return null;
  const atual = titulos[i % titulos.length];
  return (
    <div className="ticker">
      <div className="wrap gutter">
        <span className="tag">Agora</span>
        <Link href={atual.caminho} className="roll">
          {atual.titulo}
        </Link>
      </div>
    </div>
  );
}

export function BotaoTema() {
  const trocar = () => {
    const el = document.documentElement;
    const escuro = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    el.dataset.theme = escuro ? "light" : "dark";
    try {
      localStorage.setItem("tt_tema", el.dataset.theme);
    } catch {}
    dispatchEvent(new Event("tt-tema"));
  };
  return (
    <button className="icon-btn" onClick={trocar} aria-label="Alternar modo escuro">
      <Icone nome="moon" />
    </button>
  );
}
