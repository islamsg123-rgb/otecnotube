import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco, categoriaPorId, configuracoes } from "@/lib/dados";
import { ListaOrdenavel } from "@/components/admin/ListaOrdenavel";
import { dataHora } from "@/lib/formatar";
import { salvarOrdemMaterias } from "../../acoes";

export const metadata: Metadata = { title: "Fixar e ordenar matérias" };

export default async function OrdemDaEditoria({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const cat = await categoriaPorId(Number(id));
  if (!cat) notFound();
  const [{ posts }, config] = await Promise.all([banco.listarPublicados({ categoriaId: cat.id, ordemManual: true, limite: 500 }), configuracoes()]);
  return (
    <>
      <div className="adm-topo">
        <h1>{cat.nome}: fixar e ordenar</h1>
        <Link href={`/${config.baseCategoria}/${cat.slug}/`} target="_blank" className="adm-btn sec">
          Ver a editoria no site ↗
        </Link>
      </div>
      {sp.salvo && <p className="adm-ok">Salvo! Já está valendo no site.</p>}
      <p className="adm-dica">
        Toque em <b>Fixar no topo</b> em até <b>3 matérias</b>: elas ficam sempre em primeiro na página da editoria, com o selo 📌 Fixado. Para mudar a ordem das outras, arraste
        pelo ⠿ ou use as setas. Matérias novas entram logo abaixo das fixadas. Depois, toque em <b>Salvar</b>.
      </p>
      <form action={salvarOrdemMaterias} className="adm-form">
        <input type="hidden" name="categoriaId" value={cat.id} />
        <ListaOrdenavel
          nome="ordem"
          comFixar
          itens={posts.map((p) => ({ id: p.id, titulo: p.titulo, sub: `${dataHora(p.publicadoEm)} · ${p.visualizacoes.toLocaleString("pt-BR")} leituras`, fixado: p.fixado }))}
          textoVazio="Essa editoria ainda não tem matérias publicadas."
        />
        <div>
          <button className="adm-btn">Salvar</button>{" "}
          <Link href="/admin/categorias/" className="adm-btn sec">
            Voltar
          </Link>
        </div>
      </form>
    </>
  );
}
