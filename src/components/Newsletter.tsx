"use client";

import { useActionState } from "react";
import { assinarNewsletter } from "@/app/acoes";

export function Newsletter() {
  const [estado, enviar, enviando] = useActionState(assinarNewsletter, null);
  return (
    <section className="news-box">
      <h2>Resumo tech no seu e-mail</h2>
      <p>As principais notícias do dia, toda manhã. Sem spam.</p>
      {estado?.ok ? (
        <p className="news-ok">Pronto! Você vai receber nosso resumo.</p>
      ) : (
        <form className="news-form" action={enviar}>
          <input name="email" type="email" required placeholder="seu@email.com" aria-label="E-mail" />
          <button type="submit" disabled={enviando}>
            {enviando ? "Enviando…" : "Assinar"}
          </button>
          {estado?.erro && <p style={{ width: "100%", margin: 0 }}>{estado.erro}</p>}
        </form>
      )}
    </section>
  );
}
