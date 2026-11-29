import type { Metadata } from "next";
import { PaginaParte } from "../PaginaParte";

export const metadata: Metadata = {
  title: "Foto 3x4 pelo celular: Ajustar",
  // Etapa do meio do app: o Google deve indexar só a página principal.
  robots: { index: false, follow: true },
  alternates: { canonical: "/apps/foto-3x4/" },
};

export default function Pagina() {
  return <PaginaParte parte={1} titulo="Ajustar" />;
}
