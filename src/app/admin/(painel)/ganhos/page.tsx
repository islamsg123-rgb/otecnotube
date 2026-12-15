import type { Metadata } from "next";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { estadoAdsense, ganhosPorPagina, ganhosPorPaginaIntervalo } from "@/lib/adsense";
import { classificarPagina, type TipoPagina } from "@/lib/tipo-pagina";
import { Expandir } from "../estatisticas/Expandir";
import { dinheiro, resumirGanhos } from "@/lib/contas-ganhos";
import { dataHora } from "@/lib/formatar";
import { GraficoLinha } from "@/components/admin/GraficoLinha";
import { FiltroPeriodo } from "@/components/admin/FiltroPeriodo";
import { estatisticasDoPeriodo } from "@/lib/estatisticas-periodo";
import { diaSP, diasDoGrafico, diasEntre, lerPeriodo, listaDias, rotuloDia as rotuloCurto } from "@/lib/periodo-painel";
import type { GanhoDia } from "@/lib/tipos";
import { atualizarGanhos, desconectarAdsense } from "./acoes";

export const metadata: Metadata = { title: "Ganhos" };

const ERROS: Record<string, string> = {
  "sem-chave": "Falta colocar a chave do Google Cloud na Vercel (veja os passos abaixo).",
  cancelado: "A autorização no Google foi cancelada.",
  expirou: "A autorização demorou demais ou veio de outra aba. Tente conectar de novo.",
};

const n = (x: number) => x.toLocaleString("pt-BR");
const rotuloDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Comparacao({ agora, antes, moeda }: { agora: number; antes: number; moeda: string }) {
  if (!antes) return <small className="adm-var">ontem: {dinheiro(antes, moeda)}</small>;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% vs. ontem ({dinheiro(antes, moeda)})
    </small>
  );
}

