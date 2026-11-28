import type { Metadata } from "next";
import Link from "next/link";
import { banco, categorias } from "@/lib/dados";
import { dataHora } from "@/lib/formatar";

export const metadata: Metadata = { title: "Matérias" };
const POR_PAGINA = 30;

export default async function ListaMaterias({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; pagina?: string; excluido?: string }> }) {
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const status = sp.status === "rascunho" || sp.status === "publicado" ? sp.status : undefined;
  const [{ posts, total }, cats] = await Promise.all([
    banco.listarAdmin({ busca: sp.q, status, limite: POR_PAGINA, deslocamento: (pagina - 1) * POR_PAGINA }),
    categorias(),
  ]);
  const nomeCat = new Map(cats.map((c) => [c.id, c.nome]));
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (n: number) => `/admin/?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(status ? { status } : {}), pagina: String(n) })}`;

  return (
    <>
      <div className="adm-topo">
        <h1>Matérias</h1>
        <Link href="/admin/posts/novo/" className="adm-btn">
          + Nova matéria
        </Link>
      </div>
      {sp.excluido && <p className="adm-ok">Matéria excluída.</p>}
      <form className="adm-filtros">
        <input name="q" defaultValue={sp.q} placeholder="Buscar pelo título" />
        <select name="status" defaultValue={status ?? ""}>
          <option value="">Todas</option>
          <option value="publicado">Publicadas</option>
          <option value="rascunho">Rascunhos</option>
        </select>
        <button className="adm-btn sec">Filtrar</button>
      </form>
      <p className="adm-dica">{total} no total</p>
      <div className="adm-tabela">
        <table>
          <thead>
            <tr>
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
                <td>
                  <Link href={`/admin/posts/${p.id}/`} className="adm-link">
                    {p.titulo}
                  </Link>
                  <div className="adm-sub">
                    {p.caminho}
                    {p.tipo === "pagina" && " · página fixa"}
                    {p.destaque && " · ★ destaque"}
                    {p.emAlta && " · 🔥 em alta"}
                  </div>
                </td>
                <td>{p.categoriaId ? nomeCat.get(p.categoriaId) : "—"}</td>
                <td>
                  <span className={`adm-etiqueta ${p.status}`}>
                    {p.status === "publicado" ? (p.publicadoEm && new Date(p.publicadoEm) > new Date() ? "Agendada" : "Publicada") : "Rascunho"}
                  </span>
                </td>
                <td>{dataHora(p.publicadoEm)}</td>
                <td>{p.visualizacoes.toLocaleString("pt-BR")}</td>
              </tr>
            ))}
            {!posts.length && (
              <tr>
                <td colSpan={5}>Nenhuma matéria encontrada.</td>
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
