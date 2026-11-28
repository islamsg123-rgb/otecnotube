import { banco } from "@/lib/dados";
import { contaComoVisita } from "@/lib/contagem";

/** Conta uma leitura de matéria (para o "Em alta"). */
export async function POST(req: Request) {
  try {
    if (!contaComoVisita(req)) return new Response(null, { status: 204 });
    const { id } = JSON.parse(await req.text());
    if (Number.isInteger(id) && id > 0) await banco.registrarVisualizacao(id);
  } catch {
    /* ignora visitas inválidas */
  }
  return new Response(null, { status: 204 });
}
