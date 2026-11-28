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
        <div key={p.dia} className={`col ${i < 3 ? "esq" : i > pontos.length - 4 ? "dir" : ""}`} tabIndex={0} aria-label={p.titulo}>
          <div className="barra">
            <Dica texto={p.titulo} alto={(p.valor / max) * 100} />
            <span className={p.valor2 === undefined ? "unico" : "vis"} style={{ height: `${(p.valor / max) * 100}%` }} />
            {p.valor2 !== undefined && <span className="pes" style={{ height: `${(p.valor2 / max) * 100}%` }} />}
          </div>
          <small>{(pontos.length - 1 - i) % passo === 0 ? rotulo(p.dia) : ""}</small>
        </div>
      ))}
    </div>
  );
}

/** Balão que aparece ao passar o mouse (ou tocar) na barra: data em cima, valores embaixo. */
function Dica({ texto, alto }: { texto: string; alto: number }) {
  const i = texto.indexOf(": ");
  const cab = i > 0 ? texto.slice(0, i) : "";
  const corpo = (i > 0 ? texto.slice(i + 2) : texto).split(/,\s+|\s·\s/);
  return (
    <span className="dica" aria-hidden="true" style={{ bottom: `calc(${alto}% + 8px)` }}>
      {cab && <span className="dica-cab">{cab}</span>}
      {corpo.map((c, k) => (
        <span key={k} className={k === 0 ? "dica-valor" : "dica-extra"}>
          {c}
        </span>
      ))}
    </span>
  );
}
