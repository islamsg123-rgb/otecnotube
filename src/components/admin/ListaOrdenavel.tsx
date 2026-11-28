"use client";

import { useEffect, useRef, useState } from "react";

export interface ItemOrdem {
  id: number;
  titulo: string;
  sub?: string;
  fixado?: boolean;
}

/**
 * Lista que dá para reordenar arrastando (pelo puxador ⠿, funciona no celular também)
 * ou pelas setas. O resultado vai num campo escondido, em JSON: [{ id, fixado }].
 */
export function ListaOrdenavel({
  itens,
  nome,
  comFixar = false,
  maxFixados = 3,
  comRemover = false,
  adicionaveis = [],
  textoVazio = "Nada na lista.",
}: {
  itens: ItemOrdem[];
  nome: string;
  comFixar?: boolean;
  maxFixados?: number;
  comRemover?: boolean;
  adicionaveis?: ItemOrdem[];
  textoVazio?: string;
}) {
  const [lista, setLista] = useState(itens);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [escolhido, setEscolhido] = useState("");
  const linhas = useRef<(HTMLLIElement | null)[]>([]);

  const mover = (de: number, para: number) =>
    setLista((l) => {
      if (para < 0 || para >= l.length || de === para) return l;
      const n = [...l];
      const [x] = n.splice(de, 1);
      n.splice(para, 0, x);
      return n;
    });

  // Arrastar: acompanha o dedo/mouse e troca de lugar quando passa do meio da linha vizinha.
  useEffect(() => {
    if (arrastando === null) return;
    const mexer = (e: PointerEvent) => {
      const y = e.clientY;
      let alvo = arrastando;
      linhas.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (i < arrastando && y < r.top + r.height / 2) alvo = Math.min(alvo, i);
        if (i > arrastando && y > r.top + r.height / 2) alvo = Math.max(alvo, i);
      });
      if (alvo !== arrastando) {
        mover(arrastando, alvo);
        setArrastando(alvo);
      }
    };
    const soltar = () => {
      setArrastando(null);
      // Fixadas continuam sempre em cima.
      setLista((l) => [...l.filter((x) => x.fixado), ...l.filter((x) => !x.fixado)]);
    };
    window.addEventListener("pointermove", mexer);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      window.removeEventListener("pointermove", mexer);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  }, [arrastando]);

  const alternarFixado = (i: number) =>
    setLista((l) => {
      const n = l.map((x, j) => (j === i ? { ...x, fixado: !x.fixado } : x));
      // Fixadas sempre em cima, sem bagunçar o resto.
      return [...n.filter((x) => x.fixado), ...n.filter((x) => !x.fixado)];
    });

  const totalFixados = lista.filter((x) => x.fixado).length;
  const disponiveis = adicionaveis.filter((a) => !lista.some((x) => x.id === a.id));

  return (
    <div className="adm-ordem">
      <input type="hidden" name={nome} value={JSON.stringify(lista.map((x) => ({ id: x.id, fixado: Boolean(x.fixado) })))} />
      {comFixar && lista.length > 0 && (
        <p className={`adm-fixados ${totalFixados >= maxFixados ? "cheio" : ""}`}>
          📌 {totalFixados} de {maxFixados} fixadas no topo
          {totalFixados >= maxFixados && " · para fixar outra, desafixe uma"}
        </p>
      )}
      {lista.length === 0 && <p className="adm-dica">{textoVazio}</p>}
      <ol>
        {lista.map((x, i) => (
          <li key={x.id} ref={(el) => void (linhas.current[i] = el)} className={`${arrastando === i ? "arrastando" : ""} ${x.fixado ? "fixado" : ""}`}>
            <button
              type="button"
              className="puxador"
              aria-label={`Arrastar "${x.titulo}"`}
              onPointerDown={(e) => {
                e.preventDefault();
                setArrastando(i);
              }}
            >
              ⠿
            </button>
            <span className="num">{i + 1}</span>
            <div className="txt">
              <b>
                {x.fixado && "📌 "}
                {x.titulo}
              </b>
              {x.sub && <small>{x.sub}</small>}
            </div>
            <div className="acoes">
              <button type="button" onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Subir">
                ↑
              </button>
              <button type="button" onClick={() => mover(i, i + 1)} disabled={i === lista.length - 1} aria-label="Descer">
                ↓
              </button>
              {comFixar && (
                <button
                  type="button"
                  onClick={() => alternarFixado(i)}
                  className={x.fixado ? "on" : ""}
                  disabled={!x.fixado && totalFixados >= maxFixados}
                  title={!x.fixado && totalFixados >= maxFixados ? `Máximo de ${maxFixados} fixadas. Desafixe uma primeiro.` : undefined}
                >
                  {x.fixado ? "Desafixar" : "Fixar no topo"}
                </button>
              )}
              {comRemover && (
                <button type="button" onClick={() => setLista((l) => l.filter((_, j) => j !== i))} aria-label="Tirar da lista">
                  ✕
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {disponiveis.length > 0 && (
        <div className="adm-linha adm-ordem-add">
          <label>
            Adicionar
            <select value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
              <option value="">Escolha uma matéria…</option>
              {disponiveis.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.titulo}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="adm-btn sec"
            disabled={!escolhido}
            onClick={() => {
              const a = disponiveis.find((x) => String(x.id) === escolhido);
              if (a) setLista((l) => [...l, a]);
              setEscolhido("");
            }}
          >
            + Adicionar
          </button>
        </div>
      )}
    </div>
  );
}
