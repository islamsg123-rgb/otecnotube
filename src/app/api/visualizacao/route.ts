import { banco } from "@/lib/dados";

export async function POST(req: Request) {
  try {
    const { id } = JSON.parse(await req.text());
    if (Number.isInteger(id) && id > 0) await banco.registrarVisualizacao(id);
  } catch {
    /* ignora visitas inválidas */
  }
  return new Response(null, { status: 204 });
}
