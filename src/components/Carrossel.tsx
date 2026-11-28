"use client";

import { useEffect, useRef, useState } from "react";

/** Destaques que deslizam com o dedo (e passam sozinhos a cada 6 s). */
export function Carrossel({ total, children }: { total: number; children: React.ReactNode }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);

  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const aoRolar = () => setAtual(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", aoRolar, { passive: true });
    return () => el.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    if (total < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = trilho.current;
      if (!el || el.matches(":hover")) return;
      const prox = (Math.round(el.scrollLeft / el.clientWidth) + 1) % total;
      el.scrollTo({ left: prox * el.clientWidth, behavior: "smooth" });
    }, 6000);
    return () => clearInterval(t);
  }, [total]);

  const ir = (i: number) => trilho.current?.scrollTo({ left: i * trilho.current.clientWidth, behavior: "smooth" });

  return (
    <div className="hero">
      <div className="hero-track" ref={trilho}>
        {children}
      </div>
      {total > 1 && (
        <div className="hero-dots">
          {Array.from({ length: total }, (_, i) => (
            <button key={i} className={i === atual ? "on" : ""} aria-label={`Destaque ${i + 1}`} onClick={() => ir(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
