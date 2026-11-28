"use client";

import { useEffect, useRef, useState } from "react";
import { enviarImagemEditor } from "@/app/admin/(painel)/acoes";

/**
 * Editor de texto simples (negrito, títulos, listas, links, imagens, vídeos do YouTube).
 * Guarda o texto em HTML, o mesmo formato das matérias que vêm do WordPress.
 */
export function Editor({ nome, inicial }: { nome: string; inicial: string }) {
  const area = useRef<HTMLDivElement>(null);
  const oculto = useRef<HTMLInputElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const [modoHtml, setModoHtml] = useState(false);
  const [html, setHtml] = useState(inicial);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (area.current) area.current.innerHTML = inicial;
    document.execCommand("defaultParagraphSeparator", false, "p");
  }, [inicial]);

  const sincronizar = () => {
    const v = area.current?.innerHTML ?? "";
    setHtml(v);
    if (oculto.current) oculto.current.value = v;
  };
  const cmd = (c: string, v?: string) => {
    area.current?.focus();
    document.execCommand(c, false, v);
    sincronizar();
  };
  const link = () => {
    const url = prompt("Endereço do link (https://…)");
    if (url) cmd("createLink", url);
  };
  const video = () => {
    const url = prompt("Link do vídeo do YouTube");
    const id = url?.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1];
    if (id)
      cmd(
        "insertHTML",
        `<div class="video"><iframe src="https://www.youtube.com/embed/${id}" title="Vídeo do YouTube" allowfullscreen loading="lazy"></iframe></div><p><br></p>`,
      );
    else if (url) alert("Não reconheci esse link do YouTube.");
  };
  const imagem = async (f: File) => {
    setEnviando(true);
    const fd = new FormData();
    fd.set("arquivo", f);
    const r = await enviarImagemEditor(fd);
    setEnviando(false);
    if (r.url) {
      const alt = prompt("Descreva a imagem em poucas palavras (ajuda no Google):") ?? "";
      cmd("insertHTML", `<figure><img src="${r.url}" alt="${alt.replace(/"/g, "&quot;")}"></figure><p><br></p>`);
    } else alert(r.erro);
  };
  const alternarHtml = () => {
    if (modoHtml && area.current) {
      area.current.innerHTML = html;
      sincronizar();
    }
    setModoHtml(!modoHtml);
  };

  return (
    <div className="adm-editor">
      <div className="adm-barra" role="toolbar" aria-label="Formatação">
        <button type="button" onClick={() => cmd("formatBlock", "<h2>")} disabled={modoHtml} title="Subtítulo">
          T1
        </button>
        <button type="button" onClick={() => cmd("formatBlock", "<h3>")} disabled={modoHtml} title="Subtítulo menor">
          T2
        </button>
        <button type="button" onClick={() => cmd("formatBlock", "<p>")} disabled={modoHtml} title="Parágrafo normal">
          ¶
        </button>
        <button type="button" onClick={() => cmd("bold")} disabled={modoHtml} title="Negrito">
          <b>N</b>
        </button>
        <button type="button" onClick={() => cmd("italic")} disabled={modoHtml} title="Itálico">
          <i>I</i>
        </button>
        <button type="button" onClick={() => cmd("insertUnorderedList")} disabled={modoHtml} title="Lista">
          • Lista
        </button>
        <button type="button" onClick={() => cmd("insertOrderedList")} disabled={modoHtml} title="Lista numerada">
          1. Lista
        </button>
        <button type="button" onClick={() => cmd("formatBlock", "<blockquote>")} disabled={modoHtml} title="Citação">
          ❝ Citação
        </button>
        <button type="button" onClick={link} disabled={modoHtml} title="Link">
          🔗 Link
        </button>
        <button type="button" onClick={() => arquivo.current?.click()} disabled={modoHtml || enviando} title="Imagem">
          {enviando ? "Enviando…" : "🖼 Imagem"}
        </button>
        <button type="button" onClick={video} disabled={modoHtml} title="Vídeo do YouTube">
          ▶ YouTube
        </button>
        <button type="button" onClick={alternarHtml} className={modoHtml ? "on" : ""} title="Ver o código HTML">
          {"</>"}
        </button>
      </div>
      <input
        ref={arquivo}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) imagem(f);
          e.target.value = "";
        }}
      />
      <div ref={area} className="prose adm-area" contentEditable={!modoHtml} suppressContentEditableWarning onInput={sincronizar} onBlur={sincronizar} hidden={modoHtml} />
      {modoHtml && (
        <textarea
          className="adm-html"
          value={html}
          onChange={(e) => {
            setHtml(e.target.value);
            if (oculto.current) oculto.current.value = e.target.value;
          }}
        />
      )}
      <input ref={oculto} type="hidden" name={nome} defaultValue={inicial} />
    </div>
  );
}
