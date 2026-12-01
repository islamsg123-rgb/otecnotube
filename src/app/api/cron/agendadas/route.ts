import { revalidatePath } from "next/cache";
import { banco } from "@/lib/dados";

export const dynamic = "force-dynamic";

const JANELA_MIN = 16;

/**
 * Chamado pela Vercel a cada 15 minutos (vercel.json). Se alguma matéria agendada entrou no ar
 * desde a última passada, limpa o cache do site para ela aparecer no início, nas editorias e no sitemap.
 * Assim as páginas podem ficar guardadas por mais tempo sem atrasar as agendadas.
 */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (segredo && req.headers.get("authorization") !== `Bearer ${segredo}`) return new Response("Não autorizado", { status: 401 });
  const { posts } = await banco.listarPublicados({ limite: 5 });
  const agora = Date.now();
  const novas = posts.filter((p) => {
    const t = p.publicadoEm ? Date.parse(p.publicadoEm) : NaN;
    return t <= agora && agora - t < JANELA_MIN * 60_000;
  });
  if (novas.length) {
    for (const p of novas) revalidatePath(p.caminho);
    revalidatePath("/", "layout");
  }
  return Response.json({ ok: true, atualizou: novas.map((p) => p.caminho) });
}
