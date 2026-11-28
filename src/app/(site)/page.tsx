import type { Metadata } from "next";
import { Inicio } from "@/components/Inicio";
import { SITE, urlAbsoluta } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function PaginaInicial() {
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "NewsMediaOrganization", "@id": `${SITE.url}/#org`, name: SITE.nome, url: SITE.url + "/", logo: urlAbsoluta(SITE.logo) },
      {
        "@type": "WebSite",
        name: SITE.nome,
        url: SITE.url + "/",
        publisher: { "@id": `${SITE.url}/#org` },
        potentialAction: { "@type": "SearchAction", target: `${SITE.url}/busca/?q={q}`, "query-input": "required name=q" },
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados) }} />
      <Inicio />
    </>
  );
}
