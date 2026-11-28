"use server";

import { banco } from "@/lib/dados";

export async function assinarNewsletter(_: unknown, f: FormData): Promise<{ ok?: boolean; erro?: string }> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return { erro: "Digite um e-mail válido." };
  try {
    await banco.assinarNewsletter(email);
    return { ok: true };
  } catch (e) {
    console.error("[newsletter]", e);
    return { erro: "Não deu certo agora. Tente de novo em instantes." };
  }
}
