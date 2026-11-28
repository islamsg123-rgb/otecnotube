"use client";

import { useEffect, useState } from "react";
import { Icone } from "./Icones";
import { alternarSalvo, avisar, lerSalvos } from "./salvos";

/** Botões da matéria: tamanho da letra, salvar e compartilhar. */
export function AcoesMateria({ id, titulo }: { id: number; titulo: string }) {
  const [salvo, setSalvo] = useState(false);
  useEffect(() => {
    setSalvo(lerSalvos().includes(id));
    aplicarFonte(lerFonte());
  }, [id]);

  const fonte = () => {
    const atual = lerFonte();
    const nova = atual >= 1.3 ? 0.9 : Math.round((atual + 0.1) * 10) / 10;
    try {
      localStorage.setItem("tt_fs", String(nova));
    } catch {}
    aplicarFonte(nova);
    avisar(`Texto em ${Math.round(nova * 100)}%`);
  };
  const salvar = () => {
    const s = alternarSalvo(id);
    setSalvo(s);
    avisar(s ? "Salvo para ler depois" : "Removido dos salvos");
  };
  const compartilhar = async () => {
    const url = location.href.split("#")[0];
    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      avisar("Link copiado");
    } catch {
      avisar("Copie o link na barra do navegador");
    }
  };

  return (
    <div className="art-actions">
      <button onClick={fonte} aria-label="Tamanho do texto">
        <Icone nome="text" />
      </button>
      <button onClick={salvar} className={salvo ? "on" : ""} aria-label={salvo ? "Remover dos salvos" : "Salvar"} aria-pressed={salvo}>
        <Icone nome="bookmark" />
      </button>
      <button onClick={compartilhar} aria-label="Compartilhar">
        <Icone nome="share" />
      </button>
    </div>
  );
}

function lerFonte() {
  try {
    return parseFloat(localStorage.getItem("tt_fs") || "1") || 1;
  } catch {
    return 1;
  }
}
function aplicarFonte(v: number) {
  document.querySelectorAll<HTMLElement>(".prose").forEach((el) => el.style.setProperty("--fs", String(v)));
}

/** Barra de leitura no topo + conta uma visualização (para o "Em alta"). */
export function LeituraMateria({ id }: { id: number }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const rolar = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      setPct(h > 0 ? Math.min(100, (scrollY / h) * 100) : 0);
    };
    rolar();
    addEventListener("scroll", rolar, { passive: true });
    const chave = `tt_v_${id}`;
    try {
      if (!sessionStorage.getItem(chave)) {
        sessionStorage.setItem(chave, "1");
        navigator.sendBeacon?.("/api/visualizacao/", JSON.stringify({ id })) ||
          fetch("/api/visualizacao/", { method: "POST", body: JSON.stringify({ id }), keepalive: true });
      }
    } catch {}
    return () => removeEventListener("scroll", rolar);
  }, [id]);
  return (
    <div className="progress" aria-hidden="true">
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}
