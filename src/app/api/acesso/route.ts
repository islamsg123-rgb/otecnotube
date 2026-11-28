import { banco } from "@/lib/dados";
import { contaComoVisita, limparCaminho, limparSessao } from "@/lib/contagem";

const DISPOSITIVOS = ["celular", "tablet", "computador"];

/** Conta uma visualização para as estatísticas do painel. Não guarda IP nem nada pessoal. */
export async function POST(req: Request) {
  try {
    if (!contaComoVisita(req)) return new Response(null, { status: 204 });
    const d = JSON.parse(await req.text());
    const caminho = limparCaminho(d?.caminho);
    const origem = String(d?.origem ?? "Direto").replace(/[^\p{L}\p{N} .\-]/gu, "").slice(0, 80) || "Direto";
    const dispositivo = DISPOSITIVOS.includes(d?.dispositivo) ? d.dispositivo : "computador";
    if (caminho) {
      const sessao = limparSessao(d?.sessao);
      await Promise.all([
        banco.registrarAcesso(caminho, origem, dispositivo, d?.novo === true, d?.novoNaPagina === true),
        sessao ? banco.marcarOnline(sessao, caminho) : null,
        d?.erro404 === true ? banco.registrar404(caminho, origem) : null,
      ]);
    }
  } catch {
    /* ignora visitas inválidas */
  }
  return new Response(null, { status: 204 });
}
