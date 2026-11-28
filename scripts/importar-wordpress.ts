/**
 * Importa o arquivo de exportação do WordPress direto para o Supabase (pelo computador).
 * Serve para arquivos grandes e para copiar as IMAGENS do site antigo para o site novo.
 *
 * Uso:
 *   npm run importar -- caminho/do/arquivo.xml              (importa)
 *   npm run importar -- arquivo.xml --simular               (só confere, não grava)
 *   npm run importar -- arquivo.xml --baixar-imagens        (também copia as imagens)
 *
 * Precisa do .env.local com NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.
 * Para copiar as imagens, o site antigo (WordPress) precisa ainda estar no ar.
 */
import { readFileSync } from "node:fs";
import { importarWxr } from "../src/lib/wordpress/importar";
import { bancoSupabase } from "../src/lib/dados/supabase";

const args = process.argv.slice(2);
const arquivo = args.find((a) => !a.startsWith("--"));
const simular = args.includes("--simular");
const baixar = args.includes("--baixar-imagens");

async function principal() {
  if (!arquivo) {
    console.log("Informe o arquivo: npm run importar -- exportacao.xml [--simular] [--baixar-imagens]");
    process.exit(1);
  }
  if (!simular && (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    console.log("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local");
    process.exit(1);
  }
  const xml = readFileSync(arquivo, "utf8");
  console.log(`Lendo ${arquivo} (${(xml.length / 1e6).toFixed(1)} MB)…`);

  const copiadas = new Map<string, string>();
  let nImagens = 0;
  const trocarUrlImagem = async (url: string): Promise<string> => {
    const limpo = url.replace(/[,.]$/, "");
    if (copiadas.has(limpo)) return copiadas.get(limpo)!;
    const caminho = new URL(limpo).pathname.replace(/^\/+/, ""); // wp-content/uploads/AAAA/MM/arquivo.jpg
    try {
      const r = await fetch(limpo);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const tipo = r.headers.get("content-type") ?? "image/jpeg";
      await bancoSupabase.enviarImagem(caminho, await r.blob(), tipo);
      nImagens++;
      if (nImagens % 50 === 0) console.log(`  ${nImagens} imagens copiadas…`);
      copiadas.set(limpo, "/" + caminho); // o site novo serve /wp-content/uploads/... do Supabase
    } catch (e) {
      console.log(`  Não consegui copiar ${limpo}: ${(e as Error).message}`);
      copiadas.set(limpo, limpo);
    }
    return copiadas.get(limpo)!;
  };

  const r = await importarWxr(xml, bancoSupabase, { simular, trocarUrlImagem: baixar ? trocarUrlImagem : undefined });
  for (const m of r.mensagens) console.log("•", m);
  if (baixar) console.log(`• ${nImagens} imagens copiadas.`);
  process.exit(r.ok ? 0 : 1);
}

principal();
