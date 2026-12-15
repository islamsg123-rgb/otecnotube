import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { banco } from "./dados";
import { normalizarCaminho } from "./permalink";
import type { GanhoDia } from "./tipos";

/**
 * Ligação com o Google AdSense (só leitura).
 * A chave do Google Cloud fica nas variáveis da Vercel (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET).
 * O acesso que o Google devolve depois do "Conectar AdSense" fica cifrado no banco.
 */
export const ESCOPO = "https://www.googleapis.com/auth/adsense.readonly";
const CHAVE = "adsense";
/** Ganhos reais por página, por período, guardados junto das integrações. */
export const CHAVE_PAGINAS = "adsense_paginas";
export const PERIODOS_PAGINAS = [
  { id: "hoje", nome: "Hoje" },
  { id: "ontem", nome: "Ontem" },
  { id: "7", nome: "7 dias" },
  { id: "28", nome: "28 dias" },
  { id: "mes", nome: "Este mês" },
] as const;
export type PeriodoPaginas = (typeof PERIODOS_PAGINAS)[number]["id"];

export interface GanhoPagina {
  caminho: string;
  ganhos: number;
  visualizacoes: number;
  impressoes: number;
  cliques: number;
}
export interface GanhosPorPagina {
  de: string;
  ate: string;
  moeda: string;
  atualizadoEm: string;
  paginas: GanhoPagina[];
}
type Guardados = { moeda: string; atualizadoEm: string; periodos: Partial<Record<PeriodoPaginas, { de: string; ate: string; paginas: GanhoPagina[] }>> };

export interface EstadoAdsense {
  configurado: boolean; // a chave do Google Cloud está na Vercel
  conectado: boolean; // já fez o "Conectar AdSense"
  conta?: string;
  contaNome?: string;
  ultimaSync?: string;
  erro?: string;
}

interface Guardado {
  token?: string;
  conta?: string;
  contaNome?: string;
  conectadoEm?: string;
  ultimaSync?: string;
  erro?: string;
}

const idCliente = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const segredo = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
export const configurado = () => Boolean(idCliente() && segredo());

function chaveCifra() {
  return createHash("sha256").update(`tecnotube-adsense|${segredo()}|${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest();
}
function cifrar(texto: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chaveCifra(), iv);
  const dados = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), dados].map((b) => b.toString("base64")).join(".");
}
function decifrar(texto: string) {
  const [iv, tag, dados] = texto.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", chaveCifra(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(dados), d.final()]).toString("utf8");
}

async function lerGuardado(): Promise<Guardado> {
  return ((await banco.lerIntegracao(CHAVE)) ?? {}) as Guardado;
}
async function guardar(g: Guardado) {
  await banco.salvarIntegracao(CHAVE, g as Record<string, unknown>);
}

export async function estadoAdsense(): Promise<EstadoAdsense> {
  const g = await lerGuardado().catch(() => ({}) as Guardado);
  return { configurado: configurado(), conectado: Boolean(g.token), conta: g.conta, contaNome: g.contaNome, ultimaSync: g.ultimaSync, erro: g.erro };
}

export function urlAutorizacao(redirecionar: string, estado: string) {
  const p = new URLSearchParams({
    client_id: idCliente(),
    redirect_uri: redirecionar,
    response_type: "code",
    scope: ESCOPO,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: estado,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function pedirToken(corpo: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: idCliente(), client_secret: segredo(), ...corpo }),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; error?: string; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description || j.error || `Google respondeu ${r.status}`);
  return j;
}

/** Depois que a pessoa autoriza no Google: guarda o acesso e já busca os números. */
export async function concluirConexao(codigo: string, redirecionar: string) {
  const t = await pedirToken({ code: codigo, grant_type: "authorization_code", redirect_uri: redirecionar });
  if (!t.refresh_token) throw new Error("O Google não devolveu o acesso permanente. Tente conectar de novo.");
  const contas = await chamar<{ accounts?: { name: string; displayName?: string }[] }>(t.access_token!, "/v2/accounts");
  const conta = contas.accounts?.[0];
  if (!conta) throw new Error("Essa conta Google não tem AdSense. Entre com a conta Google onde o AdSense está.");
  await guardar({ token: cifrar(t.refresh_token), conta: conta.name, contaNome: conta.displayName, conectadoEm: new Date().toISOString() });
  return sincronizarGanhos(true);
}

export async function desconectar() {
  const g = await lerGuardado();
  if (g.token) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(decifrar(g.token))}`, { method: "POST" });
    } catch {}
  }
  await banco.salvarIntegracao(CHAVE, null);
  await banco.salvarIntegracao(CHAVE_PAGINAS, null).catch(() => {});
}

