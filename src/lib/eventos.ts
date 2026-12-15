/** Tipos de clique/uso contados no painel (Painel › Cliques e uso). */
export const TIPOS_EVENTO = ["tecpro", "app", "video", "video_ig", "video_yt"] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

/** Etapas de cada app, na ordem do funil (alvo = "app:etapa").
 * A matéria do app (aba Apps) conta à parte: "app:materia" (abriu) e "app:botao" (tocou em usar o app). */
export const ETAPAS_APPS = [
  {
    app: "curriculo",
    nome: "Gerador de currículo",
    caminho: "/apps/curriculo/",
    materia: "/guia/curriculo/",
    etapas: [
      { id: "curriculo:entrou", nome: "Entraram no app" },
      { id: "curriculo:ia", nome: "Usaram a IA" },
      { id: "curriculo:baixou", nome: "Baixaram o PDF" },
    ],
  },
  {
    app: "foto-3x4",
    nome: "Foto 3x4",
    caminho: "/apps/foto-3x4/",
    materia: "/guia/foto-3x4/",
    etapas: [
      { id: "foto-3x4:entrou", nome: "Entraram no app" },
      { id: "foto-3x4:foto", nome: "Enviaram a foto" },
      { id: "foto-3x4:baixou", nome: "Baixaram a foto" },
    ],
  },
] as const;
