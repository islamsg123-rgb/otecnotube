import "server-only";
import { cache } from "react";
import { urlSupabase } from "../supabase-url";
import { CONFIG_PADRAO, type Configuracoes } from "../tipos";
import type { Banco } from "./banco";
import { bancoMemoria } from "./memoria";
import { bancoSupabase } from "./supabase";

/** Sem SUPABASE_SERVICE_ROLE_KEY, o site usa o banco de DEMONSTRAÇÃO (memória, com matérias de exemplo). */
export const bancoEmDemonstracao = !urlSupabase() || !process.env.SUPABASE_SERVICE_ROLE_KEY;

export const banco: Banco = bancoEmDemonstracao ? bancoMemoria : bancoSupabase;

export const configuracoes = cache(async (): Promise<Configuracoes> => {
  const salvas = await banco.lerConfiguracoes().catch(() => ({}));
  return { ...CONFIG_PADRAO, ...salvas, adsenseSlots: { ...CONFIG_PADRAO.adsenseSlots, ...(salvas as Partial<Configuracoes>).adsenseSlots } };
});

export const categorias = cache(() => banco.listarCategorias());

export async function categoriaPorId(id: number | null) {
  if (!id) return null;
  return (await categorias()).find((c) => c.id === id) ?? null;
}

export type { FiltroLista, NovoPost } from "./banco";
