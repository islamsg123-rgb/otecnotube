import type { Metadata } from "next";
import Link from "next/link";
import { banco, destaquesFixados, emAlta } from "@/lib/dados";
import { ListaOrdenavel, type ItemOrdem } from "@/components/admin/ListaOrdenavel";
import { dataHora } from "@/lib/formatar";
import type { PostResumo } from "@/lib/tipos";
import { salvarPaginaInicial } from "../acoes";

export const metadata: Metadata = { title: "Página inicial" };

const item = (p: PostResumo): ItemOrdem => ({ id: p.id, titulo: p.titulo, sub: `${dataHora(p.publicadoEm)} · ${p.visualizacoes.toLocaleString("pt-BR")} leituras` });

export default async function PaginaInicial({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const [sp, destaques, alta, recentes] = await Promise.all([
    searchParams,
    destaquesFixados(30),
    emAlta(1, 30),
    banco.listarAdmin({ status: "publicado", limite: 200 }),
  ]);
  const candidatas = recentes.posts.filter((p) => p.tipo === "post").map(item);
  return (
    <>
      <div className="adm-topo">
        <h1>Página inicial</h1>
        <Link href="/" target="_blank" className="adm-btn sec">
          Ver o site ↗
        </Link>
      </div>
      {sp.salvo && <p className="adm-ok">Salvo! Já está valendo no site.</p>}
      <form action={salvarPaginaInicial} className="adm-form">
        <fieldset>
          <legend>Slide do topo (carrossel)</legend>
          <p className="adm-dica">
            O slide mostra 5 matérias e se atualiza sozinho com as últimas publicadas. Se quiser segurar alguma matéria lá, fixe aqui: as
            fixadas entram primeiro, nesta ordem, e as últimas publicadas completam o resto. Com 5 fixadas, o slide deixa de mudar sozinho.
          </p>
          <ListaOrdenavel nome="destaques" comRemover itens={destaques.map(item)} adicionaveis={candidatas} textoVazio="Nenhuma fixada: o slide mostra as 5 últimas matérias publicadas." />
        </fieldset>
        <fieldset>
          <legend>Em alta (fixadas no topo do ranking)</legend>
          <p className="adm-dica">
            Estas aparecem primeiro em &quot;Em alta&quot;, nesta ordem. Depois delas vêm as mais lidas de hoje e, completando a lista, as mais lidas dos últimos dias. O site calcula sozinho.
          </p>
          <ListaOrdenavel nome="emAlta" comRemover itens={alta.filter((p) => p.emAlta).map(item)} adicionaveis={candidatas} textoVazio="Nenhuma escolhida: o ranking fica 100% automático." />
        </fieldset>
        <div>
          <button className="adm-btn">Salvar</button>
        </div>
      </form>
    </>
  );
}
