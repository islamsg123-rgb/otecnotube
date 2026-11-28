import { Fragment } from "react";
import Link from "next/link";
import { chaveRedator, type Categoria, type Configuracoes, type Post, type PostResumo } from "@/lib/tipos";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { dataHora, tempoLeitura, tempoRelativo, textoPuro } from "@/lib/formatar";
import { organizacao } from "@/lib/dados-estruturados";
import { dividirParaAnuncios, imagensPreguicosas, imagensResponsivas } from "@/lib/html";
import { ID_ORG, REDACAO, SITE, urlAbsoluta, urlAutor } from "@/lib/site";

const dataCurta = (d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" });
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

function dadosEstruturados(p: Post, cat: Categoria | null, urlCategoria: string | null, config: Configuracoes, foto: string | undefined) {
  const url = urlAbsoluta(p.caminho);
  const descricao = p.seoDescricao || p.resumo || textoPuro(p.conteudo).slice(0, 300);
  const temAutor = Boolean(p.autor && p.autor.trim().toLowerCase() !== REDACAO.toLowerCase());
  const autor = temAutor
    ? {
        "@type": "Person",
        "@id": urlAbsoluta(urlAutor(p.autor)) + "#pessoa",
        name: p.autor,
        url: urlAbsoluta(urlAutor(p.autor)),
        ...(foto ? { image: urlAbsoluta(foto) } : {}),
        worksFor: { "@id": ID_ORG },
      }
    : { "@id": ID_ORG };
  const principal =
    p.tipo === "pagina"
      ? { "@type": "WebPage", "@id": url + "#pagina", url, name: p.titulo, description: descricao, inLanguage: "pt-BR", isPartOf: { "@id": SITE.url + "/#site" }, publisher: { "@id": ID_ORG } }
      : {
          "@type": "NewsArticle",
          "@id": url + "#materia",
          mainEntityOfPage: url,
          url,
          headline: p.titulo.slice(0, 110),
          description: descricao,
          image: p.capaUrl ? [urlAbsoluta(p.capaUrl)] : undefined,
          datePublished: p.publicadoEm,
          dateModified: p.atualizadoEm,
          author: [autor],
          publisher: { "@id": ID_ORG },
          articleSection: cat?.nome,
          keywords: p.tags.length ? p.tags.join(", ") : undefined,
          wordCount: textoPuro(p.conteudo).split(/\s+/).filter(Boolean).length,
          inLanguage: "pt-BR",
          isAccessibleForFree: true,
        };
  return {
    "@context": "https://schema.org",
    "@graph": [
      principal,
      organizacao(config),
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

/** Matérias parecidas: mesmas tags valem mais, depois a mesma editoria, depois as mais novas. */
async function relacionadas(p: Post, limite: number): Promise<PostResumo[]> {
  const [porTag, porCat, recentes] = await Promise.all([
    p.tags.length ? banco.listarPublicados({ tagsQualquer: p.tags, limite: 12, excluirIds: [p.id] }).then((r) => r.posts) : [],
    p.categoriaId ? banco.listarPublicados({ categoriaId: p.categoriaId, limite: 12, excluirIds: [p.id] }).then((r) => r.posts) : [],
    banco.listarPublicados({ limite: 8, excluirIds: [p.id] }).then((r) => r.posts),
  ]);
  const tags = new Set(p.tags.map((t) => t.toLowerCase()));
  const vistos = new Map<number, { post: PostResumo; pontos: number }>();
  for (const x of [...porTag, ...porCat, ...recentes]) {
    if (vistos.has(x.id)) continue;
    const comuns = x.tags.filter((t) => tags.has(t.toLowerCase())).length;
    const dias = x.publicadoEm ? (Date.now() - new Date(x.publicadoEm).getTime()) / 864e5 : 999;
    vistos.set(x.id, { post: x, pontos: comuns * 3 + (x.categoriaId === p.categoriaId ? 2 : 0) + Math.max(0, 1 - dias / 60) + Math.min(x.visualizacoes, 5000) / 10000 });
  }
  return [...vistos.values()].sort((a, b) => b.pontos - a.pontos).slice(0, limite).map((v) => v.post);
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Põe um "Leia também" dentro do texto, depois do 3º parágrafo da segunda parte (se houver texto suficiente). */
function comLinkInterno(html: string, r: PostResumo | undefined) {
  if (!r || !html) return html;
  const re = /<\/p>/gi;
  let pos = -1;
  for (let i = 0; i < 5; i++) {
    const m = re.exec(html);
    if (!m) return html;
    pos = m.index + m[0].length;
  }
  if (html.slice(pos).replace(/<[^>]+>/g, "").trim().length < 300) return html;
  const caixa = `<aside class="leia-tambem"><span>Leia também</span><a href="${escHtml(r.caminho)}">${escHtml(r.titulo)}</a></aside>`;
  return html.slice(0, pos) + caixa + html.slice(pos);
}

export async function PaginaMateria({ post: p, previa = false }: { post: Post; /** Prévia do painel: sem anúncios, sem contar leitura. */ previa?: boolean }) {
  const [listaCats, config] = await Promise.all([categorias(), configuracoes()]);
  const cats = new Map(listaCats.map((c) => [c.id, c]));
  const cat = p.categoriaId ? cats.get(p.categoriaId) ?? null : null;
  const urlCat = cat ? `/${config.baseCategoria}/${cat.slug}/` : null;

  const ehPagina = p.tipo === "pagina";
  const rel = ehPagina ? [] : await relacionadas(p, 4);
  const noTexto = rel.length >= 4 ? rel[0] : undefined;
  const relacionados = noTexto ? rel.slice(1, 4) : rel.slice(0, 3);

  // "Leia também" entra depois do 5º parágrafo; depois o texto é dividido nos pontos dos anúncios In-article.
  const { partes, anuncios } = dividirParaAnuncios(comLinkInterno(imagensResponsivas(imagensPreguicosas(p.conteudo)), noTexto));
  const autor = p.autor || REDACAO;
  const fotoAutor = config.fotosRedatores?.[chaveRedator(autor)];

  return (
    <article className="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dadosEstruturados(p, cat, urlCat, config, fotoAutor)).replace(/</g, "\\u003c") }} />
      {!previa && <LeituraMateria id={p.id} />}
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
          <Link href={urlAutor(autor)} className="autor-link" rel="author">
            <b>{autor}</b>
          </Link>
          <span className="meta">
            <time dateTime={p.publicadoEm ?? undefined} title={dataHora(p.publicadoEm)}>
              {tempoRelativo(p.publicadoEm)}
            </time>
            <span>·</span>
            <span>{tempoLeitura(p.conteudo)} min de leitura</span>
            {p.publicadoEm && new Date(p.atualizadoEm).getTime() - new Date(p.publicadoEm).getTime() > 864e5 && (
              <>
                <span>·</span>
                <span>
                  Atualizado em <time dateTime={p.atualizadoEm}>{dataCurta(p.atualizadoEm)}</time>
                </span>
              </>
            )}
          </span>
        </div>
        <AcoesMateria id={p.id} titulo={p.titulo} />
      </div>
      {(p.capaUrl || !p.conteudo.includes("<img")) && (
        <figure className="capa-materia">
          <Capa src={p.capaUrl} alt={p.capaAlt || p.titulo} categoria={cat} prioridade tamanhos="(max-width: 820px) 100vw, 820px" />
        </figure>
      )}
      {partes.map((parte, i) => (
        <Fragment key={i}>
          {i > 0 && !previa && <Anuncio posicao={anuncios[i - 1]!} />}
          <div className="prose" dangerouslySetInnerHTML={{ __html: parte }} />
        </Fragment>
      ))}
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
      {relacionados.length > 0 && (
        <section>
          <CabecalhoSecao titulo="Leia também" />
          <ListaPosts posts={relacionados} cats={cats} />
        </section>
      )}
      {!previa && !ehPagina && <Anuncio posicao="multiplex" />}
    </article>
  );
}
