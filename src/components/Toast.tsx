"use client";

import { useEffect, useState } from "react";

export function Toast() {
  const [msg, setMsg] = useState("");
  const [vis, setVis] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const ouvir = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      setVis(true);
      clearTimeout(t);
      t = setTimeout(() => setVis(false), 1800);
    };
    addEventListener("tt-toast", ouvir);
    return () => removeEventListener("tt-toast", ouvir);
  }, []);
  return (
    <div className={`toast ${vis ? "show" : ""}`} role="status" aria-live="polite">
      {msg}
    </div>
  );
}
