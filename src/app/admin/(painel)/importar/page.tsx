import type { Metadata } from "next";
import { FormImportar } from "./FormImportar";

export const metadata: Metadata = { title: "Importar do WordPress" };
// Copiar as imagens pode levar alguns minutos.
export const maxDuration = 300;

export default function Importar() {
  return (
    <>
      <div className="adm-topo">
        <h1>Importar do WordPress</h1>
      </div>
      <div className="adm-cartao">
        <ol className="adm-passos">
          <li>
            No WordPress, vá em <b>Ferramentas › Exportar</b>, escolha <b>Todo o conteúdo</b> e baixe o arquivo .xml.
          </li>
          <li>Envie o arquivo aqui. Marque “só conferir” na primeira vez para ver o que vai acontecer sem gravar nada.</li>
          <li>Cada matéria fica no MESMO endereço que tinha no WordPress, com título e descrição do Yoast/Rank Math, imagem destacada, editoria e tags.</li>
          <li>Pode importar de novo quantas vezes quiser: o que já existe é atualizado, nada é duplicado.</li>
        </ol>
        <p className="adm-dica">
          Arquivos muito grandes (mais de 4 MB) ou para copiar também as imagens: use o importador pelo computador (<code>npm run importar</code>, explicado no LEIA-ME).
        </p>
      </div>
      <FormImportar />
    </>
  );
}
