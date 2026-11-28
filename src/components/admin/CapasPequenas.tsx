"use client";

import { useEffect, useState } from "react";

/** Largura mínima que o Google Discover pede para mostrar a imagem grande. */
export const LARGURA_DISCOVER = 1200;

/** Mede a largura real de uma imagem no navegador. */
export function medirLargura(src: string): Promise<number> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img.naturalWidth);
    img.onerror = () => ok(0);
    img.src = src;
  });
}

/** Alerta da Visão geral: confere as capas no navegador e lista as que têm menos de 1.200 px. */
export function CapasPequenas({ materias }: { materias: { id: number; titulo: string; capaUrl: string }[] }) {
  const [pequenas, setPequenas] = useState<{ id: number; titulo: string; largura: number }[] | null>(null);
  useEffect(() => {
    let vivo = true;
    Promise.all(materias.map(async (m) => ({ id: m.id, titulo: m.titulo, largura: await medirLargura(m.capaUrl) }))).then((r) => {
      if (vivo) setPequenas(r.filter((x) => x.largura > 0 && x.largura < LARGURA_DISCOVER));
    });
    return () => {
      vivo = false;
    };
  }, [materias]);
  if (!pequenas?.length) return null;
  return (
    <li className="aviso">
      <span aria-hidden="true">🖼️</span>
      <div>
        {pequenas.length} {pequenas.length === 1 ? "matéria tem capa menor" : "matérias têm capa menor"} que {LARGURA_DISCOVER.toLocaleString("pt-BR")} px de largura. O Google Discover mostra
        imagem grande só a partir desse tamanho.
        <small>
          {pequenas.slice(0, 3).map((p, i) => (
            <span key={p.id}>
              {i > 0 && " · "}
              <a href={`/admin/posts/${p.id}/`}>
                {p.titulo.length > 50 ? `${p.titulo.slice(0, 50)}…` : p.titulo} ({p.largura} px)
              </a>
            </span>
          ))}
          {pequenas.length > 3 && ` e mais ${pequenas.length - 3}`}
        </small>
      </div>
    </li>
  );
}
