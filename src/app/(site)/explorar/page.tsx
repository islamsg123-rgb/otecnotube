import type { Metadata } from "next";
import Link from "next/link";
import { banco, categorias, categoriasVisiveis, configuracoes } from "@/lib/dados";
import { Capa } from "@/components/Capa";
import { Anuncio } from "@/components/Anuncio";
import { CabecalhoSecao, ListaPosts } from "@/components/CartoesPost";
import { VerMais } from "@/components/VerMais";
import { imagemDoCurso, linkComOrigem } from "@/lib/cursos";


export const revalidate = 1800;
export const metadata: Metadata = { title: "Explorar editorias", alternates: { canonical: "/explorar/" } };

const VISIVEIS = 6;

export default async function Explorar() {
  const [cats, config, recentes] = await Promise.all([categorias(), configuracoes(), banco.listarPublicados({ limite: 8, deslocamento: 6 })]);
  const visiveis = await categoriasVisiveis();
  const tile = (c: (typeof visiveis)[number]) => (
    <Link key={c.id} href={`/${config.baseCategoria}/${c.slug}/`} className="cat-tile">
      <Capa src={null} categoria={c} />
      <div className="lbl">
        <b>{c.nome}</b>
        <span>{c.total ? `${c.total} ${c.total === 1 ? "matéria" : "matérias"}` : "Novidade"}</span>
      </div>
    </Link>
  );
  const cursos = config.mostrarCursos ? (config.cursos ?? []).filter((c) => c.nome && c.url).slice(0, 6) : [];
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Editorias" h1 />
        {visiveis.length > VISIVEIS ? (
          <VerMais classe="cat-grid seis" primeiros={visiveis.slice(0, VISIVEIS).map(tile)} resto={visiveis.slice(VISIVEIS).map(tile)} textoMais={`Ver todas as editorias (${visiveis.length})`} />
        ) : (
          <div className="cat-grid seis">{visiveis.map(tile)}</div>
        )}
      </section>
      {cursos.length > 0 && (
        <section>
          <div className="sec-head">
            <h2>
              <span className="dot" />
              Cursos gratuitos
            </h2>
          </div>
          <p className="sec-desc">Cursos online com certificado, da nossa parceira Tecpro.</p>
          <div className="cursos-grid">
            {cursos.map((c) => (
              <a key={c.url} href={linkComOrigem(c.url, "explorar")} className="curso" target="_blank" rel="sponsored noopener" data-evento="tecpro" data-alvo={c.nome}>
                <Capa src={imagemDoCurso(c)} tamanhos="(max-width: 700px) 46vw, 300px" />
                <div className="curso-txt">
                  <b>{c.nome}</b>
                  <span>
                    <span className="gratis">Grátis com certificado</span>
                    {c.horas ? ` · ${c.horas}` : ""}
                  </span>
                </div>
              </a>
            ))}
          </div>
          {config.cursosLinkTodos && (
            <a href={linkComOrigem(config.cursosLinkTodos, "explorar-ver-mais")} className="ver-mais" target="_blank" rel="sponsored noopener" data-evento="tecpro" data-alvo="Ver mais cursos">
              Ver mais cursos na Tecpro ↗
            </a>
          )}
          <p className="cursos-rodape">Parceria: os cursos abrem no site da Tecpro Multi Ensino.</p>
        </section>
      )}
      {recentes.posts.length > 0 && (
        <section>
          <CabecalhoSecao titulo="Para ler com calma" />
          <ListaPosts posts={recentes.posts} cats={new Map(cats.map((c) => [c.id, c]))} anuncio={<Anuncio posicao="feed" />} />
        </section>
      )}
    </div>
  );
}