export default async function PaginaGanhos({ searchParams }: { searchParams: Promise<{ erro?: string; conectado?: string; atualizado?: string; desconectado?: string; periodo?: string; p?: string; de?: string; ate?: string }> }) {
  const sp = await searchParams;
  const estado = await estadoAdsense();
  const aviso = sp.erro ? (ERROS[sp.erro] ?? sp.erro) : null;

  if (!estado.conectado) {
    return (
      <>
        <div className="adm-topo">
          <h1>Ganhos</h1>
        </div>
        {aviso && <p className="adm-aviso">{aviso}</p>}
        {sp.desconectado && <p className="adm-ok">AdSense desconectado.</p>}
        <div className="adm-cartao adm-conectar">
          <h2>Conecte o AdSense</h2>
          <p>
            Ligando o AdSense aqui, o painel mostra quanto o site está ganhando: hoje, ontem, no mês, a previsão do mês, o RPM e um gráfico dos últimos 30 dias. O painel só{" "}
            <b>lê</b> os números. Ele não consegue mudar nada na sua conta do AdSense.
          </p>
          {estado.configurado ? (
            <>
              <ol className="adm-passos">
                <li>
                  Toque em <b>Conectar AdSense</b>.
                </li>
                <li>
                  Entre com a <b>conta Google onde está o AdSense</b> do O Tecnotube.
                </li>
                <li>
                  Se aparecer &quot;O Google não verificou este app&quot;, toque em <b>Avançado</b> e depois em <b>Acessar</b> (o app é o seu próprio painel).
                </li>
                <li>
                  Autorize a leitura dos dados do AdSense. Pronto: você volta para cá com os números.
                </li>
              </ol>
              <a href="/admin/ganhos/conectar/" className="adm-btn">
                Conectar AdSense
              </a>
            </>
          ) : (
            <p className="adm-dica">
              Ainda falta a chave do Google Cloud (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET nas variáveis do projeto na Vercel). Depois de colocar, o botão <b>Conectar AdSense</b>{" "}
              aparece aqui.
            </p>
          )}
        </div>
      </>
    );
  }

  const periodo = lerPeriodo(sp);
  const hoje = diaSP(0);
  const g = diasDoGrafico(periodo);
  const desde = g.de < periodo.de ? g.de : periodo.de;
  const [lista, reais, config, cats] = await Promise.all([
    banco.ganhos(Math.max(90, diasEntre(desde, hoje) + 1)),
    periodo.id === "personalizado" ? ganhosPorPaginaIntervalo(periodo.de, periodo.ate) : ganhosPorPagina(periodo.id),
    configuracoes(),
    categorias(),
  ]);
  const r = resumirGanhos(lista);
  const porDia = new Map(lista.map((d) => [d.dia, d]));
  const vazio = (dia: string): GanhoDia => ({ dia, ganhos: 0, visualizacoes: 0, impressoes: 0, cliques: 0, moeda: r.moeda });
  const serie = listaDias(g.de, g.ate).map((d) => porDia.get(d) ?? vazio(d));
  const doPeriodo = listaDias(periodo.de, periodo.ate).map((d) => porDia.get(d) ?? vazio(d));
  const somaPeriodo = doPeriodo.reduce((a, d) => ({ ganhos: a.ganhos + d.ganhos, visualizacoes: a.visualizacoes + d.visualizacoes, cliques: a.cliques + d.cliques }), {
    ganhos: 0,
    visualizacoes: 0,
    cliques: 0,
  });
  const rpmPeriodo = somaPeriodo.visualizacoes ? (somaPeriodo.ganhos / somaPeriodo.visualizacoes) * 1000 : r.rpm;

  // Estimativa (só enquanto não há o relatório do AdSense): visualizações contadas pelo site × RPM do período.
  const est = reais ? { paginas: [] as { caminho: string; visualizacoes: number }[] } : (await estatisticasDoPeriodo(periodo)).e;
  const titulos = await banco.titulosPorCaminhos([...new Set([...est.paginas.map((p) => p.caminho), ...(reais?.paginas ?? []).map((p) => p.caminho)])]);
  const opcoes = { baseCategoria: config.baseCategoria, baseTag: config.baseTag, nomesCategorias: new Map(cats.map((c) => [c.slug, c.nome])) };

  type Linha = { chave: string; tipo: TipoPagina; nome: string; link: string; visSite: number; visAds: number; ganhos: number };
  const linhas = new Map<string, Linha>();
  const linha = (caminho: string) => {
    const c = classificarPagina(caminho, titulos, opcoes);
    let l = linhas.get(c.chave);
    if (!l) linhas.set(c.chave, (l = { ...c, visSite: 0, visAds: 0, ganhos: 0 }));
    return l;
  };
  for (const p of est.paginas) linha(p.caminho).visSite += p.visualizacoes;
  for (const p of reais?.paginas ?? []) {
    const l = linha(p.caminho);
    l.visAds += p.visualizacoes;
    l.ganhos += p.ganhos;
  }
  const moedaPaginas = reais?.moeda ?? r.moeda;
  const porPagina = [...linhas.values()]
    .map((l) => {
      const visualizacoes = reais && l.visAds ? l.visAds : l.visSite;
      const ganhos = reais ? l.ganhos : (l.visSite / 1000) * rpmPeriodo;
      return { ...l, visualizacoes, ganhos, rpm: visualizacoes ? (ganhos / visualizacoes) * 1000 : 0 };
    })
    .filter((l) => l.ganhos > 0 || l.visualizacoes > 0)
    .sort((a, b) => b.ganhos - a.ganhos || b.visualizacoes - a.visualizacoes)
    .slice(0, 200);
  const ORDEM_TIPOS: TipoPagina[] = ["Matéria", "App", "Início", "Editoria", "Lista", "Tag", "Página", "Outra"];
  const totalPaginas = porPagina.reduce((a, l) => a + l.ganhos, 0);
  const porTipo = ORDEM_TIPOS.map((tipo) => {
    const xs = porPagina.filter((l) => l.tipo === tipo);
    const ganhos = xs.reduce((a, l) => a + l.ganhos, 0);
    const vis = xs.reduce((a, l) => a + l.visualizacoes, 0);
    return { tipo, paginas: xs.length, ganhos, vis, rpm: vis ? (ganhos / vis) * 1000 : 0 };
  })
    .filter((t) => t.paginas > 0)
    .sort((a, b) => b.ganhos - a.ganhos);
  const LIMITE = 15;
  const tituloGrafico =
    periodo.id === "personalizado"
      ? `de ${rotuloCurto(serie[0].dia)} a ${rotuloCurto(serie[serie.length - 1].dia)}`
      : periodo.id === "mes" && serie.length === periodo.dias
        ? "neste mês"
        : "nos últimos 7 dias";

  return (
    <>
      <div className="adm-topo">
        <h1>Ganhos</h1>
        <FiltroPeriodo base="/admin/ganhos/" periodo={periodo} />
      </div>
      {aviso && <p className="adm-aviso">{aviso}</p>}
      {sp.conectado && <p className="adm-ok">AdSense conectado! Os números já foram copiados e se atualizam sozinhos a cada 3 horas.</p>}
      {sp.atualizado && <p className="adm-ok">Números atualizados agora.</p>}
      {estado.erro && !estado.erro.includes("Ganhos por página") && !sp.atualizado && <p className="adm-aviso">Última tentativa de atualizar deu erro: {estado.erro.split(" · ").slice(1).join(" · ")}</p>}

      <div className="adm-numeros adm-num-dinheiro est-numeros gan-numeros">
        <div className="adm-cartao">
          <small>Hoje</small>
          <strong>{dinheiro(r.hoje.ganhos, r.moeda)}</strong>
          <Comparacao agora={r.hoje.ganhos} antes={r.ontem.ganhos} moeda={r.moeda} />
        </div>
        <div className="adm-cartao">
          <small>Ontem</small>
          <strong>{dinheiro(r.ontem.ganhos, r.moeda)}</strong>
          <small className="adm-var">média de 7 dias: {dinheiro(r.media7, r.moeda)}</small>
        </div>
        <div className="adm-cartao">
          <small>Este mês</small>
          <strong>{dinheiro(r.mes.ganhos, r.moeda)}</strong>
          <small className="adm-var">previsão: {dinheiro(r.previsaoMes, r.moeda)}</small>
        </div>
        <div className="adm-cartao adm-num-neutro">
          <small>CPC de hoje</small>
          <strong>{dinheiro(r.cpcHoje, r.moeda)}</strong>
          <small className="adm-var">no mês: {dinheiro(r.cpc, r.moeda)}</small>
        </div>
      </div>

      <div className="adm-cartao">
        <div className="adm-cab">
          <h2>Ganhos por dia {tituloGrafico}</h2>
          <span className="adm-total-periodo">
            {periodo.frase.charAt(0).toUpperCase() + periodo.frase.slice(1)}: <b>{dinheiro(somaPeriodo.ganhos, r.moeda)}</b>
            <small>
              {" "}
              · RPM {dinheiro(rpmPeriodo, r.moeda)} · {n(somaPeriodo.cliques)} cliques
            </small>
          </span>
        </div>
        <GraficoLinha
          verde
          pontos={serie.map((d) => ({
            dia: d.dia,
            valor: d.ganhos,
            cab: rotuloDia(d.dia),
            linhas: [dinheiro(d.ganhos, r.moeda), `${n(d.visualizacoes)} visualizações`],
          }))}
        />
      </div>

      <div className="adm-cartao">
        <h2>Quanto cada página rende {periodo.frase}</h2>
        {reais ? (
          <p className="adm-dica">
            Valores do AdSense por endereço{reais.de === reais.ate ? ` em ${rotuloDia(reais.de)}` : `, de ${rotuloDia(reais.de)} a ${rotuloDia(reais.ate)}`}
            {reais.ate === hoje ? " (o dia de hoje fecha com algumas horas de atraso)" : ""}. As etapas de um mesmo app contam numa linha só.
          </p>
        ) : (
          <p className="adm-dica">
            Sem o relatório por endereço do AdSense para este período: valores estimados (visualizações do site × RPM do período). Toque em <b>Atualizar agora</b>, no fim da página, para buscar os reais.
          </p>
        )}
        {estado.erro?.includes("Ganhos por página") && <p className="adm-aviso">Não deu para buscar os ganhos por página: {estado.erro.split(" · ").slice(1).join(" · ")}</p>}

        {porTipo.length > 0 && (
          <ul className="gan-tipos">
            {porTipo.map((t) => (
              <li key={t.tipo}>
                <span className="nome">
                  {t.tipo} <small>{n(t.paginas)}</small>
                </span>
                <b>{dinheiro(t.ganhos, moedaPaginas)}</b>
                <span className="barra">
                  <i style={{ width: `${totalPaginas ? (t.ganhos / totalPaginas) * 100 : 0}%` }} />
                </span>
                <small>
                  {totalPaginas ? Math.round((t.ganhos / totalPaginas) * 100) : 0}% · RPM {dinheiro(t.rpm, moedaPaginas)}
                </small>
              </li>
            ))}
          </ul>
        )}

        <Expandir total={porPagina.length} limite={LIMITE}>
          <ol className="est-paginas gan-paginas">
            <li className="cab" aria-hidden="true">
              <span>#</span>
              <span>Página</span>
              <span>Visualizações</span>
              <span>{reais ? "Ganhos" : "Estimado"}</span>
              <span>RPM</span>
            </li>
            {porPagina.map((p, i) => (
              <li key={p.chave} className={i >= LIMITE ? "extra" : undefined}>
                <span className="pos">{i + 1}</span>
                <span className="tit">
                  <a href={p.link} target="_blank" title={p.nome}>
                    {p.nome}
                  </a>
                  <span className="adm-etiqueta">{p.tipo}</span>
                </span>
                <span className="v" data-rot="Visualizações">{n(p.visualizacoes)}</span>
                <span className="v forte" data-rot={reais ? "Ganhos" : "Estimado"}>
                  {dinheiro(p.ganhos, moedaPaginas)}
                </span>
                <span className="v" data-rot="RPM">{dinheiro(p.rpm, moedaPaginas)}</span>
              </li>
            ))}
            {!porPagina.length && <li className="vazio adm-dica">Ainda sem dados {periodo.frase}.</li>}
          </ol>
        </Expandir>
      </div>

      <p className="adm-dica gan-rodape">
        Números estimados pelo AdSense{estado.contaNome ? ` (${estado.contaNome})` : ""}, atualizados sozinhos a cada 3 horas
        {estado.ultimaSync ? ` (última vez: ${dataHora(estado.ultimaSync)})` : ""}.
      </p>
      <div className="adm-topo-acoes">
        <form action={atualizarGanhos}>
          <button className="adm-btn sec">Atualizar agora</button>
        </form>
        <form action={desconectarAdsense}>
          <button className="adm-btn sec">Desconectar AdSense</button>
        </form>
      </div>
    </>
  );
}
