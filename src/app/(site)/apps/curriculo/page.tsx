import type { Metadata } from "next";
import Link from "next/link";
import { Anuncio } from "@/components/Anuncio";
import { SITE, urlAbsoluta } from "@/lib/site";
import { GeradorCurriculo } from "./GeradorCurriculo";
import "./curriculo.css";

const TITULO = "Gerador de currículo grátis com IA";
const DESCRICAO = "Monte seu currículo em minutos: escreva do seu jeito, a IA deixa profissional e você baixa o PDF grátis, sem cadastro. Modelos prontos para primeiro emprego e qualquer vaga.";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: "/apps/curriculo/" },
  openGraph: { title: TITULO, description: DESCRICAO, url: "/apps/curriculo/", images: [{ url: "/apps/curriculo-capa.jpg", width: 1800, height: 945, alt: TITULO }] },
  twitter: { card: "summary_large_image", images: ["/apps/curriculo-capa.jpg"] },
};

const PERGUNTAS = [
  {
    p: "É grátis mesmo?",
    r: "Sim. Você monta, usa a IA e baixa o PDF sem pagar nada e sem criar conta.",
  },
  {
    p: "Meus dados ficam guardados no site?",
    r: "Não. Tudo fica salvo só no seu aparelho, para você continuar depois. Na hora de melhorar com IA, o texto é enviado só para gerar a sugestão e não é guardado. Você pode apagar tudo no último passo.",
  },
  {
    p: "Nunca trabalhei. Dá para fazer?",
    r: "Dá. Marque \"Ainda não tive emprego\" e capriche nos estudos, cursos e habilidades. A IA monta um resumo focado no primeiro emprego ou jovem aprendiz.",
  },
  {
    p: "A IA inventa coisas no meu currículo?",
    r: "Não deve. Ela só reescreve o que você contou, em linguagem profissional. Confira sempre o texto antes de baixar: você pode editar tudo.",
  },
  {
    p: "Como baixo o PDF no celular?",
    r: "No último passo toque em \"Baixar PDF grátis\". Abre a tela de impressão: escolha \"Salvar como PDF\" e depois mande pelo WhatsApp ou e-mail.",
  },
];

export default function PaginaCurriculo() {
  const url = urlAbsoluta("/apps/curriculo/");
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: TITULO,
        url,
        image: urlAbsoluta("/apps/curriculo-capa.jpg"),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Qualquer navegador",
        inLanguage: "pt-BR",
        offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
        publisher: { "@type": "Organization", name: SITE.nome, url: SITE.url },
      },
      {
        "@type": "FAQPage",
        mainEntity: PERGUNTAS.map((q) => ({ "@type": "Question", name: q.p, acceptedAnswer: { "@type": "Answer", text: q.r } })),
      },
    ],
  };

  return (
    <div className="layout two">
      <div className="col cv-pagina">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
        <nav className="cvg-trilha" aria-label="Trilha">
          <Link href="/apps/">Apps</Link> <span>›</span> <span>Currículo</span>
        </nav>
        <header className="cvg-cabeca">
          <h1>{TITULO}</h1>
          <p>Escreva do seu jeito, como se estivesse contando para alguém. A inteligência artificial deixa o texto profissional, você escolhe o modelo e baixa o PDF. Sem cadastro.</p>
        </header>
        <Anuncio posicao="topo_lista" />

        <section className="prose cvg-texto">
          <h2>Como fazer um bom currículo</h2>
          <p>
            Recrutador olha um currículo por poucos segundos. Por isso ele precisa ser curto (de preferência 1 página), com o nome e o contato bem visíveis, um resumo de 3 ou 4 linhas
            dizendo o que você busca e as experiências mais recentes primeiro.
          </p>
          <ul>
            <li>Use um e-mail simples, com o seu nome.</li>
            <li>Descreva o que você fazia com verbos: atendia, organizava, vendia, controlava.</li>
            <li>Coloque cursos que tenham a ver com a vaga, mesmo os gratuitos e online.</li>
            <li>Adapte o resumo para cada vaga. Aqui dá para colar o anúncio e a IA ajusta para você.</li>
            <li>Revise o português e salve em PDF, que abre igual em qualquer celular ou computador.</li>
          </ul>
          <h2>Currículo para primeiro emprego</h2>
          <p>
            Sem experiência, o que conta são os estudos, os cursos e o que você já fez fora do emprego formal: ajudar em comércio da família, trabalho voluntário, bicos,
            projetos da escola. Coloque isso com verbos de ação e destaque habilidades como pontualidade, atendimento, informática básica e vontade de aprender.
          </p>
        </section>
        <Anuncio posicao="topo_lista" />
        <section className="prose cvg-texto">
          <h2>O que não colocar no currículo</h2>
          <ul>
            <li>Documentos como RG, CPF e número da carteira de trabalho: isso só é pedido na contratação.</li>
            <li>Foto, a não ser que a vaga peça.</li>
            <li>Pretensão salarial, se o anúncio não pedir.</li>
            <li>Experiências muito antigas e sem relação com a vaga.</li>
          </ul>
        </section>

        <h2 className="cvg-chamada" id="app">Monte seu currículo agora</h2>
        <Anuncio posicao="topo_lista" horizontal />
        <GeradorCurriculo />

        <section className="prose cvg-texto">
          <h2>Perguntas frequentes</h2>
          {PERGUNTAS.map((q) => (
            <details key={q.p} className="cvg-faq">
              <summary>{q.p}</summary>
              <p>{q.r}</p>
            </details>
          ))}
        </section>
        <Anuncio posicao="multiplex" />
      </div>
      <aside className="col cvg-lateral">
        <Anuncio posicao="lateral" />
      </aside>
    </div>
  );
}
