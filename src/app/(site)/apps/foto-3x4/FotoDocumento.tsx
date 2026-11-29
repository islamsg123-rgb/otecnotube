"use client";
import { contarEvento } from "@/lib/evento-cliente";

import { useEffect, useRef, useState } from "react";
import {
  AJUSTE_INICIAL,
  CHAVES,
  ESTADO_INICIAL,
  FUNDOS,
  PAPEIS,
  TIPOS,
  apagar,
  desenhar,
  guardar,
  montarFolha,
  pegar,
  tipoPorId,
  type Estado,
} from "@/lib/foto3x4";

/** O app fica dividido em 3 páginas de verdade (troca com carregamento completo),
 * para o Google poder mostrar o anúncio de tela cheia (vinheta) entre elas. */
export const PARTES = ["/apps/foto-3x4/", "/apps/foto-3x4/ajustar/", "/apps/foto-3x4/baixar/"];
const ETAPAS = ["Escolher a foto", "Ajustar", "Baixar"];
const LADO_MAX = 1600;

function ir(url: string) {
  window.location.href = url;
}

/** Abre a foto do aparelho já virada do jeito certo e no máximo 1600 px. */
async function lerArquivo(arquivo: File): Promise<Blob> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("foto"))), "image/jpeg", 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function blobParaCanvas(b: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(b);
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  bmp.close?.();
  return c;
}

const canvasParaBlob = (c: HTMLCanvasElement, tipo = "image/png", q?: number) =>
  new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("canvas"))), tipo, q));

function baixar(c: HTMLCanvasElement, nome: string) {
  contarEvento("app", "foto-3x4:baixou");
  c.toBlob(
    (b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },
    "image/jpeg",
    0.95,
  );
}

function Passos({ atual }: { atual: number }) {
  return (
    <ol className="cvg-passos f3-passos" aria-label="Etapas">
      {ETAPAS.map((n, i) => (
        <li key={n}>
          <button type="button" className={i === atual ? "on" : i < atual ? "feito" : ""} disabled={i >= atual} onClick={() => ir(PARTES[i])}>
            <b>{i < atual ? "✓" : i + 1}</b> {n}
          </button>
        </li>
      ))}
    </ol>
  );
}

export function FotoDocumento({ parte, anuncio }: { parte: number; anuncio?: React.ReactNode }) {
  return (
    <div className="cvg f3">
      <Passos atual={parte} />
      {parte === 0 && <Escolher anuncio={anuncio} />}
      {parte === 1 && <Ajustar anuncio={anuncio} />}
      {parte === 2 && <Baixar anuncio={anuncio} />}
    </div>
  );
}

/* ---------- 1) Escolher tipo e foto ---------- */

