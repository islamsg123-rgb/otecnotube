"use client";
import { contarEvento } from "@/lib/evento-cliente";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CORES,
  CURRICULO_VAZIO,
  LIMITE,
  MODELOS,
  novoId,
  type Curriculo,
  type CursoExtra,
  type Experiencia,
  type Formacao,
  type Idioma,
  type PedidoIA,
  type RespostaIA,
} from "@/lib/curriculo";
import { Folha } from "./Folha";

const CHAVE = "tt-curriculo-v1";
const ETAPAS = ["Seus dados", "Experiência", "Estudos", "Vaga", "Melhorar com IA", "Modelo e PDF"];
/** O gerador fica dividido em 3 páginas de verdade (troca com carregamento completo),
 * para o Google poder mostrar o anúncio de tela cheia (vinheta) entre elas. */
export const PARTES = [
  { url: "/apps/curriculo/", etapas: [0, 1, 2] },
  { url: "/apps/curriculo/ia/", etapas: [3, 4] },
  { url: "/apps/curriculo/baixar/", etapas: [5] },
];
const parteDa = (etapa: number) => PARTES.findIndex((p) => p.etapas.includes(etapa));

function ler(): Curriculo | null {
  try {
    const s = localStorage.getItem(CHAVE);
    return s ? { ...CURRICULO_VAZIO, ...(JSON.parse(s) as Partial<Curriculo>) } : null;
  } catch {
    return null;
  }
}

const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

/** Reduz a foto para 240x240 (recorte central), para caber no aparelho e no PDF. */
async function reduzirFoto(arquivo: File): Promise<string> {
  const img = await createImageBitmap(arquivo);
  const lado = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 240;
  canvas.getContext("2d")!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 240, 240);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function Campo(props: {
  rotulo: string;
  valor: string;
  mudar: (v: string) => void;
  tipo?: string;
  dica?: string;
  max?: number;
  area?: boolean;
  linhas?: number;
  modo?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  auto?: string;
}) {
  const { rotulo, valor, mudar, tipo = "text", dica, max = LIMITE.campo, area, linhas = 4, modo, auto } = props;
  return (
    <label className="cvg-campo">
      <span>{rotulo}</span>
      {area ? (
        <textarea value={valor} maxLength={max} rows={linhas} placeholder={dica} onChange={(e) => mudar(e.target.value)} />
      ) : (
        <input type={tipo} value={valor} maxLength={max} placeholder={dica} inputMode={modo} autoComplete={auto} onChange={(e) => mudar(e.target.value)} />
      )}
    </label>
  );
}

