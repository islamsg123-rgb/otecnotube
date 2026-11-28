import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { urlSupabase } from "./supabase-url";

/**
 * Login do painel: link mágico enviado ao e-mail (Supabase Auth), sem senha.
 * Sem Supabase: MODO DEMONSTRAÇÃO, entra direto (só para testes; nunca publicar assim).
 */

const URL_SUPABASE = urlSupabase();
const CHAVE_PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const loginEmDemonstracao = !URL_SUPABASE || !CHAVE_PUBLICA;

const COOKIE_DEMO = "tecnotube_demo_email";
export const EMAIL_ADMIN_DEMO = "admin@demo.tecnotube";

export async function supabaseDoServidor() {
  const jar = await cookies();
  return createServerClient(URL_SUPABASE!, CHAVE_PUBLICA!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* chamado de um Server Component: o middleware renova a sessão */
        }
      },
    },
  });
}

export async function usuarioLogado(): Promise<string | null> {
  if (loginEmDemonstracao) return (await cookies()).get(COOKIE_DEMO)?.value ?? null;
  const { data } = await (await supabaseDoServidor()).auth.getUser();
  return data.user?.email?.toLowerCase() ?? null;
}

export async function entrarDemonstracao(email: string) {
  (await cookies()).set(COOKIE_DEMO, email.trim().toLowerCase(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}

export async function sairDemonstracao() {
  (await cookies()).delete(COOKIE_DEMO);
}

export function emailsAdmin(): string[] {
  const l = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !l.length && loginEmDemonstracao ? [EMAIL_ADMIN_DEMO] : l;
}

export const eAdmin = (email: string | null) => Boolean(email && emailsAdmin().includes(email.toLowerCase()));
