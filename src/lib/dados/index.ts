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

/** Editorias que aparecem no menu e no Explorar: as que têm matéria e as criadas no painel (novas, ainda vazias).
 * As vazias que vieram do WordPress ficam escondidas. */
export const categoriasVisiveis = cache(async () => (await categorias()).filter((c) => c.total > 0 || c.wpId === null || bancoEmDemonstracao));

export async function categoriaPorId(id: number | null) {
  if (!id) return null;
  return (await categorias()).find((c) => c.id === id) ?? null;
}

export type { FiltroLista, NovoPost } from "./banco";

/** Coloca as matérias marcadas na ordem escolhida no painel (as não listadas vão depois, como estavam). */
function naOrdem<T extends { id: number }>(posts: T[], ordem: number[], marcada: (p: T) => boolean): T[] {
  const pos = (p: T) => {
    const i = ordem.indexOf(p.id);
    return i < 0 ? 1e9 : i;
  };
  const marcadas = posts.filter(marcada).sort((a, b) => pos(a) - pos(b));
  return [...marcadas, ...posts.filter((p) => !marcada(p))];
}

/** Matérias fixadas no slide da página inicial (Painel › Página inicial), na ordem escolhida. */
export async function destaquesFixados(limite = 30) {
  const [config, { posts }] = await Promise.all([configuracoes(), banco.listarPublicados({ destaque: true, limite: 30 })]);
  return naOrdem(posts, config.ordemDestaques ?? [], () => true).slice(0, limite);
}

/** Slide do topo da página inicial: as fixadas primeiro e, completando, as últimas matérias publicadas (sem repetir). */
export async function destaquesDoTopo(limite = 5) {
  const [fixadas, { posts: recentes }] = await Promise.all([destaquesFixados(limite), banco.listarPublicados({ limite: limite * 2 })]);
  const ids = new Set(fixadas.map((p) => p.id));
  return [...fixadas, ...recentes.filter((p) => !ids.has(p.id))].slice(0, limite);
}

/** Mais lidas, com as marcadas "em alta" no topo e na ordem escolhida no painel. */
export async function emAlta(dias: number, limite: number) {
  const [config, lista] = await Promise.all([configuracoes(), banco.maisLidos(dias, limite)]);
  return naOrdem(lista, config.ordemEmAlta ?? [], (p) => p.emAlta);
}
