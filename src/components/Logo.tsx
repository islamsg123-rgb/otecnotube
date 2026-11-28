import Link from "next/link";

/** Ícone oficial do O Tecnotube: T branco com cortes inclinados sobre degradê azul (mesmo desenho de public/icone.svg). */
export function IconeMarca({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tt-degrade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f7dff" />
          <stop offset="1" stopColor="#0a3fb8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#tt-degrade)" />
      <path d="M11 13H52L46 24H11Z" fill="#fff" />
      <path d="M22 24H34V44L22 52Z" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="O Tecnotube, início">
      <IconeMarca />
      <span className="logo-nome">
        <small>O</small>Tecno<b>tube</b>
      </span>
    </Link>
  );
}
