import "server-only";
import { createHash } from "node:crypto";
import { bancoEmDemonstracao } from "./dados";
import { db } from "./dados/supabase";

/**
 * Limite de uso por pessoa por dia nos Apps (para a conta da IA não disparar).
 * A pessoa é identificada por um hash do IP + navegador + dia: não dá para voltar ao IP.
 * Usa a tabela uso_apps do Supabase (migração 0005). Se ela ainda não existir,
 * conta na memória do servidor (vale por instância, menos preciso, mas não quebra).
 */
const memoria = new Map<string, number>();

function chavePessoa(req: Request, app: string) {
  const h = req.headers;
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "sem-ip";
  const dia = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const sal = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "tecnotube";
  return createHash("sha256").update(`${app}|${ip}|${h.get("user-agent") ?? ""}|${dia}|${sal}`).digest("hex").slice(0, 40);
}

/** Devolve quantos usos restam depois deste, ou null se a pessoa já passou do limite. */
export async function usarApp(req: Request, app: string, limite: number): Promise<number | null> {
  const chave = chavePessoa(req, app);
  if (!bancoEmDemonstracao) {
    const r = await db().rpc("usar_app", { p_app: app, p_chave: chave, p_limite: limite });
    if (!r.error) {
      const usos = Number(r.data);
      return usos < 0 ? null : limite - usos;
    }
    // tabela ainda não criada: segue com a contagem em memória
  }
  const k = `${app}|${chave}`;
  const usos = memoria.get(k) ?? 0;
  if (usos >= limite) return null;
  memoria.set(k, usos + 1);
  if (memoria.size > 5000) memoria.clear();
  return limite - usos - 1;
}
