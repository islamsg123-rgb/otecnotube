import type { Metadata } from "next";
import Link from "next/link";
import { banco, configuracoes } from "@/lib/dados";
import { diaSP } from "@/lib/contas-ganhos";
import { Grafico } from "@/components/admin/Grafico";
import { ETAPAS_APPS } from "@/lib/eventos";
import type { EventoDia } from "@/lib/tipos";
import { videosDoCanal } from "@/lib/youtube";
import { Expandir } from "../estatisticas/Expandir";

export const metadata: Metadata = { title: "Cliques e uso" };

const PERIODOS = [7, 28, 90];
const n = (x: number) => Math.round(x).toLocaleString("pt-BR");
const pct = (a: number, b: number) => (b ? `${Math.min(100, Math.round((a / b) * 100))}%` : "—");
const rotuloDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

type Soma = { cliques: number; pessoas: number };
const vazio = (): Soma => ({ cliques: 0, pessoas: 0 });

/** Soma os eventos de um tipo (e alvo, se dado) dentro do período. */
function somar(lista: EventoDia[], tipo: string, alvo?: string): Soma {
  const s = vazio();
  for (const e of lista) if (e.tipo === tipo && (alvo === undefined ? e.alvo === "" : e.alvo === alvo)) (s.cliques += e.cliques), (s.pessoas += e.pessoas);
  return s;
}

/** Alvos de um tipo, do mais clicado para o menos. */
function porAlvo(lista: EventoDia[], tipo: string) {
  const m = new Map<string, Soma>();
  for (const e of lista) {
    if (e.tipo !== tipo || e.alvo === "") continue;
    const s = m.get(e.alvo) ?? vazio();
    s.cliques += e.cliques;
    s.pessoas += e.pessoas;
    m.set(e.alvo, s);
  }
  return [...m].map(([alvo, s]) => ({ alvo, ...s })).sort((a, b) => b.pessoas - a.pessoas || b.cliques - a.cliques);
}

function Variacao({ agora, antes }: { agora: number; antes: number }) {
  if (!antes) return <small className="adm-var">{agora ? "começou a contar agora" : "ainda sem dados"}</small>;
  const p = Math.round(((agora - antes) / antes) * 100);
  return (
    <small className={`adm-var ${p >= 0 ? "sobe" : "desce"}`}>
      {p >= 0 ? "▲" : "▼"} {Math.abs(p)}% vs. período anterior
    </small>
  );
}

function Barras({ itens, limite = 8 }: { itens: { nome: React.ReactNode; valor: number; extra?: string }[]; limite?: number }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <Expandir total={itens.length} limite={limite}>
      <ul className="adm-barras">
        {itens.map((i, k) => (
          <li key={k} className={k >= limite ? "extra" : undefined}>
            <div className="rot">
              <span>{i.nome}</span>
              <b>{n(i.valor)}</b>
            </div>
            <div className="trilho">
              <span style={{ width: `${(i.valor / max) * 100}%` }} />
            </div>
            {i.extra && <small className="adm-sub">{i.extra}</small>}
          </li>
        ))}
        {!itens.length && <li className="adm-dica">Ainda sem cliques neste período.</li>}
      </ul>
    </Expandir>
  );
}

