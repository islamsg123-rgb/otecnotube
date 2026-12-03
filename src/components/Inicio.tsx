import Link from "next/link";
import { banco, categorias, configuracoes, destaquesDoTopo, emAlta } from "@/lib/dados";
import { videosDoCanal } from "@/lib/youtube";
import { Anuncio } from "./Anuncio";
import { CabecalhoSecao, Destaques, ListaPosts, MiniPost, Ranking, Vazio } from "./CartoesPost";
import { Newsletter } from "./Newsletter";
import { CartaoVideo } from "./Videos";

export const POR_PAGINA = 12;
/** Quantas matérias recentes a 1ª página mostra antes da lista paginada (slide de 5 + 3 menores). */
const INICIO_CAPA = 8;

export async function Lateral() {
  const cats = new Map((await categorias()).map((c) => [c.id, c]));
  const alta = await emAlta(2, 5);
  return (
    <aside className="col aside">
      {alta.length > 0 && (
        <section className="panel">
          <CabecalhoSecao titulo="Em alta agora" quente link={{ href: "/em-alta/", texto: "Ver ranking" }} />
          <Ranking posts={alta} cats={cats} />
        </section>
      )}
      <Anuncio posicao="lateral" />
      <Newsletter />
    </aside>
  );
}

export function Paginacao({ pagina, total, base }: { pagina: number; total: number; base: string }) {
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (ultima <= 1) return null;
  const link = (n: number) => (n === 1 ? base : `${base}page/${n}/`);
  return (
    <nav className="paginacao" aria-label="Páginas">
      {pagina > 1 ? <Link href={link(pagina - 1)}>← Mais recentes</Link> : <span />}
      {pagina < ultima ? <Link href={link(pagina + 1)}>Mais antigas →</Link> : <span />}
    </nav>
  );
}

export async function Inicio({ pagina = 1 }: { pagina?: number }) {
  const [listaCats, config] = await Promise.all([categorias(), configuracoes()]);
  const cats = new Map(listaCats.map((c) => [c.id, c]));

  if (pagina > 1) {
    const { posts, total } = await banco.listarPublicados({ limite: POR_PAGINA, deslocamento: (pagina - 1) * POR_PAGINA + INICIO_CAPA });
    return (
      <div className="layout two">
        <div className="col">
          <section>
            <CabecalhoSecao titulo={`Últimas notícias · página ${pagina}`} h1 />
            {posts.length ? <ListaPosts posts={posts} cats={cats} anuncio={<Anuncio posicao="feed" />} /> : <Vazio titulo="Nada por aqui" texto="Essa página não tem matérias." />}
            <Paginacao pagina={pagina} total={Math.max(0, total - INICIO_CAPA)} base="/" />
          </section>
        </div>
        <Lateral />
      </div>
    );
  }

  const [destaques, recentes, videos] = await Promise.all([
    destaquesDoTopo(5).then((posts) => ({ posts })),
    banco.listarPublicados({ limite: POR_PAGINA + INICIO_CAPA }),
    videosDoCanal(config.youtubeCanalId, config.youtubeDesde),
  ]);
  if (!recentes.posts.length) return <Vazio titulo="Nenhuma matéria publicada ainda" texto="Publique a primeira pelo painel." icone="news" />;

  // Slide: fixadas no painel + últimas publicadas (5 no total). Abaixo dele, o resto das recentes,
  // até a matéria nº POR_PAGINA + INICIO_CAPA; a página 2 continua exatamente dali.
  const hero = destaques.posts.length ? destaques.posts : recentes.posts.slice(0, 5);
  const heroIds = new Set(hero.map((p) => p.id));
  const resto = recentes.posts.filter((p) => !heroIds.has(p.id));
  const trio = resto.slice(0, 3);
  const lista = resto.slice(3);

  return (
    <div className="layout two">
      <div className="col">
        <h1 className="sr-only">O Tecnotube: notícias de tecnologia</h1>
        <section>
          <Destaques posts={hero} cats={cats} />
          <div className="duo">
            {trio.map((p, i) => (
              <MiniPost key={p.id} p={p} cats={cats} className={i === 2 ? "so-desktop" : ""} />
            ))}
          </div>
        </section>
        <Anuncio posicao="topo_lista" />
        <section>
          <CabecalhoSecao titulo="Últimas notícias" />
          <ListaPosts posts={lista} cats={cats} anuncio={<Anuncio posicao="feed" />} />
          <Paginacao pagina={1} total={Math.max(0, recentes.total - INICIO_CAPA)} base="/" />
        </section>
        {videos.length > 0 && (
          <section>
            <CabecalhoSecao titulo="Vídeos e reviews" link={{ href: "/videos/", texto: "Ver todos" }} />
            <div className="hscroll">
              {videos.slice(0, 6).map((v) => (
                <CartaoVideo key={v.id} v={v} />
              ))}
            </div>
          </section>
        )}
      </div>
      <Lateral />
    </div>
  );
}