async function chamar<T>(acesso: string, caminho: string): Promise<T> {
  const r = await fetch(`https://adsense.googleapis.com${caminho}`, { headers: { Authorization: `Bearer ${acesso}` }, cache: "no-store" });
  const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!r.ok) throw new Error(j.error?.message || `AdSense respondeu ${r.status}`);
  return j;
}

const partes = (d: Date) => {
  const [y, m, dia] = d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).split("-").map(Number);
  return { y, m, dia };
};

/**
 * Copia do AdSense os ganhos por dia dos últimos 90 dias.
 * Sem "forcar", não repete se já buscou há menos de 20 minutos.
 */
export async function sincronizarGanhos(forcar = false): Promise<{ ok: boolean; dias?: number; erro?: string; pulou?: boolean }> {
  if (!configurado()) return { ok: false, erro: "A chave do Google Cloud ainda não foi colocada na Vercel." };
  const g = await lerGuardado();
  if (!g.token || !g.conta) return { ok: false, erro: "O AdSense ainda não foi conectado." };
  if (!forcar && g.ultimaSync && Date.now() - Date.parse(g.ultimaSync) < 20 * 60_000) return { ok: true, pulou: true };
  try {
    const { access_token } = await pedirToken({ refresh_token: decifrar(g.token), grant_type: "refresh_token" });
    const ini = partes(new Date(Date.now() - 89 * 864e5));
    const fim = partes(new Date());
    const q = new URLSearchParams({
      dateRange: "CUSTOM",
      "startDate.year": String(ini.y),
      "startDate.month": String(ini.m),
      "startDate.day": String(ini.dia),
      "endDate.year": String(fim.y),
      "endDate.month": String(fim.m),
      "endDate.day": String(fim.dia),
      dimensions: "DATE",
      orderBy: "+DATE",
    });
    for (const m of ["ESTIMATED_EARNINGS", "PAGE_VIEWS", "IMPRESSIONS", "CLICKS"]) q.append("metrics", m);
    const rel = await chamar<{ headers?: { name: string; currencyCode?: string }[]; rows?: { cells: { value?: string }[] }[] }>(
      access_token!,
      `/v2/${g.conta}/reports:generate?${q}`,
    );
    const cab = (rel.headers ?? []).map((h) => h.name);
    const moeda = rel.headers?.find((h) => h.currencyCode)?.currencyCode ?? "BRL";
    const col = (linha: { cells: { value?: string }[] }, nome: string) => linha.cells[cab.indexOf(nome)]?.value ?? "0";
    const dias: GanhoDia[] = (rel.rows ?? []).map((l) => ({
      dia: col(l, "DATE"),
      ganhos: Number(col(l, "ESTIMATED_EARNINGS")) || 0,
      visualizacoes: Number(col(l, "PAGE_VIEWS")) || 0,
      impressoes: Number(col(l, "IMPRESSIONS")) || 0,
      cliques: Number(col(l, "CLICKS")) || 0,
      moeda,
    }));
    await banco.salvarGanhos(dias.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.dia)));
    // Ganhos por página: se falhar, os números do dia continuam valendo.
    let erroPaginas: string | undefined;
    try {
      await sincronizarPaginas(access_token!, g.conta);
    } catch (e) {
      erroPaginas = `${new Date().toISOString()} · Ganhos por página: ${(e as Error).message || "erro desconhecido"}`;
    }
    await guardar({ ...g, ultimaSync: new Date().toISOString(), erro: erroPaginas });
    return { ok: true, dias: dias.length };
  } catch (e) {
    const erro = (e as Error).message || "erro desconhecido";
    await guardar({ ...g, erro: `${new Date().toISOString()} · ${erro}` }).catch(() => {});
    return { ok: false, erro };
  }
}

