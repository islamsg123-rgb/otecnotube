"use client";

import { useActionState } from "react";
import { importarWordpress } from "../acoes";

export function FormImportar() {
  const [r, acao, enviando] = useActionState(importarWordpress, null);
  return (
    <div className="adm-cartao">
      <form action={acao} className="adm-form">
        <label>
          Arquivo .xml do WordPress
          <input type="file" name="arquivo" accept=".xml,text/xml,application/xml" required />
        </label>
        <label className="adm-check">
          <input type="checkbox" name="simular" defaultChecked /> Só conferir (não grava nada)
        </label>
        <label className="adm-check">
          <input type="checkbox" name="imagens" defaultChecked /> Copiar as imagens do WordPress para o site novo (o WordPress precisa estar no ar)
        </label>
        <button className="adm-btn" disabled={enviando}>
          {enviando ? "Lendo o arquivo… (pode levar alguns minutos)" : "Importar"}
        </button>
      </form>
      {r && (
        <div className={r.ok ? "adm-ok" : "adm-erro"} style={{ marginTop: 16 }}>
          <ul>
            {r.mensagens.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
