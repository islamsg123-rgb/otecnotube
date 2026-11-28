"use client";

import { useActionState, useEffect, useState } from "react";
import type { Categoria, Post } from "@/lib/tipos";
import { paraCampoData } from "@/lib/datas-form";
import { salvarPost } from "@/app/admin/(painel)/acoes";
import { Editor } from "./Editor";
import { LARGURA_DISCOVER, medirLargura } from "./CapasPequenas";

export function FormPost({ post, categorias, estrutura }: { post: Post | null; categorias: Categoria[]; estrutura: string }) {
  const [estado, acao, salvando] = useActionState(salvarPost, {});
  const [capa, setCapa] = useState(post?.capaUrl ?? "");
  const [larguraCapa, setLarguraCapa] = useState(0);
  useEffect(() => {
    let vivo = true;
    if (!capa) setLarguraCapa(0);
    else medirLargura(capa).then((l) => vivo && setLarguraCapa(l));
    return () => {
      vivo = false;
    };
  }, [capa]);
  const [seoTitulo, setSeoTitulo] = useState(post?.seoTitulo ?? "");
  const [seoDesc, setSeoDesc] = useState(post?.seoDescricao ?? "");
  const [titulo, setTitulo] = useState(post?.titulo ?? "");
  const jaNoAr = Boolean(post && (post.wpId || post.status === "publicado"));

  return (
    <form action={acao} className="adm-form adm-post">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="adm-principal">
        <label>
          Título
          <input name="titulo" required value={titulo} onChange={(e) => setTitulo(e.target.value)} className="adm-titulo" placeholder="Título da matéria" />
        </label>
        <label>
          Linha fina (resumo que aparece embaixo do título)
          <textarea name="resumo" rows={2} defaultValue={post?.resumo ?? ""} maxLength={300} />
        </label>
        <div>
          <span className="adm-rotulo">Texto</span>
          <Editor nome="conteudo" inicial={post?.conteudo ?? ""} />
        </div>

        <fieldset>
          <legend>Google (SEO)</legend>
          <label>
            Título para o Google <small>({(seoTitulo || titulo).length}/60)</small>
            <input name="seoTitulo" value={seoTitulo} onChange={(e) => setSeoTitulo(e.target.value)} placeholder={titulo || "Se ficar vazio, usa o título da matéria"} />
          </label>
          <label>
            Descrição para o Google <small>({seoDesc.length}/155)</small>
            <textarea name="seoDescricao" rows={2} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} placeholder="Se ficar vazio, usa a linha fina" />
          </label>
          <label>
            Endereço da matéria
            <input name="caminho" defaultValue={post?.caminho ?? ""} placeholder={`Gerado sozinho no formato ${estrutura}`} />
            <small>
              {jaNoAr
                ? "Já está no ar: só mude se for mesmo necessário. Se mudar, o endereço antigo passa a levar para o novo automaticamente."
                : "Deixe vazio para gerar a partir do título."}
            </small>
          </label>
          <label>
            Pedaço do endereço (slug)
            <input name="slug" defaultValue={post?.slug ?? ""} placeholder="gerado a partir do título" />
          </label>
        </fieldset>
      </div>

      <div className="adm-lateral">
        <fieldset>
          <legend>Publicação</legend>
          <label>
            Situação
            <select name="status" defaultValue={post?.status ?? "rascunho"}>
              <option value="rascunho">Rascunho (não aparece)</option>
              <option value="publicado">Publicar</option>
            </select>
          </label>
          <label>
            Data e hora (Brasília)
            <input type="datetime-local" name="publicadoEm" defaultValue={paraCampoData(post?.publicadoEm ?? null)} />
            <small>Vazio = agora. Uma data no futuro agenda a publicação.</small>
          </label>
          <label>
            Tipo
            <select name="tipo" defaultValue={post?.tipo ?? "post"}>
              <option value="post">Matéria</option>
              <option value="pagina">Página fixa (Sobre, Contato, Privacidade…)</option>
            </select>
          </label>
          <label className="adm-check">
            <input type="checkbox" name="destaque" defaultChecked={post?.destaque} /> ★ Destaque (aparece no carrossel do topo)
          </label>
          <label className="adm-check">
            <input type="checkbox" name="emAlta" defaultChecked={post?.emAlta} /> 🔥 Fixar no “Em alta”
          </label>
          <button className="adm-btn" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar"}
          </button>
          {estado.erro && <p className="adm-erro">{estado.erro}</p>}
        </fieldset>

        <fieldset>
          <legend>Editoria e tags</legend>
          <label>
            Editoria
            <select name="categoriaId" defaultValue={post?.categoriaId ?? ""}>
              <option value="">— sem editoria —</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tags (separadas por vírgula)
            <input name="tags" defaultValue={post?.tags.join(", ") ?? ""} placeholder="Android, Samsung, Review" />
          </label>
          <label>
            Autor
            <input name="autor" defaultValue={post?.autor ?? ""} placeholder="Redação O Tecnotube" />
            <small>
              A foto do redator fica em <a href="/admin/redatores/" className="adm-link">Redatores</a>.
            </small>
          </label>
        </fieldset>

        <fieldset>
          <legend>Imagem de capa</legend>
          {capa && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={capa} alt="" className="adm-capa" />
          )}
          {larguraCapa > 0 && larguraCapa < LARGURA_DISCOVER && (
            <p className="adm-aviso-capa">
              Esta imagem tem {larguraCapa} px de largura. Para aparecer grande no Google Discover, use uma com pelo menos {LARGURA_DISCOVER.toLocaleString("pt-BR")} px (o ideal é 1.200 × 675, formato 16:9).
            </p>
          )}
          {larguraCapa >= LARGURA_DISCOVER && <p className="adm-ok-capa">✓ {larguraCapa} px de largura: tamanho bom para o Google Discover.</p>}
          <label>
            Enviar imagem
            <input
              type="file"
              name="capaArquivo"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setCapa(URL.createObjectURL(f));
              }}
            />
          </label>
          <label>
            ou endereço da imagem
            <input name="capaUrl" defaultValue={post?.capaUrl ?? ""} onChange={(e) => setCapa(e.target.value)} placeholder="https://…" />
          </label>
          <label>
            Descrição da imagem (para cegos e Google)
            <input name="capaAlt" defaultValue={post?.capaAlt ?? ""} />
          </label>
        </fieldset>

        <fieldset>
          <legend>Vídeo (opcional)</legend>
          <label>
            Link do YouTube relacionado
            <input name="videoUrl" defaultValue={post?.videoUrl ?? ""} placeholder="https://youtube.com/watch?v=…" />
          </label>
        </fieldset>
      </div>
    </form>
  );
}
