import { configuracoes } from "@/lib/dados";
import type { PosicaoAnuncio } from "@/lib/tipos";
import { AtivarAnuncio } from "./AtivarAnuncio";

/**
 * Bloco de anúncio do AdSense. Só aparece quando o código do AdSense e o "slot" daquela posição
 * estão preenchidos no painel (Configurações). Fica sempre longe das abas de baixo e dos botões,
 * com o rótulo "Publicidade", como pede a política do Google.
 */
export async function Anuncio({ posicao }: { posicao: PosicaoAnuncio }) {
  const c = await configuracoes();
  const slot = c.adsenseSlots[posicao];
  if (!c.adsenseCliente || !slot) return null;
  return (
    <aside className={`anuncio ${posicao === "lateral" ? "lateral" : ""}`} aria-label="Publicidade">
      <small>Publicidade</small>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={c.adsenseCliente}
        data-ad-slot={slot}
        data-ad-format={posicao === "meio_artigo" ? "fluid" : "auto"}
        {...(posicao === "meio_artigo" ? { "data-ad-layout": "in-article" } : { "data-full-width-responsive": "true" })}
      />
      <AtivarAnuncio />
    </aside>
  );
}
