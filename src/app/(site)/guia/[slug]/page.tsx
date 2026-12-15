import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { banco, categorias } from "@/lib/dados";
import { MATERIAS_APPS, materiaAppPorSlug, type MateriaApp } from "@/lib/materias-apps";
import { dataHora, tempoLeitura } from "@/lib/formatar";
import { ID_ORG, REDACAO, SITE, urlAbsoluta } from "@/lib/site";
import type { PosicaoAnuncio, PostResumo } from "@/lib/tipos";
import { Anuncio } from "@/components/Anuncio";
import { CabecalhoSecao, ListaPosts } from "@/components/CartoesPost";
import { EventoAoAbrir } from "@/components/EventoAoAbrir";

export const revalidate = 86400;
export const dynamicParams = false;
export function generateStaticParams() {
  return MATERIAS_APPS.map((m) => ({ slug: m.slug }));
}

type Props = { params: Promise<{ slug: string }> };

/** Os 4 anúncios do meio do texto, um entre cada parte da matéria (o display responsivo fica no topo, abaixo do resumo). */
const ANUNCIOS: PosicaoAnuncio[] = ["artigo_1", "artigo_2", "artigo_1", "artigo_3"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = materiaAppPorSlug((await params).slug);
  if (!m) return {};
  return {
    title: m.titulo,
    description: m.descricao,
    alternates: { canonical: m.caminho },
    openGraph: { type: "article", title: m.titulo, description: m.descricao, url: m.caminho, siteName: SITE.nome, locale: "pt_BR", publishedTime: m.publicadoEm, modifiedTime: m.atualizadoEm, tags: m.tags },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  };
}

/** Matérias do site para o "Leia também" (mesmos assuntos primeiro). Se o banco não responder, a lista some. */
async function leiaTambem(m: MateriaApp): Promise<PostResumo[]> {
  try {
    const [porTag, recentes] = await Promise.all([
      banco.listarPublicados({ tagsQualquer: m.tags, limite: 4 }).then((r) => r.posts),
      banco.listarPublicados({ limite: 4 }).then((r) => r.posts),
    ]);
    const vistos = new Set<number>();
    return [...porTag, ...recentes].filter((p) => !vistos.has(p.id) && vistos.add(p.id)).slice(0, 4);
  } catch {
    return [];
  }
}

export default async function MateriaDoApp({ params }: Props) {
  const m = materiaAppPorSlug((await params).slug);
  if (!m) notFound();
  const [rel, cats] = await Promise.all([leiaTambem(m), categorias().catch(() => [])]);
  const mapaCats = new Map(cats.map((c) => [c.id, c]));
  const url = urlAbsoluta(m.caminho);
  const html = m.secoes.join("");

  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": url + "#materia",
        mainEntityOfPage: url,
        url,
        headline: m.titulo.slice(0, 110),
        description: m.descricao,
        image: [urlAbsoluta("/icone-512.png")],
        datePublished: m.publicadoEm,
        dateModified: m.atualizadoEm,
        author: [{ "@id": ID_ORG }],
        publisher: { "@id": ID_ORG },
        articleSection: m.editoria,
        keywords: m.tags.join(", "),
        inLanguage: "pt-BR",
        isAccessibleForFree: true,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Apps", item: urlAbsoluta("/apps/") },
          { "@type": "ListItem", position: 2, name: m.titulo, item: url },
        ],
      },
    ],
  };

  return (
    <article className="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
      <EventoAoAbrir tipo="app" alvo={`${m.app}:materia`} />
      <nav className="trilha" aria-label="Você está em">
        <Link href="/apps/">Apps</Link>
        <span>›</span>
        <span className="cat-pill">{m.editoria}</span>
      </nav>
      <h1>{m.titulo}</h1>
      <p className="lead">{m.resumo}</p>
      <Anuncio posicao="topo_lista" />
      <div className="byline">
        <span className="avatar">OT</span>
        <div className="who">
          <Link href="/sobre/" className="autor-link">
            <b>{REDACAO}</b>
          </Link>
          <span className="meta">
            <time dateTime={m.publicadoEm} title={dataHora(m.publicadoEm)}>
              {new Date(m.atualizadoEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" })}
            </time>
            <span>·</span>
            <span>{tempoLeitura(html)} min de leitura</span>
          </span>
        </div>
      </div>
      {m.secoes.map((parte, i) => (
        <Fragment key={i}>
          {i > 0 && ANUNCIOS[i - 1] && <Anuncio posicao={ANUNCIOS[i - 1]!} />}
          <div className="prose" dangerouslySetInnerHTML={{ __html: parte }} />
        </Fragment>
      ))}
      <aside className="materia-app-cta" aria-label={m.cta.titulo}>
        <b>{m.cta.titulo}</b>
        <p>{m.cta.texto}</p>
        <a href={m.appCaminho} className="materia-app-botao" data-evento="app" data-alvo={`${m.app}:botao`}>
          {m.cta.botao} →
        </a>
        <small>Grátis · sem cadastro</small>
      </aside>
      {rel.length > 0 && (
        <section>
          <CabecalhoSecao titulo="Leia também" />
          <ListaPosts posts={rel} cats={mapaCats} />
        </section>
      )}
      <Anuncio posicao="multiplex" />
    </article>
  );
}
