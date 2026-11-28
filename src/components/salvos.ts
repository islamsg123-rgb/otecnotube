/** Matérias salvas ficam no próprio aparelho do leitor (localStorage). */
export const EVENTO_SALVOS = "tt-salvos";

export function lerSalvos(): number[] {
  try {
    return JSON.parse(localStorage.getItem("tt_salvos") || "[]");
  } catch {
    return [];
  }
}

export function alternarSalvo(id: number): boolean {
  const l = lerSalvos();
  const i = l.indexOf(id);
  if (i < 0) l.unshift(id);
  else l.splice(i, 1);
  try {
    localStorage.setItem("tt_salvos", JSON.stringify(l.slice(0, 200)));
  } catch {}
  dispatchEvent(new Event(EVENTO_SALVOS));
  return i < 0;
}

export function avisar(msg: string) {
  dispatchEvent(new CustomEvent("tt-toast", { detail: msg }));
}
