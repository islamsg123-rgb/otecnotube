import type { Metadata } from "next";
import { banco } from "@/lib/dados";
import { FiltroPeriodo } from "@/components/admin/FiltroPeriodo";
import { estatisticasDoPeriodo } from "@/lib/estatisticas-periodo";
import { lerPeriodo, rotuloDia } from "@/lib/periodo-painel";
import { GraficoLinha } from "@/components/admin/GraficoLinha";
import { Expandir } from "./Expandir";
import { Origens } from "@/components/admin/Origens";

export const metadata: Metadata = { title: "Estatísticas" };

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

/** Hoje mostra o número de ontem; os outros períodos mostram a variação. */
function Comparar({ agora, antes, rotulo, formatar }: { agora: number; antes?: number; rotulo?: string; formatar: (x: number) => string }) {
  if (antes === undefined || !rotulo) return null;
  if (rotulo === "ontem") return <small className="adm-var">ontem: {formatar(antes)}</small>;
  if (!antes) return null;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% <span className="rot">{rotulo}</span>
    </small>
  );
}

const NOME_APARELHO: Record<string, string> = { celular: "Celular", computador: "Computador", tablet: "Tablet" };

export default async function PaginaEstatisticas({ searchParams }: { searchParams: Promise<{ p?: string; de?: string; ate?: string; dias?: string }> }) {
  const periodo = lerPeriodo(await searchParams);
  const { e, serie, comparar } = await estatisticasDoPeriodo(periodo);

  const titulos = await banco.titulosPorCaminhos(e.paginas.slice(0, 200).map((p) => p.caminho));
  const nomeDa = (caminho: string) => titulos.get(caminho) ?? NOMES_PAGINA[caminho] ?? caminho;
  const tempoMedio = media(e.tempo);

  const aparelhos = [...e.dispositivos].filter((d) => d.visitantes > 0).sort((a, b) => b.visitantes - a.visitantes);
  const totalAparelhos = aparelhos.reduce((s, d) => s + d.visitantes, 0);

  const nomePeriodo = periodo.frase;
  const tituloGrafico =
    periodo.id === "personalizado"
      ? `de ${rotuloDia(serie[0].dia)} a ${rotuloDia(serie[serie.length - 1].dia)}`
      : periodo.id === "mes" && serie.length === periodo.dias
        ? "neste mês"
        : "nos últimos 7 dias";

  return (
    <>
      <div className="adm-topo">
        <h1>Estatísticas</h1>
        <FiltroPeriodo base="/admin/estatisticas/" periodo={periodo} />
      </div>

      <div className="adm-numeros est-numeros">
        <div className="adm-cartao">
          <small>Visitantes únicos</small>
          <strong>{n(e.total.visitantes)}</strong>
          <Comparar agora={e.total.visitantes} antes={comparar?.visitantes} rotulo={comparar?.rotulo} formatar={n} />
        </div>
        <div className="adm-cartao">
          <small>Visualizações</small>
          <strong>{n(e.total.visualizacoes)}</strong>
          <Comparar agora={e.total.visualizacoes} antes={comparar?.visualizacoes} rotulo={comparar?.rotulo} formatar={n} />
        </div>
        <div className="adm-cartao">
          <small>Tempo médio</small>
          <strong>{e.tempo.leituras ? duracao(tempoMedio) : "—"}</strong>
          {comparar?.tempo ? <Comparar agora={tempoMedio} antes={comparar.tempo} rotulo={comparar.rotulo} formatar={duracao} /> : null}
        </div>
      </div>

      <div className="adm-cartao">
        <h2>Visitantes únicos {tituloGrafico}</h2>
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
        <Origens origens={e.origens} />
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
                  {NOME_APARELHO[d.dispositivo] ?? d.dispositivo} <b>{n(d.visitantes)}</b> <small>{pct(d.visitantes, totalAparelhos)}%</small>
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
