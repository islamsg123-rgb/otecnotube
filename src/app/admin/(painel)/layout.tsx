import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/admin";
import { bancoEmDemonstracao } from "@/lib/dados";
import { MenuAdmin } from "@/components/admin/MenuAdmin";
import { IconeMarca } from "@/components/Logo";
import { sair } from "../entrar/acoes";
import { MarcaEquipe } from "@/components/admin/MarcaEquipe";

export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel O Tecnotube" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const email = await exigirAdmin();
  return (
    <div className="adm">
      <MarcaEquipe />
      <aside className="adm-lado">
        <Link href="/admin/" className="adm-marca">
          <IconeMarca />
          <span>
            O Tecnotube
            <small>Painel</small>
          </span>
        </Link>
        <MenuAdmin />
        <div className="adm-usuario">
          <span className="adm-eu">
            <span className="adm-eu-av">{email.slice(0, 1).toUpperCase()}</span>
            <span className="adm-eu-email">{email}</span>
          </span>
          <div className="adm-eu-acoes">
            <Link href="/" target="_blank">
              Ver o site ↗
            </Link>
            <form action={sair}>
              <button>Sair</button>
            </form>
          </div>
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
