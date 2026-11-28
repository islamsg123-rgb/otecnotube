import { entregarImagem } from "@/lib/imagens-cdn";

export async function GET(req: Request, { params }: { params: Promise<{ caminho: string[] }> }) {
  const { caminho } = await params;
  return entregarImagem(["wp-content", "uploads", ...caminho], req);
}
