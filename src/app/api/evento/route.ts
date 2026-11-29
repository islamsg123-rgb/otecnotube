import { banco } from "@/lib/dados";
import { contaComoVisita } from "@/lib/contagem";
import { TIPOS_EVENTO } from "@/lib/eventos";

/** Conta um clique/uso (Tecpro, Apps, Vídeos). Só totais por dia, nada pessoal. */
export async function POST(req: Request) {
  try {
    if (!contaComoVisita(req)) return new Response(null, { status: 204 });
    const d = JSON.parse(await req.text());
    const tipo = String(d?.tipo ?? "");
    const alvo = String(d?.alvo ?? "").replace(/[^\p{L}\p{N} .,:_\-]/gu, "").trim().slice(0, 100);
    if ((TIPOS_EVENTO as readonly string[]).includes(tipo) && alvo) await banco.registrarEvento(tipo, alvo, d?.novo === true, d?.novoTipo === true);
  } catch {
    /* ignora pedidos inválidos */
  }
  return new Response(null, { status: 204 });
}
