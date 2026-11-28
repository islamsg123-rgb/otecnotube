import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { FormPost } from "@/components/admin/FormPost";
import { excluirPost } from "../../acoes";
import { BotaoConfirmar } from "@/components/admin/BotaoConfirmar";

export const metadata: Metadata = { title: "Editar matéria" };

export default async function EditarMateria({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> }) {
  const post = await banco.postPorId(Number((await params).id));
  if (!post) notFound();
  const [cats, config, sp] = await Promise.all([categorias(), configuracoes(), searchParams]);
  const noAr = post.status === "publicado" && post.publicadoEm && new Date(post.publicadoEm) <= new Date();
  return (
    <>
      <div className="adm-topo">
        <h1>Editar matéria</h1>
        {noAr && (
          <Link href={post.caminho} target="_blank" className="adm-btn sec">
            Ver no site ↗
          </Link>
        )}
      </div>
      {sp.salvo && <p className="adm-ok">Salvo! {noAr ? "Já está no ar." : post.status === "publicado" ? "Vai ao ar na data marcada." : "Ainda é rascunho (não aparece no site)."}</p>}
      <FormPost post={post} categorias={cats} estrutura={config.permalink} />
      <form action={excluirPost} className="adm-perigo">
        <input type="hidden" name="id" value={post.id} />
        <BotaoConfirmar mensagem="Excluir esta matéria para sempre? O endereço dela vai dar 'página não encontrada'.">Excluir matéria</BotaoConfirmar>
      </form>
    </>
  );
}
