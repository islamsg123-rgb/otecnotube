import { banco } from "@/lib/dados";

const DISPOSITIVOS = ["celular", "tablet", "computador"];

/** Conta uma visita para as estatísticas do painel. Não guarda IP nem nada pessoal. */
export async function POST(req: Request) {
  try {
    const d = JSON.parse(await req.text());
    let caminho = String(d?.caminho ?? "").split("?")[0];
    if (!caminho.endsWith("/") && !/\.[a-z0-9]+$/i.test(caminho)) caminho += "/";
    const origem = String(d?.origem ?? "Direto").replace(/[^\p{L}\p{N} .\-]/gu, "").slice(0, 80) || "Direto";
    const dispositivo = DISPOSITIVOS.includes(d?.dispositivo) ? d.dispositivo : "computador";
    if (caminho.startsWith("/") && caminho.length <= 300 && !caminho.startsWith("/admin") && !caminho.startsWith("/api")) {
      await banco.registrarAcesso(caminho, origem, dispositivo, d?.novo === true);
    }
  } catch {
    /* ignora visitas inválidas */
  }
  return new Response(null, { status: 204 });
}
