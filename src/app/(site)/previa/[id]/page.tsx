import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/admin";
import { banco } from "@/lib/dados";
import { PaginaMateria } from "@/components/PaginaMateria";

// Prévia de matéria (inclusive rascunho), só para quem entra no painel. Nunca vai para o Google.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prévia", robots: { index: false, follow: false } };

export default async function Previa({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const post = await banco.postPorId(Number((await params).id));
  if (!post) notFound();
  const situacao = post.status === "publicado" ? "Publicada" : post.status === "lixeira" ? "Na lixeira" : "Rascunho";
  return (
    <>
      <p className="previa-aviso">
        <b>Prévia ({situacao}).</b> Só quem entra no painel vê esta página. <a href={`/admin/posts/${post.id}/`}>Voltar para editar</a>
      </p>
      <PaginaMateria post={post} />
    </>
  );
}
