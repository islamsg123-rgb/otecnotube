import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { ESTRUTURAS_COMUNS } from "@/lib/permalink";
import { salvarConfiguracoes } from "../acoes";

export const metadata: Metadata = { title: "Configurações" };

const NOMES_POSICAO = {
  topo_lista: "Início, entre os destaques e a lista",
  meio_artigo: "Meio da matéria (depois do 2º parágrafo)",
  fim_artigo: "Fim da matéria (antes do “Leia também”)",
  lateral: "Lateral (computador) / entre blocos (celular)",
} as const;

export default async function Configuracoes({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const [c, sp] = await Promise.all([configuracoes(), searchParams]);
  const comum = ESTRUTURAS_COMUNS.some((e) => e.valor === c.permalink);
  return (
    <>
      <div className="adm-topo">
        <h1>Configurações</h1>
      </div>
      {sp.salvo && <p className="adm-ok">Salvo!</p>}
      <form action={salvarConfiguracoes} className="adm-form">
        <fieldset>
          <legend>Links permanentes (igual ao WordPress)</legend>
          <p className="adm-dica">
            Escolha o MESMO formato que está no WordPress em Configurações › Links permanentes. Vale para as matérias novas; as importadas mantêm o endereço exato que já tinham.
          </p>
          {ESTRUTURAS_COMUNS.map((e) => (
            <label key={e.valor} className="adm-check">
              <input type="radio" name="permalink" value={e.valor} defaultChecked={c.permalink === e.valor} /> {e.nome} <code>{e.exemplo}</code>
            </label>
          ))}
          <label className="adm-check">
            <input type="radio" name="permalink" value="personalizado" defaultChecked={!comum} /> Personalizado:
            <input name="permalinkPersonalizado" defaultValue={comum ? "" : c.permalink} placeholder="/%category%/%year%/%postname%/" />
          </label>
          <div className="adm-linha">
            <label>
              Base das editorias
              <input name="baseCategoria" defaultValue={c.baseCategoria} />
            </label>
            <label>
              Base das tags
              <input name="baseTag" defaultValue={c.baseTag} />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Google AdSense</legend>
          <label>
            Código do editor (ca-pub-…)
            <input name="adsenseCliente" defaultValue={c.adsenseCliente} placeholder="ca-pub-0000000000000000" />
          </label>
          <p className="adm-dica">
            Crie um bloco de anúncio para cada posição no AdSense (Anúncios › Por bloco de anúncios) e cole o número do “data-ad-slot”. Posição vazia = sem anúncio ali.
          </p>
          {(Object.keys(NOMES_POSICAO) as (keyof typeof NOMES_POSICAO)[]).map((p) => (
            <label key={p}>
              {NOMES_POSICAO[p]}
              <input name={`slot_${p}`} defaultValue={c.adsenseSlots[p] ?? ""} placeholder="1234567890" inputMode="numeric" />
            </label>
          ))}
          <p className="adm-dica">
            <b>Anúncios automáticos:</b> se ligar no AdSense, deixe o anúncio “âncora” no <b>topo</b> da tela (ou desligado). Embaixo ele ficaria em cima das abas do celular,
            o que gera cliques sem querer e vai contra a política do Google.
          </p>
          <label>
            Linhas extras do ads.txt (outras redes de anúncio)
            <textarea name="adsTxtExtra" rows={3} defaultValue={c.adsTxtExtra} />
          </label>
          <p className="adm-dica">
            O ads.txt fica em <a href="/ads.txt" target="_blank">/ads.txt</a> e já inclui a linha do AdSense sozinho.
          </p>
        </fieldset>

        <fieldset>
          <legend>Vídeos e topo</legend>
          <label>
            ID do canal do YouTube (começa com UC…)
            <input name="youtubeCanalId" defaultValue={c.youtubeCanalId} placeholder="UCxxxxxxxxxxxxxxxxxxxxxx" />
          </label>
          <label>
            Vídeos do Instagram (cole um link por linha; o de cima aparece primeiro)
            <textarea name="instagramVideos" rows={5} defaultValue={(c.instagramVideos ?? []).join("\n")} placeholder="https://www.instagram.com/reel/..." />
          </label>
          <p className="adm-dica">No Instagram, toque nos três pontinhos do Reel › Copiar link. Para tirar um vídeo, é só apagar a linha.</p>
          <label className="adm-check">
            <input type="checkbox" name="mostrarTicker" defaultChecked={c.mostrarTicker} /> Mostrar a faixa laranja “Agora” com as últimas notícias
          </label>
        </fieldset>
        <button className="adm-btn">Salvar configurações</button>
      </form>
    </>
  );
}
