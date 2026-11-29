"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Ícones do painel (traço, 24x24). */
const IC: Record<string, string> = {
  geral: '<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/>',
  ganhos: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.6-3-1.6-1.7 0-3 .9-3 2.1 0 2.9 6 1.5 6 4.3 0 1.3-1.3 2.2-3 2.2-1.5 0-2.7-.7-3.1-1.8M12 6v2M12 16.5v2"/>',
  materias: '<path d="M4 5h16M4 10h16M4 15h10M4 20h7"/>',
  nova: '<path d="M12 5v14M5 12h14"/>',
  inicio: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>',
  editorias: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  redatores: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  estatisticas: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  uso: '<path d="M9 4v9.5M9 4a1.8 1.8 0 0 1 3.6 0v6l4.6.8c1 .2 1.7 1.1 1.6 2.1l-.6 4.6A2.5 2.5 0 0 1 15.7 20H11a3 3 0 0 1-2.4-1.2L5.3 14.4a1.6 1.6 0 0 1 2.4-2.1L9 13.5"/>',
  redirecionamentos: '<path d="M4 12h12M12 6l6 6-6 6"/><path d="M20 4v16"/>',
  newsletter: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  importar: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  senha: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00-1.2-2.9H3a2 2 0 110-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 002.9-1.2V3a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
};

IC.site = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>';

export function IconeAdm({ nome }: { nome: string }) {
  return <svg viewBox="0 0 24 24" className="adm-ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[nome] ?? IC.materias }} />;
}

const GRUPOS = [
  { titulo: "", itens: [{ href: "/admin/", nome: "Visão geral", icone: "geral" }] },
  {
    titulo: "Conteúdo",
    itens: [
      { href: "/admin/materias/", nome: "Matérias", icone: "materias" },
      { href: "/admin/inicio/", nome: "Página inicial", icone: "inicio" },
      { href: "/admin/categorias/", nome: "Editorias", icone: "editorias" },
      { href: "/admin/redatores/", nome: "Redatores", icone: "redatores" },
    ],
  },
  {
    titulo: "Acompanhar",
    itens: [
      { href: "/admin/ganhos/", nome: "Ganhos", icone: "ganhos" },
      { href: "/admin/estatisticas/", nome: "Estatísticas", icone: "estatisticas" },
      { href: "/admin/uso/", nome: "Cliques e uso", icone: "uso" },
    ],
  },
  {
    titulo: "Ajustes",
    itens: [
      { href: "/admin/configuracoes/", nome: "Configurações", icone: "configuracoes" },
      { href: "/admin/senha/", nome: "Minha senha", icone: "senha" },
      { href: "/admin/redirecionamentos/", nome: "Redirecionamentos", icone: "redirecionamentos" },
      { href: "/admin/newsletter/", nome: "Newsletter", icone: "newsletter" },
      { href: "/admin/importar/", nome: "Importar do WordPress", icone: "importar" },
    ],
  },
];

export function MenuAdmin() {
  const c = usePathname();
  const ativo = (h: string) =>
    h === "/admin/" ? c === "/admin/" : h === "/admin/materias/" ? c.startsWith(h) || (c.startsWith("/admin/posts/") && !c.endsWith("/novo/")) : c.startsWith(h);
  return (
    <nav className="adm-menu" aria-label="Menu do painel">
      <Link href="/admin/posts/novo/" className={`adm-nova ${c.endsWith("/posts/novo/") ? "on" : ""}`}>
        <IconeAdm nome="nova" />
        Nova matéria
      </Link>
      {GRUPOS.map((g) => (
        <div key={g.titulo} className="adm-grupo">
          {g.titulo && <span className="adm-grupo-titulo">{g.titulo}</span>}
          {!g.titulo && (
            <a href="/" target="_blank" className="adm-ver-site" title="Abre o site em outra aba, sem anúncios (você é da equipe)">
              <IconeAdm nome="site" />
              <span>Ver o site ↗</span>
            </a>
          )}
          {g.itens.map((i) => (
            <Link key={i.href} href={i.href} className={ativo(i.href) ? "on" : ""} aria-current={ativo(i.href) ? "page" : undefined}>
              <IconeAdm nome={i.icone} />
              <span>{i.nome}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
