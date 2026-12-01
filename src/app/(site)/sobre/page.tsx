import type { Metadata } from "next";
import Link from "next/link";
import { banco, configuracoes } from "@/lib/dados";
import { iniciais, redatores } from "@/lib/redatores";
import { ID_ORG, NOME_CURTO, REDACAO, SITE, urlAbsoluta } from "@/lib/site";
import { organizacao } from "@/lib/dados-estruturados";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: `Sobre o ${NOME_CURTO}`,
  description: `Quem faz o ${NOME_CURTO}, como escolhemos e checamos as notícias e como falar com a redação.`,
  alternates: { canonical: "/sobre/" },
};

const QUEM_SOMOS = `O ${NOME_CURTO} é um site brasileiro de notícias e tutoriais de tecnologia. Falamos de celulares, aplicativos, inteligência artificial, segurança digital, ferramentas do dia a dia e serviços digitais do governo, sempre com explicações simples e passo a passo.

Nosso objetivo é ajudar quem não é especialista a entender e usar a tecnologia a seu favor: escolher um aplicativo, se proteger de golpes, resolver um problema no celular ou aproveitar uma novidade assim que ela chega.`;

const PRINCIPIOS = `Escrevemos a partir de fontes oficiais: sites e comunicados das empresas, órgãos do governo e documentação dos próprios aplicativos. Quando testamos algo, contamos o que vimos na prática.

Títulos e imagens mostram o que a matéria realmente entrega. Não publicamos boatos como se fossem fatos.

Publicidade é sempre separada do conteúdo e aparece com o aviso "Publicidade". Quando uma matéria for patrocinada ou tiver link de parceiro, isso fica escrito nela.

Matérias de serviço (passo a passo, golpes, benefícios) são revisadas e atualizadas quando algo muda. A data de atualização aparece no topo da matéria.`;

const paragrafos = (t: string) =>
  t
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

export default async function Sobre() {
  const [config, equipe, privacidade] = await Promise.all([configuracoes(), redatores(), banco.postPorCaminho("/privacy-policy-2/")]);
  const url = urlAbsoluta("/sobre/");
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "AboutPage", "@id": url, url, name: `Sobre o ${NOME_CURTO}`, inLanguage: "pt-BR", about: { "@id": ID_ORG }, mainEntity: { "@id": ID_ORG } },
      { ...organizacao(config), employee: equipe.map((r) => ({ "@type": "Person", name: r.nome, url: urlAbsoluta(`/autor/${r.slug}/`) })) },
    ],
  };
  return (
    <article className="article pagina-sobre">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
      <h1>Sobre o {NOME_CURTO}</h1>
      <div className="prose">
        {paragrafos(config.sobreTexto || QUEM_SOMOS).map((p, i) => (
          <p key={i}>{p}</p>
        ))}

        <h2>Quem escreve</h2>
        {equipe.length > 0 ? (
          <ul className="equipe">
            {equipe.map((r) => (
              <li key={r.slug}>
                <Link href={`/autor/${r.slug}/`} className="equipe-item">
                  <span className="avatar">{r.foto ? <img src={r.foto} alt="" width={48} height={48} /> : iniciais(r.nome)}</span>
                  <span>
                    <b>{r.nome}</b>
                    <small>{r.bio || `${r.total} ${r.total === 1 ? "matéria" : "matérias"}`}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <p>Matérias sem nome de redator são assinadas pela {REDACAO}, a equipe do site.</p>

        <h2 id="principios">Como trabalhamos</h2>
        {paragrafos(config.principiosTexto || PRINCIPIOS).map((p, i) => (
          <p key={i}>{p}</p>
        ))}

        <h2 id="correcoes">Correções</h2>
        <p>
          Errou, a gente corrige. Se você achou uma informação errada ou desatualizada, avise
          {config.contatoEmail ? (
            <>
              {" "}
              pelo e-mail <a href={`mailto:${config.contatoEmail}`}>{config.contatoEmail}</a>
            </>
          ) : (
            " pelos nossos perfis oficiais"
          )}
          . Corrigimos a matéria e atualizamos a data no topo.
        </p>

        {Boolean(config.contatoEmail || config.instagramUsuario || config.redesSociais?.length) && <h2>Contato</h2>}
        {config.contatoEmail ? (
          <p>
            Fale com a redação pelo e-mail <a href={`mailto:${config.contatoEmail}`}>{config.contatoEmail}</a>.
          </p>
        ) : null}
        {Boolean(config.instagramUsuario || config.redesSociais?.length) && (
          <p>
            Siga o {NOME_CURTO}:{" "}
            {[...(config.instagramUsuario ? [`https://www.instagram.com/${config.instagramUsuario}/`] : []), ...(config.redesSociais ?? [])].map((u, i) => (
              <span key={u}>
                {i > 0 && " · "}
                <a href={u} target="_blank" rel="noopener me">
                  {u.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
                </a>
              </span>
            ))}
          </p>
        )}
        {privacidade && (
          <p>
            Veja também a nossa <Link href={privacidade.caminho}>Política de Privacidade</Link>.
          </p>
        )}
      </div>
    </article>
  );
}
