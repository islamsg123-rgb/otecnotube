import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main style={{ padding: 40, textAlign: "center" }}>
      <h1>Página não encontrada</h1>
      <p>
        <Link href="/" style={{ color: "var(--accent)" }}>
          Voltar ao início
        </Link>
      </p>
    </main>
  );
}
