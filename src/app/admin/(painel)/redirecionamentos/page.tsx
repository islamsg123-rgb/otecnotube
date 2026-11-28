import type { Metadata } from "next";
import { banco } from "@/lib/dados";
import { dataHora } from "@/lib/formatar";
import { excluirRedirecionamento, salvarRedirecionamento } from "../acoes";

export const metadata: Metadata = { title: "Redirecionamentos" };

export default async function Redirecionamentos({ searchParams }: { searchParams: Promise<{ salvo?: string; origem?: string }> }) {
  const [lista, sp] = await Promise.all([banco.listarRedirecionamentos(), searchParams]);
  return (
    <>
      <div className="adm-topo">
        <h1>Redirecionamentos (301)</h1>
      </div>
      <p className="adm-dica">
        Quando um endereço antigo deve levar para outro (matéria que mudou de endereço, página apagada…). O Google transfere a posição para o endereço novo.
        Quando você muda o endereço de uma matéria publicada, o redirecionamento é criado sozinho.
      </p>
      {sp.salvo && <p className="adm-ok">Salvo!</p>}
      <div className="adm-cartao">
        <form action={salvarRedirecionamento} className="adm-linha">
          <label>
            De (endereço antigo)
            <input name="origem" required placeholder="/materia-antiga/" defaultValue={sp.origem?.startsWith("/") ? sp.origem.slice(0, 300) : undefined} />
          </label>
          <label>
            Para (endereço novo)
            <input name="destino" required placeholder="/materia-nova/ ou https://…" />
          </label>
          <button className="adm-btn">Adicionar</button>
        </form>
      </div>
      <div className="adm-tabela">
        <table>
          <thead>
            <tr>
              <th>De</th>
              <th>Para</th>
              <th>Criado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((r) => (
              <tr key={r.origem}>
                <td>{r.origem}</td>
                <td>{r.destino}</td>
                <td>{dataHora(r.criadoEm)}</td>
                <td>
                  <form action={excluirRedirecionamento}>
                    <input type="hidden" name="origem" value={r.origem} />
                    <button className="adm-link">Remover</button>
                  </form>
                </td>
              </tr>
            ))}
            {!lista.length && (
              <tr>
                <td colSpan={4}>Nenhum redirecionamento ainda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
