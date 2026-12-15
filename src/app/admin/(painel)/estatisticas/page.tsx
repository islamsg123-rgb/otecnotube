import type { Metadata } from "next";
import Link from "next/link";
import { banco } from "@/lib/dados";
import type { Estatisticas } from "@/lib/tipos";
import { GraficoLinha } from "@/components/admin/GraficoLinha";
import { Expandir } from "./Expandir";

export const metadata: Metadata = { title: "Estatísticas" };

type Periodo = "hoje" | "ontem" | "7" | "28";
const PERIODOS: { id: Periodo; nome: string }[] = [
  { id: "hoje", nome: "Hoje" },
  { id: "ontem", nome: "Ontem" },
  { id: "7", nome: "7 dias" },
  { id: "28", nome: "28 dias" },
];
const n = (x: number) => x.toLocaleString("pt-BR");
const pct = (x: number, total: number) => (total ? Math.round((x / total) * 100) : 0);
const LIMITE = 10;

/** 75 → "1 min 15 s" */
function duracao(segundos: number) {
  const t = Math.round(segundos);
  if (t < 60) return `${t} s`;
  const m = Math.floor(t / 60);
  const r = t % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}
const media = (t: { leituras: number; segundos: number }) => (t.leituras ? t.segundos / t.leituras : 0);

const NOMES_PAGINA: Record<string, string> = { "/": "Página inicial", "/em-alta/": "Em alta", "/explorar/": "Explorar", "/videos/": "Vídeos", "/apps/": "Apps", "/salvos/": "Salvos", "/busca/": "Busca" };

function hojeSP(deslocar = 0) {
  const d = new Date(Date.now() - deslocar * 864e5);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}
const rotuloDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** Tira de "a" (últimos 2 dias) o que está em "b" (só hoje) = só ontem. O banco só sabe somar "os últimos N dias". */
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
  const hoje = hojeSP();
  return {
    total: { visitantes: Math.max(0, a.total.visitantes - b.total.visitantes), visualizacoes: Math.max(0, a.total.visualizacoes - b.total.visualizacoes) },
    anterior: { visitantes: 0, visualizacoes: 0 },
    tempo: { leituras: Math.max(0, a.tempo.leituras - b.tempo.leituras), segundos: Math.max(0, a.tempo.segundos - b.tempo.segundos) },
    tempoAnterior: { leituras: 0, segundos: 0 },
    porDia: a.porDia.filter((d) => d.dia.slice(0, 10) !== hoje),
    paginas: tira(a.paginas, b.paginas, "caminho", ["visualizacoes", "visitantes", "leituras", "segundos"]).sort((x, y) => y.visualizacoes - x.visualizacoes),
    prendem: [],
    origens: tira(a.origens, b.origens, "origem", ["visitantes", "visualizacoes"]).sort((x, y) => y.visitantes - x.visitantes),
    dispositivos: tira(a.dispositivos, b.dispositivos, "dispositivo", ["visitantes", "visualizacoes"]).sort((x, y) => y.visitantes - x.visitantes),
  };
}

function Variacao({ agora, antes, rotulo }: { agora: number; antes: number; rotulo: string }) {
  if (!antes) return null;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% {rotulo}
    </small>
  );
}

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

const NOME_APARELHO: Record<string, string> = { celular: "Celular", computador: "Computador", tablet: "Tablet" };
const ICONE_APARELHO: Record<string, string> = { celular: "📱", computador: "💻", tablet: "📲" };

