import { configuracoes } from "@/lib/dados";
import type { PosicaoAnuncio } from "@/lib/tipos";
import { AtivarAnuncio } from "./AtivarAnuncio";

/** Formato de cada posição, igual ao código que o AdSense entrega para o bloco. */
function formato(posicao: PosicaoAnuncio, layoutKeyFeed: string): Record<string, string> {
  switch (posicao) {
    case "artigo_1":
    case "artigo_2":
    case "artigo_3":
      return { "data-ad-layout": "in-article", "data-ad-format": "fluid" };
    case "multiplex":
      return { "data-ad-format": "autorelaxed" };
    case "feed":
      return { "data-ad-format": "fluid", "data-ad-layout-key": layoutKeyFeed };
    default:
      return { "data-ad-format": "auto", "data-full-width-responsive": "true" };
  }
}

const CLASSE: Partial<Record<PosicaoAnuncio, string>> = {
  lateral: "lateral",
  artigo_1: "no-texto",
  artigo_2: "no-texto",
  artigo_3: "no-texto",
  multiplex: "multiplex",
  feed: "feed",
};

/**
 * Bloco de anúncio do AdSense. Só aparece quando o código do AdSense e o "slot" daquela posição
 * estão preenchidos no painel (Configurações). Fica sempre longe das abas de baixo e dos botões,
 * com o rótulo "Publicidade", como pede a política do Google. Se o Google não tiver anúncio para
 * mostrar, o espaço some (CSS em .anuncio:has([data-ad-status=unfilled])).
 */
export async function Anuncio({ posicao, horizontal = false }: { posicao: PosicaoAnuncio; horizontal?: boolean }) {
  const c = await configuracoes();
  const slot = c.adsenseSlots[posicao];
  if (!c.adsenseCliente || !slot) return null;
  if (posicao === "feed" && !c.adsenseFeedLayoutKey) return null;
  return (
    <aside className={`anuncio ${horizontal ? "horizontal" : (CLASSE[posicao] ?? "")}`} aria-label="Publicidade">
      <small>Publicidade</small>
      <ins
        className="adsbygoogle"
        style={{ display: "block", ...(posicao.startsWith("artigo_") ? { textAlign: "center" as const } : {}) }}
        data-ad-client={c.adsenseCliente}
        data-ad-slot={slot}
        {...(horizontal
          ? // Faixa baixa (728x90 / 320x100) para o topo dos apps, sem empurrar o formulário para longe.
            { "data-ad-format": "horizontal", "data-full-width-responsive": "false" }
          : formato(posicao, c.adsenseFeedLayoutKey))}
      />
      <AtivarAnuncio />
    </aside>
  );
}
