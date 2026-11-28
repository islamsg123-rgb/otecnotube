"use client";

import { useEffect } from "react";

/** Quem abre o painel neste aparelho deixa de ser contado nas estatísticas do site. */
export function MarcaEquipe() {
  useEffect(() => {
    try {
      localStorage.setItem("tt-equipe", "1");
    } catch {}
  }, []);
  return null;
}
