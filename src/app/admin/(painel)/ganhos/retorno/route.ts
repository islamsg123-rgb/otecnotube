import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eAdmin, usuarioLogado } from "@/lib/auth";
import { concluirConexao } from "@/lib/adsense";

/** O Google traz a pessoa de volta para cá depois de autorizar. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const volta = (q: string) => NextResponse.redirect(new URL(`/admin/ganhos/?${q}`, url.origin));
  if (!eAdmin(await usuarioLogado())) return NextResponse.redirect(new URL("/admin/entrar/", url.origin));
  const jar = await cookies();
  const estado = jar.get("tt_adsense_estado")?.value;
  jar.delete({ name: "tt_adsense_estado", path: "/admin/" });
  if (url.searchParams.get("error")) return volta("erro=cancelado");
  const codigo = url.searchParams.get("code");
  if (!codigo || !estado || estado !== url.searchParams.get("state")) return volta("erro=expirou");
  try {
    const r = await concluirConexao(codigo, `${url.origin}/admin/ganhos/retorno/`);
    return volta(r.ok ? "conectado=1" : `erro=${encodeURIComponent(r.erro ?? "falhou")}`);
  } catch (e) {
    return volta(`erro=${encodeURIComponent((e as Error).message.slice(0, 200))}`);
  }
}
