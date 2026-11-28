/**
 * Links permanentes no formato do WordPress.
 * Tags aceitas: %year% %monthnum% %day% %hour% %minute% %second% %postname% %post_id% %category% %author%
 */

export const ESTRUTURAS_COMUNS = [
  { valor: "/%postname%/", nome: "Nome do post", exemplo: "/exemplo-de-post/" },
  { valor: "/%year%/%monthnum%/%day%/%postname%/", nome: "Dia e nome", exemplo: "/2026/11/28/exemplo-de-post/" },
  { valor: "/%year%/%monthnum%/%postname%/", nome: "Mês e nome", exemplo: "/2026/11/exemplo-de-post/" },
  { valor: "/%category%/%postname%/", nome: "Categoria e nome", exemplo: "/celulares/exemplo-de-post/" },
  { valor: "/archives/%post_id%", nome: "Numérico", exemplo: "/archives/123" },
];

export function slugificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

/** Deixa o caminho sempre no mesmo formato: começa com "/" e termina com "/" (como o WordPress). */
export function normalizarCaminho(caminho: string): string {
  let c = caminho.trim();
  try {
    if (/^https?:\/\//i.test(c)) c = new URL(c).pathname;
  } catch {
    /* mantém como veio */
  }
  c = c.split("?")[0].split("#")[0];
  try {
    c = decodeURI(c);
  } catch {
    /* mantém como veio */
  }
  if (!c.startsWith("/")) c = "/" + c;
  c = c.replace(/\/{2,}/g, "/");
  const ultimo = c.split("/").pop() ?? "";
  if (!c.endsWith("/") && !ultimo.includes(".")) c += "/";
  return c;
}

export function gerarCaminho(
  estrutura: string,
  p: { slug: string; id: number; publicadoEm: string | null; categoriaSlug?: string | null; autor?: string | null },
): string {
  const d = p.publicadoEm ? new Date(p.publicadoEm) : new Date();
  // Datas no fuso de Brasília, como o WordPress (configurado em America/Sao_Paulo) faria.
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: process.env.FUSO_HORARIO || "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const mapa: Record<string, string> = {
    "%year%": partes.year,
    "%monthnum%": partes.month,
    "%day%": partes.day,
    "%hour%": partes.hour,
    "%minute%": partes.minute,
    "%second%": partes.second,
    "%postname%": p.slug,
    "%post_id%": String(p.id),
    "%category%": p.categoriaSlug || "sem-categoria",
    "%author%": slugificar(p.autor || "redacao"),
  };
  const caminho = estrutura.replace(/%[a-z_]+%/g, (t) => mapa[t] ?? t);
  return normalizarCaminho(caminho);
}