/** Mostra a folha A4 encolhida para caber na tela. */
function Previa({ c }: { c: Curriculo }) {
  const caixa = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.5);
  const [altura, setAltura] = useState(560);
  useLayoutEffect(() => {
    const medir = () => {
      if (!caixa.current || !folha.current) return;
      const e = Math.min(1, caixa.current.clientWidth / 794);
      setEscala(e);
      setAltura(folha.current.scrollHeight * e);
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (caixa.current) ro.observe(caixa.current);
    if (folha.current) ro.observe(folha.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="cvg-previa" ref={caixa} style={{ height: altura }}>
      <div ref={folha} style={{ transform: `scale(${escala})`, transformOrigin: "top left", width: 794 }}>
        <Folha c={c} />
      </div>
    </div>
  );
}

export function GeradorCurriculo({ anuncio, parte = 0 }: { anuncio?: React.ReactNode; parte?: number }) {
  const [c, setC] = useState<Curriculo>(CURRICULO_VAZIO);
  const [carregado, setCarregado] = useState(false);
  const [etapa, setEtapa] = useState(PARTES[parte].etapas[0]);
  const [saindo, setSaindo] = useState(false);
  const [aviso, setAviso] = useState("");
  const [ia, setIa] = useState<{ carregando: boolean; erro?: string; sugeridas?: string[]; dicas?: string[]; demo?: boolean; restam?: number; antes?: Curriculo }>({ carregando: false });
  const [novaHabilidade, setNovaHabilidade] = useState("");
  const [montado, setMontado] = useState(false);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const salvo = ler();
    // Entrou direto numa página do meio sem ter começado: volta para o começo.
    if (parte > 0 && !salvo?.nome) {
      window.location.replace(PARTES[0].url);
      return;
    }
    if (salvo) setC(salvo);
    try {
      const e = Number(localStorage.getItem(CHAVE + "-etapa"));
      if (salvo && PARTES[parte].etapas.includes(e)) setEtapa(e);
    } catch {}
    setCarregado(true);
    setMontado(true);
    if (parte === 0) contarEvento("app", "curriculo:entrou");
  }, []);
  useEffect(() => {
    if (!carregado) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(CHAVE, JSON.stringify(c));
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [c, carregado]);

  const mudar = (p: Partial<Curriculo>) => setC((v) => ({ ...v, ...p }));
  const mudarItem = <K extends "experiencias" | "formacoes" | "cursos" | "idiomas">(lista: K, id: string, p: Partial<Curriculo[K][number]>) =>
    setC((v) => ({ ...v, [lista]: (v[lista] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const tirar = (lista: "experiencias" | "formacoes" | "cursos" | "idiomas", id: string) =>
    setC((v) => ({ ...v, [lista]: (v[lista] as { id: string }[]).filter((x) => x.id !== id) }));

  const irPara = (n: number) => {
    setAviso("");
    try {
      localStorage.setItem(CHAVE + "-etapa", String(n));
    } catch {}
    const destino = parteDa(n);
    if (destino !== parte) {
      // Outra página: salva agora e carrega a página inteira (é aí que a vinheta pode aparecer).
      try {
        localStorage.setItem(CHAVE, JSON.stringify(c));
      } catch {}
      setSaindo(true);
      window.location.href = PARTES[destino].url;
      return;
    }
    setEtapa(n);
    requestAnimationFrame(() => topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const proxima = () => {
    if (etapa === 0 && !c.nome.trim()) return setAviso("Escreva pelo menos o seu nome.");
    if (etapa === 3 && !c.vaga.trim()) return setAviso("Diga qual vaga ou área você procura. A IA usa isso para montar o texto.");
    irPara(Math.min(etapa + 1, ETAPAS.length - 1));
  };

  async function melhorar() {
    const pedido: PedidoIA = {
      vaga: c.vaga.slice(0, LIMITE.campo),
      anuncio: c.anuncio.slice(0, LIMITE.anuncio),
      semExperiencia: c.semExperiencia,
      experiencias: (c.semExperiencia ? [] : c.experiencias).slice(0, LIMITE.itens).map((e) => ({
        id: e.id,
        cargo: e.cargo,
        empresa: e.empresa,
        periodo: [e.inicio, e.atual ? "atual" : e.fim].filter(Boolean).join(" a ").slice(0, 60),
        descricao: (e.descricao || e.topicos.join(". ")).slice(0, LIMITE.descricao),
      })),
      formacoes: c.formacoes.slice(0, LIMITE.itens).map((f) => [f.curso, f.instituicao, f.situacao, f.conclusao].filter(Boolean).join(", ").slice(0, 300)),
      cursos: c.cursos.slice(0, LIMITE.itens * 2).map((x) => [x.nome, x.instituicao, x.ano].filter(Boolean).join(", ").slice(0, 300)),
      habilidades: c.habilidades.slice(0, 30),
      idiomas: c.idiomas.slice(0, 6).map((i) => [i.idioma, i.nivel].filter(Boolean).join(" ")),
      resumoAtual: c.resumo.slice(0, LIMITE.descricao),
    };
    setIa({ carregando: true });
    try {
      const r = await fetch("/api/apps/curriculo/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pedido) });
      const j = (await r.json().catch(() => ({}))) as Partial<RespostaIA> & { erro?: string; demo?: boolean; restam?: number };
      if (!r.ok || !j.resumo) return setIa({ carregando: false, erro: j.erro || "A IA não respondeu. Tente de novo." });
      const antes = c;
      contarEvento("app", "curriculo:ia");
      setC((v) => ({
        ...v,
        resumo: j.resumo!,
        experiencias: v.experiencias.map((e) => {
          const n = j.experiencias?.find((x) => x.id === e.id);
          return n ? { ...e, cargo: n.cargo || e.cargo, topicos: n.topicos.filter(Boolean).slice(0, 5) } : e;
        }),
      }));
      setIa({
        carregando: false,
        sugeridas: (j.habilidadesSugeridas ?? []).filter((h) => !c.habilidades.includes(h)).slice(0, 8),
        dicas: (j.dicas ?? []).slice(0, 3),
        demo: j.demo,
        restam: j.restam,
        antes,
      });
    } catch {
      setIa({ carregando: false, erro: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  function addHabilidade(h: string) {
    const t = h.trim().slice(0, 60);
    if (!t || c.habilidades.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    mudar({ habilidades: [...c.habilidades, t] });
  }

  function baixar() {
    const antes = document.title;
    document.title = `Currículo - ${c.nome || "sem nome"}`;
    contarEvento("app", "curriculo:baixou");
    window.print();
    setTimeout(() => (document.title = antes), 1000);
  }

  function apagarTudo() {
    if (!window.confirm("Apagar todos os dados deste currículo deste aparelho?")) return;
    setC(CURRICULO_VAZIO);
    setIa({ carregando: false });
    try {
      localStorage.removeItem(CHAVE);
      localStorage.removeItem(CHAVE + "-etapa");
    } catch {}
    setCarregado(false); // não salva de novo o que acabou de ser apagado
    window.location.href = PARTES[0].url;
  }

  const novaExp = (): Experiencia => ({ id: novoId(), cargo: "", empresa: "", inicio: "", fim: "", atual: false, descricao: "", topicos: [] });
  const novaFormacao = (): Formacao => ({ id: novoId(), curso: "", instituicao: "", conclusao: "", situacao: "Completo" });
  const novoCurso = (): CursoExtra => ({ id: novoId(), nome: "", instituicao: "", ano: "" });
  const novoIdioma = (): Idioma => ({ id: novoId(), idioma: "", nivel: "Básico" });

  return (
    <div className="cvg" ref={topo}>
      <ol className="cvg-passos" aria-label="Etapas">
        {ETAPAS.map((nome, i) => (
          <li key={nome}>
            <button type="button" className={i === etapa ? "on" : i < etapa ? "feito" : ""} onClick={() => irPara(i)} aria-current={i === etapa ? "step" : undefined}>
              <b>{i + 1}</b>
              <span>{nome}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="panel cvg-cartao">
        <h2 className="cvg-titulo">
          {etapa + 1}. {ETAPAS[etapa]}
        </h2>

        {etapa === 0 && (
          <div className="cvg-grade">
            <Campo rotulo="Nome completo" valor={c.nome} mudar={(v) => mudar({ nome: v })} auto="name" dica="Maria da Silva Souza" />
            <Campo rotulo="Cidade e estado" valor={c.cidade} mudar={(v) => mudar({ cidade: v })} dica="Belém, PA" auto="address-level2" />
            <Campo rotulo="Telefone / WhatsApp" valor={c.telefone} mudar={(v) => mudar({ telefone: mascaraTelefone(v) })} tipo="tel" modo="tel" auto="tel" dica="(91) 98888-7777" />
            <Campo rotulo="E-mail" valor={c.email} mudar={(v) => mudar({ email: v.trim() })} tipo="email" modo="email" auto="email" dica="maria@email.com" />
            <Campo rotulo="LinkedIn (opcional)" valor={c.linkedin} mudar={(v) => mudar({ linkedin: v.trim() })} dica="linkedin.com/in/maria" />
            <div className="cvg-campo">
              <span>Foto (opcional)</span>
              <div className="cvg-foto">
                {c.foto ? <img src={c.foto} alt="Sua foto" /> : <div className="cvg-foto-vazia">Sem foto</div>}
                <label className="cvg-btn sec">
                  {c.foto ? "Trocar" : "Escolher foto"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) mudar({ foto: await reduzirFoto(f).catch(() => "") });
                      e.target.value = "";
                    }}
                  />
                </label>
                {c.foto && (
                  <button type="button" className="cvg-link" onClick={() => mudar({ foto: "" })}>
                    Tirar
                  </button>
                )}
              </div>
              <small>A foto aparece nos modelos Moderno, Clássico e Executivo. Muitas empresas preferem sem foto.</small>
            </div>
          </div>
        )}

        {etapa === 1 && (
          <div className="cvg-lista">
            <label className="cvg-check">
              <input type="checkbox" checked={c.semExperiencia} onChange={(e) => mudar({ semExperiencia: e.target.checked })} />
              <span>Ainda não tive emprego (primeiro emprego / jovem aprendiz)</span>
            </label>
            {!c.semExperiencia && (
              <>
                <p className="cvg-dica">Escreva do seu jeito, como você falaria. Ex.: &quot;trabalhei no caixa, fechava o caixa no fim do dia e ajudava a repor&quot;. A IA deixa profissional depois.</p>
                {c.experiencias.map((e, i) => (
                  <fieldset key={e.id} className="cvg-bloco">
                    <legend>Experiência {i + 1}</legend>
                    <div className="cvg-grade">
                      <Campo rotulo="Cargo / função" valor={e.cargo} mudar={(v) => mudarItem("experiencias", e.id, { cargo: v })} dica="Caixa" />
                      <Campo rotulo="Empresa" valor={e.empresa} mudar={(v) => mudarItem("experiencias", e.id, { empresa: v })} dica="Supermercado Bom Preço" />
                      <Campo rotulo="Início (mês/ano)" valor={e.inicio} mudar={(v) => mudarItem("experiencias", e.id, { inicio: v })} dica="03/2022" max={20} />
                      {!e.atual && <Campo rotulo="Saída (mês/ano)" valor={e.fim} mudar={(v) => mudarItem("experiencias", e.id, { fim: v })} dica="05/2024" max={20} />}
                    </div>
                    <label className="cvg-check">
                      <input type="checkbox" checked={e.atual} onChange={(ev) => mudarItem("experiencias", e.id, { atual: ev.target.checked })} />
                      <span>Trabalho aqui ainda</span>
                    </label>
                    <Campo
                      rotulo="O que você fazia?"
                      valor={e.descricao}
                      mudar={(v) => mudarItem("experiencias", e.id, { descricao: v })}
                      area
                      max={LIMITE.descricao}
                      dica="Atendia os clientes, passava as compras, fechava o caixa..."
                    />
                    {e.topicos.length > 0 && (
                      <Campo
                        rotulo="Como vai aparecer no currículo (um item por linha)"
                        valor={e.topicos.join("\n")}
                        mudar={(v) => mudarItem("experiencias", e.id, { topicos: v.split("\n") })}
                        area
                        max={LIMITE.descricao}
                      />
                    )}
                    <button type="button" className="cvg-link perigo" onClick={() => tirar("experiencias", e.id)}>
                      Remover esta experiência
                    </button>
                  </fieldset>
                ))}
                {c.experiencias.length < LIMITE.itens && (
                  <button type="button" className="cvg-btn sec" onClick={() => mudar({ experiencias: [...c.experiencias, novaExp()] })}>
                    + Adicionar experiência
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {etapa === 2 && (
          <div className="cvg-lista">
            <h3 className="cvg-sub">Escola, técnico ou faculdade</h3>
            {c.formacoes.map((f) => (
              <fieldset key={f.id} className="cvg-bloco">
                <div className="cvg-grade">
                  <Campo rotulo="Curso" valor={f.curso} mudar={(v) => mudarItem("formacoes", f.id, { curso: v })} dica="Ensino Médio / Técnico em Administração" />
                  <Campo rotulo="Escola / instituição" valor={f.instituicao} mudar={(v) => mudarItem("formacoes", f.id, { instituicao: v })} dica="E.E. Paes de Carvalho" />
                  <label className="cvg-campo">
                    <span>Situação</span>
                    <select value={f.situacao} onChange={(e) => mudarItem("formacoes", f.id, { situacao: e.target.value as Formacao["situacao"] })}>
                      <option>Completo</option>
                      <option>Cursando</option>
                      <option>Incompleto</option>
                    </select>
                  </label>
                  <Campo rotulo={f.situacao === "Cursando" ? "Previsão de término" : "Ano de conclusão"} valor={f.conclusao} mudar={(v) => mudarItem("formacoes", f.id, { conclusao: v })} dica="2023" max={20} />
                </div>
                <button type="button" className="cvg-link perigo" onClick={() => tirar("formacoes", f.id)}>
                  Remover
                </button>
              </fieldset>
            ))}
            {c.formacoes.length < LIMITE.itens && (
              <button type="button" className="cvg-btn sec" onClick={() => mudar({ formacoes: [...c.formacoes, novaFormacao()] })}>
                + Adicionar estudo
              </button>
            )}

            <h3 className="cvg-sub">Cursos livres e certificados</h3>
            {c.cursos.map((x) => (
              <fieldset key={x.id} className="cvg-bloco">
                <div className="cvg-grade">
                  <Campo rotulo="Curso" valor={x.nome} mudar={(v) => mudarItem("cursos", x.id, { nome: v })} dica="Excel Básico" />
                  <Campo rotulo="Onde fez" valor={x.instituicao} mudar={(v) => mudarItem("cursos", x.id, { instituicao: v })} dica="Senac / Fundação Bradesco" />
                  <Campo rotulo="Ano" valor={x.ano} mudar={(v) => mudarItem("cursos", x.id, { ano: v })} dica="2024" max={10} />
                </div>
                <button type="button" className="cvg-link perigo" onClick={() => tirar("cursos", x.id)}>
                  Remover
                </button>
              </fieldset>
            ))}
            {c.cursos.length < LIMITE.itens * 2 && (
              <button type="button" className="cvg-btn sec" onClick={() => mudar({ cursos: [...c.cursos, novoCurso()] })}>
                + Adicionar curso
              </button>
            )}
          </div>
        )}

        {etapa === 3 && (
          <div className="cvg-lista">
            <Campo rotulo="Qual vaga ou área você quer?" valor={c.vaga} mudar={(v) => mudar({ vaga: v })} dica="Operador de caixa, auxiliar administrativo, vendedor..." />
            <Campo
              rotulo="Achou uma vaga específica? Cole o anúncio aqui (opcional)"
              valor={c.anuncio}
              mudar={(v) => mudar({ anuncio: v })}
              area
              linhas={5}
              max={LIMITE.anuncio}
              dica="Cole o texto da vaga. A IA ajusta o currículo para ela."
            />
            <div className="cvg-campo">
              <span>Suas habilidades</span>
              <div className="cvg-chips">
                {c.habilidades.map((h) => (
                  <button key={h} type="button" className="cvg-chip on" onClick={() => mudar({ habilidades: c.habilidades.filter((x) => x !== h) })} aria-label={`Tirar ${h}`}>
                    {h} ×
                  </button>
                ))}
              </div>
              <div className="cvg-linha">
                <input
                  value={novaHabilidade}
                  maxLength={60}
                  placeholder="Ex.: atendimento ao cliente"
                  onChange={(e) => setNovaHabilidade(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addHabilidade(novaHabilidade);
                      setNovaHabilidade("");
                    }
                  }}
                />
                <button
                  type="button"
                  className="cvg-btn sec"
                  onClick={() => {
                    addHabilidade(novaHabilidade);
                    setNovaHabilidade("");
                  }}
                >
                  Adicionar
                </button>
              </div>
            </div>
            <h3 className="cvg-sub">Idiomas (opcional)</h3>
            {c.idiomas.map((i) => (
              <div key={i.id} className="cvg-linha">
                <input value={i.idioma} placeholder="Inglês" maxLength={40} onChange={(e) => mudarItem("idiomas", i.id, { idioma: e.target.value })} />
                <select value={i.nivel} onChange={(e) => mudarItem("idiomas", i.id, { nivel: e.target.value })}>
                  <option>Básico</option>
                  <option>Intermediário</option>
                  <option>Avançado</option>
                  <option>Fluente</option>
                </select>
                <button type="button" className="cvg-link perigo" onClick={() => tirar("idiomas", i.id)}>
                  Tirar
                </button>
              </div>
            ))}
            {c.idiomas.length < 6 && (
              <button type="button" className="cvg-btn sec" onClick={() => mudar({ idiomas: [...c.idiomas, novoIdioma()] })}>
                + Adicionar idioma
              </button>
            )}
          </div>
        )}

        {etapa === 4 && (
          <div className="cvg-lista">
            <p className="cvg-dica">
              A IA corrige o português, deixa o texto profissional, escreve o seu resumo e sugere habilidades para a vaga <b>{c.vaga || "que você escolheu"}</b>. Ela não inventa nada: só usa o que
              você contou. Depois você pode mudar tudo.
            </p>
            <div className="cvg-linha">
              <button type="button" className="cvg-btn ia" onClick={melhorar} disabled={ia.carregando}>
                {ia.carregando ? "Escrevendo..." : ia.antes ? "Gerar de novo" : "✨ Melhorar com IA"}
              </button>
              {ia.antes && !ia.carregando && (
                <button
                  type="button"
                  className="cvg-link"
                  onClick={() => {
                    setC(ia.antes!);
                    setIa({ carregando: false });
                  }}
                >
                  Desfazer
                </button>
              )}
            </div>
            {ia.erro && <p className="cvg-erro">{ia.erro}</p>}
            {ia.demo && <p className="cvg-aviso">Prévia: a IA ainda não está ligada, então este texto é só um exemplo.</p>}
            {typeof ia.restam === "number" && <small className="cvg-dica">Você ainda pode usar a IA {ia.restam} vez(es) hoje.</small>}

            <Campo rotulo="Resumo profissional" valor={c.resumo} mudar={(v) => mudar({ resumo: v })} area linhas={5} max={LIMITE.descricao} dica="A IA escreve aqui. Ou escreva você mesmo." />

            {!c.semExperiencia &&
              c.experiencias.map((e) => (
                <div key={e.id} className="cvg-bloco">
                  <Campo rotulo="Cargo" valor={e.cargo} mudar={(v) => mudarItem("experiencias", e.id, { cargo: v })} />
                  <Campo
                    rotulo={`O que aparece em ${e.empresa || "esta experiência"} (um item por linha)`}
                    valor={e.topicos.length ? e.topicos.join("\n") : ""}
                    mudar={(v) => mudarItem("experiencias", e.id, { topicos: v.split("\n") })}
                    area
                    linhas={4}
                    max={LIMITE.descricao}
                    dica={e.descricao || "Um item por linha"}
                  />
                </div>
              ))}

            {ia.sugeridas && ia.sugeridas.length > 0 && (
              <div className="cvg-campo">
                <span>Habilidades sugeridas (toque para colocar)</span>
                <div className="cvg-chips">
                  {ia.sugeridas.map((h) => {
                    const tem = c.habilidades.includes(h);
                    return (
                      <button key={h} type="button" className={`cvg-chip ${tem ? "on" : ""}`} onClick={() => (tem ? mudar({ habilidades: c.habilidades.filter((x) => x !== h) }) : addHabilidade(h))}>
                        {tem ? "✓ " : "+ "}
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {ia.dicas && ia.dicas.length > 0 && (
              <div className="cvg-dicas">
                <b>Dicas para o seu currículo</b>
                <ul>
                  {ia.dicas.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {etapa === 5 && (
          <div className="cvg-lista">
            <div className="cvg-modelos" role="radiogroup" aria-label="Modelo">
              {MODELOS.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={c.modelo === m.id} className={c.modelo === m.id ? "on" : ""} onClick={() => mudar({ modelo: m.id })}>
                  <b>{m.nome}</b>
                  <small>{m.desc}</small>
                </button>
              ))}
            </div>
            <div className="cvg-cores" role="radiogroup" aria-label="Cor">
              {CORES.map((cor) => (
                <button
                  key={cor.valor}
                  type="button"
                  role="radio"
                  aria-checked={c.cor === cor.valor}
                  aria-label={cor.nome}
                  title={cor.nome}
                  className={c.cor === cor.valor ? "on" : ""}
                  style={{ background: cor.valor }}
                  onClick={() => mudar({ cor: cor.valor })}
                />
              ))}
            </div>
            <Previa c={c} />
            <div className="cvg-baixar">
              <button type="button" className="cvg-btn" onClick={baixar}>
                Baixar PDF grátis
              </button>
              <p className="cvg-dica">
                Vai abrir a tela de impressão: escolha <b>Salvar como PDF</b> (no celular, toque em &quot;Imprimir&quot; e depois em &quot;Salvar como PDF&quot;).
              </p>
            </div>
            <button type="button" className="cvg-link perigo" onClick={apagarTudo}>
              Apagar meus dados deste aparelho
            </button>
          </div>
        )}

        {aviso && <p className="cvg-erro">{aviso}</p>}

        <div className="cvg-nav">
          {etapa > 0 ? (
            <button type="button" className="cvg-btn sec" onClick={() => irPara(etapa - 1)}>
              Voltar
            </button>
          ) : (
            <span />
          )}
          {etapa < ETAPAS.length - 1 && (
            <button type="button" className="cvg-btn" onClick={proxima} disabled={saindo}>
              {etapa === 4 && !c.resumo ? "Pular" : "Próximo"}
            </button>
          )}
        </div>
        <p className="cvg-privado">🔒 Seus dados ficam só neste aparelho. O site não guarda nada.</p>
      </div>

      {anuncio}

      {montado &&
        createPortal(
          <div className="cv-impressao" aria-hidden="true">
            <Folha c={c} />
          </div>,
          document.body,
        )}
    </div>
  );
}
