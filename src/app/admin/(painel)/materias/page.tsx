import type { Metadata } from "next";
import Link from "next/link";
import { banco, categorias } from "@/lib/dados";
import { dataHora } from "@/lib/formatar";
import { BarraLote } from "@/components/admin/BarraLote";
import { IconeAdm } from "@/components/admin/MenuAdmin";
import type { StatusPost } from "@/lib/tipos";

export const metadata: Metadata = { title: "Matérias" };
const POR_PAGINA = 30;

type Busca = {
  q?: string;
  status?: string;
  cat?: string;
  ordenar?: string;
  pagina?: string;
  feito?: string;
  n?: string;
};

const FEITO: Record<string, string> = {
  lixeira: "foi para a lixeira (dá para restaurar em Situação › Lixeira)",
  restaurar: "restaurada(s)",
  publicar: "publicada(s)",
  rascunho: "virou(aram) rascunho",
  editoria: "mudou(aram) de editoria",
  excluir: "apagada(s) para sempre",
};

export default async function ListaMaterias({
  searchParams,
}: {
  searchParams: Promise<Busca>;
}) {
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const status = (["rascunho", "publicado", "lixeira"] as const).find(
    (s) => s === sp.status,
  ) as StatusPost | undefined;
  const categoriaId = Number(sp.cat) > 0 ? Number(sp.cat) : undefined;
  const ordenar = sp.ordenar === "leituras" ? "leituras" : "data";
  const [{ posts, total }, cats] = await Promise.all([
    banco.listarAdmin({
      busca: sp.q,
      status,
      categoriaId,
      ordenar,
      limite: POR_PAGINA,
      deslocamento: (pagina - 1) * POR_PAGINA,
    }),
    categorias(),
  ]);
  const nomeCat = new Map(cats.map((c) => [c.id, c.nome]));
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA));
  const filtros = {
    ...(sp.q ? { q: sp.q } : {}),
    ...(status ? { status } : {}),
    ...(categoriaId ? { cat: String(categoriaId) } : {}),
    ...(ordenar === "leituras" ? { ordenar } : {}),
  };
  const link = (n: number) =>
    `/admin/materias/?${new URLSearchParams({ ...filtros, pagina: String(n) })}`;
  const voltar = `/admin/materias/?${new URLSearchParams({ ...filtros, ...(pagina > 1 ? { pagina: String(pagina) } : {}) })}`;
  const feito = sp.feito && FEITO[sp.feito];

  return (
    <>
      <div className="adm-topo">
        <h1>Matérias</h1>
        <Link href="/admin/posts/novo/" className="adm-btn">
          + Nova matéria
        </Link>
      </div>
      {feito && (
        <p className="adm-ok">
          {sp.feito === "lixeira" && !sp.n ? "A matéria" : `${sp.n} matéria(s)`}{" "}
          {feito}.
        </p>
      )}
      <form className="adm-filtros">
        <input name="q" defaultValue={sp.q} placeholder="Buscar pelo título" />
        <select name="status" defaultValue={status ?? ""}>
          <option value="">Todas</option>
          <option value="publicado">Publicadas</option>
          <option value="rascunho">Rascunhos</option>
          <option value="lixeira">🗑 Lixeira</option>
        </select>
        <select name="cat" defaultValue={categoriaId ?? ""}>
          <option value="">Todas as editorias</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select name="ordenar" defaultValue={ordenar}>
          <option value="data">Mais recentes</option>
          <option value="leituras">Mais lidas</option>
        </select>
        <button className="adm-btn sec">Filtrar</button>
      </form>
      <p className="adm-dica">
        {total} no total{status === "lixeira" && " na lixeira"}
      </p>
      <BarraLote
        categorias={cats.map((c) => ({ id: c.id, nome: c.nome }))}
        voltar={voltar}
        naLixeira={status === "lixeira"}
      />
      <div className="adm-tabela adm-lista">
        <table>
          <thead>
            <tr>
              <th className="adm-marcar" />
              <th>Título</th>
              <th>Editoria</th>
              <th>Situação</th>
              <th>Data</th>
              <th>Leituras</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id}>
                <td className="adm-marcar">
                  <input
                    type="checkbox"
                    name="ids"
                    value={p.id}
                    form="lote"
                    aria-label={`Marcar "${p.titulo}"`}
                  />
                </td>
                <td>
                  <div className="adm-materia">
                    {p.capaUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.capaUrl}
                        alt=""
                        className="adm-mini"
                        loading="lazy"
                      />
                    ) : (
                      <span className="adm-mini vazia">
                        <IconeAdm nome="materias" />
                      </span>
                    )}
                    <div>
                      <Link href={`/admin/posts/${p.id}/`} className="adm-link">
                        {p.titulo}
                      </Link>
                      <div className="adm-sub">
                        {p.caminho}
                        {p.tipo === "pagina" && " · página fixa"}
                        {p.destaque && " · ★ destaque"}
                        {p.emAlta && " · 🔥 em alta"}
                        {p.fixado && " · 📌 fixada na editoria"}
                      </div>
                    </div>
                  </div>
                </td>
                <td>{p.categoriaId ? nomeCat.get(p.categoriaId) : "—"}</td>
                <td>
                  <span
                    className={`adm-etiqueta ${p.status === "publicado" && p.publicadoEm && new Date(p.publicadoEm) > new Date() ? "agendado" : p.status}`}
                  >
                    {p.status === "lixeira"
                      ? "Na lixeira"
                      : p.status === "publicado"
                        ? p.publicadoEm && new Date(p.publicadoEm) > new Date()
                          ? "Agendada"
                          : "Publicada"
                        : "Rascunho"}
                  </span>
                </td>
                <td className="num">{dataHora(p.publicadoEm)}</td>
                <td className="num">
                  {p.visualizacoes.toLocaleString("pt-BR")}
                </td>
              </tr>
            ))}
            {!posts.length && (
              <tr>
                <td colSpan={6}>Nenhuma matéria encontrada.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {ultima > 1 && (
        <nav className="adm-paginas">
          {pagina > 1 && <Link href={link(pagina - 1)}>← Anterior</Link>}
          <span>
            Página {pagina} de {ultima}
          </span>
          {pagina < ultima && <Link href={link(pagina + 1)}>Próxima →</Link>}
        </nav>
      )}
    </>
  );
}
