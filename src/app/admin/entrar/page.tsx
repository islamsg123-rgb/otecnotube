import type { Metadata } from "next";
import { EMAIL_ADMIN_DEMO, loginEmDemonstracao } from "@/lib/auth";
import { FormEntrar } from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false } };

export default function Entrar() {
  return (
    <main className="adm-login">
      <div className="adm-card">
        <h1>Painel O Tecnotube</h1>
        <p>Digite seu e-mail. Vamos mandar um link para você entrar, sem senha.</p>
        <FormEntrar demo={loginEmDemonstracao ? EMAIL_ADMIN_DEMO : null} />
      </div>
    </main>
  );
}
