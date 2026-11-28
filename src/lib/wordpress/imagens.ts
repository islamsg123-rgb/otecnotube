import type { Banco } from "../dados/banco";

/**
 * Copia as imagens do WordPress (wp-content/uploads) para o armazenamento do site novo,
 * no MESMO caminho. Assim /wp-content/uploads/AAAA/MM/foto.jpg continua funcionando depois da troca do domínio.
 * Só aceita endereços de /wp-content/uploads/ que respondem com imagem (até 15 MB).
 */
export function criarCopiadorDeImagens(banco: Banco, aviso: (m: string) => void = () => {}) {
  const copiadas = new Map<string, string>();
  let total = 0;
  const trocar = async (url: string): Promise<string> => {
    const limpo = url.replace(/[,.]$/, "");
    if (copiadas.has(limpo)) return copiadas.get(limpo)!;
    copiadas.set(limpo, limpo);
    try {
      const u = new URL(limpo);
      if (!/^https?:$/.test(u.protocol) || !u.pathname.startsWith("/wp-content/uploads/")) throw new Error("endereço fora de wp-content/uploads");
      const caminho = decodeURIComponent(u.pathname).replace(/^\/+/, "");
      if (caminho.includes("..")) throw new Error("caminho inválido");
      const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim();
      if (!tipo.startsWith("image/")) throw new Error(`não é imagem (${tipo || "sem tipo"})`);
      const blob = await r.blob();
      if (blob.size > 15 * 1024 * 1024) throw new Error("imagem grande demais");
      await banco.enviarImagem(caminho, blob, tipo);
      total++;
      copiadas.set(limpo, "/" + caminho); // o site novo serve /wp-content/uploads/... do Supabase
    } catch (e) {
      aviso(`Não consegui copiar ${limpo}: ${(e as Error).message}`);
    }
    return copiadas.get(limpo)!;
  };
  return { trocar, total: () => total };
}
