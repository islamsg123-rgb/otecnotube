/** Gráfico de barras simples do painel (sem biblioteca). */
export interface PontoGrafico {
  dia: string; // AAAA-MM-DD
  valor: number;
  valor2?: number; // barra de dentro (ex.: visitantes dentro das visualizações)
  titulo: string; // texto ao passar o mouse
}

const rotulo = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function Grafico({ pontos, altura = 200, verde = false }: { pontos: PontoGrafico[]; altura?: number; verde?: boolean }) {
  const max = Math.max(1e-9, ...pontos.map((p) => p.valor));
  const passo = pontos.length <= 7 ? 1 : pontos.length <= 31 ? 7 : 15;
  return (
    <div className={`adm-grafico ${pontos.length > 28 ? "denso" : ""} ${verde ? "verde" : ""}`} style={{ height: altura }}>
      {pontos.map((p, i) => (
        <div key={p.dia} className="col" title={p.titulo}>
          <div className="barra">
            <span className={p.valor2 === undefined ? "unico" : "vis"} style={{ height: `${(p.valor / max) * 100}%` }} />
            {p.valor2 !== undefined && <span className="pes" style={{ height: `${(p.valor2 / max) * 100}%` }} />}
          </div>
          <small>{(pontos.length - 1 - i) % passo === 0 ? rotulo(p.dia) : ""}</small>
        </div>
      ))}
    </div>
  );
}
