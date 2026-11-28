import type { Metadata } from "next";
import { categorias, configuracoes } from "@/lib/dados";
import { NOMES_ICONES } from "@/components/Icones";
import { Capa } from "@/components/Capa";
import { BotaoConfirmar } from "@/components/admin/BotaoConfirmar";
import Link from "next/link";
import { ListaOrdenavel } from "@/components/admin/ListaOrdenavel";
import { excluirCategoria, salvarCategoria, salvarOrdemEditorias } from "../acoes";
import type { Categoria } from "@/lib/tipos";

export const metadata: Metadata = { title: "Editorias" };

function Campos({ c }: { c?: Categoria }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <label>
        Nome
        <input name="nome" required defaultValue={c?.nome} />
      </label>
      <label>
        Nome curto (chips)
        <input name="curto" defaultValue={c?.curto ?? ""} placeholder="ex.: IA" />
      </label>
      <label>
        Slug (endereço)
        <input name="slug" defaultValue={c?.slug} placeholder="gerado do nome" />
      </label>
      <label>
        Ícone
        <select name="icone" defaultValue={c?.icone ?? "news"}>
          {NOMES_ICONES.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </label>
      <label>
        Cor 1
        <input type="color" name="cor" defaultValue={c?.cor ?? "#0b63f6"} />
      </label>
      <label>
        Cor 2
        <input type="color" name="cor2" defaultValue={c?.cor2 ?? "#5fd0ff"} />
      </label>
      <input type="hidden" name="ordem" value={c?.ordem ?? 999} />
      <label className="adm-largo">
        Descrição (aparece na página da editoria e no Google)
        <input name="descricao" defaultValue={c?.descricao ?? ""} />
      </label>
    </>
  );
}

export default async function Categorias({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const [cats, config, sp] = await Promise.all([categorias(), configuracoes(), searchParams]);
  return (
    <>
      <div className="adm-topo">
        <h1>Editorias</h1>
      </div>
      {sp.salvo && <p className="adm-ok">Salvo!</p>}
      <p className="adm-dica">
        Endereço de cada editoria: /{config.baseCategoria}/<i>slug</i>/ (igual ao WordPress). As cores e o ícone aparecem quando a matéria não tem foto.
      </p>
      <div className="adm-cartao">
        <h2>Ordem das editorias</h2>
        <p className="adm-dica">É a ordem em que elas aparecem no site (chips do topo, Explorar e rodapé). Arraste pelo ⠿ ou use as setas.</p>
        <form action={salvarOrdemEditorias} className="adm-form">
          <ListaOrdenavel nome="ordem" itens={cats.map((c) => ({ id: c.id, titulo: c.nome, sub: `${c.total} matérias` }))} />
          <div>
            <button className="adm-btn">Salvar ordem das editorias</button>
          </div>
        </form>
      </div>
      {cats.map((c) => (
        <div key={c.id} className="adm-cartao adm-cat">
          <div style={{ width: 90 }}>
            <Capa src={null} categoria={c} />
          </div>
          <form action={salvarCategoria} className="adm-linha">
            <Campos c={c} />
            <button className="adm-btn sec">Salvar</button>
            <span className="adm-dica">{c.total} matérias</span>
            <Link href={`/admin/categorias/${c.id}/`} className="adm-btn sec">
              📌 Fixar e ordenar matérias
            </Link>
          </form>
          <form action={excluirCategoria}>
            <input type="hidden" name="id" value={c.id} />
            <BotaoConfirmar mensagem={`Excluir a editoria "${c.nome}"? As matérias continuam, só ficam sem editoria.`}>Excluir</BotaoConfirmar>
          </form>
        </div>
      ))}
      <div className="adm-cartao">
        <h2>Nova editoria</h2>
        <form action={salvarCategoria} className="adm-linha">
          <Campos />
          <button className="adm-btn">Criar</button>
        </form>
      </div>
    </>
  );
}
