import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco } from "@/lib/dados";
import { exigirAdmin } from "@/lib/admin";
import { PaginaMateria } from "@/components/PaginaMateria";

// Prévia de rascunho: só a equipe vê, sempre na hora (sem cache), sem anúncios e fora do Google.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prévia", robots: { index: false, follow: false } };

export default async function Previa({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const post = await banco.postPorId(Number((await params).id));
  if (!post) notFound();
  const noAr = post.status === "publicado" && post.publicadoEm && new Date(post.publicadoEm) <= new Date();
  return (
    <>
      <div className="faixa-previa">
        <span>
          <b>Prévia</b> ·{" "}
          {post.status === "lixeira" ? "na lixeira" : noAr ? "já publicada" : post.status === "publicado" ? "agendada" : "rascunho, só você está vendo"} · sem anúncios
        </span>
        <Link href={`/admin/posts/${post.id}/`}>Voltar ao editor</Link>
      </div>
      <PaginaMateria post={post} previa />
    </>
  );
}
