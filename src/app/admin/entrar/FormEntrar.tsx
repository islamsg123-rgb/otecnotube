"use client";

import { useActionState } from "react";
import { entrar } from "./acoes";

export function FormEntrar({ demo }: { demo: string | null }) {
  const [estado, acao, enviando] = useActionState(entrar, {});
  if (estado.enviadoPara)
    return (
      <p className="adm-ok">
        Pronto! Se <b>{estado.enviadoPara}</b> tiver acesso, o link de entrada chega em instantes. Confira também o spam.
      </p>
    );
  return (
    <form action={acao} className="adm-form">
      <label>
        E-mail
        <input name="email" type="email" required defaultValue={demo ?? ""} autoFocus />
      </label>
      {estado.erro && <p className="adm-erro">{estado.erro}</p>}
      <button className="adm-btn" disabled={enviando}>
        {enviando ? "Enviando…" : demo ? "Entrar (demonstração)" : "Receber link de acesso"}
      </button>
      {demo && <p className="adm-dica">Modo demonstração: entra direto com {demo}.</p>}
    </form>
  );
}
