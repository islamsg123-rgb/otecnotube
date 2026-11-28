/**
 * Gerador de currículo (/apps/curriculo/): tipos, valores iniciais e o que a IA devolve.
 * Tudo que a pessoa digita fica só no aparelho dela (localStorage). O servidor só recebe
 * o texto na hora de "Melhorar com IA" e não guarda nada.
 */
import { z } from "zod";

export interface Experiencia {
  id: string;
  cargo: string;
  empresa: string;
  inicio: string;
  fim: string;
  atual: boolean;
  /** O que a pessoa escreveu, do jeito dela. */
  descricao: string;
  /** Tópicos do currículo (vêm da IA ou a pessoa escreve). */
  topicos: string[];
}

export interface Formacao {
  id: string;
  curso: string;
  instituicao: string;
  conclusao: string;
  situacao: "Completo" | "Cursando" | "Incompleto";
}

export interface CursoExtra {
  id: string;
  nome: string;
  instituicao: string;
  ano: string;
}

export interface Idioma {
  id: string;
  idioma: string;
  nivel: string;
}

export interface Curriculo {
  nome: string;
  cidade: string;
  telefone: string;
  email: string;
  linkedin: string;
  foto: string; // data URL pequena (até ~40 KB), opcional
  vaga: string;
  anuncio: string; // texto da vaga colado, opcional
  semExperiencia: boolean;
  experiencias: Experiencia[];
  formacoes: Formacao[];
  cursos: CursoExtra[];
  habilidades: string[];
  idiomas: Idioma[];
  resumo: string;
  modelo: ModeloId;
  cor: string;
}

export const MODELOS = [
  { id: "classico", nome: "Clássico", desc: "Uma coluna, sóbrio. Serve para qualquer vaga." },
  { id: "moderno", nome: "Moderno", desc: "Barra lateral colorida, com espaço para foto." },
  { id: "minimalista", nome: "Minimalista", desc: "Limpo e direto, muito espaço em branco." },
  { id: "executivo", nome: "Executivo", desc: "Faixa no topo e texto compacto. Cabe muito em 1 página." },
] as const;
export type ModeloId = (typeof MODELOS)[number]["id"];

export const CORES = [
  { nome: "Azul", valor: "#0b63f6" },
  { nome: "Verde", valor: "#0f7b55" },
  { nome: "Grafite", valor: "#33415c" },
  { nome: "Vinho", valor: "#8b1e3f" },
  { nome: "Laranja", valor: "#c2410c" },
];

export const novoId = () => Math.random().toString(36).slice(2, 10);

export const CURRICULO_VAZIO: Curriculo = {
  nome: "",
  cidade: "",
  telefone: "",
  email: "",
  linkedin: "",
  foto: "",
  vaga: "",
  anuncio: "",
  semExperiencia: false,
  experiencias: [],
  formacoes: [],
  cursos: [],
  habilidades: [],
  idiomas: [],
  resumo: "",
  modelo: "classico",
  cor: CORES[0].valor,
};

/** Limites para não mandar textos enormes à IA. */
export const LIMITE = { campo: 200, descricao: 1200, anuncio: 3000, itens: 8 };

/** O que vai para o servidor (sem foto, sem contato). */
export const pedidoIA = z.object({
  vaga: z.string().max(LIMITE.campo),
  anuncio: z.string().max(LIMITE.anuncio),
  semExperiencia: z.boolean(),
  experiencias: z
    .array(
      z.object({
        id: z.string().max(20),
        cargo: z.string().max(LIMITE.campo),
        empresa: z.string().max(LIMITE.campo),
        periodo: z.string().max(60),
        descricao: z.string().max(LIMITE.descricao),
      }),
    )
    .max(LIMITE.itens),
  formacoes: z.array(z.string().max(300)).max(LIMITE.itens),
  cursos: z.array(z.string().max(300)).max(LIMITE.itens * 2),
  habilidades: z.array(z.string().max(80)).max(30),
  idiomas: z.array(z.string().max(80)).max(6),
  resumoAtual: z.string().max(LIMITE.descricao),
});
export type PedidoIA = z.infer<typeof pedidoIA>;

/** O que a IA devolve. */
export const respostaIA = z.object({
  resumo: z.string().describe("Resumo profissional em 3 a 4 frases, primeira pessoa implícita, sem inventar fatos."),
  experiencias: z
    .array(
      z.object({
        id: z.string(),
        cargo: z.string().describe("Nome do cargo em linguagem de mercado (ex.: 'caixa' vira 'Operador(a) de Caixa')."),
        topicos: z.array(z.string()).describe("2 a 4 tópicos curtos começando com verbo, só com o que a pessoa contou."),
      }),
    )
    .describe("Uma entrada para cada experiência recebida, com o mesmo id."),
  habilidadesSugeridas: z.array(z.string()).describe("Até 8 habilidades úteis para a vaga que combinam com o que a pessoa já fez."),
  dicas: z.array(z.string()).describe("Até 3 dicas curtas e práticas para melhorar este currículo."),
});
export type RespostaIA = z.infer<typeof respostaIA>;
