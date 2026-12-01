import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { resolverRota } from "@/lib/rotas";
import { textoPuro } from "@/lib/formatar";
import { SITE } from "@/lib/site";
import { Inicio, Lateral, Paginacao, POR_PAGINA } from "@/components/Inicio";
import { PaginaMateria } from "@/components/PaginaMateria";
import { Anuncio } from "@/components/Anuncio";
import { CabecalhoSecao, ListaPosts, Vazio } from "@/components/CartoesPost";

// Cada página é gerada na primeira visita e guardada; o painel atualiza na hora quando a matéria é editada,
// e o cron /api/cron/agendadas/ atualiza quando uma agendada entra no ar. Por isso pode ficar guardada 1 dia.
export const revalidate = 86400;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ caminho: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const rota = await resolverRota((await params).caminho);
  if (!rota) return { title: "Página não encontrada", robots: { index: false } };
  const config = await configuracoes();

  if (rota.tipo === "post") {
    const p = rota.post;
    const descricao = p.seoDescricao || p.resumo || textoPuro(p.conteudo);
    const imagem = p.capaUrl ? [{ url: p.capaUrl, alt: p.capaAlt || p.titulo }] : undefined;
    return {
      title: p.seoTitulo ? { absolute: p.seoTitulo } : p.titulo,
      description: descricao,
      alternates: { canonical: p.caminho },
      openGraph: {
        type: "article",
        title: p.seoTitulo || p.titulo,
        description: descricao,
        url: p.caminho,
        siteName: SITE.nome,
        locale: "pt_BR",
        images: imagem,
        publishedTime: p.publicadoEm ?? undefined,
        modifiedTime: p.atualizadoEm,
        tags: p.tags,
      },
      twitter: { card: "summary_large_image", title: p.seoTitulo || p.titulo, description: descricao, images: p.capaUrl ? [p.capaUrl] : undefined },
      robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    };
  }
  const sufixo = (pg: number) => (pg > 1 ? ` · página ${pg}` : "");
  const caminhoPag = (base: string, pg: number) => (pg > 1 ? `${base}page/${pg}/` : base);
  if (rota.tipo === "categoria") {
    const base = `/${config.baseCategoria}/${rota.categoria.slug}/`;
    return {
      ...(((await categorias()).find((c) => c.id === rota.categoria.id)?.total ?? 0) === 0 ? { robots: { index: false, follow: true } } : {}),
      title: rota.categoria.nome + sufixo(rota.pagina),
      description: rota.categoria.descricao || `Notícias de ${rota.categoria.nome} no ${SITE.nome}.`,
      alternates: { canonical: caminhoPag(base, rota.pagina) },
    };
  }
  if (rota.tipo === "tag") {
    const base = `/${config.baseTag}/${rota.tag}/`;
    return { title: `#${rota.tag}${sufixo(rota.pagina)}`, alternates: { canonical: caminhoPag(base, rota.pagina) } };
  }
  if (rota.tipo === "inicio") return { title: `Últimas notícias${sufixo(rota.pagina)}`, alternates: { canonical: caminhoPag("/", rota.pagina) } };
  return {};
}

export default async function PaginaPorEndereco({ params }: Props) {
  const rota = await resolverRota((await params).caminho);
  if (!rota) notFound();

  switch (rota.tipo) {
    case "redirecionar":
      permanentRedirect(rota.destino);
    case "post":
      return <PaginaMateria post={rota.post} />;
    case "inicio":
      return <Inicio pagina={rota.pagina} />;
    case "categoria":
    case "tag": {
      const config = await configuracoes();
      const cats = new Map((await categorias()).map((c) => [c.id, c]));
      const filtro = rota.tipo === "categoria" ? { categoriaId: rota.categoria.id, ordemManual: true } : { tag: rota.tag };
      const { posts, total } = await banco.listarPublicados({ ...filtro, limite: POR_PAGINA, deslocamento: (rota.pagina - 1) * POR_PAGINA });
      if (!posts.length && rota.pagina > 1) notFound();
      const titulo = rota.tipo === "categoria" ? rota.categoria.nome : `#${rota.tag}`;
      const base = rota.tipo === "categoria" ? `/${config.baseCategoria}/${rota.categoria.slug}/` : `/${config.baseTag}/${rota.tag}/`;
      return (
        <div className="layout two">
          <div className="col">
            <section>
              <CabecalhoSecao titulo={titulo + (rota.pagina > 1 ? ` · página ${rota.pagina}` : "")} h1 />
              {rota.tipo === "categoria" && rota.categoria.descricao && <p className="sec-desc">{rota.categoria.descricao}</p>}
              {posts.length ? (
                <ListaPosts posts={posts} cats={cats} mostrarFixados={rota.tipo === "categoria"} anuncio={<Anuncio posicao="feed" />} />
              ) : (
                <>
                  <Vazio titulo="Em breve" texto="As primeiras matérias desta editoria estão a caminho. Enquanto isso, veja as últimas do site." />
                  <ListaPosts posts={(await banco.listarPublicados({ limite: 8 })).posts} cats={cats} />
                </>
              )}
              <Paginacao pagina={rota.pagina} total={total} base={base} />
            </section>
          </div>
          <Lateral />
        </div>
      );
    }
  }
}
