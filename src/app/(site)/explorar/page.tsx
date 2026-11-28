import type { Metadata } from "next";
import Link from "next/link";
import { banco, bancoEmDemonstracao, categorias, configuracoes } from "@/lib/dados";
import { Capa } from "@/components/Capa";
import { CabecalhoSecao, ListaPosts } from "@/components/CartoesPost";

export const revalidate = 300;
export const metadata: Metadata = { title: "Explorar editorias", alternates: { canonical: "/explorar/" } };

export default async function Explorar() {
  const [cats, config, recentes] = await Promise.all([categorias(), configuracoes(), banco.listarPublicados({ limite: 8, deslocamento: 6 })]);
  const visiveis = cats.filter((c) => c.total > 0 || bancoEmDemonstracao);
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Editorias" h1 />
        <div className="cat-grid">
          {visiveis.map((c) => (
            <Link key={c.id} href={`/${config.baseCategoria}/${c.slug}/`} className="cat-tile">
              <Capa src={null} categoria={c} />
              <div className="lbl">
                <b>{c.nome}</b>
                <span>
                  {c.total} {c.total === 1 ? "matéria" : "matérias"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      {recentes.posts.length > 0 && (
        <section>
          <CabecalhoSecao titulo="Para ler com calma" />
          <ListaPosts posts={recentes.posts} cats={new Map(cats.map((c) => [c.id, c]))} />
        </section>
      )}
    </div>
  );
}
