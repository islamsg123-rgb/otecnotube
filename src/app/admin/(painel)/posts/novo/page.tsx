import type { Metadata } from "next";
import { categorias, configuracoes } from "@/lib/dados";
import { FormPost } from "@/components/admin/FormPost";

export const metadata: Metadata = { title: "Nova matéria" };

export default async function NovaMateria() {
  const [cats, config] = await Promise.all([categorias(), configuracoes()]);
  return (
    <>
      <div className="adm-topo">
        <h1>Nova matéria</h1>
      </div>
      <FormPost post={null} categorias={cats} estrutura={config.permalink} />
    </>
  );
}
