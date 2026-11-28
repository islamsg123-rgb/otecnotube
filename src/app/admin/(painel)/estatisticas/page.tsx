import type { Metadata } from "next";
import Link from "next/link";
import { banco } from "@/lib/dados";
import { lerOnline } from "./acoes";
import { OnlineAgora } from "./OnlineAgora";

export const metadata: Metadata = { title: "Estatísticas" };

const PERIODOS = [7, 28, 90];
const n = (x: number) => x.toLocaleString("pt-BR");
const NOMES_PAGINA: Record<string, string> = { "/": "Página inicial", "/em-alta/": "Em alta", "/explorar/": "Explorar", "/videos/": "Vídeos", "/apps/": "Apps", "/salvos/": "Salvos", "/busca/": "Busca" };

function hojeSP(deslocar = 0) {
  const d = new Date(Date.now() - deslocar * 864e5);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

function Variacao({ agora, antes }: { agora: number; antes: number }) {
  if (!antes) return <small className="adm-var">sem comparação ainda</small>;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% vs. período anterior
    </small>
  );
}

function Barras({ itens, chave }: { itens: { nome: React.ReactNode; valor: number; extra?: string }[]; chave: string }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  const soma = itens.reduce((a, i) => a + i.valor, 0) || 1;
  return (
    <ul className="adm-barras">
      {itens.map((i, k) => (
        <li key={`${chave}-${k}`}>
          <div className="rot">
            <span>{i.nome}</span>
            <b>
              {n(i.valor)} <small>({Math.round((i.valor / soma) * 100)}%)</small>
            </b>
          </div>
          <div className="trilho">
            <span style={{ width: `${(i.valor / max) * 100}%` }} />
          </div>
          {i.extra && <small className="adm-sub">{i.extra}</small>}
        </li>
      ))}
      {!itens.length && <li className="adm-dica">Ainda sem dados.</li>}
    </ul>
  );
}

