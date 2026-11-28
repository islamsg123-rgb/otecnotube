import { sincronizarGanhos } from "@/lib/adsense";

export const dynamic = "force-dynamic";

/** Chamado pela Vercel algumas vezes por dia (vercel.json) para copiar os ganhos do AdSense. */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (segredo && req.headers.get("authorization") !== `Bearer ${segredo}`) return new Response("Não autorizado", { status: 401 });
  const r = await sincronizarGanhos(false);
  return Response.json({ ok: r.ok, pulou: r.pulou ?? false, dias: r.dias ?? 0 });
}
