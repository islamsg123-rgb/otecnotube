import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { iniciais, redatores } from "@/lib/redatores";
import { ID_ORG, NOME_CURTO, SITE, urlAbsoluta } from "@/lib/site";
import { organizacao } from "@/lib/dados-estruturados";
import { CabecalhoSecao, ListaPosts, Vazio } from "@/components/CartoesPost";

export const revalidate = 3600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

async function acharRedator(slug: string) {
  return (await redatores()).find((r) => r.slug === decodeURIComponent(slug)) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await acharRedator((await params).slug);
  if (!r) return { title: "Página não encontrada", robots: { index: false } };
  return {
    title: `${r.nome}, redator`,
    description: r.bio || `Matérias de ${r.nome} no ${NOME_CURTO}.`,
    alternates: { canonical: `/autor/${r.slug}/` },
    openGraph: { type: "profile", title: r.nome, images: r.foto ? [{ url: r.foto }] : undefined },
  };
}

export default async function PaginaAutor({ params }: Props) {
  const r = await acharRedator((await params).slug);
  if (!r) notFound();
  const [{ posts }, cats, config] = await Promise.all([banco.listarPublicados({ autor: r.nome, limite: 60 }), categorias(), configuracoes()]);
  const url = urlAbsoluta(`/autor/${r.slug}/`);
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: r.nome,
        inLanguage: "pt-BR",
        mainEntity: {
          "@type": "Person",
          "@id": url + "#pessoa",
          name: r.nome,
          url,
          ...(r.foto ? { image: urlAbsoluta(r.foto) } : {}),
          ...(r.bio ? { description: r.bio } : {}),
          worksFor: { "@id": ID_ORG },
        },
      },
      organizacao(config),
    ],
  };
  return (
    <div className="pagina-autor">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
      <header className="autor-cab">
        <span className="avatar grande">{r.foto ? <img src={r.foto} alt="" width={96} height={96} /> : iniciais(r.nome)}</span>
        <div>
          <small>Redator do {NOME_CURTO}</small>
          <h1>{r.nome}</h1>
          {r.bio && <p>{r.bio}</p>}
          <p className="meta">
            {r.total} {r.total === 1 ? "matéria publicada" : "matérias publicadas"} · <a href="/sobre/">Sobre o {NOME_CURTO}</a>
          </p>
        </div>
      </header>
      <CabecalhoSecao titulo={`Matérias de ${r.nome.split(" ")[0]}`} />
      {posts.length ? <ListaPosts posts={posts} cats={new Map(cats.map((c) => [c.id, c]))} /> : <Vazio titulo="Ainda sem matérias" texto="Nenhuma matéria publicada ainda." />}
    </div>
  );
}
