import type { Estatisticas } from "@/lib/tipos";

const n = (x: number) => x.toLocaleString("pt-BR");
const pct = (x: number, total: number) => (total ? Math.round((x / total) * 100) : 0);

/* Logos das origens (desenhados aqui, sem buscar nada de fora). */
const LogoGoogle = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const LogoInstagram = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="ig-grad" cx="30%" cy="107%" r="150%">
        <stop offset="0" stopColor="#fdf497" />
        <stop offset=".05" stopColor="#fdf497" />
        <stop offset=".45" stopColor="#fd5949" />
        <stop offset=".6" stopColor="#d6249f" />
        <stop offset=".9" stopColor="#285AEB" />
      </radialGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#ig-grad)" />
    <rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#fff" strokeWidth="3.2" />
    <circle cx="24" cy="24" r="6.2" fill="none" stroke="#fff" strokeWidth="3.2" />
    <circle cx="32.2" cy="15.8" r="2" fill="#fff" />
  </svg>
);
const LogoDireto = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#0b63f6" />
    <path d="M17 14l17 9.5-7.6 1.8 4.4 8.1-3.3 1.8-4.4-8.1L17 32z" fill="#fff" />
  </svg>
);
const LogoOutros = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#64748b" />
    <circle cx="15" cy="24" r="3.2" fill="#fff" />
    <circle cx="24" cy="24" r="3.2" fill="#fff" />
    <circle cx="33" cy="24" r="3.2" fill="#fff" />
  </svg>
);

/** De onde vieram as visitas: Google, Instagram, Direto e o resto em "Outros", com logo, número e porcentagem. */
export function Origens({ origens: lista }: { origens: Estatisticas["origens"] }) {
  const totalOrigens = lista.reduce((s, o) => s + o.visitantes, 0);
  const da = (nome: string) => lista.find((o) => o.origem === nome)?.visitantes ?? 0;
  const outros = lista.filter((o) => !["Google", "Instagram", "Direto"].includes(o.origem) && o.visitantes > 0);
  const origens = [
    { nome: "Google", Logo: LogoGoogle, valor: da("Google") },
    { nome: "Instagram", Logo: LogoInstagram, valor: da("Instagram") },
    { nome: "Direto", Logo: LogoDireto, valor: da("Direto") },
    { nome: "Outros", Logo: LogoOutros, valor: outros.reduce((s, o) => s + o.visitantes, 0) },
  ];
  return (
    <>
        <ul className="est-origens">
          {origens.map(({ nome, Logo, valor }) => (
            <li key={nome}>
              <span className="logo">
                <Logo />
              </span>
              <span className="txt">
                <span className="nome">{nome}</span>
                <b>
                  {n(valor)} <small>{pct(valor, totalOrigens)}%</small>
                </b>
              </span>
            </li>
          ))}
        </ul>
        {outros.length > 0 && (
          <details className="est-outros">
            <summary>Ver quem está em Outros ({outros.length})</summary>
            <ul>
              {outros.map((o) => (
                <li key={o.origem}>
                  <span>{o.origem}</span>
                  <b>
                    {n(o.visitantes)} <small>{pct(o.visitantes, totalOrigens)}%</small>
                  </b>
                </li>
              ))}
            </ul>
          </details>
        )}
    </>
  );
}
