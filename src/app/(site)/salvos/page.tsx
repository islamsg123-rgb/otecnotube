import type { Metadata } from "next";
import { ListaSalvos } from "./ListaSalvos";

export const metadata: Metadata = { title: "Salvos", robots: { index: false } };

export default function Salvos() {
  return <ListaSalvos />;
}
