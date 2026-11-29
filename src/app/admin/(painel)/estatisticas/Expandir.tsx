"use client";

import { useState } from "react";

/**
 * Mostra só as primeiras linhas de uma lista ou tabela e um botão "Ver mais".
 * As linhas a mais vêm marcadas com a classe "extra" e ficam escondidas até abrir.
 */
export function Expandir({ total, limite, children }: { total: number; limite: number; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const sobra = total - limite;
  return (
    <div className={`adm-expande ${aberto ? "aberto" : "fechado"}`}>
      {children}
      {sobra > 0 && (
        <button type="button" className="adm-btn sec adm-expande-btn" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
          {aberto ? "Mostrar menos ▲" : `Ver mais ${sobra} ▼`}
        </button>
      )}
    </div>
  );
}
