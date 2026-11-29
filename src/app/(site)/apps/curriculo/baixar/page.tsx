import type { Metadata } from "next";
import { PaginaParte } from "../PaginaParte";

export const metadata: Metadata = {
  title: "Gerador de currículo grátis com IA: Modelo e PDF",
  // Etapa do meio do gerador: o Google deve indexar só a página principal.
  robots: { index: false, follow: true },
  alternates: { canonical: "/apps/curriculo/" },
};

export default function Pagina() {
  return <PaginaParte parte={2} titulo="Modelo e PDF" />;
}
