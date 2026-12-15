import type { MetadataRoute } from "next";
import { banco, categorias, configuracoes } from "@/lib/dados";
import { urlAbsoluta } from "@/lib/site";
import { MATERIAS_APPS } from "@/lib/materias-apps";

export const revalidate = 900;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, cats, config] = await Promise.all([banco.paraSitemap(), categorias(), configuracoes()]);
  return [
    { url: urlAbsoluta("/"), changeFrequency: "hourly", priority: 1 },
    { url: urlAbsoluta("/apps/"), changeFrequency: "weekly", priority: 0.6 },
    { url: urlAbsoluta("/apps/curriculo/"), changeFrequency: "monthly", priority: 0.8 },
    { url: urlAbsoluta("/apps/foto-3x4/"), changeFrequency: "monthly", priority: 0.8 },
    ...MATERIAS_APPS.map((m) => ({ url: urlAbsoluta(m.caminho), lastModified: m.atualizadoEm, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...cats.filter((c) => c.total > 0).map((c) => ({ url: urlAbsoluta(`/${config.baseCategoria}/${c.slug}/`), changeFrequency: "daily" as const, priority: 0.6 })),
    ...posts.slice(0, 49000).map((p) => ({ url: urlAbsoluta(p.caminho), lastModified: p.atualizadoEm, priority: 0.8 })),
  ];
}