type Relatorio = { headers?: { name: string; currencyCode?: string }[]; rows?: { cells: { value?: string }[] }[] };

/** Endereço do relatório do AdSense -> caminho do site. Ignora outros domínios (ex.: endereços de teste da Vercel). */
function caminhoDoSite(url: string): string | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    return null;
  }
  if (!/(^|\.)otecnotube\.com$/i.test(u.hostname)) return null;
  return normalizarCaminho(u.pathname);
}

const textoDia = (d: { y: number; m: number; dia: number }) => `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.dia).padStart(2, "0")}`;

/** Primeiro e último dia de cada período (horário de Brasília, como o painel do AdSense). */
function datasDoPeriodo(p: PeriodoPaginas) {
  const hoje = partes(new Date());
  const atras = (n: number) => partes(new Date(Date.now() - n * 864e5));
  switch (p) {
    case "hoje":
      return { ini: hoje, fim: hoje };
    case "ontem":
      return { ini: atras(1), fim: atras(1) };
    case "7":
      return { ini: atras(6), fim: hoje };
    case "28":
      return { ini: atras(27), fim: hoje };
    case "mes":
      return { ini: { ...hoje, dia: 1 }, fim: hoje };
  }
}

/** Pede ao AdSense quanto cada endereço rendeu num período (relatório "por URL"). */
async function relatorioPaginas(acesso: string, conta: string, periodo: PeriodoPaginas | { ini: ReturnType<typeof partes>; fim: ReturnType<typeof partes> }) {
  const { ini, fim } = typeof periodo === "string" ? datasDoPeriodo(periodo) : periodo;
  const pedir = (metricas: string[]) => {
    const q = new URLSearchParams({
      dateRange: "CUSTOM",
      "startDate.year": String(ini.y),
      "startDate.month": String(ini.m),
      "startDate.day": String(ini.dia),
      "endDate.year": String(fim.y),
      "endDate.month": String(fim.m),
      "endDate.day": String(fim.dia),
      dimensions: "PAGE_URL",
      orderBy: "-ESTIMATED_EARNINGS",
      limit: "5000",
    });
    for (const m of metricas) q.append("metrics", m);
    return chamar<Relatorio>(acesso, `/v2/${conta}/reports:generate?${q}`);
  };
  // Se o AdSense não aceitar "visualizações" nesse relatório, pede sem elas.
  const rel = await pedir(["ESTIMATED_EARNINGS", "PAGE_VIEWS", "IMPRESSIONS", "CLICKS"]).catch(() =>
    pedir(["ESTIMATED_EARNINGS", "IMPRESSIONS", "CLICKS"]),
  );
  const cab = (rel.headers ?? []).map((h) => h.name);
  const moeda = rel.headers?.find((h) => h.currencyCode)?.currencyCode ?? "BRL";
  const col = (l: { cells: { value?: string }[] }, nome: string) => (cab.includes(nome) ? Number(l.cells[cab.indexOf(nome)]?.value ?? 0) || 0 : 0);
  // Junta endereços que viram o mesmo caminho (ex.: com e sem "?m=1").
  const porCaminho = new Map<string, GanhoPagina>();
  for (const l of rel.rows ?? []) {
    const caminho = caminhoDoSite(l.cells[cab.indexOf("PAGE_URL")]?.value ?? "");
    if (!caminho) continue;
    const a = porCaminho.get(caminho) ?? { caminho, ganhos: 0, visualizacoes: 0, impressoes: 0, cliques: 0 };
    a.ganhos += col(l, "ESTIMATED_EARNINGS");
    a.visualizacoes += col(l, "PAGE_VIEWS");
    a.impressoes += col(l, "IMPRESSIONS");
    a.cliques += col(l, "CLICKS");
    porCaminho.set(caminho, a);
  }
  const paginas = [...porCaminho.values()]
    .filter((p) => p.ganhos > 0 || p.visualizacoes > 0)
    .sort((a, b) => b.ganhos - a.ganhos)
    .slice(0, 400)
    .map((p) => ({ ...p, ganhos: Math.round(p.ganhos * 10000) / 10000 }));
  return { moeda, de: textoDia(ini), ate: textoDia(fim), paginas };
}

