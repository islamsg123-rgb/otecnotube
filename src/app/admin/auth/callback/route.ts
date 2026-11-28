import { NextResponse } from "next/server";
import { supabaseDoServidor } from "@/lib/auth";

/** O link mágico do e-mail traz a pessoa para cá; trocamos o código por uma sessão. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await (await supabaseDoServidor()).auth.exchangeCodeForSession(code);
    const proximo = url.searchParams.get("proximo") ?? "";
    // Só volta para páginas do próprio painel.
    const destino = /^\/admin\/[\w\-/]*$/.test(proximo) ? proximo : "/admin/";
    if (!error) return NextResponse.redirect(new URL(destino, url.origin));
  }
  return NextResponse.redirect(new URL("/admin/entrar/?erro=link", url.origin));
}
