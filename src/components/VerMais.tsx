"use client";

import { useState } from "react";

/** Mostra os primeiros itens e um botão para abrir o resto na mesma tela. */
export function VerMais({ classe, primeiros, resto, textoMais, textoMenos = "Mostrar menos" }: { classe: string; primeiros: React.ReactNode; resto: React.ReactNode; textoMais: string; textoMenos?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <div className={classe}>
        {primeiros}
        {aberto && resto}
      </div>
      <button type="button" className="ver-mais" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        {aberto ? textoMenos : textoMais}
      </button>
    </>
  );
}