function Escolher({ anuncio }: { anuncio?: React.ReactNode }) {
  const [tipo, setTipo] = useState("3x4");
  const [temAnterior, setTemAnterior] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);

  useEffect(() => {
    pegar<Estado>(CHAVES.estado).then((e) => {
      if (e?.tipo) setTipo(e.tipo);
    });
    pegar<Blob>(CHAVES.original).then((b) => setTemAnterior(!!b));
    contarEvento("app", "foto-3x4:entrou");
  }, []);

  async function escolheu(arquivo?: File) {
    if (!arquivo) return;
    setErro("");
    setOcupado(true);
    try {
      const foto = await lerArquivo(arquivo);
      await apagar(CHAVES.semFundo);
      await guardar(CHAVES.original, foto);
      await guardar(CHAVES.estado, { ...ESTADO_INICIAL, tipo } satisfies Estado);
      contarEvento("app", "foto-3x4:foto");
      ir(PARTES[1]);
    } catch {
      setOcupado(false);
      setErro("Não deu para abrir essa foto. Tente outra (JPG ou PNG).");
    }
  }

  async function continuar() {
    const e = (await pegar<Estado>(CHAVES.estado)) ?? ESTADO_INICIAL;
    await guardar(CHAVES.estado, { ...e, tipo, ajuste: AJUSTE_INICIAL });
    setOcupado(true);
    ir(PARTES[1]);
  }

  return (
    <>
      <section className="card cvg-cartao">
        <h2 className="cvg-titulo">1. Para que é a foto?</h2>
        <div className="f3-tipos" role="radiogroup" aria-label="Tipo de foto">
          {TIPOS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={tipo === t.id} className={`f3-tipo ${tipo === t.id ? "on" : ""}`} onClick={() => setTipo(t.id)}>
              <span className="f3-tipo-forma" style={{ aspectRatio: `${t.px[0]} / ${t.px[1]}` }} aria-hidden="true" />
              <span>
                <b>{t.nome}</b>
                <small>{t.usos}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="card cvg-cartao">
        <h2 className="cvg-titulo">2. Tire ou escolha a foto</h2>
        <ul className="f3-dicas">
          <li>De frente, olhando para a câmera, sem sorrir muito.</li>
          <li>Luz de frente (perto de uma janela), sem sombra no rosto.</li>
          <li>Sem óculos escuros, boné ou chapéu. Cabelo fora dos olhos.</li>
          <li>Peça para alguém tirar, a uns 1,5 metro, mostrando até o peito.</li>
        </ul>
        <div className="cvg-linha">
          <button type="button" className="cvg-btn" disabled={ocupado} onClick={() => camera.current?.click()}>
            📷 Tirar foto agora
          </button>
          <button type="button" className="cvg-btn sec" disabled={ocupado} onClick={() => galeria.current?.click()}>
            Escolher da galeria
          </button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="user" hidden onChange={(e) => escolheu(e.target.files?.[0])} />
        <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => escolheu(e.target.files?.[0])} />
        {temAnterior && !ocupado && (
          <button type="button" className="f3-link" onClick={continuar}>
            Continuar com a foto que já escolhi antes →
          </button>
        )}
        {ocupado && <p className="cvg-dica">Abrindo a foto…</p>}
        {erro && <p className="cvg-erro">{erro}</p>}
        <p className="cvg-privado">🔒 A foto não é enviada para lugar nenhum: tudo acontece no seu aparelho.</p>
      </section>
      {anuncio}
    </>
  );
}

/* ---------- 2) Ajustar ---------- */

function useFoto() {
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null);
  const [semFundo, setSemFundo] = useState<HTMLCanvasElement | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [temSemFundo, setTemSemFundo] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const [b, e, s] = await Promise.all([pegar<Blob>(CHAVES.original), pegar<Estado>(CHAVES.estado), pegar<Blob>(CHAVES.semFundo)]);
      if (!b) return window.location.replace(PARTES[0]);
      setOriginal(await blobParaCanvas(b));
      if (s) setSemFundo(await blobParaCanvas(s));
      setTemSemFundo(!!s);
      setEstado({ ...ESTADO_INICIAL, ...e });
    })();
  }, []);

  return { original, semFundo, setSemFundo, estado, setEstado, temSemFundo };
}

