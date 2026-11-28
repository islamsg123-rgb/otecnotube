"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eAdmin, entrarDemonstracao, loginEmDemonstracao, sairDemonstracao, supabaseDoServidor } from "@/lib/auth";

export interface EstadoEntrar {
  erro?: string;
  enviadoPara?: string;
}

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Entrar com e-mail e senha (o jeito principal). */
export async function entrar(_: EstadoEntrar, f: FormData): Promise<EstadoEntrar> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const senha = String(f.get("senha") ?? "");
  if (!emailValido(email)) return { erro: "Digite um e-mail válido." };

  if (loginEmDemonstracao) {
    if (!eAdmin(email)) return { erro: "Esse e-mail não tem acesso ao painel." };
    await entrarDemonstracao(email);
    redirect("/admin/");
  }
  if (!senha) return { erro: "Digite a senha." };
  if (!eAdmin(email)) return { erro: "E-mail ou senha incorretos." };
  const sb = await supabaseDoServidor();
  const { error } = await sb.auth.signInWithPassword({ email, password: senha });
  if (error) {
    return { erro: error.status === 429 ? "Muitas tentativas. Aguarde um minuto e tente de novo." : "E-mail ou senha incorretos." };
  }
  redirect("/admin/");
}

/** Plano B: receber um link por e-mail (para quem ainda não criou senha ou esqueceu). */
export async function entrarPorLink(_: EstadoEntrar, f: FormData): Promise<EstadoEntrar> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  if (!emailValido(email)) return { erro: "Digite um e-mail válido." };
  // Não avisamos se o e-mail tem acesso ou não (segurança); só quem está em ADMIN_EMAILS recebe o link.
  if (eAdmin(email) && !loginEmDemonstracao) {
    const h = await headers();
    const origem = h.get("origin") ?? (h.get("host") ? `https://${h.get("host")}` : process.env.NEXT_PUBLIC_SITE_URL);
    const { error } = await (await supabaseDoServidor()).auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origem}/admin/auth/callback/?proximo=/admin/senha/`, shouldCreateUser: true },
    });
    if (error) {
      console.error("[entrarPorLink]", error.message);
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
