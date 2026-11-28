import Link from "next/link";
import { Triangulo } from "./Icones";

/** Logo provisória (troque quando a logo oficial chegar: basta colocar a imagem em public/ e usar aqui). */
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="O Tecnotube, início">
      <span className="logo-mark">
        <Triangulo />
      </span>
      <span>
        <small>O</small>Tecno<b>tube</b>
      </span>
    </Link>
  );
}