export default async function PaginaEstatisticas({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const sp = await searchParams;
  const dias = PERIODOS.includes(Number(sp.dias)) ? Number(sp.dias) : 28;
  const e = await banco.estatisticas(dias);
  const [titulos, online] = await Promise.all([banco.titulosPorCaminhos(e.paginas.map((p) => p.caminho)), lerOnline()]);

  // Preenche os dias sem visita com zero, para o gráfico não ter buracos.
  const porDia = new Map(e.porDia.map((d) => [d.dia.slice(0, 10), d]));
  const serie = Array.from({ length: dias }, (_, i) => {
    const dia = hojeSP(dias - 1 - i);
    return { dia, visitantes: porDia.get(dia)?.visitantes ?? 0, visualizacoes: porDia.get(dia)?.visualizacoes ?? 0 };
  });
  const hoje = serie[serie.length - 1];
  const ontem = serie[serie.length - 2] ?? { visitantes: 0, visualizacoes: 0 };
  const maxDia = Math.max(1, ...serie.map((d) => d.visualizacoes));
  const media = Math.round(e.total.visitantes / dias);
  const rotuloDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const semana = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short" });

  return (
    <>
      <div className="adm-topo">
        <h1>Estatísticas</h1>
        <nav className="adm-periodo">
          {PERIODOS.map((p) => (
            <Link key={p} href={`/admin/estatisticas/?dias=${p}`} className={p === dias ? "on" : ""}>
              {p} dias
            </Link>
          ))}
        </nav>
      </div>
      <OnlineAgora inicial={online} />

      <details className="adm-cartao adm-como">
        <summary>Como estes números são contados</summary>
        <ul>
          <li>
            <b>Visualização</b>: cada página aberta por uma pessoa. Abrir a mesma página de novo, ou voltar para a página inicial, conta outra visualização (o Google Analytics
            conta do mesmo jeito).
          </li>
          <li>
            <b>Visitante</b>: cada aparelho diferente em cada dia. Quem volta no mesmo dia não conta de novo. Na tabela de páginas, <b>Pessoas</b> é quantos aparelhos diferentes
            abriram aquela página no dia.
          </li>
          <li>
            <b>Online agora</b>: aparelhos com o site aberto e à vista nos últimos 3 minutos (o site avisa a cada minuto).
          </li>
          <li>
            <b>Fica de fora</b>: robôs do Google e de outros buscadores, ferramentas de teste, páginas que o navegador pré-carrega sem a pessoa abrir, o endereço de teste da
            Vercel e quem já abriu este painel no aparelho (você e a equipe).
          </li>
          <li>
            A contagem é do próprio site e não guarda IP nem nada pessoal. Começou em 28/11/2026. Antes dessa data, os números estão no Google Analytics, que pode dar valores um
            pouco diferentes (ele também perde quem usa bloqueador de anúncios).
          </li>
        </ul>
      </details>

      <div className="adm-numeros">
        <div className="adm-cartao">
          <small>Visitantes hoje</small>
          <strong>{n(hoje.visitantes)}</strong>
          <small className="adm-var">ontem: {n(ontem.visitantes)}</small>
        </div>
        <div className="adm-cartao">
          <small>Visitantes em {dias} dias</small>
          <strong>{n(e.total.visitantes)}</strong>
          <Variacao agora={e.total.visitantes} antes={e.anterior.visitantes} />
        </div>
        <div className="adm-cartao">
          <small>Média por dia</small>
          <strong>{n(media)}</strong>
          <small className="adm-var">visitantes/dia</small>
        </div>
        <div className="adm-cartao">
          <small>Visualizações em {dias} dias</small>
          <strong>{n(e.total.visualizacoes)}</strong>
          <Variacao agora={e.total.visualizacoes} antes={e.anterior.visualizacoes} />
        </div>
      </div>

      <div className="adm-cartao">
        <h2>Acessos por dia</h2>
        <div className="adm-legenda">
          <span className="vis">Visualizações</span>
          <span className="pes">Visitantes</span>
        </div>
        <div className={`adm-grafico ${dias > 28 ? "denso" : ""}`}>
          {serie.map((d, i) => (
            <div key={d.dia} className="col" title={`${rotuloDia(d.dia)}: ${n(d.visitantes)} visitantes, ${n(d.visualizacoes)} visualizações`}>
              <div className="barra">
                <span className="vis" style={{ height: `${(d.visualizacoes / maxDia) * 100}%` }} />
                <span className="pes" style={{ height: `${(d.visitantes / maxDia) * 100}%` }} />
              </div>
              <small>{(serie.length - 1 - i) % (dias <= 7 ? 1 : dias <= 28 ? 7 : 15) === 0 ? (dias <= 7 ? semana(d.dia) : rotuloDia(d.dia)) : ""}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="adm-duas">
        <div className="adm-cartao">
          <h2>De onde vieram</h2>
          <Barras chave="o" itens={e.origens.map((o) => ({ nome: o.origem, valor: o.visitantes || o.visualizacoes }))} />
        </div>
        <div className="adm-cartao">
          <h2>Aparelhos</h2>
          <Barras
            chave="d"
            itens={e.dispositivos.map((d) => ({
              nome: d.dispositivo === "celular" ? "📱 Celular" : d.dispositivo === "tablet" ? "📲 Tablet" : "💻 Computador",
              valor: d.visitantes || d.visualizacoes,
            }))}
          />
        </div>
      </div>

      <div className="adm-cartao">
        <h2>Páginas e matérias mais acessadas</h2>
        <div className="adm-tabela">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Página</th>
                <th>Visualizações</th>
                <th>Pessoas</th>
              </tr>
            </thead>
            <tbody>
              {e.paginas.map((p, i) => (
                <tr key={p.caminho}>
                  <td>{i + 1}</td>
                  <td>
                    <a href={p.caminho} target="_blank" className="adm-link">
                      {titulos.get(p.caminho) ?? NOMES_PAGINA[p.caminho] ?? p.caminho}
                    </a>
                    <div className="adm-sub">{p.caminho}</div>
                  </td>
                  <td>{n(p.visualizacoes)}</td>
                  <td>{n(p.visitantes)}</td>
                </tr>
              ))}
              {!e.paginas.length && (
                <tr>
                  <td colSpan={4}>Ainda sem acessos contados. Abra o site em outra aba para ver o primeiro aparecer aqui.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
