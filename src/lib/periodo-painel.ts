/** Filtro de período das páginas do painel (Estatísticas e Ganhos). Datas no fuso de São Paulo, como AAAA-MM-DD. */
export type IdPeriodo = "hoje" | "ontem" | "7" | "mes" | "personalizado";

export interface Periodo {
  id: IdPeriodo;
  de: string;
  ate: string;
  /** Quantidade de dias do período. */
  dias: number;
  /** Para frases: "hoje", "ontem", "nos últimos 7 dias", "neste mês", "de 01/12 a 10/12". */
  frase: string;
}

export const OPCOES_PERIODO: { id: Exclude<IdPeriodo, "personalizado">; nome: string }[] = [
  { id: "hoje", nome: "Hoje" },
  { id: "ontem", nome: "Ontem" },
  { id: "7", nome: "7 dias" },
  { id: "mes", nome: "Este mês" },
];

export const diaSP = (deslocar = 0) => new Date(Date.now() - deslocar * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const valida = (d?: string) => Boolean(d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`)));
/** Dias entre duas datas (b - a). */
export const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
export const somarDias = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const rotuloDia = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Lê o período da URL (?p=hoje|ontem|7|mes, ou ?de=AAAA-MM-DD&ate=AAAA-MM-DD). Sem nada: hoje. */
export function lerPeriodo(sp: { p?: string; de?: string; ate?: string; periodo?: string; dias?: string }, padrao: IdPeriodo = "hoje"): Periodo {
  const hoje = diaSP(0);
  if (valida(sp.de)) {
    let de = sp.de!;
    let ate = valida(sp.ate) ? sp.ate! : de;
    if (ate > hoje) ate = hoje;
    if (de > ate) [de, ate] = [ate, de];
    if (diasEntre(de, ate) > 365) de = somarDias(ate, -365);
    return { id: "personalizado", de, ate, dias: diasEntre(de, ate) + 1, frase: de === ate ? `em ${rotuloDia(de)}` : `de ${rotuloDia(de)} a ${rotuloDia(ate)}` };
  }
  const pedido = sp.p ?? sp.periodo ?? sp.dias;
  const id = (OPCOES_PERIODO.some((o) => o.id === pedido) ? pedido : padrao) as IdPeriodo;
  switch (id) {
    case "ontem":
      return { id, de: diaSP(1), ate: diaSP(1), dias: 1, frase: "ontem" };
    case "7":
      return { id, de: diaSP(6), ate: hoje, dias: 7, frase: "nos últimos 7 dias" };
    case "mes": {
      const de = `${hoje.slice(0, 8)}01`;
      return { id, de, ate: hoje, dias: diasEntre(de, hoje) + 1, frase: "neste mês" };
    }
    default:
      return { id: "hoje", de: hoje, ate: hoje, dias: 1, frase: "hoje" };
  }
}

/** Dias que o gráfico mostra: hoje e ontem mostram os últimos 7 dias; os outros, o próprio período (no mínimo 7 dias). */
export function diasDoGrafico(p: Periodo): { de: string; ate: string } {
  if (p.id === "hoje" || p.id === "ontem") return { de: diaSP(6), ate: diaSP(0) };
  if (p.dias < 7) return { de: somarDias(p.ate, -6), ate: p.ate };
  return { de: p.de, ate: p.ate };
}

/** Lista de dias de "de" até "ate". */
export function listaDias(de: string, ate: string) {
  return Array.from({ length: diasEntre(de, ate) + 1 }, (_, i) => somarDias(de, i));
}

/** Monta o link para um período, mantendo a página. */
export const linkPeriodo = (base: string, id: string) => `${base}?p=${id}`;
