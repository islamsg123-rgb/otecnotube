import "server-only";
import { notFound, redirect } from "next/navigation";
import { eAdmin, usuarioLogado } from "./auth";

/** Exige login de administrador. Sem login vai para a tela de entrar; sem permissão, o painel "não existe". */
export async function exigirAdmin(): Promise<string> {
  const email = await usuarioLogado();
  if (!email) redirect("/admin/entrar/");
  if (!eAdmin(email)) notFound();
  return email;
}
