import Link from "next/link";
import { chaveRedator, type Categoria, type Post } from "@/lib/tipos";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { dataHora, tempoLeitura, tempoRelativo } from "@/lib/formatar";
import { dividirParaAnuncio, imagensPreguicosas } from "@/lib/html";
import { SITE, urlAbsoluta } from "@/lib/site";
import { Anuncio } from "./Anuncio";
import { Capa } from "./Capa";
import { CabecalhoSecao, ListaPosts } from "./CartoesPost";
import { AcoesMateria, LeituraMateria } from "./Materia";

function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function dadosEstruturados(p: Post, cat: Categoria | null, urlCategoria: string | null) {
  const url = urlAbsoluta(p.caminho);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": url + "#materia",
        mainEntityOfPage: url,
        headline: p.titulo.slice(0, 110),
        description: p.seoDescricao || p.resumo || undefined,
        image: p.capaUrl ? [urlAbsoluta(p.capaUrl)] : undefined,
        datePublished: p.publicadoEm,
        dateModified: p.atualizadoEm,
        author: [{ "@type": p.autor ? "Person" : "Organization", name: p.autor || SITE.nome }],
        publisher: { "@type": "NewsMediaOrganization", name: SITE.nome, logo: { "@type": "ImageObject", url: urlAbsoluta(SITE.logo) } },
        articleSection: cat?.nome,
        keywords: p.tags.length ? p.tags.join(", ") : undefined,
        inLanguage: "pt-BR",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: SITE.url + "/" },
          ...(cat && urlCategoria ? [{ "@type": "ListItem", position: 2, name: cat.nome, item: urlAbsoluta(urlCategoria) }] : []),
          { "@type": "ListItem", position: cat ? 3 : 2, name: p.titulo, item: url },
        ],
      },
    ],
  };
}

export async function PaginaMateria({ post: p }: { post: Post }) {
  const [listaCats, config] = await Promise.all([categorias(), configuracoes()]);
  const cats = new Map(listaCats.map((c) => [c.id, c]));
  const cat = p.categoriaId ? cats.get(p.categoriaId) ?? null : null;
  const urlCat = cat ? `/${config.baseCategoria}/${cat.slug}/` : null;

  const mesmaCat = cat ? (await banco.listarPublicados({ categoriaId: cat.id, limite: 4, excluirIds: [p.id] })).posts : [];
  const relacionados =
    mesmaCat.length >= 3 ? mesmaCat.slice(0, 3) : [...mesmaCat, ...(await banco.listarPublicados({ limite: 4, excluirIds: [p.id, ...mesmaCat.map((x) => x.id)] })).posts].slice(0, 3);

  const [parte1, parte2] = dividirParaAnuncio(imagensPreguicosas(p.conteudo));
  const autor = p.autor || `Redação ${SITE.nome}`;
  const fotoAutor = config.fotosRedatores?.[chaveRedator(autor)];

  return (
    <article className="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dadosEstruturados(p, cat, urlCat)) }} />
      <LeituraMateria id={p.id} />
      <nav className="trilha" aria-label="Você está em">
        <Link href="/">Início</Link>
        {cat && urlCat && (
          <>
            <span>›</span>
            <Link href={urlCat} className="cat-pill">
              {cat.nome}
            </Link>
          </>
        )}
      </nav>
      <h1>{p.titulo}</h1>
      {p.resumo && <p className="lead">{p.resumo}</p>}
      <div className="byline">
        <span className="avatar">{fotoAutor ? <img src={fotoAutor} alt="" width={38} height={38} /> : iniciais(autor)}</span>
        <div className="who">
          <b>{autor}</b>
          <span className="meta">
            <time dateTime={p.publicadoEm ?? undefined} title={dataHora(p.publicadoEm)}>
              {tempoRelativo(p.publicadoEm)}
            </time>
            <span>·</span>
            <span>{tempoLeitura(p.conteudo)} min de leitura</span>
          </span>
        </div>
        <AcoesMateria id={p.id} titulo={p.titulo} />
      </div>
      {(p.capaUrl || !p.conteudo.includes("<img")) && (
        <figure className="capa-materia">
          <Capa src={p.capaUrl} alt={p.capaAlt || p.titulo} categoria={cat} prioridade />
        </figure>
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: parte1 }} />
      {parte2 && (
        <>
          <Anuncio posicao="meio_artigo" />
          <div className="prose" dangerouslySetInnerHTML={{ __html: parte2 }} />
        </>
      )}
      {p.tags.length > 0 && (
        <div className="tags">
          {p.tags.map((t) => (
            <Link key={t} href={`/${config.baseTag}/${encodeURIComponent(t.toLowerCase().replace(/\s+/g, "-"))}/`}>
              #{t.replace(/\s/g, "")}
            </Link>
          ))}
        </div>
      )}
      <a
        className="chip"
        style={{ alignSelf: "flex-start", background: "#25d366", color: "#fff", border: 0, padding: "9px 16px" }}
        href={`https://wa.me/?text=${encodeURIComponent(`${p.titulo} ${urlAbsoluta(p.caminho)}`)}`}
        target="_blank"
        rel="noopener"
      >
        Compartilhar no WhatsApp
      </a>
      <Anuncio posicao="fim_artigo" />
      {relacionados.length > 0 && (
        <section>
          <CabecalhoSecao titulo="Leia também" />
          <ListaPosts posts={relacionados} cats={cats} />
        </section>
      )}
    </article>
  );
}
