"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eAdmin, entrarDemonstracao, loginEmDemonstracao, sairDemonstracao, supabaseDoServidor } from "@/lib/auth";

export interface EstadoEntrar {
  erro?: string;
  enviadoPara?: string;
}

export async function entrar(_: EstadoEntrar, f: FormData): Promise<EstadoEntrar> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Digite um e-mail válido." };

  if (loginEmDemonstracao) {
    if (!eAdmin(email)) return { erro: "Esse e-mail não tem acesso ao painel." };
    await entrarDemonstracao(email);
    redirect("/admin/");
  }
  // Não avisamos se o e-mail tem acesso ou não (segurança); só quem está em ADMIN_EMAILS recebe o link.
  if (eAdmin(email)) {
    const h = await headers();
    const origem = process.env.NEXT_PUBLIC_SITE_URL ?? h.get("origin") ?? `https://${h.get("host")}`;
    const { error } = await (await supabaseDoServidor()).auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origem}/admin/auth/callback/`, shouldCreateUser: true },
    });
    if (error) {
      console.error("[entrar]", error.message);
      return { erro: error.status === 429 ? "Muitas tentativas. Aguarde um minuto e tente de novo." : "Não conseguimos enviar o link. Tente novamente." };
    }
  }
  return { enviadoPara: email };
}

export async function sair() {
  if (loginEmDemonstracao) await sairDemonstracao();
  else await (await supabaseDoServidor()).auth.signOut();
  redirect("/admin/entrar/");
}
