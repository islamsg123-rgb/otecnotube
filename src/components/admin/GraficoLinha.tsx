/** Gráfico de linha simples do painel (SVG, sem biblioteca). Passe o mouse ou toque num ponto para ver o valor. */
export interface PontoLinha {
  dia: string; // AAAA-MM-DD
  valor: number;
  cab: string; // ex.: "15/12"
  linhas: string[]; // textos do balão
}

const rotulo = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function GraficoLinha({ pontos, altura = 170, verde = false }: { pontos: PontoLinha[]; altura?: number; verde?: boolean }) {
  const max = Math.max(1, ...pontos.map((p) => p.valor)) * 1.1;
  const qtd = pontos.length;
  // Os pontos ficam no centro de cada "fatia", para o rótulo de data ficar embaixo de cada um.
  const x = (i: number) => ((i + 0.5) / qtd) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  const linha = pontos.map((p, i) => `${x(i)},${y(p.valor)}`).join(" ");
  const area = `${x(0)},100 ${linha} ${x(qtd - 1)},100`;
  const passo = qtd <= 7 ? 1 : qtd <= 31 ? 7 : 15;

  return (
    <div className={`adm-grafico-linha ${qtd > 14 ? "denso" : ""} ${verde ? "verde" : ""}`}>
      <div className="area" style={{ height: altura }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[25, 50, 75].map((g) => (
            <line key={g} x1="0" x2="100" y1={g} y2={g} className="grade" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={area} className="preench" />
          <polyline points={linha} className="traco" vectorEffect="non-scaling-stroke" />
        </svg>
        {pontos.map((p, i) => (
          <div
            key={p.dia}
            className={`ponto ${i < 2 ? "esq" : i > qtd - 3 ? "dir" : ""}`}
            style={{ left: `${(i / qtd) * 100}%`, width: `${100 / qtd}%` }}
            tabIndex={0}
            aria-label={`${p.cab}: ${p.linhas.join(", ")}`}
          >
            <i style={{ top: `${y(p.valor)}%` }} />
            <span className="dica" aria-hidden="true" style={{ top: `calc(${y(p.valor)}% - 10px)` }}>
              <span className="dica-cab">{p.cab}</span>
              {p.linhas.map((l, k) => (
                <span key={k}>{l}</span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="datas">
        {pontos.map((p, i) => (
          <small key={p.dia}>{(qtd - 1 - i) % passo === 0 ? rotulo(p.dia) : ""}</small>
        ))}
      </div>
    </div>
  );
}