export default async function PaginaEstatisticas({ searchParams }: { searchParams: Promise<{ p?: string; dias?: string }> }) {
  const sp = await searchParams;
  const pedido = sp.p ?? sp.dias;
  const periodo: Periodo = PERIODOS.some((x) => x.id === pedido) ? (pedido as Periodo) : "hoje";
  const diasGrafico = periodo === "28" ? 28 : 7;

  // O banco responde "últimos N dias". Ontem = últimos 2 dias menos hoje.
  const [e, grafico] = await (async () => {
    if (periodo === "7" || periodo === "28") {
      const x = await banco.estatisticas(Number(periodo));
      return [x, x] as const;
    }
    const [hoje, sete, dois] = await Promise.all([banco.estatisticas(1), banco.estatisticas(7), periodo === "ontem" ? banco.estatisticas(2) : null]);
    return [dois ? menos(dois, hoje) : hoje, sete] as const;
  })();

  const titulos = await banco.titulosPorCaminhos(e.paginas.slice(0, 200).map((p) => p.caminho));
  const nomeDa = (caminho: string) => titulos.get(caminho) ?? NOMES_PAGINA[caminho] ?? caminho;

  // Série do gráfico, com zero nos dias sem visita.
  const porDia = new Map(grafico.porDia.map((d) => [d.dia.slice(0, 10), d]));
  const serie = Array.from({ length: diasGrafico }, (_, i) => {
    const dia = hojeSP(diasGrafico - 1 - i);
    return { dia, visitantes: porDia.get(dia)?.visitantes ?? 0, visualizacoes: porDia.get(dia)?.visualizacoes ?? 0 };
  });
  const diaDe = (deslocar: number) => serie[serie.length - 1 - deslocar] ?? { visitantes: 0, visualizacoes: 0 };

  // Comparação: ontem vs. anteontem; 7 e 28 dias vs. período anterior; hoje mostra o número de ontem.
  const antes =
    periodo === "ontem"
      ? { ...diaDe(2), tempo: null, rotulo: "vs. anteontem" }
      : periodo === "hoje"
        ? null
        : { ...e.anterior, tempo: media(e.tempoAnterior), rotulo: "vs. período anterior" };
  const tempoMedio = media(e.tempo);

  // Origens: Google, Instagram, Direto e o resto junto em "Outros".
  const totalOrigens = e.origens.reduce((s, o) => s + o.visitantes, 0);
  const da = (nome: string) => e.origens.find((o) => o.origem === nome)?.visitantes ?? 0;
  const outros = e.origens.filter((o) => !["Google", "Instagram", "Direto"].includes(o.origem) && o.visitantes > 0);
  const origens = [
    { nome: "Google", Logo: LogoGoogle, valor: da("Google") },
    { nome: "Instagram", Logo: LogoInstagram, valor: da("Instagram") },
    { nome: "Direto", Logo: LogoDireto, valor: da("Direto") },
    { nome: "Outros", Logo: LogoOutros, valor: outros.reduce((s, o) => s + o.visitantes, 0) },
  ];

  const aparelhos = [...e.dispositivos].filter((d) => d.visitantes > 0).sort((a, b) => b.visitantes - a.visitantes);
  const totalAparelhos = aparelhos.reduce((s, d) => s + d.visitantes, 0);

  const nomePeriodo = periodo === "hoje" ? "hoje" : periodo === "ontem" ? "ontem" : `nos últimos ${periodo} dias`;

  return (
    <>
      <div className="adm-topo">
        <h1>Estatísticas</h1>
        <nav className="adm-periodo">
          {PERIODOS.map((p) => (
            <Link key={p.id} href={`/admin/estatisticas/?p=${p.id}`} className={p.id === periodo ? "on" : ""}>
              {p.nome}
            </Link>
          ))}
        </nav>
      </div>

      <div className="adm-numeros est-numeros">
        <div className="adm-cartao">
          <small>Visitantes únicos</small>
          <strong>{n(e.total.visitantes)}</strong>
          {periodo === "hoje" ? (
            <small className="adm-var">ontem: {n(diaDe(1).visitantes)}</small>
          ) : (
            antes && <Variacao agora={e.total.visitantes} antes={antes.visitantes} rotulo={antes.rotulo} />
          )}
        </div>
        <div className="adm-cartao">
          <small>Visualizações</small>
          <strong>{n(e.total.visualizacoes)}</strong>
          {periodo === "hoje" ? (
            <small className="adm-var">ontem: {n(diaDe(1).visualizacoes)}</small>
          ) : (
            antes && <Variacao agora={e.total.visualizacoes} antes={antes.visualizacoes} rotulo={antes.rotulo} />
          )}
        </div>
        <div className="adm-cartao">
          <small>Tempo médio de leitura</small>
          <strong>{e.tempo.leituras ? duracao(tempoMedio) : "—"}</strong>
          {antes?.tempo ? <Variacao agora={tempoMedio} antes={antes.tempo} rotulo={antes.rotulo} /> : null}
        </div>
      </div>

      <div className="adm-cartao">
        <h2>Visitantes únicos nos últimos {diasGrafico} dias</h2>
        <GraficoLinha
          pontos={serie.map((d) => ({
            dia: d.dia,
            valor: d.visitantes,
            cab: rotuloDia(d.dia),
            linhas: [`${n(d.visitantes)} visitantes únicos`, `${n(d.visualizacoes)} visualizações`],
          }))}
        />
      </div>

      <div className="adm-cartao">
        <h2>De onde vieram</h2>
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
      </div>

      <div className="adm-cartao">
        <h2>Aparelhos</h2>
        {totalAparelhos ? (
          <>
            <div className="est-pilha" aria-hidden="true">
              {aparelhos.map((d) => (
                <span key={d.dispositivo} className={`ap-${d.dispositivo}`} style={{ width: `${(d.visitantes / totalAparelhos) * 100}%` }} />
              ))}
            </div>
            <ul className="est-aparelhos">
              {aparelhos.map((d) => (
                <li key={d.dispositivo}>
                  <i className={`ap-${d.dispositivo}`} />
                  {ICONE_APARELHO[d.dispositivo] ?? ""} {NOME_APARELHO[d.dispositivo] ?? d.dispositivo} <b>{n(d.visitantes)}</b> <small>{pct(d.visitantes, totalAparelhos)}%</small>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="adm-dica">Ainda sem dados {nomePeriodo}.</p>
        )}
      </div>

      <div className="adm-cartao">
        <h2>Páginas e matérias mais acessadas</h2>
        <Expandir total={e.paginas.length} limite={LIMITE}>
          <ol className="est-paginas">
            <li className="cab" aria-hidden="true">
              <span>#</span>
              <span>Página</span>
              <span>Visualizações</span>
              <span>Pessoas</span>
              <span>Tempo médio</span>
            </li>
            {e.paginas.map((p, i) => (
              <li key={p.caminho} className={i >= LIMITE ? "extra" : undefined}>
                <span className="pos">{i + 1}</span>
                <a href={p.caminho} target="_blank" className="tit" title={p.caminho}>
                  {nomeDa(p.caminho)}
                </a>
                <span className="v" data-rot="Visualizações">{n(p.visualizacoes)}</span>
                <span className="v" data-rot="Pessoas">{n(p.visitantes)}</span>
                <span className="v" data-rot="Tempo">{p.leituras ? duracao(media(p)) : "—"}</span>
              </li>
            ))}
            {!e.paginas.length && <li className="vazio adm-dica">Ainda sem acessos {nomePeriodo}.</li>}
          </ol>
        </Expandir>
      </div>

      <details className="adm-cartao adm-como">
        <summary>Como estes números são contados</summary>
        <ul>
          <li>
            <b>Visitante único</b>: cada aparelho diferente em cada dia. Em 7 ou 28 dias, é a soma dos visitantes de cada dia. <b>Pessoas</b>, na lista de páginas, é quantos aparelhos
            diferentes abriram aquela página.
          </li>
          <li>
            <b>Visualização</b>: cada página aberta. Abrir a mesma página de novo conta outra visualização (como no Google Analytics).
          </li>
          <li>
            <b>Tempo médio</b>: quanto tempo cada página ficou à vista com a pessoa lendo. Para de contar se ela troca de aba ou fica 2 minutos parada.
          </li>
          <li>Fica de fora: robôs, pré-carregamento, o endereço de teste da Vercel e quem já abriu este painel no aparelho (você e a equipe). Nada pessoal é guardado.</li>
        </ul>
      </details>
    </>
  );
}
