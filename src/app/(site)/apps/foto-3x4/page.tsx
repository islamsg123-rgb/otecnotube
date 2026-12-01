import type { Metadata } from "next";
import Link from "next/link";
import { Anuncio } from "@/components/Anuncio";
import { SITE, urlAbsoluta } from "@/lib/site";
import { FotoDocumento } from "./FotoDocumento";
import "../curriculo/curriculo.css";
import "./foto.css";

const TITULO = "Foto 3x4 pelo celular, grátis e com fundo branco";
const DESCRICAO = "Tire a foto 3x4 no celular: o app recorta no tamanho certo, centraliza o rosto e troca o fundo por branco. Baixe a folha pronta para imprimir na farmácia. Grátis e sem cadastro.";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: "/apps/foto-3x4/" },
  openGraph: { title: TITULO, description: DESCRICAO, url: "/apps/foto-3x4/" },
};

const PERGUNTAS = [
  { p: "É grátis?", r: "Sim. Você faz a foto, troca o fundo e baixa quantas vezes quiser, sem pagar e sem criar conta." },
  {
    p: "Minha foto é enviada para algum lugar?",
    r: "Não. O recorte e a troca de fundo acontecem dentro do seu próprio celular ou computador. A foto fica guardada só no aparelho, para você poder voltar e ajustar, e é apagada quando você toca em \"Fazer outra foto\".",
  },
  {
    p: "Qual o tamanho da foto 3x4 em pixels?",
    r: "Para imprimir com boa qualidade, 354 x 472 pixels (3 x 4 cm em 300 dpi). É nesse tamanho que o app entrega a foto.",
  },
  {
    p: "Como imprimir a foto 3x4 barato?",
    r: "Baixe a folha 10x15 com várias fotos e peça na farmácia ou gráfica uma impressão de foto 10x15, sem cortar e sem ajustar ao papel. Você paga uma foto só e leva várias. Depois é só recortar nas linhas.",
  },
  {
    p: "Serve para RG e CNH?",
    r: "Serve onde o órgão aceita foto trazida pela pessoa. Em muitos postos do RG e do Detran a foto é tirada na hora, no atendimento. Confira o que pede o seu estado antes de ir.",
  },
  {
    p: "E a foto do passaporte?",
    r: "No Brasil a Polícia Federal tira a foto do passaporte no próprio atendimento, então não precisa levar. Para o visto americano, use a opção \"Visto americano\" (5x5 cm), que também serve para o formulário online.",
  },
];

export default function PaginaFoto() {
  const url = urlAbsoluta("/apps/foto-3x4/");
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: TITULO,
        url,
        applicationCategory: "PhotographyApplication",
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
          <Link href="/apps/">Apps</Link> <span>›</span> <span>Foto 3x4</span>
        </nav>
        <header className="cvg-cabeca">
          <h1>Foto 3x4 pelo celular</h1>
          <p>Tire uma selfie ou escolha uma foto. O app recorta no tamanho certo, centraliza o rosto e deixa o fundo branco. Depois é só baixar a folha e imprimir. Grátis e sem cadastro.</p>
        </header>
        <Anuncio posicao="topo_lista" />

        <section className="prose cvg-texto">
          <h2>Como tirar uma boa foto 3x4 no celular</h2>
          <ul>
            <li>Fique de frente para uma janela, com a luz batendo no rosto. Evite luz de cima, que faz sombra nos olhos.</li>
            <li>Peça para alguém tirar com a câmera de trás, que tem mais qualidade, a mais ou menos 1,5 metro.</li>
            <li>Olhe reto para a câmera, com o rosto sério ou sorriso leve, e os ombros retos.</li>
            <li>Tire óculos escuros, boné e chapéu. Se usar óculos de grau, cuidado com o reflexo da luz.</li>
            <li>Use roupa de cor diferente do fundo. Com fundo branco, evite camisa branca.</li>
          </ul>
          <h2>Tamanhos de foto mais pedidos</h2>
          <ul>
            <li><b>3x4 cm</b>: RG, CNH, carteirinha de escola, crachá, matrícula e concursos.</li>
            <li><b>5x7 cm</b>: alguns documentos e fichas de cadastro.</li>
            <li><b>5x5 cm (2x2 polegadas)</b>: visto americano.</li>
          </ul>
        </section>
        <Anuncio posicao="topo_lista" />
        <section className="prose cvg-texto">
          <h2>Como imprimir a folha de fotos</h2>
          <p>
            Baixe a folha 10x15 e mande pelo WhatsApp ou leve no pendrive até uma farmácia, papelaria ou gráfica. Peça uma impressão de foto 10x15 em papel fotográfico, sem
            cortar e sem ajustar ao papel, para as fotos saírem no tamanho exato. Em casa, imprima a folha A4 em 100% (tamanho real) e recorte nas linhas.
          </p>
        </section>

        <h2 className="cvg-chamada" id="app">Faça sua foto agora</h2>
        <Anuncio posicao="topo_lista" horizontal />
        <FotoDocumento parte={0} />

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
