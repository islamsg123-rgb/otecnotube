import type { Metadata } from "next";
import { banco, categorias, configuracoes } from "@/lib/dados";
import Link from "next/link";
import { estadoAdsense, ganhosPorPagina, PERIODOS_PAGINAS, type PeriodoPaginas } from "@/lib/adsense";
import { classificarPagina, type TipoPagina } from "@/lib/tipo-pagina";
import { Expandir } from "../estatisticas/Expandir";
import { diaSP, dinheiro, resumirGanhos } from "@/lib/contas-ganhos";
import { dataHora } from "@/lib/formatar";
import { Grafico } from "@/components/admin/Grafico";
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

export default async function PaginaGanhos({ searchParams }: { searchParams: Promise<{ erro?: string; conectado?: string; atualizado?: string; desconectado?: string; periodo?: string }> }) {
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

  const periodo: PeriodoPaginas = PERIODOS_PAGINAS.find((p) => p.id === sp.periodo)?.id ?? "28";
  const nomePeriodo = PERIODOS_PAGINAS.find((p) => p.id === periodo)!.nome;
  // Para a estimativa (só enquanto não há o relatório do AdSense): dias contados pelo site. "Ontem" não tem estimativa.
  const diasSite = periodo === "hoje" ? 1 : periodo === "7" ? 7 : periodo === "mes" ? Number(diaSP(0).slice(8, 10)) : periodo === "ontem" ? 0 : 28;
  const [lista, reais, config, cats] = await Promise.all([banco.ganhos(90), ganhosPorPagina(periodo), configuracoes(), categorias()]);
  const est = reais || !diasSite ? { paginas: [] as { caminho: string; visualizacoes: number }[] } : await banco.estatisticas(diasSite);
  const r = resumirGanhos(lista);
  const titulos = await banco.titulosPorCaminhos([...new Set([...est.paginas.map((p) => p.caminho), ...(reais?.paginas ?? []).map((p) => p.caminho)])]);
  const opcoes = { baseCategoria: config.baseCategoria, baseTag: config.baseTag, nomesCategorias: new Map(cats.map((c) => [c.slug, c.nome])) };

  // Ganhos por página: valor real do AdSense (relatório por endereço). Enquanto ele não chega, estimativa = visualizações × RPM do mês.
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
      const ganhos = reais ? l.ganhos : (l.visSite / 1000) * r.rpm;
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
  }).filter((t) => t.paginas > 0);
  const LIMITE = 15;

  return (
    <>
      <div className="adm-topo">
        <h1>Ganhos</h1>
        <form action={atualizarGanhos}>
          <button className="adm-btn sec">Atualizar agora</button>
        </form>
      </div>
      {aviso && <p className="adm-aviso">{aviso}</p>}
      {sp.conectado && <p className="adm-ok">AdSense conectado! Os números já foram copiados e se atualizam sozinhos a cada 3 horas.</p>}
      {sp.atualizado && <p className="adm-ok">Números atualizados agora.</p>}
      {estado.erro && !estado.erro.includes("Ganhos por página") && !sp.atualizado && <p className="adm-aviso">Última tentativa de atualizar deu erro: {estado.erro.split(" · ").slice(1).join(" · ")}</p>}
      <p className="adm-dica">
        Valores estimados pelo AdSense{estado.contaNome ? ` (${estado.contaNome})` : ""}. Atualiza sozinho a cada 3 horas
        {estado.ultimaSync ? `; última vez: ${dataHora(estado.ultimaSync)}` : ""}. O AdSense fecha os números do dia com algumas horas de atraso.
      </p>

      <div className="adm-numeros adm-num-dinheiro">
        <div className="adm-cartao">
          <small>Hoje (até agora)</small>
          <strong>{dinheiro(r.hoje.ganhos, r.moeda)}</strong>
          <Comparacao agora={r.hoje.ganhos} antes={r.ontem.ganhos} moeda={r.moeda} />
        </div>
        <div className="adm-cartao">
          <small>Ontem</small>
          <strong>{dinheiro(r.ontem.ganhos, r.moeda)}</strong>
          <small className="adm-var">média dos últimos 7 dias: {dinheiro(r.media7, r.moeda)}</small>
        </div>
        <div className="adm-cartao">
          <small>Este mês</small>
          <strong>{dinheiro(r.mes.ganhos, r.moeda)}</strong>
          <small className="adm-var">{n(r.mes.visualizacoes)} visualizações</small>
        </div>
        <div className="adm-cartao">
          <small>Previsão do mês</small>
          <strong>{dinheiro(r.previsaoMes, r.moeda)}</strong>
          <small className="adm-var">no ritmo atual</small>
        </div>
      </div>

      <div className="adm-numeros">
        <div className="adm-cartao">
          <small>RPM do mês</small>
          <strong>{dinheiro(r.rpm, r.moeda)}</strong>
          <small className="adm-var">a cada mil visualizações</small>
        </div>
        <div className="adm-cartao">
          <small>CPC do mês</small>
          <strong>{dinheiro(r.cpc, r.moeda)}</strong>
          <small className="adm-var">por clique · hoje: {dinheiro(r.cpcHoje, r.moeda)}</small>
        </div>
        <div className="adm-cartao">
          <small>Visualizações no mês</small>
          <strong>{n(r.mes.visualizacoes)}</strong>
          <small className="adm-var">contadas pelo AdSense</small>
        </div>
        <div className="adm-cartao">
          <small>Cliques no mês</small>
          <strong>{n(r.mes.cliques)}</strong>
          <small className="adm-var">CTR {r.ctr.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</small>
        </div>
        <div className="adm-cartao">
          <small>Impressões no mês</small>
          <strong>{n(r.mes.impressoes)}</strong>
          <small className="adm-var">anúncios exibidos</small>
        </div>
      </div>

      <div className="adm-cartao">
        <h2>Ganhos por dia (30 dias)</h2>
        <Grafico
          verde
          pontos={r.serie.map((d) => ({ dia: d.dia, valor: d.ganhos, titulo: `${rotuloDia(d.dia)}: ${dinheiro(d.ganhos, r.moeda)} · ${n(d.visualizacoes)} visualizações` }))}
        />
      </div>

      <div className="adm-cartao">
        <div className="adm-topo">
          <h2>Quanto cada página rende ({nomePeriodo.toLowerCase()})</h2>
          <nav className="adm-periodo">
            {PERIODOS_PAGINAS.map((p) => (
              <Link key={p.id} href={`/admin/ganhos/?periodo=${p.id}`} className={p.id === periodo ? "on" : ""} scroll={false}>
                {p.nome}
              </Link>
            ))}
          </nav>
        </div>
        {reais ? (
          <p className="adm-dica">
            Valores reais do AdSense por endereço, {reais.de === reais.ate ? `em ${rotuloDia(reais.de)}` : `de ${rotuloDia(reais.de)} a ${rotuloDia(reais.ate)}`}
            {periodo === "hoje" ? " (até agora; o AdSense fecha o dia com algumas horas de atraso)" : ""}. Matérias, apps, página inicial, editorias e listas aparecem todos aqui. As etapas
            de um mesmo app contam numa linha só.
          </p>
        ) : (
          <p className="adm-dica">
            Ainda sem o relatório por endereço do AdSense: os valores abaixo são uma estimativa (visualizações contadas pelo site × RPM do mês). Toque em <b>Atualizar agora</b> para buscar os
            valores reais.
          </p>
        )}
        {estado.erro?.includes("Ganhos por página") && <p className="adm-aviso">Não deu para buscar os ganhos por página: {estado.erro.split(" · ").slice(1).join(" · ")}</p>}

        {porTipo.length > 0 && (
          <div className="adm-tabela">
            <table>
              <thead>
                <tr>
                  <th>Tipo de página</th>
                  <th>Páginas</th>
                  <th>Visualizações</th>
                  <th>{reais ? "Ganhos" : "Estimado"}</th>
                  <th>% do total</th>
                  <th>RPM</th>
                </tr>
              </thead>
              <tbody>
                {porTipo.map((t) => (
                  <tr key={t.tipo}>
                    <td>
                      <span className="adm-etiqueta">{t.tipo}</span>
                    </td>
                    <td>{n(t.paginas)}</td>
                    <td>{n(t.vis)}</td>
                    <td>{dinheiro(t.ganhos, moedaPaginas)}</td>
                    <td>{totalPaginas ? Math.round((t.ganhos / totalPaginas) * 100) : 0}%</td>
                    <td>{dinheiro(t.rpm, moedaPaginas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Expandir total={porPagina.length} limite={LIMITE}>
          <div className="adm-tabela">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Página</th>
                  <th>Tipo</th>
                  <th>Visualizações</th>
                  <th>{reais ? "Ganhos" : "Estimado"}</th>
                  <th>RPM</th>
                </tr>
              </thead>
              <tbody>
                {porPagina.map((p, i) => (
                  <tr key={p.chave} className={i >= LIMITE ? "extra" : undefined}>
                    <td>{i + 1}</td>
                    <td>
                      <a href={p.link} target="_blank" className="adm-link">
                        {p.nome}
                      </a>
                    </td>
                    <td>
                      <span className="adm-etiqueta">{p.tipo}</span>
                    </td>
                    <td>{n(p.visualizacoes)}</td>
                    <td>{dinheiro(p.ganhos, moedaPaginas)}</td>
                    <td>{dinheiro(p.rpm, moedaPaginas)}</td>
                  </tr>
                ))}
                {!porPagina.length && (
                  <tr>
                    <td colSpan={6}>Ainda sem dados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Expandir>
      </div>

      <form action={desconectarAdsense}>
        <button className="adm-btn sec">Desconectar AdSense</button>
      </form>
    </>
  );
}
