import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { eAdmin, usuarioLogado } from "@/lib/auth";
import { configurado, urlAutorizacao } from "@/lib/adsense";

/** Botão "Conectar AdSense": leva para o Google pedir autorização de leitura. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!eAdmin(await usuarioLogado())) return NextResponse.redirect(new URL("/admin/entrar/", url.origin));
  if (!configurado()) return NextResponse.redirect(new URL("/admin/ganhos/?erro=sem-chave", url.origin));
  const estado = randomBytes(16).toString("hex");
  const resp = NextResponse.redirect(urlAutorizacao(`${url.origin}/admin/ganhos/retorno/`, estado));
  resp.cookies.set("tt_adsense_estado", estado, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/admin/", maxAge: 600 });
  return resp;
}
