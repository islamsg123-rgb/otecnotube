import { configuracoes } from "@/lib/dados";

export const revalidate = 3600;

/** ads.txt gerado a partir do código do AdSense salvo no painel (+ linhas extras de outras redes). */
export async function GET() {
  const c = await configuracoes();
  const pub = c.adsenseCliente.replace(/^ca-/, "");
  const linhas = [pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0` : "", c.adsTxtExtra.trim()].filter(Boolean);
  return new Response(linhas.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
