import Link from "next/link";
import { Vazio } from "@/components/CartoesPost";

export default function NaoEncontrado() {
  return (
    <div className="col" style={{ maxWidth: 560, margin: "0 auto" }} data-pagina-404>
      <Vazio titulo="Página não encontrada" texto="Esse endereço não existe ou a matéria foi removida." icone="search" />
      <p style={{ textAlign: "center" }}>
        <Link href="/busca/" style={{ color: "var(--accent)", fontWeight: 600 }}>
          Buscar uma matéria
        </Link>{" "}
        ·{" "}
        <Link href="/" style={{ color: "var(--accent)", fontWeight: 600 }}>
          Voltar ao início
        </Link>
      </p>
    </div>
  );
}
