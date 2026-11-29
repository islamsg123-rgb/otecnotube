import { enviar, naoContar } from "./visita-cliente";
import type { TipoEvento } from "./eventos";

function hojeSP() {
  return new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/** Primeira vez hoje que este aparelho faz isto? (para contar pessoas, e não só cliques) */
function primeiraVezHoje(chave: string): boolean {
  try {
    const salvo = JSON.parse(localStorage.getItem("tt-eventos") ?? "{}") as { dia?: string; lista?: string[] };
    const lista = salvo.dia === hojeSP() ? (salvo.lista ?? []) : [];
    if (lista.includes(chave)) return false;
    localStorage.setItem("tt-eventos", JSON.stringify({ dia: hojeSP(), lista: [...lista, chave].slice(-300) }));
  } catch {}
  return true;
}

/** Conta um clique/uso para o painel (sem dados pessoais). */
export function contarEvento(tipo: TipoEvento, alvo: string) {
  if (typeof window === "undefined" || !alvo || naoContar()) return;
  const novo = primeiraVezHoje(`${tipo}|${alvo}`);
  const novoTipo = primeiraVezHoje(tipo);
  enviar("/api/evento/", { tipo, alvo, novo, novoTipo });
}
