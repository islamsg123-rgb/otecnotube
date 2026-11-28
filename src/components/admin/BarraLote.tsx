"use client";

import { useEffect, useState } from "react";
import { acaoEmLote } from "@/app/admin/(painel)/acoes";

/** Barra de ações em várias matérias. As caixinhas da tabela usam form="lote". */
export function BarraLote({ categorias, voltar, naLixeira }: { categorias: { id: number; nome: string }[]; voltar: string; naLixeira: boolean }) {
  const [acao, setAcao] = useState("");
  const [marcadas, setMarcadas] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const contar = () => {
      setMarcadas(document.querySelectorAll('input[name="ids"][form="lote"]:checked').length);
      setTotal(document.querySelectorAll('input[name="ids"][form="lote"]').length);
    };
    document.addEventListener("change", contar);
    contar();
    return () => document.removeEventListener("change", contar);
  }, []);

  return (
    <form
      id="lote"
      action={acaoEmLote}
      className="adm-lote"
      onSubmit={(e) => {
        if (!marcadas || !acao) return e.preventDefault();
        if (acao === "excluir" && !confirm(`Apagar ${marcadas} matéria(s) para sempre? Não dá para desfazer, e os endereços vão dar "página não encontrada".`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="voltar" value={voltar} />
      <label className="adm-lote-todas">
        <input
          type="checkbox"
          aria-label="Marcar todas desta página"
          checked={marcadas > 0 && marcadas === total}
          onChange={(e) => {
            document.querySelectorAll<HTMLInputElement>('input[name="ids"][form="lote"]').forEach((c) => (c.checked = e.target.checked));
            setMarcadas(e.target.checked ? total : 0);
          }}
        />
        {marcadas ? `${marcadas} marcada(s)` : "Marcar todas"}
      </label>
      <select name="acao" value={acao} onChange={(e) => setAcao(e.target.value)} aria-label="O que fazer com as marcadas">
        <option value="">O que fazer com as marcadas…</option>
        {naLixeira ? (
          <>
            <option value="restaurar">Restaurar</option>
            <option value="excluir">Apagar para sempre</option>
          </>
        ) : (
          <>
            <option value="editoria">Mover para a editoria…</option>
            <option value="publicar">Publicar</option>
            <option value="rascunho">Voltar para rascunho</option>
            <option value="lixeira">Mover para a lixeira</option>
          </>
        )}
      </select>
      {acao === "editoria" && (
        <select name="categoriaId" aria-label="Editoria">
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
          <option value="0">(sem editoria)</option>
        </select>
      )}
      <button className={`adm-btn ${acao === "excluir" ? "perigo" : "sec"}`} disabled={!marcadas || !acao}>
        Aplicar
      </button>
    </form>
  );
}
