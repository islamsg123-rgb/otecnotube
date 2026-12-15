import "server-only";
import { banco } from "./dados";
import type { Estatisticas } from "./tipos";
import { diaSP, diasDoGrafico, diasEntre, listaDias, type Periodo } from "./periodo-painel";

/** Tira de "a" o que está em "b" (ex.: últimos 10 dias menos últimos 3 = do 10º ao 4º dia atrás). */
function menos(a: Estatisticas, b: Estatisticas): Estatisticas {
  const tira = <T extends Record<string, unknown>>(xs: T[], ys: T[], chave: keyof T, campos: (keyof T)[]) => {
    const m = new Map(ys.map((y) => [y[chave], y]));
    return xs
      .map((x) => {
        const y = m.get(x[chave]);
        const r = { ...x };
        for (const c of campos) (r as Record<keyof T, unknown>)[c] = Math.max(0, Number(x[c]) - Number(y?.[c] ?? 0));
        return r;
      })
      .filter((r) => campos.some((c) => Number(r[c]) > 0));
  };
  return {
    total: { visitantes: Math.max(0, a.total.visitantes - b.total.visitantes), visualizacoes: Math.max(0, a.total.visualizacoes - b.total.visualizacoes) },
    anterior: { visitantes: 0, visualizacoes: 0 },
    tempo: { leituras: Math.max(0, a.tempo.leituras - b.tempo.leituras), segundos: Math.max(0, a.tempo.segundos - b.tempo.segundos) },
    tempoAnterior: { leituras: 0, segundos: 0 },
    porDia: a.porDia,
    paginas: tira(a.paginas, b.paginas, "caminho", ["visualizacoes", "visitantes", "leituras", "segundos"]).sort((x, y) => y.visualizacoes - x.visualizacoes),
    prendem: [],
    origens: tira(a.origens, b.origens, "origem", ["visitantes", "visualizacoes"]).sort((x, y) => y.visitantes - x.visitantes),
    dispositivos: tira(a.dispositivos, b.dispositivos, "dispositivo", ["visitantes", "visualizacoes"]).sort((x, y) => y.visitantes - x.visitantes),
  };
}

export interface DiaSerie {
  dia: string;
  visitantes: number;
  visualizacoes: number;
}

/**
 * Estatísticas de qualquer período. O banco só sabe responder "os últimos N dias (até hoje)",
 * então um período que termina antes de hoje = últimos N dias menos os dias depois do fim.
 */
export async function estatisticasDoPeriodo(p: Periodo): Promise<{ e: Estatisticas; serie: DiaSerie[]; comparar: { visitantes: number; visualizacoes: number; tempo: number; rotulo: string } | null }> {
  const hoje = diaSP(0);
  const cache = new Map<number, Promise<Estatisticas>>();
  const ultimos = (n: number) => {
    if (!cache.has(n)) cache.set(n, banco.estatisticas(n));
    return cache.get(n)!;
  };
  const desde = (dia: string) => diasEntre(dia, hoje) + 1;

  const g = diasDoGrafico(p);
  const [a, b, gr] = await Promise.all([ultimos(desde(p.de)), p.ate < hoje ? ultimos(diasEntre(p.ate, hoje)) : null, ultimos(desde(g.de < p.de ? g.de : p.de))]);
  const e = b ? menos(a, b) : a;

  const porDia = new Map(gr.porDia.map((d) => [d.dia.slice(0, 10), d]));
  const serie = listaDias(g.de, g.ate).map((dia) => ({ dia, visitantes: porDia.get(dia)?.visitantes ?? 0, visualizacoes: porDia.get(dia)?.visualizacoes ?? 0 }));

  const media = (t: { leituras: number; segundos: number }) => (t.leituras ? t.segundos / t.leituras : 0);
  let comparar = null;
  if (p.id === "7" || p.id === "mes") {
    comparar = { ...a.anterior, tempo: media(a.tempoAnterior), rotulo: "vs. período anterior" };
  } else if (p.id === "ontem") {
    const ante = porDia.get(diaSP(2));
    comparar = { visitantes: ante?.visitantes ?? 0, visualizacoes: ante?.visualizacoes ?? 0, tempo: 0, rotulo: "vs. anteontem" };
  } else if (p.id === "hoje") {
    const ontem = porDia.get(diaSP(1));
    comparar = { visitantes: ontem?.visitantes ?? 0, visualizacoes: ontem?.visualizacoes ?? 0, tempo: 0, rotulo: "ontem" };
  }
  return { e, serie, comparar };
}