function Ajustar({ anuncio }: { anuncio?: React.ReactNode }) {
  const { original, semFundo, setSemFundo, estado, setEstado, temSemFundo } = useFoto();
  const [trabalhando, setTrabalhando] = useState(false);
  const [pronto, setPronto] = useState(false);
  // Na primeira vez (ainda sem recorte guardado) já mostra o "preparando" desde o início.
  const preparando = trabalhando || (temSemFundo === false && !pronto);
  const [falhou, setFalhou] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const tela = useRef<HTMLCanvasElement>(null);
  const arrasto = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null);
  const feito = useRef(false);

  // Primeira vez: tira o fundo e acha o rosto.
  useEffect(() => {
    if (!original || !estado || temSemFundo !== false || feito.current) return;
    feito.current = true;
    setTrabalhando(true);
    (async () => {
      try {
        const { recortar } = await import("./recorte");
        const r = await recortar(original);
        const novo: Estado = { ...estado, rosto: r.rosto, semFundoOk: !!r.semFundo, fundo: r.semFundo ? estado.fundo : "original", ajuste: AJUSTE_INICIAL };
        if (r.semFundo) {
          setSemFundo(r.semFundo);
          await guardar(CHAVES.semFundo, await canvasParaBlob(r.semFundo));
        } else setFalhou(true);
        if (!r.rosto) setFalhou(true);
        setEstado(novo);
        await guardar(CHAVES.estado, novo);
      } catch (e) {
        console.warn(e);
        setFalhou(true);
        const novo: Estado = { ...estado, fundo: "original" };
        setEstado(novo);
      } finally {
        setTrabalhando(false);
        setPronto(true);
      }
    })();
  }, [original, estado, temSemFundo, setSemFundo, setEstado]);

  const tipo = tipoPorId(estado?.tipo ?? "3x4");

  // Desenha a prévia a cada mudança
  useEffect(() => {
    const c = tela.current;
    if (!c || !original || !estado || preparando) return;
    c.width = tipo.px[0];
    c.height = tipo.px[1];
    desenhar(c.getContext("2d")!, c.width, c.height, tipo, estado, original, semFundo);
  }, [original, semFundo, estado, tipo, preparando]);

  function mudar(p: Partial<Estado>) {
    setEstado((e) => (e ? { ...e, ...p } : e));
  }
  const mudarAjuste = (p: Partial<Estado["ajuste"]>) => setEstado((e) => (e ? { ...e, ajuste: { ...e.ajuste, ...p } } : e));

  function inicio(ev: React.PointerEvent<HTMLCanvasElement>) {
    if (!estado) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    arrasto.current = { x: ev.clientX, y: ev.clientY, ax: estado.ajuste.x, ay: estado.ajuste.y };
  }
  function move(ev: React.PointerEvent<HTMLCanvasElement>) {
    const a = arrasto.current;
    if (!a) return;
    const r = ev.currentTarget.getBoundingClientRect();
    mudarAjuste({ x: a.ax + (ev.clientX - a.x) / r.width, y: a.ay + (ev.clientY - a.y) / r.height });
  }

  async function seguir() {
    if (!estado) return;
    setSaindo(true);
    await guardar(CHAVES.estado, estado);
    ir(PARTES[2]);
  }

  if (!estado || !original)
    return (
      <section className="card cvg-cartao">
        <p className="cvg-dica">Abrindo a sua foto…</p>
      </section>
    );

  return (
    <>
      <section className="card cvg-cartao">
        <h2 className="cvg-titulo">Ajuste a foto {tipo.nome}</h2>
        <div className="f3-ajuste">
          <div className="f3-previa-caixa">
            {preparando ? (
              <div className="f3-carregando" style={{ aspectRatio: `${tipo.px[0]} / ${tipo.px[1]}` }}>
                <span className="f3-giro" aria-hidden="true" />
                <small>Tirando o fundo e centralizando o rosto…</small>
              </div>
            ) : (
              <canvas
                ref={tela}
                className="f3-previa"
                onPointerDown={inicio}
                onPointerMove={move}
                onPointerUp={() => (arrasto.current = null)}
                onPointerCancel={() => (arrasto.current = null)}
                aria-label="Prévia da foto. Arraste para mover."
              />
            )}
            {!preparando && <small className="cvg-dica">Arraste a foto com o dedo para mover.</small>}
          </div>

          <div className="f3-controles">
            <label className="cvg-campo">
              <span>Tamanho do rosto</span>
              <input type="range" min={0.6} max={1.6} step={0.01} value={estado.ajuste.zoom} disabled={preparando} onChange={(e) => mudarAjuste({ zoom: Number(e.target.value) })} />
            </label>
            <div className="f3-setas" aria-label="Mover">
              <button type="button" className="cvg-btn sec" onClick={() => mudarAjuste({ y: estado.ajuste.y - 0.01 })} aria-label="Subir">↑</button>
              <button type="button" className="cvg-btn sec" onClick={() => mudarAjuste({ y: estado.ajuste.y + 0.01 })} aria-label="Descer">↓</button>
              <button type="button" className="cvg-btn sec" onClick={() => mudarAjuste({ x: estado.ajuste.x - 0.01 })} aria-label="Esquerda">←</button>
              <button type="button" className="cvg-btn sec" onClick={() => mudarAjuste({ x: estado.ajuste.x + 0.01 })} aria-label="Direita">→</button>
              <button type="button" className="cvg-btn sec" onClick={() => mudarAjuste(AJUSTE_INICIAL)}>Centralizar</button>
            </div>

            <div className="cvg-campo">
              <span>Fundo</span>
              <div className="f3-fundos">
                {FUNDOS.map((f) => {
                  const bloqueado = f.id !== "original" && !semFundo;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className={`f3-fundo ${estado.fundo === f.id ? "on" : ""}`}
                      disabled={bloqueado || preparando}
                      onClick={() => mudar({ fundo: f.id })}
                      title={f.nome}
                    >
                      <span style={{ background: f.cor || "linear-gradient(135deg,#9aa4b2,#d8dde4)" }} />
                      {f.nome}
                    </button>
                  );
                })}
              </div>
              <small>Para RG, CNH e concursos o mais pedido é o fundo branco.</small>
            </div>

            <label className="cvg-campo">
              <span>Tipo de foto</span>
              <select value={estado.tipo} onChange={(e) => mudar({ tipo: e.target.value, ajuste: AJUSTE_INICIAL })}>
                {TIPOS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {falhou && !preparando && (
          <p className="cvg-aviso">
            {estado.semFundoOk ? "Não achei o rosto direito nesta foto. Ajuste com o tamanho e as setas, ou escolha outra foto de frente." : "Não consegui tirar o fundo desta foto aqui. Dá para usar o fundo original, ou tentar outra foto com fundo mais liso."}
          </p>
        )}

        <div className="cvg-linha f3-acoes">
          <button type="button" className="cvg-btn sec" onClick={() => ir(PARTES[0])}>
            ← Trocar a foto
          </button>
          <button type="button" className="cvg-btn" disabled={preparando || saindo} onClick={seguir}>
            {saindo ? "Abrindo…" : "Ficou boa, continuar →"}
          </button>
        </div>
      </section>
      {anuncio}
    </>
  );
}

