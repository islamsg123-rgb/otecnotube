import type { Metadata } from "next";
import Link from "next/link";
import { banco, destaquesDoTopo } from "@/lib/dados";
import { estadoAdsense } from "@/lib/adsense";
import { diaSP, dinheiro, resumirGanhos } from "@/lib/contas-ganhos";
import { Grafico } from "@/components/admin/Grafico";
import { IconeAdm } from "@/components/admin/MenuAdmin";
import { lerOnline } from "./estatisticas/acoes";
import { OnlineAgora } from "./estatisticas/OnlineAgora";
import { CapasPequenas } from "@/components/admin/CapasPequenas";

export const metadata: Metadata = { title: "Visão geral" };

const n = (x: number) => Math.round(x).toLocaleString("pt-BR");
const rotuloDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Variacao({ agora, antes, sufixo = "vs. ontem" }: { agora: number; antes: number; sufixo?: string }) {
  if (!antes) return <small className="adm-var">ontem: 0</small>;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% {sufixo}
    </small>
  );
}

type Alerta = { tipo: "erro" | "aviso"; texto: React.ReactNode; detalhe?: React.ReactNode };

export default async function VisaoGeral() {
  const [online, e30, e7, e2, estado, destaques, { posts: publicados }, erros] = await Promise.all([
    lerOnline(),
    banco.estatisticas(30),
    banco.estatisticas(7),
    banco.estatisticas(2),
    estadoAdsense(),
    destaquesDoTopo(30),
    banco.listarAdmin({ status: "publicado", limite: 500 }),
    banco.erros404(7, 5).catch(() => []),
  ]);
  const eventosHoje = await banco.eventos(7).catch(() => []);
  const tecpro = (desde: string) => eventosHoje.filter((x) => x.tipo === "tecpro" && x.alvo === "" && x.dia >= desde).reduce((s, x) => s + x.pessoas, 0);
  const ganhos = estado.conectado ? resumirGanhos(await banco.ganhos(90).catch(() => [])) : null;

  // Acessos por dia (30 dias), com zero nos dias sem visita.
  const porDia = new Map(e30.porDia.map((d) => [d.dia.slice(0, 10), d]));
  const serie = Array.from({ length: 30 }, (_, i) => {
    const dia = diaSP(29 - i);
    return { dia, visitantes: porDia.get(dia)?.visitantes ?? 0, visualizacoes: porDia.get(dia)?.visualizacoes ?? 0 };
  });
  const hoje = serie[29];
  const ontem = serie[28];

  // Matérias: títulos, destaques e estimativa de ganhos.
  const caminhos = [...new Set([...e7.paginas, ...e2.paginas].map((p) => p.caminho))];
  const titulos = await banco.titulosPorCaminhos(caminhos);
  const ehMateria = (c: string) => titulos.has(c) && c !== "/";
  const rpm = ganhos?.rpm ?? 0;
  const top5 = e7.paginas.filter((p) => ehMateria(p.caminho)).slice(0, 5);
  const naCapa = new Set(destaques.map((p) => p.caminho));
  const foraDosDestaques = e2.paginas.filter((p) => ehMateria(p.caminho) && !naCapa.has(p.caminho)).slice(0, 5);

  // Alertas.
  const alertas: Alerta[] = [];
  for (const e of erros) {
    alertas.push({
      tipo: "erro",
      texto: (
        <>
          <b>{e.caminho}</b> deu &quot;página não encontrada&quot; {e.vezes} {e.vezes === 1 ? "vez" : "vezes"} na semana.{" "}
          <Link href={`/admin/redirecionamentos/?origem=${encodeURIComponent(e.caminho)}`}>Criar redirecionamento</Link>
        </>
      ),
      detalhe: e.origem ? `Veio de: ${e.origem}` : undefined,
    });
  }
  const materias = publicados.filter((p) => p.tipo === "post");
  const semImagem = materias.filter((p) => !p.capaUrl);
  const semDescricao = materias.filter((p) => !p.seoDescricao?.trim() && !p.resumo?.trim());
  const listaCurta = (xs: typeof materias) => (
    <>
      {xs.slice(0, 3).map((p, i) => (
        <span key={p.id}>
          {i > 0 && " · "}
          <Link href={`/admin/posts/${p.id}/`}>{p.titulo.length > 50 ? `${p.titulo.slice(0, 50)}…` : p.titulo}</Link>
        </span>
      ))}
      {xs.length > 3 && ` e mais ${xs.length - 3}`}
    </>
  );
  if (semImagem.length)
    alertas.push({ tipo: "aviso", texto: `${semImagem.length} ${semImagem.length === 1 ? "matéria está" : "matérias estão"} sem imagem de capa.`, detalhe: listaCurta(semImagem) });
  if (semDescricao.length)
    alertas.push({
      tipo: "aviso",
      texto: `Dica: ${semDescricao.length} ${semDescricao.length === 1 ? "matéria não tem" : "matérias não têm"} resumo. O Google mostra o começo do texto no lugar; um resumo bem escrito costuma trazer mais cliques.`,
      detalhe: listaCurta(semDescricao),
    });
  const media7 = serie.slice(21, 28).reduce((a, d) => a + d.visitantes, 0) / 7;
  if (media7 >= 20 && ontem.visitantes < media7 * 0.6)
    alertas.push({ tipo: "erro", texto: `Os acessos caíram: ontem foram ${n(ontem.visitantes)} visitantes, contra média de ${n(media7)} por dia na semana anterior.` });
  if (ganhos && ganhos.media7 > 0 && ganhos.ontem.ganhos < ganhos.media7 * 0.6)
    alertas.push({
      tipo: "erro",
      texto: `Os ganhos caíram: ontem foram ${dinheiro(ganhos.ontem.ganhos, ganhos.moeda)}, contra média de ${dinheiro(ganhos.media7, ganhos.moeda)} por dia.`,
    });

  return (
    <>
      <div className="adm-topo">
        <h1>Visão geral</h1>
        <div className="adm-atalhos">
          <Link href="/admin/posts/novo/" className="adm-btn">
            <IconeAdm nome="nova" /> Nova matéria
          </Link>
          <Link href="/admin/inicio/" className="adm-btn sec">
            Ordenar destaques
          </Link>
          <Link href="/admin/configuracoes/#videos" className="adm-btn sec">
            Vídeos
          </Link>
        </div>
      </div>

      {/* 1. Resumo do dia */}
      <div>
        <div className="adm-numeros adm-resumo" style={{ marginBottom: 14 }}>
          <OnlineAgora inicial={online} compacto />
          <div className="adm-cartao">
            <small>Visitantes hoje</small>
            <strong>{n(hoje.visitantes)}</strong>
            <Variacao agora={hoje.visitantes} antes={ontem.visitantes} />
          </div>
          <Link href="/admin/uso/" className="adm-cartao adm-cartao-link">
            <small>Foram para a Tecpro hoje</small>
            <strong>{n(tecpro(diaSP(0)))}</strong>
            <small className="adm-var">7 dias: {n(tecpro(diaSP(6)))} pessoas →</small>
          </Link>
          <div className={`adm-cartao ${ganhos ? "adm-num-dinheiro" : ""}`}>
            <small>Ganhos hoje</small>
            {ganhos ? (
              <>
                <strong>{dinheiro(ganhos.hoje.ganhos, ganhos.moeda)}</strong>
                <small className="adm-var">ontem: {dinheiro(ganhos.ontem.ganhos, ganhos.moeda)}</small>
              </>
            ) : (
              <>
                <strong>—</strong>
                <Link href="/admin/ganhos/" className="adm-var">
                  Conectar o AdSense →
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Ganhos */}
      {ganhos && (
        <div className="adm-cartao">
          <div className="adm-cab">
            <h2>Ganhos</h2>
            <Link href="/admin/ganhos/">Ver detalhes →</Link>
          </div>
          <div className="adm-numeros adm-num-dinheiro">
            <div className="adm-cartao">
              <small>Este mês</small>
              <strong>{dinheiro(ganhos.mes.ganhos, ganhos.moeda)}</strong>
              <small className="adm-var">previsão no ritmo atual: {dinheiro(ganhos.previsaoMes, ganhos.moeda)}</small>
            </div>
            <div className="adm-cartao">
              <small>CPC</small>
              <strong>{dinheiro(ganhos.cpc, ganhos.moeda)}</strong>
              <small className="adm-var">por clique · hoje: {dinheiro(ganhos.cpcHoje, ganhos.moeda)}</small>
            </div>
            <div className="adm-cartao">
              <small>RPM</small>
              <strong>{dinheiro(ganhos.rpm, ganhos.moeda)}</strong>
              <small className="adm-var">a cada mil visualizações</small>
            </div>
          </div>
          <Grafico verde altura={150} pontos={ganhos.serie.map((d) => ({ dia: d.dia, valor: d.ganhos, titulo: `${rotuloDia(d.dia)}: ${dinheiro(d.ganhos, ganhos.moeda)}` }))} />
        </div>
      )}

      {!ganhos && estado.configurado && (
        <p className="adm-aviso">
          Falta só um passo para ver os ganhos aqui: <Link href="/admin/ganhos/">conectar o AdSense</Link>.
        </p>
      )}

      {/* 3. Acessos */}
      <div className="adm-duas">
        <div className="adm-cartao">
          <div className="adm-cab">
            <h2>Acessos (30 dias)</h2>
            <Link href="/admin/estatisticas/">Ver detalhes →</Link>
          </div>
          <div className="adm-legenda">
            <span className="vis">Visualizações</span>
            <span className="pes">Visitantes</span>
          </div>
          <Grafico
            altura={150}
            pontos={serie.map((d) => ({ dia: d.dia, valor: d.visualizacoes, valor2: d.visitantes, titulo: `${rotuloDia(d.dia)}: ${n(d.visitantes)} visitantes, ${n(d.visualizacoes)} visualizações` }))}
          />
        </div>
        <div className="adm-cartao">
          <h2>De onde vêm (30 dias)</h2>
          <ul className="adm-mini-lista">
            {e30.origens.slice(0, 6).map((o, i) => (
              <li key={o.origem}>
                <span className="pos">{i + 1}</span>
                <span>{o.origem}</span>
                <b>
                  {n(o.visitantes)} <small>{Math.round((o.visitantes / Math.max(1, e30.total.visitantes)) * 100)}%</small>
                </b>
              </li>
            ))}
            {!e30.origens.length && <li className="adm-dica">Ainda sem dados.</li>}
          </ul>
        </div>
      </div>

      {/* 4. Matérias */}
      <div className="adm-duas">
        <div className="adm-cartao">
          <h2>Mais lidas da semana</h2>
          {rpm > 0 && <p className="adm-dica">Com a estimativa do que cada uma rendeu (leituras × RPM).</p>}
          <ul className="adm-mini-lista">
            {top5.map((p, i) => (
              <li key={p.caminho}>
                <span className="pos">{i + 1}</span>
                <a href={p.caminho} target="_blank" className="adm-link">
                  {titulos.get(p.caminho)}
                </a>
                <b>
                  {n(p.visualizacoes)}
                  {rpm > 0 && <small>≈ {dinheiro((p.visualizacoes / 1000) * rpm, ganhos!.moeda)}</small>}
                </b>
              </li>
            ))}
            {!top5.length && <li className="adm-dica">Ainda sem leituras contadas.</li>}
          </ul>
        </div>
        <div className="adm-cartao">
          <div className="adm-cab">
            <h2>Em alta, mas fora dos destaques</h2>
            <Link href="/admin/inicio/">Pôr nos destaques →</Link>
          </div>
          <p className="adm-dica">Matérias muito lidas hoje e ontem que não estão no topo da página inicial.</p>
          <ul className="adm-mini-lista">
            {foraDosDestaques.map((p, i) => (
              <li key={p.caminho}>
                <span className="pos">{i + 1}</span>
                <a href={p.caminho} target="_blank" className="adm-link">
                  {titulos.get(p.caminho)}
                </a>
                <b>{n(p.visualizacoes)}</b>
              </li>
            ))}
            {!foraDosDestaques.length && <li className="adm-dica">Nenhuma agora: as mais lidas já estão nos destaques.</li>}
          </ul>
        </div>
      </div>

      {/* 5. Alertas */}
      <div className="adm-cartao">
        <h2>Alertas</h2>
        <ul className="adm-alertas">
          {alertas.map((a, i) => (
            <li key={i} className={a.tipo}>
              <span aria-hidden="true">{a.tipo === "erro" ? "⚠️" : "💡"}</span>
              <div>
                {a.texto}
                {a.detalhe && <small>{a.detalhe}</small>}
              </div>
            </li>
          ))}
          <CapasPequenas materias={materias.filter((p) => p.capaUrl).slice(0, 40).map((p) => ({ id: p.id, titulo: p.titulo, capaUrl: p.capaUrl! }))} />
          {!alertas.length && (
            <li className="ok">
              <span aria-hidden="true">✅</span>
              <div>Tudo certo: nenhuma página com erro, nenhuma matéria sem imagem ou descrição e nenhuma queda de acessos.</div>
            </li>
          )}
        </ul>
      </div>
    </>
  );
}
