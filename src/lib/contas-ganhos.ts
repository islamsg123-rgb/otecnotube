import type { GanhoDia } from "./tipos";

export const diaSP = (deslocar = 0) => new Date(Date.now() - deslocar * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export function dinheiro(v: number, moeda = "BRL") {
  return v.toLocaleString("pt-BR", { style: "currency", currency: moeda, minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export interface ResumoGanhos {
  moeda: string;
  hoje: GanhoDia;
  ontem: GanhoDia;
  mes: { ganhos: number; visualizacoes: number; cliques: number; impressoes: number };
  previsaoMes: number;
  /** Quanto rende a cada mil visualizações de página (no mês). */
  rpm: number;
  ctr: number;
  /** Ganho médio por clique (como o AdSense calcula: ganhos ÷ cliques). */
  cpc: number;
  cpcHoje: number;
  media7: number;
  serie: GanhoDia[]; // últimos 30 dias, com zeros nos dias sem dado
  temDados: boolean;
}

const vazio = (dia: string, moeda: string): GanhoDia => ({ dia, ganhos: 0, visualizacoes: 0, impressoes: 0, cliques: 0, moeda });

/** Recebe os ganhos dos últimos 90 dias e calcula o que o painel mostra. */
export function resumirGanhos(lista: GanhoDia[]): ResumoGanhos {
  const moeda = lista.at(-1)?.moeda ?? "BRL";
  const porDia = new Map(lista.map((g) => [g.dia, g]));
  const pegar = (d: string) => porDia.get(d) ?? vazio(d, moeda);
  const hoje = pegar(diaSP(0));
  const ontem = pegar(diaSP(1));
  const mesAtual = diaSP(0).slice(0, 7);
  const doMes = lista.filter((g) => g.dia.startsWith(mesAtual));
  const soma = (xs: GanhoDia[], k: keyof Omit<GanhoDia, "dia" | "moeda">) => xs.reduce((a, g) => a + g[k], 0);
  const mes = { ganhos: soma(doMes, "ganhos"), visualizacoes: soma(doMes, "visualizacoes"), cliques: soma(doMes, "cliques"), impressoes: soma(doMes, "impressoes") };

  // Previsão: média dos dias completos (até ontem) vezes os dias do mês. No dia 1, usa a média dos últimos 7 dias.
  const ultimos7 = Array.from({ length: 7 }, (_, i) => pegar(diaSP(i + 1)));
  const media7 = soma(ultimos7, "ganhos") / 7;
  const [ano, m] = mesAtual.split("-").map(Number);
  const diasNoMes = new Date(ano, m, 0).getDate();
  const diaHoje = Number(diaSP(0).slice(8, 10));
  const completos = doMes.filter((g) => g.dia < diaSP(0));
  const mediaMes = diaHoje > 1 && completos.length ? soma(completos, "ganhos") / (diaHoje - 1) : media7;
  const previsaoMes = Math.max(mes.ganhos, soma(completos, "ganhos") + mediaMes * (diasNoMes - (diaHoje - 1)));

  const serie = Array.from({ length: 30 }, (_, i) => pegar(diaSP(29 - i)));
  return {
    moeda,
    hoje,
    ontem,
    mes,
    previsaoMes,
    rpm: mes.visualizacoes ? (mes.ganhos / mes.visualizacoes) * 1000 : 0,
    cpc: mes.cliques ? mes.ganhos / mes.cliques : 0,
    cpcHoje: hoje.cliques ? hoje.ganhos / hoje.cliques : 0,
    ctr: mes.visualizacoes ? (mes.cliques / mes.visualizacoes) * 100 : 0,
    media7,
    serie,
    temDados: lista.length > 0,
  };
}
