import { banco } from "@/lib/dados";
import { contaComoVisita, limparCaminho, limparSessao } from "@/lib/contagem";

/** "Ainda estou aqui": o site aberto avisa a cada minuto, para o "Online agora" do painel. */
export async function POST(req: Request) {
  try {
    if (contaComoVisita(req)) {
      const d = JSON.parse(await req.text());
      const caminho = limparCaminho(d?.caminho);
      const sessao = limparSessao(d?.sessao);
      if (caminho && sessao) await banco.marcarOnline(sessao, caminho);
    }
  } catch {
    /* ignora */
  }
  return new Response(null, { status: 204 });
}
