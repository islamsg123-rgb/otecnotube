import Link from "next/link";
import { diaSP, OPCOES_PERIODO, rotuloDia, type Periodo } from "@/lib/periodo-painel";

/** Botões Hoje / Ontem / 7 dias / Este mês + "Personalizado" (duas datas). Funciona sem JavaScript (formulário GET). */
export function FiltroPeriodo({ base, periodo }: { base: string; periodo: Periodo }) {
  const hoje = diaSP(0);
  const custom = periodo.id === "personalizado";
  return (
    <div className="adm-filtro-periodo">
      <nav className="adm-periodo" aria-label="Período">
        {OPCOES_PERIODO.map((o) => (
          <Link key={o.id} href={`${base}?p=${o.id}`} className={o.id === periodo.id ? "on" : ""} scroll={false}>
            {o.nome}
          </Link>
        ))}
        <details className={`adm-personalizado ${custom ? "on" : ""}`}>
          <summary>
            <svg viewBox="0 0 24 24" className="adm-ic" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" />
            </svg>
            {custom ? (periodo.de === periodo.ate ? rotuloDia(periodo.de) : `${rotuloDia(periodo.de)} – ${rotuloDia(periodo.ate)}`) : "Personalizado"}
          </summary>
          <form action={base} method="get" className="adm-personalizado-form">
            <label>
              De
              <input type="date" name="de" required max={hoje} defaultValue={custom ? periodo.de : diaSP(13)} />
            </label>
            <label>
              Até
              <input type="date" name="ate" required max={hoje} defaultValue={custom ? periodo.ate : hoje} />
            </label>
            <button className="adm-btn">Aplicar</button>
          </form>
        </details>
      </nav>
    </div>
  );
}