export default async function PaginaUso({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const sp = await searchParams;
  const dias = PERIODOS.includes(Number(sp.dias)) ? Number(sp.dias) : 28;
  const [todos, est, config] = await Promise.all([banco.eventos(dias * 2), banco.estatisticas(dias), configuracoes()]);
  const inicio = diaSP(dias - 1);
  const atual = todos.filter((e) => e.dia >= inicio);
  const antes = todos.filter((e) => e.dia < inicio);
  const pessoasNaPagina = (c: string) => est.paginas.find((p) => p.caminho === c)?.visitantes ?? 0;

  const serie = (tipo: string) =>
    Array.from({ length: dias }, (_, i) => {
      const dia = diaSP(dias - 1 - i);
      const s = somar(
        atual.filter((e) => e.dia === dia),
        tipo,
      );
      return { dia, valor: s.cliques, valor2: s.pessoas, titulo: `${rotuloDia(dia)}: ${n(s.pessoas)} pessoas, ${n(s.cliques)} cliques` };
    });

  // Tecpro
  const tecpro = somar(atual, "tecpro");
  const tecproAntes = somar(antes, "tecpro");
  const cursos = porAlvo(atual, "tecpro");
  const noExplorar = pessoasNaPagina("/explorar/");

  // Apps
  const apps = somar(atual, "app");
  const appsAntes = somar(antes, "app");

  // Vídeos
  const videos = somar(atual, "video");
  const videosAntes = somar(antes, "video");
  const youtube = somar(atual, "video_yt");
  const naAbaVideos = pessoasNaPagina("/videos/");
  // Nome do vídeo: título do YouTube (últimos vídeos do canal); os de antes eram Reels do Instagram.
  const titulos = new Map((await videosDoCanal(config.youtubeCanalId, "2000-01-01")).map((v) => [v.id, v.titulo]));
  const nomeReel = (codigo: string) => titulos.get(codigo)?.slice(0, 70) ?? `Vídeo ${codigo}`;
  const linkVideo = (codigo: string) => (titulos.has(codigo) ? `https://www.youtube.com/watch?v=${codigo}` : `https://www.instagram.com/reel/${codigo}/`);
  const reels = porAlvo(atual, "video");
  const igPorReel = new Map(porAlvo(atual, "video_yt").map((r) => [r.alvo, r]));

  return (
    <>
      <div className="adm-topo">
        <h1>Cliques e uso</h1>
        <nav className="adm-periodo">
          {PERIODOS.map((p) => (
            <Link key={p} href={`/admin/uso/?dias=${p}`} className={p === dias ? "on" : ""}>
              {p} dias
            </Link>
          ))}
        </nav>
      </div>

      <details className="adm-cartao adm-como">
        <summary>Como estes números são contados</summary>
        <ul>
          <li>
            <b>Pessoas</b>: aparelhos diferentes em cada dia. Quem clica 3 vezes no mesmo dia conta 1 pessoa e 3 cliques.
          </li>
          <li>
            <b>Tecpro</b>: cada toque num curso ou no botão “Ver mais cursos” da seção Cursos gratuitos (aba Explorar).
          </li>
          <li>
            <b>Apps</b>: quem abriu cada app, quem chegou na parte principal (usar a IA no currículo, enviar a foto no 3x4) e quem baixou o resultado.
          </li>
          <li>
            <b>Vídeos</b>: cada vídeo que aparece na tela cheia (o que a pessoa tocou e os que ela arrastou para ver). O YouTube não informa ao site se o vídeo foi visto até o fim.
          </li>
          <li>Fica de fora o mesmo que nas Estatísticas: robôs, testes e você e a equipe. Nada pessoal é guardado. Começou em 29/11/2026.</li>
        </ul>
      </details>

      <div className="adm-numeros uso-destaques">
        <a href="#tecpro" className="adm-cartao uso-tecpro">
          <small>Foram para a Tecpro</small>
          <strong>{n(tecpro.pessoas)}</strong>
          <small className="adm-var">
            pessoas · {n(tecpro.cliques)} {tecpro.cliques === 1 ? "clique" : "cliques"}
          </small>
          <Variacao agora={tecpro.pessoas} antes={tecproAntes.pessoas} />
        </a>
        <a href="#apps" className="adm-cartao uso-apps">
          <small>Usaram os apps</small>
          <strong>{n(apps.pessoas)}</strong>
          <small className="adm-var">pessoas abriram pelo menos 1 app</small>
          <Variacao agora={apps.pessoas} antes={appsAntes.pessoas} />
        </a>
        <a href="#videos" className="adm-cartao uso-videos">
          <small>Assistiram vídeos</small>
          <strong>{n(videos.pessoas)}</strong>
          <small className="adm-var">pessoas · {n(videos.cliques)} vídeos vistos</small>
          <Variacao agora={videos.pessoas} antes={videosAntes.pessoas} />
        </a>
      </div>

      {/* ---------- Tecpro ---------- */}
      <section id="tecpro" className="uso-secao">
        <h2 className="uso-titulo">
          <span className="uso-bolinha uso-tecpro" /> Tecpro (Cursos gratuitos do Explorar)
        </h2>
        <div className="adm-numeros">
          <div className="adm-cartao">
            <small>Pessoas que foram</small>
            <strong>{n(tecpro.pessoas)}</strong>
          </div>
          <div className="adm-cartao">
            <small>Cliques</small>
            <strong>{n(tecpro.cliques)}</strong>
          </div>
          <div className="adm-cartao">
            <small>De quem abriu o Explorar</small>
            <strong>{pct(tecpro.pessoas, noExplorar)}</strong>
            <small className="adm-var">{n(noExplorar)} {noExplorar === 1 ? "pessoa abriu" : "pessoas abriram"} o Explorar</small>
          </div>
        </div>
        <div className="adm-duas">
          <div className="adm-cartao">
            <h3>Por dia</h3>
            <div className="adm-legenda">
              <span className="vis">Cliques</span>
              <span className="pes">Pessoas</span>
            </div>
            <Grafico pontos={serie("tecpro")} altura={170} />
          </div>
          <div className="adm-cartao">
            <h3>Cursos mais procurados</h3>
            <Barras itens={cursos.map((c) => ({ nome: c.alvo, valor: c.pessoas, extra: `${n(c.cliques)} ${c.cliques === 1 ? "clique" : "cliques"}` }))} />
            <p className="adm-dica" style={{ marginTop: 10 }}>
              Número = pessoas. Para trocar os cursos: <Link href="/admin/configuracoes/#cursos">Configurações › Cursos gratuitos</Link>.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Apps ---------- */}
      <section id="apps" className="uso-secao">
        <h2 className="uso-titulo">
          <span className="uso-bolinha uso-apps" /> Apps
        </h2>
        <p className="adm-dica">
          {n(pessoasNaPagina("/apps/"))} pessoas abriram a vitrine de Apps no período. Abaixo, o caminho de cada app, do começo ao fim (em pessoas).
        </p>
        <div className="adm-duas">
          {ETAPAS_APPS.map((a) => {
            const etapas = a.etapas.map((e) => ({ ...e, ...somar(atual, "app", e.id) }));
            const base = etapas[0].pessoas;
            return (
              <div key={a.app} className="adm-cartao">
                <h3>
                  <a href={a.caminho} target="_blank" className="adm-link">
                    {a.nome} ↗
                  </a>
                </h3>
                <ol className="uso-funil">
                  {etapas.map((e, i) => (
                    <li key={e.id}>
                      <div className="rot">
                        <span>{e.nome}</span>
                        <b>{n(e.pessoas)}</b>
                      </div>
                      <div className="trilho">
                        <span style={{ width: `${base ? (e.pessoas / base) * 100 : 0}%` }} />
                      </div>
                      <small className="adm-sub">
                        {i === 0 ? `${n(e.cliques)} ${e.cliques === 1 ? "abertura" : "aberturas"}` : `${pct(e.pessoas, base)} de quem entrou · ${n(e.cliques)} ${e.cliques === 1 ? "vez" : "vezes"}`}
                      </small>
                    </li>
                  ))}
                </ol>
                {(() => {
                  const leu = somar(atual, "app", `${a.app}:materia`);
                  const botao = somar(atual, "app", `${a.app}:botao`);
                  return (
                    <p className="adm-sub" style={{ marginTop: 10 }}>
                      <a href={a.materia} target="_blank" className="adm-link">
                        Matéria do app ↗
                      </a>
                      : {n(leu.pessoas)} {leu.pessoas === 1 ? "pessoa abriu" : "pessoas abriram"} · {n(botao.pessoas)} tocaram em usar o app ({pct(botao.pessoas, leu.pessoas)})
                    </p>
                  );
                })()}
              </div>
            );
          })}
        </div>
        <div className="adm-cartao">
          <h3>Pessoas nos apps por dia</h3>
          <div className="adm-legenda">
            <span className="vis">Ações</span>
            <span className="pes">Pessoas</span>
          </div>
          <Grafico pontos={serie("app")} altura={150} />
        </div>
      </section>

      {/* ---------- Vídeos ---------- */}
      <section id="videos" className="uso-secao">
        <h2 className="uso-titulo">
          <span className="uso-bolinha uso-videos" /> Vídeos
        </h2>
        <div className="adm-numeros">
          <div className="adm-cartao">
            <small>Abriram a aba Vídeos</small>
            <strong>{n(naAbaVideos)}</strong>
            <small className="adm-var">pessoas</small>
          </div>
          <div className="adm-cartao">
            <small>Assistiram (tela cheia)</small>
            <strong>{n(videos.pessoas)}</strong>
            <small className="adm-var">{pct(videos.pessoas, naAbaVideos)} de quem abriu a aba</small>
          </div>
          <div className="adm-cartao">
            <small>Vídeos vistos por pessoa</small>
            <strong>{videos.pessoas ? (videos.cliques / videos.pessoas).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—"}</strong>
            <small className="adm-var">{n(videos.cliques)} no total</small>
          </div>
          <div className="adm-cartao">
            <small>Foram para o YouTube</small>
            <strong>{n(youtube.pessoas)}</strong>
            <small className="adm-var">{n(youtube.cliques)} {youtube.cliques === 1 ? "clique" : "cliques"} em “Abrir no YouTube”</small>
          </div>
        </div>
        <div className="adm-duas">
          <div className="adm-cartao">
            <h3>Por dia</h3>
            <div className="adm-legenda">
              <span className="vis">Vídeos vistos</span>
              <span className="pes">Pessoas</span>
            </div>
            <Grafico pontos={serie("video")} altura={170} />
          </div>
          <div className="adm-cartao">
            <h3>Vídeos mais vistos</h3>
            <Barras
              itens={reels.map((r) => {
                const ig = igPorReel.get(r.alvo);
                return {
                  nome: (
                    <a href={linkVideo(r.alvo)} target="_blank" rel="noopener" className="adm-link">
                      {nomeReel(r.alvo)}
                    </a>
                  ),
                  valor: r.pessoas,
                  extra: `${n(r.cliques)} ${r.cliques === 1 ? "vez" : "vezes"} na tela${ig ? ` · ${n(ig.pessoas)} foram ao YouTube` : ""}`,
                };
              })}
            />
            <p className="adm-dica" style={{ marginTop: 10 }}>
              Número = pessoas que viram o vídeo na tela cheia.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
