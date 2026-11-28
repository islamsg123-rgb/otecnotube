"use client";

import { useEffect } from "react";

export function AtivarAnuncio() {
  useEffect(() => {
    try {
      const w = window as unknown as { adsbygoogle: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {}
  }, []);
  return null;
}