/** Copia do AdSense os ganhos por página de cada período (hoje, ontem, 7 dias, 28 dias, mês). */
async function sincronizarPaginas(acesso: string, conta: string) {
  const resultados = await Promise.all(PERIODOS_PAGINAS.map((p) => relatorioPaginas(acesso, conta, p.id)));
  const valor: Guardados = { moeda: resultados[0].moeda, atualizadoEm: new Date().toISOString(), periodos: {} };
  PERIODOS_PAGINAS.forEach((p, i) => {
    const { de, ate, paginas } = resultados[i];
    valor.periodos[p.id] = { de, ate, paginas };
  });
  await banco.salvarIntegracao(CHAVE_PAGINAS, valor as unknown as Record<string, unknown>);
}

/** Ganhos reais por página de um período, da última atualização (ou null se ainda não há). */
export async function ganhosPorPagina(periodo: PeriodoPaginas): Promise<GanhosPorPagina | null> {
  const v = (await banco.lerIntegracao(CHAVE_PAGINAS).catch(() => null)) as (Guardados & Partial<GanhosPorPagina>) | null;
  if (!v) return null;
  const p = v.periodos?.[periodo];
  if (p && Array.isArray(p.paginas)) return { ...p, moeda: v.moeda, atualizadoEm: v.atualizadoEm };
  // Formato antigo (só 28 dias), até a próxima atualização.
  if (periodo === "28" && Array.isArray(v.paginas) && v.de && v.ate) return { de: v.de, ate: v.ate, moeda: v.moeda, atualizadoEm: v.atualizadoEm, paginas: v.paginas };
  return null;
}

/**
 * Ganhos por página de um intervalo escolhido no painel (data personalizada): pergunta ao AdSense na hora.
 * Guarda a resposta por 1 hora para não repetir a consulta a cada clique.
 */
const cacheIntervalo = new Map<string, { em: number; valor: GanhosPorPagina }>();
export async function ganhosPorPaginaIntervalo(de: string, ate: string): Promise<GanhosPorPagina | null> {
  const chave = `${de}|${ate}`;
  const guardado = cacheIntervalo.get(chave);
  if (guardado && Date.now() - guardado.em < 3600_000) return guardado.valor;
  if (!configurado()) return null;
  const g = await lerGuardado().catch(() => ({}) as Guardado);
  if (!g.token || !g.conta) return null;
  try {
    const { access_token } = await pedirToken({ refresh_token: decifrar(g.token), grant_type: "refresh_token" });
    const d = (t: string) => {
      const [y, m, dia] = t.split("-").map(Number);
      return { y, m, dia };
    };
    const r = await relatorioPaginas(access_token!, g.conta, { ini: d(de), fim: d(ate) });
    const valor = { ...r, atualizadoEm: new Date().toISOString() };
    cacheIntervalo.set(chave, { em: Date.now(), valor });
    return valor;
  } catch {
    return null;
  }
}
