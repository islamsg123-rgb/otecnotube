import type { Metadata } from "next";
import { Inicio } from "@/components/Inicio";
import { ID_ORG, SITE } from "@/lib/site";
import { configuracoes } from "@/lib/dados";
import { organizacao } from "@/lib/dados-estruturados";

export const revalidate = 600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function PaginaInicial() {
  const config = await configuracoes();
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      organizacao(config),
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#site`,
        name: SITE.nome,
        inLanguage: "pt-BR",
        url: SITE.url + "/",
        publisher: { "@id": ID_ORG },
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
