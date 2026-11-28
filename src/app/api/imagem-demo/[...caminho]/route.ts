import { mem } from "@/lib/dados/memoria";

/** Só no modo demonstração: serve as imagens enviadas pelo painel (guardadas em memória). */
export async function GET(_: Request, { params }: { params: Promise<{ caminho: string[] }> }) {
  const img = mem.imagens.get((await params).caminho.join("/"));
  if (!img) return new Response("Não encontrada", { status: 404 });
  return new Response(new Uint8Array(img.dados), { headers: { "Content-Type": img.tipo } });
}
