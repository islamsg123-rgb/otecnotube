"use server";

import { exigirAdmin } from "@/lib/admin";
import { banco } from "@/lib/dados";
import type { OnlineAgora } from "@/lib/tipos";

export async function lerOnline(): Promise<OnlineAgora & { titulos: Record<string, string> }> {
  await exigirAdmin();
  const o = await banco.onlineAgora().catch(() => ({ total: 0, paginas: [] }));
  const titulos = Object.fromEntries(await banco.titulosPorCaminhos(o.paginas.map((p) => p.caminho)));
  return { ...o, titulos };
}
