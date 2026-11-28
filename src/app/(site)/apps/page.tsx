import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Apps grátis do Tecnotube",
  description: "Ferramentas gratuitas do Tecnotube para resolver coisas do dia a dia direto no navegador, como o gerador de currículo com IA.",
  alternates: { canonical: "/apps/" },
};

const APPS = [
  {
    href: "/apps/curriculo/",
    capa: "/apps/curriculo-capa.jpg",
    nome: "Gerador de currículo com IA",
    texto: "Escreva do seu jeito e a IA deixa profissional. Escolha um dos 4 modelos e baixe o PDF grátis, sem cadastro.",
    selos: ["Com IA", "Grátis", "PDF"],
  },
];

export default function Apps() {
  return (
    <div className="col apps-pagina">
      <header className="apps-hero">
        <span className="apps-hero-selo">✨ Novo</span>
        <h1>Apps do Tecnotube</h1>
        <p>Ferramentas grátis que resolvem coisas do dia a dia, direto no navegador. Sem instalar nada e sem cadastro.</p>
      </header>

      <section aria-label="Aplicativos" className="apps-grade">
        {APPS.map((a, i) => (
          <Link key={a.href} href={a.href} className={`app-cartao ${i === 0 ? "destaque" : ""}`}>
            <span className="app-capa">
              <img src={a.capa} alt="" width={1200} height={630} loading={i === 0 ? "eager" : "lazy"} />
            </span>
            <span className="app-info">
              <span className="app-selos">
                {a.selos.map((s) => (
                  <small key={s}>{s}</small>
                ))}
              </span>
              <b>{a.nome}</b>
              <span className="app-texto">{a.texto}</span>
              <span className="app-botao">Usar agora →</span>
            </span>
          </Link>
        ))}
        <div className="app-embreve">
          <span aria-hidden="true">🧰</span>
          <b>Mais apps chegando</b>
          <small>Estamos preparando novas ferramentas úteis. Volte em breve.</small>
        </div>
      </section>
    </div>
  );
}
