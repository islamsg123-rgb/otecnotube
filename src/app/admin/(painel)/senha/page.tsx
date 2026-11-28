import type { Metadata } from "next";
import { FormSenha } from "./FormSenha";

export const metadata: Metadata = { title: "Minha senha" };

export default function MinhaSenha() {
  return (
    <>
      <div className="adm-topo">
        <h1>Minha senha</h1>
      </div>
      <p className="adm-dica">
        Crie (ou troque) a senha para entrar no painel com e-mail e senha, sem precisar receber link por e-mail. Se um dia esquecer, ainda dá para entrar pelo link e criar outra aqui.
      </p>
      <FormSenha />
    </>
  );
}
