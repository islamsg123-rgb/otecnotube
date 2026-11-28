import type { Configuracoes } from "./tipos";
import { ID_ORG, SITE, urlAbsoluta } from "./site";

/** Perfis oficiais: os colados no painel e o Instagram dos vídeos. */
export function perfisOficiais(c: Configuracoes) {
  const lista = [...(c.redesSociais ?? [])];
  if (c.instagramUsuario) lista.push(`https://www.instagram.com/${c.instagramUsuario}/`);
  return [...new Set(lista.filter((u) => /^https:\/\//.test(u)))];
}

/** A organização (editor) do site, usada em todas as páginas. O Google junta tudo pelo "@id". */
export function organizacao(c: Configuracoes) {
  const perfis = perfisOficiais(c);
  return {
    "@type": "NewsMediaOrganization",
    "@id": ID_ORG,
    name: SITE.nome,
    url: SITE.url + "/",
    logo: { "@type": "ImageObject", url: urlAbsoluta(SITE.iconePng), width: 512, height: 512 },
    description: SITE.descricao,
    ...(perfis.length ? { sameAs: perfis } : {}),
    publishingPrinciples: urlAbsoluta("/sobre/#principios"),
    correctionsPolicy: urlAbsoluta("/sobre/#correcoes"),
    ...(c.contatoEmail ? { email: c.contatoEmail, contactPoint: { "@type": "ContactPoint", contactType: "Redação", email: c.contatoEmail } } : {}),
  };
}
