import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";

const titulo = Sora({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--fonte-titulo", display: "swap" });
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.nome} | Notícias de tecnologia`, template: `%s | ${SITE.nome}` },
  description: SITE.descricao,
  icons: { icon: "/icone.svg" },
  alternates: { types: { "application/rss+xml": "/feed/" } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b1530" },
    { media: "(prefers-color-scheme: dark)", color: "#050a16" },
  ],
};

// Aplica o tema escolhido pelo leitor antes de pintar a tela (evita "piscar" claro/escuro).
const scriptTema = `try{var t=localStorage.getItem("tt_tema");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
