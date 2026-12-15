"use client";

import { useEffect } from "react";
import { contarEvento } from "@/lib/evento-cliente";
import type { TipoEvento } from "@/lib/eventos";

/** Conta um evento quando a página abre (ex.: alguém abriu a matéria de um app). */
export function EventoAoAbrir({ tipo, alvo }: { tipo: TipoEvento; alvo: string }) {
  useEffect(() => {
    contarEvento(tipo, alvo);
  }, [tipo, alvo]);
  return null;
}
