/** Brasília não tem horário de verão desde 2019: UTC-3 fixo. */
const OFFSET = "-03:00";

/** Valor de <input type="datetime-local"> (horário de Brasília) -> ISO. */
export function deCampoData(v: string): string | null {
  if (!v) return null;
  const d = new Date(`${v.length === 16 ? v + ":00" : v}${OFFSET}`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO -> valor para <input type="datetime-local"> no horário de Brasília. */
export function paraCampoData(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() - 3 * 3600000);
  return d.toISOString().slice(0, 16);
}
