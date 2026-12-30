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
  // Deixa o Google mostrar a imagem grande (exigência do Discover) e o resumo inteiro.
  robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { siteName: SITE.nome, locale: "pt_BR", type: "website", images: [{ url: "/icone-512.png", width: 512, height: 512 }] },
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
        {/* Ícones direto no cabeçalho: pelo "metadata", o Next os manda no corpo das páginas dinâmicas (painel) e o iPhone não acha ao adicionar à Tela de Início. */}
        <link rel="icon" href="/icone.svg" type="image/svg+xml" />
        <link rel="icon" href="/icone-512.png" type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href="/icone-iphone.png" sizes="180x180" />
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
