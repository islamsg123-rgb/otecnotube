import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoSecao } from "@/components/CartoesPost";

export const metadata: Metadata = {
  title: "Apps",
  description: "Aplicativos úteis do Tecno Tube para resolver coisas do dia a dia.",
  alternates: { canonical: "/apps/" },
};

const APPS = [
  {
    href: "/apps/curriculo/",
    icone: "📄",
    nome: "Gerador de currículo com IA",
    texto: "Escreva do seu jeito, a IA deixa profissional e você baixa o PDF grátis. Sem cadastro.",
  },
];

export default function Apps() {
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Apps" h1 />
        <p className="sec-desc">Ferramentas úteis e gratuitas para resolver coisas do dia a dia, direto no navegador.</p>
        <div className="apps-grade">
          {APPS.map((a) => (
            <Link key={a.href} href={a.href} className="panel app-cartao">
              <span className="app-icone" aria-hidden="true">
                {a.icone}
              </span>
              <span>
                <b>{a.nome}</b>
                <small>{a.texto}</small>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
