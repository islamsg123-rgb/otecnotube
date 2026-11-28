import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { FormPost } from "@/components/admin/FormPost";
import { excluirPost, restaurarPost } from "../../acoes";
import { BotaoConfirmar } from "@/components/admin/BotaoConfirmar";

export const metadata: Metadata = { title: "Editar matéria" };

export default async function EditarMateria({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string; restaurado?: string }> }) {
  const post = await banco.postPorId(Number((await params).id));
  if (!post) notFound();
  const [cats, config, sp] = await Promise.all([categorias(), configuracoes(), searchParams]);
  const noAr = post.status === "publicado" && post.publicadoEm && new Date(post.publicadoEm) <= new Date();
  return (
    <>
      <div className="adm-topo">
        <h1>Editar matéria</h1>
        {noAr ? (
          <Link href={post.caminho} target="_blank" className="adm-btn sec">
            Ver no site ↗
          </Link>
        ) : (
          post.status !== "lixeira" && (
            <Link href={`/previa/${post.id}/`} target="_blank" className="adm-btn sec">
              Ver prévia ↗
            </Link>
          )
        )}
      </div>
      {post.status === "lixeira" && (
        <form action={restaurarPost} className="adm-aviso adm-linha">
          <input type="hidden" name="id" value={post.id} />
          <span>
            <b>Esta matéria está na lixeira</b> e não aparece no site.
          </span>
          <button className="adm-btn">Restaurar</button>
        </form>
      )}
      {sp.restaurado && <p className="adm-ok">Restaurada! Voltou para a situação em que estava antes.</p>}
      {sp.salvo && <p className="adm-ok">Salvo! {noAr ? "Já está no ar." : post.status === "publicado" ? "Vai ao ar na data marcada." : "Ainda é rascunho (não aparece no site)."}</p>}
      <FormPost post={post} categorias={cats} estrutura={config.permalink} />
      {post.status !== "lixeira" && (
        <form action={excluirPost} className="adm-perigo">
          <input type="hidden" name="id" value={post.id} />
          <BotaoConfirmar mensagem="Mover esta matéria para a lixeira? Ela sai do site, mas dá para restaurar depois.">Mover para a lixeira</BotaoConfirmar>
        </form>
      )}
    </>
  );
}
