import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/admin";
import { bancoEmDemonstracao } from "@/lib/dados";
import { MenuAdmin } from "@/components/admin/MenuAdmin";
import { sair } from "../entrar/acoes";

export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel O Tecnotube" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const email = await exigirAdmin();
  return (
    <div className="adm">
      <aside className="adm-lado">
        <Link href="/admin/" className="adm-marca">
          O Tecnotube <span>painel</span>
        </Link>
        <MenuAdmin />
        <div className="adm-usuario">
          <span>{email}</span>
          <form action={sair}>
            <button>Sair</button>
          </form>
          <Link href="/" target="_blank">
            Ver o site ↗
          </Link>
        </div>
      </aside>
      <div className="adm-conteudo">
        {bancoEmDemonstracao && (
          <p className="adm-aviso">
            <b>Modo demonstração:</b> o banco de dados (Supabase) ainda não foi ligado. O que você salvar aqui some quando o servidor reiniciar.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
