import "server-only";
import { cache } from "react";
import { banco, configuracoes } from "./dados";
import { REDACAO, slugAutor } from "./site";
import { chaveRedator } from "./tipos";

export interface Redator {
  nome: string;
  slug: string;
  total: number;
  foto: string | null;
  bio: string;
}

/** Todos os redatores que têm matéria, com foto e apresentação do painel. */
export const redatores = cache(async (): Promise<Redator[]> => {
  const [lista, config] = await Promise.all([banco.listarRedatores(), configuracoes()]);
  return lista
    .filter((r) => r.nome.trim().toLowerCase() !== REDACAO.toLowerCase())
    .map((r) => ({
      nome: r.nome,
      slug: slugAutor(r.nome),
      total: r.total,
      foto: config.fotosRedatores?.[chaveRedator(r.nome)] || null,
      bio: config.biosRedatores?.[chaveRedator(r.nome)] || "",
    }));
});

export const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
