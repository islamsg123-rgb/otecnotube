import type { Metadata } from "next";
import { banco, configuracoes } from "@/lib/dados";
import { SITE, urlAutor } from "@/lib/site";
import { chaveRedator } from "@/lib/tipos";
import { salvarRedator } from "../acoes";

export const metadata: Metadata = { title: "Redatores" };

const iniciais = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export default async function Redatores({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const [sp, lista, config] = await Promise.all([searchParams, banco.listarRedatores(), configuracoes()]);
  const padrao = `Redação ${SITE.nome}`;
  const redatores = [...lista, ...(lista.some((r) => chaveRedator(r.nome) === chaveRedator(padrao)) ? [] : [{ nome: padrao, total: 0, ehPadrao: true }])];
  return (
    <>
      <div className="adm-topo">
        <h1>Redatores</h1>
      </div>
      {sp.salvo && <p className="adm-ok">Salvo! Já está aparecendo nas matérias.</p>}
      <p className="adm-dica">
        A foto aparece ao lado do nome, no topo de cada matéria. Mudar o nome aqui muda em <b>todas</b> as matérias daquele redator. Para colocar outro redator em uma matéria só, use
        o campo &quot;Autor&quot; no editor da matéria. As matérias da Redação levam à página <a href="/sobre/" target="_blank" className="adm-link">Sobre</a>.
      </p>
      {redatores.map((r) => {
        const foto = config.fotosRedatores?.[chaveRedator(r.nome)];
        const ehPadrao = "ehPadrao" in r;
        return (
          <form key={r.nome} action={salvarRedator} className="adm-cartao adm-redator">
            <input type="hidden" name="nome" value={r.nome} />
            {ehPadrao && <input type="hidden" name="padrao" value="1" />}
            <span className="avatar grande">{foto ? <img src={foto} alt="" /> : iniciais(r.nome)}</span>
            <div className="adm-linha">
              <label>
                Nome {ehPadrao ? "(usado quando a matéria não tem autor)" : `(${r.total} matérias)`}
                <input name="novoNome" defaultValue={r.nome} readOnly={ehPadrao} />
              </label>
              <label>
                {foto ? "Trocar a foto" : "Foto"}
                <input type="file" name="foto" accept="image/jpeg,image/png,image/webp" />
              </label>
              {!ehPadrao && (
                <label>
                  Apresentação (aparece na página do redator e ajuda o Google a confiar no site)
                  <textarea name="bio" rows={3} maxLength={600} defaultValue={config.biosRedatores?.[chaveRedator(r.nome)] ?? ""} placeholder="Ex.: Jornalista de tecnologia há 5 anos, testa celulares e apps e escreve sobre segurança digital." />
                  <small>
                    Página: <a href={urlAutor(r.nome)} target="_blank" className="adm-link">{urlAutor(r.nome)}</a>
                  </small>
                </label>
              )}
              {foto && (
                <label className="adm-check">
                  <input type="checkbox" name="removerFoto" /> Tirar a foto
                </label>
              )}
              <button className="adm-btn sec">Salvar</button>
            </div>
          </form>
        );
      })}
    </>
  );
}
