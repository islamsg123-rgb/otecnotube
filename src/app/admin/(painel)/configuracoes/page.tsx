import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { ESTRUTURAS_COMUNS } from "@/lib/permalink";
import { salvarConfiguracoes } from "../acoes";
import { lerLinkInstagram, type VideoInstagram } from "@/lib/instagram";

export const metadata: Metadata = { title: "Configurações" };

const NOMES_POSICAO = {
  topo_lista: "Início, entre os destaques e a lista",
  artigo_1: "Matéria: In-article depois do 2º parágrafo",
  artigo_2: "Matéria: In-article no meio (textos longos)",
  artigo_3: "Matéria: In-article perto do fim (textos médios e longos)",
  multiplex: "Matéria: Multiplex no fim (depois do “Leia também”)",
  feed: "Listas: In-feed a cada 5 matérias",
  lateral: "Lateral (computador) / entre blocos (celular)",
} as const;

export default async function Configuracoes({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const [c, sp] = await Promise.all([configuracoes(), searchParams]);
  const comum = ESTRUTURAS_COMUNS.some((e) => e.valor === c.permalink);
  const reels = (c.instagramVideos ?? []).map(lerLinkInstagram).filter(Boolean) as VideoInstagram[];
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

        <fieldset id="sobre">
          <legend>Página Sobre e marca (ajuda no Google Discover)</legend>
          <p className="adm-dica">
            O Google mostra mais no Discover sites que deixam claro quem escreve e como trabalham. Isso aparece em{" "}
            <a href="/sobre/" target="_blank" className="adm-link">
              /sobre/
            </a>
            . Deixe em branco para usar o texto padrão.
          </p>
          <label>
            Quem somos
            <textarea name="sobreTexto" rows={5} defaultValue={c.sobreTexto ?? ""} placeholder="Texto padrão: site brasileiro de notícias e tutoriais de tecnologia…" />
          </label>
          <label>
            Como trabalhamos (princípios editoriais)
            <textarea name="principiosTexto" rows={5} defaultValue={c.principiosTexto ?? ""} placeholder="Texto padrão: fontes oficiais, títulos honestos, publicidade separada, matérias atualizadas…" />
          </label>
          <label>
            E-mail de contato da redação
            <input name="contatoEmail" type="email" defaultValue={c.contatoEmail ?? ""} placeholder="contato@otecnotube.com" />
          </label>
          <label>
            Perfis oficiais do site (um por linha: YouTube, Facebook, TikTok…). O Instagram dos vídeos já entra sozinho.
            <textarea name="redesSociais" rows={3} defaultValue={(c.redesSociais ?? []).join("\n")} placeholder="https://www.youtube.com/@otecnotube" />
          </label>
        </fieldset>

        <fieldset>
          <legend>Google Analytics</legend>
          <label>
            Tag do Google (GT-… ou G-…)
            <input name="googleTag" defaultValue={c.googleTag} placeholder="G-XXXXXXXXXX" />
          </label>
          <p className="adm-dica">É a mesma tag que o WordPress usava, então as estatísticas do Google Analytics continuam no mesmo lugar. Deixe vazio para desligar.</p>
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
          <label>
            Chave de layout do In-feed (data-ad-layout-key)
            <input name="adsenseFeedLayoutKey" defaultValue={c.adsenseFeedLayoutKey} placeholder="-fb+5w+4e-db+86" />
          </label>
          <p className="adm-dica">
            <b>Anúncios automáticos:</b> o anúncio “âncora” fica na parte de <b>baixo</b> da tela. No celular, as abas do site sobem sozinhas e ficam logo acima dele,
            para um não cobrir o outro.
          </p>
          <label>
            Linhas extras do ads.txt (outras redes de anúncio)
            <textarea name="adsTxtExtra" rows={3} defaultValue={c.adsTxtExtra} />
          </label>
          <p className="adm-dica">
            O ads.txt fica em <a href="/ads.txt" target="_blank">/ads.txt</a> e já inclui a linha do AdSense sozinho.
          </p>
        </fieldset>

        <fieldset id="videos">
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
          <div className="adm-linha">
            <label>
              Usuário do Instagram (aparece na tela cheia)
              <input name="instagramUsuario" defaultValue={c.instagramUsuario ?? ""} placeholder="seuusuario" />
            </label>
            <label>
              Foto do perfil {c.instagramFoto ? "(enviar outra para trocar)" : ""}
              <input type="file" name="instagramFoto" accept="image/jpeg,image/png,image/webp" />
            </label>
          </div>
          {c.instagramFoto && (
            <label className="adm-check">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.instagramFoto} alt="" width={40} height={40} style={{ borderRadius: "50%", objectFit: "cover" }} />
              <input type="checkbox" name="instagramFotoRemover" /> Tirar a foto
            </label>
          )}
          {reels.length > 0 && (
            <details>
              <summary>Legendas dos vídeos ({reels.filter((v) => c.instagramLegendas?.[v.codigo]).length} de {reels.length} preenchidas)</summary>
              <p className="adm-dica">A legenda aparece embaixo do vídeo na tela cheia. Copie do Instagram e cole aqui. Vídeo novo: salve o link primeiro e a caixa dele aparece aqui.</p>
              {reels.map((v, i) => (
                <label key={v.codigo}>
                  {i + 1}. <a href={v.url} target="_blank" rel="noopener">{v.url}</a>
                  <textarea name={`legenda_${v.codigo}`} rows={3} defaultValue={c.instagramLegendas?.[v.codigo] ?? ""} />
                </label>
              ))}
            </details>
          )}
          <label className="adm-check">
            <input type="checkbox" name="mostrarTicker" defaultChecked={c.mostrarTicker} /> Mostrar a faixa laranja “Agora” com as últimas notícias
          </label>
        </fieldset>
        <fieldset id="cursos">
          <legend>Cursos gratuitos no Explorar (parceria Tecpro)</legend>
          <p className="adm-dica">
            Aparecem em{" "}
            <a href="/explorar/" target="_blank" className="adm-link">
              /explorar/
            </a>{" "}
            logo abaixo das editorias. Ao tocar, a pessoa vai para a página do curso no site da Tecpro. Para trocar um curso, abra a página dele na Tecpro, copie o
            endereço e cole aqui. Linha sem nome ou sem link não aparece.
          </p>
          <label className="adm-check">
            <input type="checkbox" name="mostrarCursos" defaultChecked={c.mostrarCursos} /> Mostrar a seção “Cursos gratuitos”
          </label>
          {Array.from({ length: 6 }, (_, i) => c.cursos?.[i] ?? { nome: "", url: "", imagem: "", horas: "" }).map((curso, i) => (
            <div key={i} className="adm-curso">
              <b>Curso {i + 1}</b>
              <div className="adm-linha">
                <label>
                  Nome
                  <input name={`curso_nome_${i}`} defaultValue={curso.nome} placeholder="Excel Básico e Avançado" />
                </label>
                <label>
                  Carga horária
                  <input name={`curso_horas_${i}`} defaultValue={curso.horas} placeholder="26h" />
                </label>
              </div>
              <label>
                Link do curso na Tecpro
                <input name={`curso_url_${i}`} type="url" defaultValue={curso.url} placeholder="https://www.tecpromultiensino.com.br/cursos/..." />
              </label>
              <div className="adm-linha">
                <label>
                  Imagem (link)
                  <input name={`curso_img_${i}`} defaultValue={curso.imagem} placeholder="https://curso.eadaulas.com/..." />
                </label>
                <label>
                  ou enviar uma foto
                  <input type="file" name={`curso_foto_${i}`} accept="image/jpeg,image/png,image/webp" />
                </label>
              </div>
            </div>
          ))}
          <label>
            Link do botão “Ver mais cursos”
            <input name="cursosLinkTodos" type="url" defaultValue={c.cursosLinkTodos} placeholder="https://www.tecpromultiensino.com.br/cursos" />
          </label>
          <p className="adm-dica">Dica: para pegar o link da imagem, na página de cursos da Tecpro toque e segure a foto do curso › Copiar endereço da imagem.</p>
        </fieldset>
        <button className="adm-btn">Salvar configurações</button>
      </form>
    </>
  );
}
