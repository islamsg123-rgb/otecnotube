"use server";

import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/admin";
import { desconectar, sincronizarGanhos } from "@/lib/adsense";

export async function atualizarGanhos() {
  await exigirAdmin();
  const r = await sincronizarGanhos(true);
  redirect(r.ok ? "/admin/ganhos/?atualizado=1" : `/admin/ganhos/?erro=${encodeURIComponent(r.erro ?? "falhou")}`);
}

export async function desconectarAdsense() {
  await exigirAdmin();
  await desconectar();
  redirect("/admin/ganhos/?desconectado=1");
}
