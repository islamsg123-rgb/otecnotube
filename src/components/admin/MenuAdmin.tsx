"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/admin/", nome: "Matérias" },
  { href: "/admin/posts/novo/", nome: "+ Nova matéria" },
  { href: "/admin/inicio/", nome: "Página inicial" },
  { href: "/admin/categorias/", nome: "Editorias" },
  { href: "/admin/redatores/", nome: "Redatores" },
  { href: "/admin/estatisticas/", nome: "Estatísticas" },
  { href: "/admin/redirecionamentos/", nome: "Redirecionamentos" },
  { href: "/admin/newsletter/", nome: "Newsletter" },
  { href: "/admin/importar/", nome: "Importar do WordPress" },
  { href: "/admin/configuracoes/", nome: "Configurações" },
];

export function MenuAdmin() {
  const c = usePathname();
  const ativo = (h: string) => (h === "/admin/" ? c === "/admin/" || (c.startsWith("/admin/posts/") && !c.endsWith("/novo/")) : c.startsWith(h));
  return (
    <nav className="adm-menu">
      {ITENS.map((i) => (
        <Link key={i.href} href={i.href} className={ativo(i.href) ? "on" : ""}>
          {i.nome}
        </Link>
      ))}
    </nav>
  );
}
