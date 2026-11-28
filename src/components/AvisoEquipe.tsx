"use client";

import { useEffect, useState } from "react";

/** Etiqueta discreta para a equipe: avisa que os anúncios estão escondidos neste aparelho. */
export function AvisoEquipe() {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    let fechado = false;
    try {
      fechado = sessionStorage.getItem("tt-aviso-equipe") === "0";
    } catch {}
    if (!fechado && document.documentElement.classList.contains("sem-anuncios")) setVer(true);
  }, []);
  if (!ver) return null;
  return (
    <div className="aviso-equipe" role="status">
      <span>Modo equipe: sem anúncios</span>
      <a href="/admin/">Painel</a>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => {
          try {
            sessionStorage.setItem("tt-aviso-equipe", "0");
          } catch {}
          setVer(false);
        }}
      >
        ✕
      </button>
    </div>
  );
}
