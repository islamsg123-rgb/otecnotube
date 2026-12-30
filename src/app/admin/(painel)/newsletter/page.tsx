import type { Metadata } from "next";
import { banco } from "@/lib/dados";
import { dataHora } from "@/lib/formatar";

export const metadata: Metadata = { title: "Newsletter" };

export default async function Newsletter() {
  const lista = await banco.listarNewsletter();
  const csv = "data:text/csv;charset=utf-8," + encodeURIComponent("email,data\n" + lista.map((l) => `${l.email},${l.criadoEm}`).join("\n"));
  return (
    <>
      <div className="adm-topo">
        <h1>Newsletter</h1>
        {lista.length > 0 && (
          <a href={csv} download="newsletter-tecnotube.csv" className="adm-btn sec">
            Baixar lista (CSV)
          </a>
        )}
      </div>
      <p className="adm-dica">{lista.length} pessoas inscritas. O site não envia e-mails, por isso a caixa de inscrição saiu das páginas. A planilha pode ser importada no serviço de e-mail que você usar (Brevo, Mailchimp…).</p>
      <div className="adm-tabela">
        <table>
          <thead>
            <tr>
              <th>E-mail</th>
              <th>Inscrição</th>
            </tr>
          </thead>
          <tbody>
            {lista.slice(0, 500).map((l) => (
              <tr key={l.email}>
                <td>{l.email}</td>
                <td>{dataHora(l.criadoEm)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
