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
import { criarCopiadorDeImagens } from "../src/lib/wordpress/imagens";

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

  const copiador = criarCopiadorDeImagens(bancoSupabase, (m) => console.log("  " + m));
  const r = await importarWxr(xml, bancoSupabase, { simular, trocarUrlImagem: baixar ? copiador.trocar : undefined });
  for (const m of r.mensagens) console.log("•", m);
  if (baixar) console.log(`• ${copiador.total()} imagens copiadas.`);
  process.exit(r.ok ? 0 : 1);
}

principal();
