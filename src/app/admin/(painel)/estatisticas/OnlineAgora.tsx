"use client";

import { useEffect, useState } from "react";
import type { OnlineAgora as Dados } from "@/lib/tipos";
import { lerOnline } from "./acoes";

const NOMES: Record<string, string> = { "/": "Página inicial", "/em-alta/": "Em alta", "/explorar/": "Explorar", "/videos/": "Vídeos", "/apps/": "Apps", "/salvos/": "Salvos", "/busca/": "Busca" };

const nome = (d: { titulos: Record<string, string> }, c: string) => d.titulos[c] ?? NOMES[c] ?? c;
/** Só as primeiras palavras do título (o inteiro aparece ao passar o mouse). */
const curto = (t: string) => {
  const p = t.split(/\s+/);
  return p.length > 6 ? `${p.slice(0, 6).join(" ")}…` : t;
};

/** Pessoas com o site aberto agora (avisos dos últimos 3 minutos). Atualiza sozinho a cada 20 segundos. */
export function OnlineAgora({ inicial, compacto = false }: { inicial: Dados & { titulos: Record<string, string> }; compacto?: boolean }) {
  const [d, setD] = useState(inicial);
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") lerOnline().then(setD).catch(() => {});
    }, 20_000);
    return () => clearInterval(t);
  }, []);
  if (compacto)
    return (
      <div className="adm-cartao adm-online-compacto">
        <small>
          <span className="ponto" aria-hidden="true" /> Online agora
        </small>
        <strong>{d.total.toLocaleString("pt-BR")}</strong>
        <a href="/admin/estatisticas/" className="adm-var">
          Ver páginas →
        </a>
      </div>
    );
  return (
    <div className="adm-cartao adm-online">
      <div className="adm-online-topo">
        <span className="ponto" aria-hidden="true" />
        <div>
          <small>Online agora</small>
          <strong>{d.total.toLocaleString("pt-BR")}</strong>
          <small className="adm-var">{d.total === 1 ? "pessoa com o site aberto" : "pessoas com o site aberto"} (últimos 3 minutos)</small>
        </div>
      </div>
      {d.paginas.length > 0 && (
        <ul className="adm-online-lista">
          {d.paginas.slice(0, 8).map((p) => (
            <li key={p.caminho}>
              <a href={p.caminho} target="_blank" className="adm-link" title={nome(d, p.caminho)}>
                {curto(nome(d, p.caminho))}
              </a>
              <b>{p.pessoas}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
