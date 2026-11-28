import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco, categoriaPorId, configuracoes } from "@/lib/dados";
import { ListaOrdenavel } from "@/components/admin/ListaOrdenavel";
import { dataHora } from "@/lib/formatar";
import { salvarOrdemMaterias } from "../../acoes";

export const metadata: Metadata = { title: "Ordem das matérias" };

export default async function OrdemDaEditoria({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const cat = await categoriaPorId(Number(id));
  if (!cat) notFound();
  const [{ posts }, config] = await Promise.all([banco.listarPublicados({ categoriaId: cat.id, ordemManual: true, limite: 500 }), configuracoes()]);
  return (
    <>
      <div className="adm-topo">
        <h1>Ordem: {cat.nome}</h1>
        <Link href={`/${config.baseCategoria}/${cat.slug}/`} target="_blank" className="adm-btn sec">
          Ver a editoria no site ↗
        </Link>
      </div>
      {sp.salvo && <p className="adm-ok">Ordem salva! Já está valendo no site.</p>}
      <p className="adm-dica">
        Arraste pelo ⠿ (ou use as setas) para escolher a ordem em que as matérias aparecem na página da editoria. As <b>fixadas</b> ficam sempre no topo. Matérias novas entram
        logo abaixo das fixadas.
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
          <button className="adm-btn">Salvar ordem</button>{" "}
          <Link href="/admin/categorias/" className="adm-btn sec">
            Voltar
          </Link>
        </div>
      </form>
    </>
  );
}
