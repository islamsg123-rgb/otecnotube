import { banco } from "@/lib/dados";
import { contaComoVisita, limparCaminho } from "@/lib/contagem";

/** Tempo ativo numa página (só segundos, sem nada pessoal), para o "Tempo médio" do painel. */
export async function POST(req: Request) {
  try {
    if (contaComoVisita(req)) {
      const d = JSON.parse(await req.text());
      const caminho = limparCaminho(d?.caminho);
      const segundos = Math.round(Number(d?.segundos));
      if (caminho && Number.isFinite(segundos) && segundos >= 0 && segundos <= 1800) {
        await banco.registrarTempo(caminho, segundos, d?.nova === true);
      }
    }
  } catch {
    /* ignora */
  }
  return new Response(null, { status: 204 });
}
