import type { Metadata } from "next";
import Link from "next/link";

// Tocar num app abre a matéria sobre ele (src/lib/materias-apps.ts); o botão para usar o app fica no fim da matéria.

export const metadata: Metadata = {
  title: "Apps grátis do Tecnotube",
  description: "Ferramentas gratuitas do Tecnotube para resolver coisas do dia a dia direto no navegador, como o gerador de currículo com IA.",
  alternates: { canonical: "/apps/" },
};

const APPS = [
  {
    href: "/guia/curriculo/",
    icone: "curriculo",
    nome: "Gerador de currículo com IA",
    texto: "Escreva do seu jeito e a IA deixa profissional. Escolha um dos 4 modelos e baixe o PDF grátis, sem cadastro.",
    selos: ["Com IA", "Grátis", "PDF"],
  },
  {
    href: "/guia/foto-3x4/",
    icone: "foto",
    nome: "Foto 3x4 pelo celular",
    texto: "Tire uma selfie e o app recorta no tamanho certo, centraliza o rosto e deixa o fundo branco. Baixe a folha pronta para imprimir.",
    selos: ["Fundo branco", "Grátis", "Para imprimir"],
  },
];

/** Desenho simples de cada app (sem foto), no lugar de capa. */
function Icone({ tipo }: { tipo: string }) {
  if (tipo === "curriculo")
    return (
      <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
        <rect x="9" y="5" width="30" height="38" rx="4" fill="#fff" />
        <circle cx="18" cy="15" r="4" fill="currentColor" />
        <rect x="25" y="12" width="9" height="2.6" rx="1.3" fill="currentColor" />
        <rect x="25" y="16.5" width="6" height="2.2" rx="1.1" fill="currentColor" opacity=".5" />
        <rect x="14" y="24" width="20" height="2.4" rx="1.2" fill="currentColor" opacity=".55" />
        <rect x="14" y="29" width="20" height="2.4" rx="1.2" fill="currentColor" opacity=".55" />
        <rect x="14" y="34" width="13" height="2.4" rx="1.2" fill="currentColor" opacity=".55" />
      </svg>
    );
  if (tipo === "foto")
    return (
      <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
        <rect x="11" y="5" width="26" height="36" rx="3" fill="#fff" />
        <circle cx="24" cy="18" r="6" fill="currentColor" />
        <path d="M13.5 38.5c1.2-7 5.4-10.5 10.5-10.5s9.3 3.5 10.5 10.5z" fill="currentColor" />
      </svg>
    );
  return null;
}

export default function Apps() {
  return (
    <div className="col apps-pagina">
      <header className="apps-titulo">
        <h1>Apps</h1>
        <p>Ferramentas grátis para o dia a dia, direto no navegador. Sem instalar e sem cadastro.</p>
      </header>

      <section aria-label="Aplicativos" className="apps-grade">
        {APPS.map((a) => (
          <Link key={a.href} href={a.href} className="app-cartao">
            <span className="app-icone">
              <Icone tipo={a.icone} />
            </span>
            <span className="app-info">
              <b>{a.nome}</b>
              <span className="app-texto">{a.texto}</span>
              <span className="app-selos">
                {a.selos.map((s) => (
                  <small key={s}>{s}</small>
                ))}
              </span>
            </span>
            <span className="app-botao">Abrir →</span>
          </Link>
        ))}
        <div className="app-embreve">
          <b>Mais apps chegando</b>
          <small>Estamos preparando novas ferramentas úteis.</small>
        </div>
      </section>
    </div>
  );
}