/* ---------- 3) Baixar ---------- */

function Baixar({ anuncio }: { anuncio?: React.ReactNode }) {
  const { original, semFundo, estado, temSemFundo } = useFoto();
  const [papel, setPapel] = useState(PAPEIS[0].id);
  const [folha, setFolha] = useState<{ canvas: HTMLCanvasElement; copias: number; url: string } | null>(null);
  const [foto, setFoto] = useState<HTMLCanvasElement | null>(null);
  const [noCurriculo, setNoCurriculo] = useState(false);
  const tipo = tipoPorId(estado?.tipo ?? "3x4");

  useEffect(() => {
    if (!original || !estado || temSemFundo === null) return;
    const c = document.createElement("canvas");
    c.width = tipo.px[0];
    c.height = tipo.px[1];
    desenhar(c.getContext("2d")!, c.width, c.height, tipo, estado, original, semFundo);
    setFoto(c);
  }, [original, semFundo, estado, tipo, temSemFundo]);

  useEffect(() => {
    if (!foto || !tipo.folha) return;
    const p = PAPEIS.find((x) => x.id === papel) ?? PAPEIS[0];
    const f = montarFolha(foto, tipo, p.cm);
    const url = f.canvas.toDataURL("image/jpeg", 0.85);
    setFolha({ ...f, url });
  }, [foto, papel, tipo]);

  function usarNoCurriculo() {
    if (!original || !estado) return;
    const perfil = tipoPorId("perfil");
    const c = document.createElement("canvas");
    c.width = c.height = 240;
    desenhar(c.getContext("2d")!, 240, 240, perfil, { ...estado, ajuste: AJUSTE_INICIAL }, original, semFundo);
    try {
      const chave = "tt-curriculo-v1";
      const atual = JSON.parse(localStorage.getItem(chave) || "{}");
      localStorage.setItem(chave, JSON.stringify({ ...atual, foto: c.toDataURL("image/jpeg", 0.82) }));
      setNoCurriculo(true);
    } catch {
      /* sem espaço */
    }
  }

  async function apagarTudo() {
    await apagar(CHAVES.original, CHAVES.semFundo, CHAVES.estado);
    ir(PARTES[0]);
  }

  if (!foto || !estado)
    return (
      <section className="card cvg-cartao">
        <p className="cvg-dica">Preparando a sua foto…</p>
      </section>
    );

  const nomeArquivo = `foto-${tipo.id}`;
  return (
    <>
      <section className="card cvg-cartao">
        <h2 className="cvg-titulo">Sua foto {tipo.nome} está pronta</h2>
        <div className="f3-final">
          <img className="f3-final-foto" src={foto.toDataURL("image/jpeg", 0.9)} alt={`Foto ${tipo.nome} pronta`} style={{ aspectRatio: `${tipo.px[0]} / ${tipo.px[1]}` }} />
          <div className="f3-final-acoes">
            <button type="button" className="cvg-btn" onClick={() => baixar(foto, `${nomeArquivo}.jpg`)}>
              ⬇ Baixar a foto
            </button>
            <small className="cvg-dica">
              {tipo.folha ? `Uma foto só, no tamanho ${tipo.cm[0].toString().replace(".", ",")}x${tipo.cm[1].toString().replace(".", ",")} cm. Serve para enviar em sites e aplicativos.` : "Quadrada, boa para currículo, LinkedIn e WhatsApp."}
            </small>
            <button type="button" className="cvg-btn sec" onClick={usarNoCurriculo} disabled={noCurriculo}>
              {noCurriculo ? "✓ Foto colocada no currículo" : "Usar no meu currículo"}
            </button>
            {noCurriculo && (
              <a className="f3-link" href="/apps/curriculo/">
                Abrir o gerador de currículo →
              </a>
            )}
          </div>
        </div>
      </section>

      {anuncio}

      {tipo.folha && folha && (
        <section className="card cvg-cartao">
          <h2 className="cvg-titulo">Folha para imprimir</h2>
          <div className="f3-papeis" role="radiogroup" aria-label="Papel">
            {PAPEIS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={papel === p.id} className={`f3-fundo ${papel === p.id ? "on" : ""}`} onClick={() => setPapel(p.id)}>
                {p.nome}
              </button>
            ))}
          </div>
          <img className={`f3-folha ${papel}`} src={folha.url} alt={`Folha com ${folha.copias} fotos`} />
          <p className="cvg-dica">
            <b>{folha.copias} fotos</b> na folha, com linhas finas para cortar.
          </p>
          <button type="button" className="cvg-btn" onClick={() => baixar(folha.canvas, `${nomeArquivo}-folha-${papel}.jpg`)}>
            ⬇ Baixar a folha
          </button>
          {papel === "10x15" ? (
            <p className="cvg-aviso">
              Mande o arquivo para a farmácia ou gráfica e peça <b>impressão de foto 10x15</b>, sem cortar e sem ajustar ao papel. Você paga uma foto só e leva {folha.copias}.
            </p>
          ) : (
            <p className="cvg-aviso">
              Na hora de imprimir em casa, escolha papel <b>A4</b> e <b>tamanho real (100%)</b>, sem &quot;ajustar à página&quot;. Papel fotográfico fica melhor, mas sulfite também serve.
            </p>
          )}
        </section>
      )}

      <div className="cvg-linha f3-acoes">
        <button type="button" className="cvg-btn sec" onClick={() => ir(PARTES[1])}>
          ← Voltar e ajustar
        </button>
        <button type="button" className="cvg-btn sec" onClick={apagarTudo}>
          Fazer outra foto
        </button>
      </div>
      <p className="cvg-privado">🔒 A foto fica só no seu aparelho. Em &quot;Fazer outra foto&quot; ela é apagada.</p>
    </>
  );
}
