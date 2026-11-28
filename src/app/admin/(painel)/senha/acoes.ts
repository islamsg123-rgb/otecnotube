"use server";

import { exigirAdmin } from "@/lib/admin";
import { loginEmDemonstracao, supabaseDoServidor } from "@/lib/auth";

export interface EstadoSenha {
  erro?: string;
  ok?: boolean;
}

/** Cria ou troca a senha de quem está logado. A senha é digitada só pela própria pessoa. */
export async function definirSenha(_: EstadoSenha, f: FormData): Promise<EstadoSenha> {
  await exigirAdmin();
  if (loginEmDemonstracao) return { erro: "No modo demonstração não há senha." };
  const senha = String(f.get("senha") ?? "");
  const repetir = String(f.get("repetir") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== repetir) return { erro: "As duas senhas não são iguais." };
  const { error } = await (await supabaseDoServidor()).auth.updateUser({ password: senha });
  if (error) {
    console.error("[definirSenha]", error.message);
    return { erro: /same|different/i.test(error.message) ? "Essa já é a sua senha atual." : /weak|short|characters/i.test(error.message) ? "Senha fraca demais. Use letras e números." : "Não deu para salvar a senha. Tente de novo." };
  }
  return { ok: true };
}
