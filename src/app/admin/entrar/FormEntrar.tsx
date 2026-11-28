"use client";

import { useActionState, useState } from "react";
import { entrar, entrarPorLink } from "./acoes";

function FormLink({ email }: { email: string }) {
  const [estado, acao, enviando] = useActionState(entrarPorLink, {});
  if (estado.enviadoPara)
    return (
      <p className="adm-ok">
        Pronto! Se <b>{estado.enviadoPara}</b> tiver acesso, o link chega em instantes (confira o spam). Ao entrar, você já cai na tela de criar a senha.
      </p>
    );
  return (
    <form action={acao} className="adm-form">
      <label>
        E-mail
        <input name="email" type="email" required defaultValue={email} autoComplete="email" />
      </label>
      {estado.erro && <p className="adm-erro">{estado.erro}</p>}
      <button className="adm-btn sec" disabled={enviando}>
        {enviando ? "Enviando…" : "Receber link de acesso por e-mail"}
      </button>
    </form>
  );
}

export function FormEntrar({ demo }: { demo: string | null }) {
  const [estado, acao, enviando] = useActionState(entrar, {});
  const [porLink, setPorLink] = useState(false);
  const [email, setEmail] = useState(demo ?? "");
  if (porLink)
    return (
      <>
        <p className="adm-dica">Use isto só se ainda não criou sua senha ou se esqueceu. Gasta um envio de e-mail.</p>
        <FormLink email={email} />
        <button type="button" className="adm-link" onClick={() => setPorLink(false)}>
          ← Voltar para entrar com senha
        </button>
      </>
    );
  return (
    <form action={acao} className="adm-form">
      <label>
        E-mail
        <input name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoFocus />
      </label>
      {!demo && (
        <label>
          Senha
          <input name="senha" type="password" required autoComplete="current-password" />
        </label>
      )}
      {estado.erro && <p className="adm-erro">{estado.erro}</p>}
      <button className="adm-btn" disabled={enviando}>
        {enviando ? "Entrando…" : demo ? "Entrar (demonstração)" : "Entrar"}
      </button>
      {demo ? (
        <p className="adm-dica">Modo demonstração: entra direto com {demo}.</p>
      ) : (
        <button type="button" className="adm-link" onClick={() => setPorLink(true)}>
          Ainda não tem senha ou esqueceu? Entrar com link por e-mail
        </button>
      )}
    </form>
  );
}
