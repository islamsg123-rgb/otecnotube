import type { Metadata } from "next";
import { banco } from "@/lib/dados";
import { estadoAdsense } from "@/lib/adsense";
import { dinheiro, resumirGanhos } from "@/lib/contas-ganhos";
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

export default async function PaginaGanhos({ searchParams }: { searchParams: Promise<{ erro?: string; conectado?: string; atualizado?: string; desconectado?: string }> }) {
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

  const [lista, est] = await Promise.all([banco.ganhos(90), banco.estatisticas(28)]);
  const r = resumirGanhos(lista);
  const titulos = await banco.titulosPorCaminhos(est.paginas.map((p) => p.caminho));
  // Estimativa por matéria: leituras contadas pelo site × RPM do mês (o AdSense não informa ganhos por página).
  const porMateria = est.paginas
    .filter((p) => titulos.has(p.caminho))
    .slice(0, 15)
    .map((p) => ({ ...p, titulo: titulos.get(p.caminho)!, estimado: (p.visualizacoes / 1000) * r.rpm }));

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
      {estado.erro && !sp.atualizado && <p className="adm-aviso">Última tentativa de atualizar deu erro: {estado.erro.split(" · ").slice(1).join(" · ")}</p>}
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
        <h2>Quanto cada matéria rende (estimativa, 28 dias)</h2>
        <p className="adm-dica">O AdSense não informa ganhos por página. A estimativa é: leituras da matéria × RPM do mês.</p>
        <div className="adm-tabela">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Matéria</th>
                <th>Visualizações</th>
                <th>Estimado</th>
              </tr>
            </thead>
            <tbody>
              {porMateria.map((p, i) => (
                <tr key={p.caminho}>
                  <td>{i + 1}</td>
                  <td>
                    <a href={p.caminho} target="_blank" className="adm-link">
                      {p.titulo}
                    </a>
                  </td>
                  <td>{n(p.visualizacoes)}</td>
                  <td>{dinheiro(p.estimado, r.moeda)}</td>
                </tr>
              ))}
              {!porMateria.length && (
                <tr>
                  <td colSpan={4}>Ainda sem leituras contadas.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <form action={desconectarAdsense}>
        <button className="adm-btn sec">Desconectar AdSense</button>
      </form>
    </>
  );
}
