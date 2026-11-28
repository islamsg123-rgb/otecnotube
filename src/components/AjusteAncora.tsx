"use client";

import { useEffect } from "react";

/**
 * O anúncio âncora automático do AdSense fica fixo na parte de baixo da tela. No celular, as abas do
 * site também ficam ali. Este ajuste mede o anúncio e sobe as abas (variável CSS --ancora-h), para
 * um não ficar por cima do outro. Quando o leitor fecha o anúncio, as abas voltam para o lugar.
 */
export function AjusteAncora() {
  useEffect(() => {
    const raiz = document.documentElement;
    if (raiz.classList.contains("sem-anuncios")) return;
    let atual = -1;
    const medir = () => {
      let h = 0;
      document.querySelectorAll<HTMLElement>("ins.adsbygoogle[data-anchor-status]").forEach((el) => {
        if (el.getAttribute("data-anchor-status") === "dismissed") return;
        const r = el.getBoundingClientRect();
        if (r.height < 20 || getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden") return;
        // Só o âncora de baixo: o fim dele encosta no fim da tela.
        if (r.top > window.innerHeight / 2 && r.bottom >= window.innerHeight - 4) h = Math.max(h, Math.round(window.innerHeight - r.top));
      });
      if (h !== atual) {
        atual = h;
        raiz.style.setProperty("--ancora-h", `${h}px`);
        raiz.classList.toggle("com-ancora", h > 0);
      }
    };
    const obs = new MutationObserver(medir);
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "data-anchor-status", "class"] });
    const t = window.setInterval(medir, 1500);
    window.addEventListener("resize", medir);
    medir();
    return () => {
      obs.disconnect();
      window.clearInterval(t);
      window.removeEventListener("resize", medir);
    };
  }, []);
  return null;
}
