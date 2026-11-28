"use client";

import { useActionState } from "react";
import { definirSenha } from "./acoes";

export function FormSenha() {
  const [estado, acao, enviando] = useActionState(definirSenha, {});
  return (
    <form action={acao} className="adm-form adm-cartao" style={{ maxWidth: 440 }}>
      {estado.ok && <p className="adm-ok">Senha salva! Da próxima vez, entre com e-mail e senha.</p>}
      <label>
        Nova senha (mínimo 8 caracteres)
        <input name="senha" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      <label>
        Repita a senha
        <input name="repetir" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      {estado.erro && <p className="adm-erro">{estado.erro}</p>}
      <div>
        <button className="adm-btn" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar senha"}
        </button>
      </div>
    </form>
  );
}
