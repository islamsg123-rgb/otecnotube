/**
 * Foto 3x4 (/apps/foto-3x4/): tamanhos, guarda da foto no aparelho e o desenho final.
 * A foto nunca sai do aparelho: o recorte e a troca de fundo rodam no navegador.
 */

export interface TipoFoto {
  id: string;
  nome: string;
  usos: string;
  /** Tamanho em centímetros (largura x altura). */
  cm: [number, number];
  /** Tamanho final em pixels (300 dpi, ou o pedido pelo órgão). */
  px: [number, number];
  /** Altura da cabeça (topo do cabelo ao queixo) em relação à altura da foto. */
  cabeca: number;
  /** Espaço acima da cabeça em relação à altura da foto. */
  topo: number;
  /** Dá para imprimir em folha (várias cópias)? */
  folha: boolean;
}

const px = (cm: number) => Math.round((cm / 2.54) * 300);

export const TIPOS: TipoFoto[] = [
  { id: "3x4", nome: "3x4", usos: "RG, CNH, carteirinha, crachá, matrícula e concursos", cm: [3, 4], px: [px(3), px(4)], cabeca: 0.58, topo: 0.1, folha: true },
  { id: "5x7", nome: "5x7", usos: "Documentos e fichas que pedem foto 5x7", cm: [5, 7], px: [px(5), px(7)], cabeca: 0.55, topo: 0.1, folha: true },
  { id: "visto", nome: "Visto americano", usos: "5x5 cm (2x2 polegadas), também serve para o formulário online", cm: [5.08, 5.08], px: [600, 600], cabeca: 0.6, topo: 0.1, folha: true },
  { id: "perfil", nome: "Foto de perfil", usos: "Currículo, LinkedIn, WhatsApp e cadastros", cm: [0, 0], px: [800, 800], cabeca: 0.46, topo: 0.15, folha: false },
];
export const tipoPorId = (id: string) => TIPOS.find((t) => t.id === id) ?? TIPOS[0];

export const FUNDOS = [
  { id: "branco", nome: "Branco", cor: "#ffffff" },
  { id: "cinza", nome: "Cinza claro", cor: "#e9ecef" },
  { id: "azul", nome: "Azul claro", cor: "#dbe9fb" },
  { id: "original", nome: "Fundo original", cor: "" },
] as const;
export type FundoId = (typeof FUNDOS)[number]["id"];

export const PAPEIS = [
  { id: "10x15", nome: "Folha 10x15 (farmácia ou gráfica)", cm: [10, 15] as [number, number] },
  { id: "a4", nome: "Folha A4 (impressora de casa)", cm: [21, 29.7] as [number, number] },
];

/** Onde está o rosto na foto original (em pixels da foto). */
export interface Rosto {
  centroX: number;
  topoCabeca: number;
  queixo: number;
}

export interface Ajuste {
  zoom: number;
  /** Deslocamento em fração da largura/altura da foto final. */
  x: number;
  y: number;
}
export const AJUSTE_INICIAL: Ajuste = { zoom: 1, x: 0, y: 0 };

export interface Estado {
  tipo: string;
  fundo: FundoId;
  ajuste: Ajuste;
  rosto: Rosto | null;
  /** Foi possível tirar o fundo? */
  semFundoOk: boolean;
}
export const ESTADO_INICIAL: Estado = { tipo: "3x4", fundo: "branco", ajuste: AJUSTE_INICIAL, rosto: null, semFundoOk: false };

/* ---------- guarda no aparelho (IndexedDB) ---------- */

const BANCO = "tt-apps";
const LOJA = "arquivos";

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}

export async function guardar(chave: string, valor: unknown) {
  const db = await abrir();
  await new Promise<void>((ok, erro) => {
    const t = db.transaction(LOJA, "readwrite");
    t.objectStore(LOJA).put(valor, chave);
    t.oncomplete = () => ok();
    t.onerror = () => erro(t.error);
  });
  db.close();
}

export async function pegar<T>(chave: string): Promise<T | undefined> {
  try {
    const db = await abrir();
    const v = await new Promise<T | undefined>((ok, erro) => {
      const r = db.transaction(LOJA).objectStore(LOJA).get(chave);
      r.onsuccess = () => ok(r.result as T | undefined);
      r.onerror = () => erro(r.error);
    });
    db.close();
    return v;
  } catch {
    return undefined;
  }
}

export async function apagar(...chaves: string[]) {
  try {
    const db = await abrir();
    await new Promise<void>((ok) => {
      const t = db.transaction(LOJA, "readwrite");
      chaves.forEach((c) => t.objectStore(LOJA).delete(c));
      t.oncomplete = () => ok();
      t.onerror = () => ok();
    });
    db.close();
  } catch {
    /* nada */
  }
}

export const CHAVES = { original: "foto3x4-original", semFundo: "foto3x4-semfundo", estado: "foto3x4-estado" };

/* ---------- desenho ---------- */

type Fonte = CanvasImageSource & { width: number; height: number };

/**
 * Desenha a foto final no canvas: fundo liso + pessoa recortada (ou a foto inteira, se o fundo for o original),
 * com a cabeça no tamanho e na altura certos para o tipo escolhido.
 */
export function desenhar(ctx: CanvasRenderingContext2D, W: number, H: number, tipo: TipoFoto, e: Estado, original: Fonte, semFundo: Fonte | null) {
  const fundo = FUNDOS.find((f) => f.id === e.fundo) ?? FUNDOS[0];
  const usarRecorte = fundo.id !== "original" && semFundo;
  ctx.save();
  ctx.fillStyle = fundo.cor || "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";

  const iw = original.width;
  const ih = original.height;
  let escala: number;
  let cx: number;
  let topo: number;
  if (e.rosto) {
    const altura = Math.max(1, e.rosto.queixo - e.rosto.topoCabeca);
    escala = (tipo.cabeca * H) / altura;
    cx = e.rosto.centroX;
    topo = e.rosto.topoCabeca;
  } else {
    // Sem rosto encontrado: preenche a foto e deixa a pessoa ajustar.
    escala = Math.max(W / iw, H / ih);
    cx = iw / 2;
    topo = (tipo.topo * H) / escala;
  }
  escala *= e.ajuste.zoom;
  const dx = W / 2 + e.ajuste.x * W - cx * escala;
  const dy = tipo.topo * H + e.ajuste.y * H - topo * escala;
  ctx.drawImage(usarRecorte ? semFundo! : original, dx, dy, iw * escala, ih * escala);
  ctx.restore();
}

/** Monta a folha para imprimir com o máximo de cópias que cabem, com linhas finas de corte. */
export function montarFolha(foto: HTMLCanvasElement, tipo: TipoFoto, papelCm: [number, number]) {
  const W = px(papelCm[0]);
  const H = px(papelCm[1]);
  const w = px(tipo.cm[0]);
  const h = px(tipo.cm[1]);
  const vao = px(0.2);
  const margem = px(0.2);
  const colunas = Math.max(1, Math.floor((W - 2 * margem + vao) / (w + vao)));
  const linhas = Math.max(1, Math.floor((H - 2 * margem + vao) / (h + vao)));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  const x0 = Math.round((W - (colunas * w + (colunas - 1) * vao)) / 2);
  const y0 = Math.round((H - (linhas * h + (linhas - 1) * vao)) / 2);
  ctx.strokeStyle = "#c9ced6";
  ctx.lineWidth = 2;
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < colunas; c++) {
      const x = x0 + c * (w + vao);
      const y = y0 + l * (h + vao);
      ctx.drawImage(foto, x, y, w, h);
      ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    }
  return { canvas, copias: colunas * linhas };
}
