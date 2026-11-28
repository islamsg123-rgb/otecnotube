import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O WordPress usa barra no fim dos endereços (/minha-materia/). Mantemos igual para não perder posição no Google.
  trailingSlash: true,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "8mb" } },

  async rewrites() {
    return {
      beforeFiles: [
        // Links antigos do WordPress: /?p=123 e /?page_id=123 -> matéria certa
        { source: "/", has: [{ type: "query", key: "p" }], destination: "/api/wp/" },
        { source: "/", has: [{ type: "query", key: "page_id" }], destination: "/api/wp/" },
        // Busca do WordPress: /?s=termo
        { source: "/", has: [{ type: "query", key: "s", value: "(?<termo>.*)" }], destination: "/busca/?q=:termo" },
      ],
      // Imagens antigas (/wp-content/uploads/...) e novas (/midia/...) saem do Supabase por rotas próprias com cache na CDN.
      afterFiles: [],
      fallback: [],
    };
  },

  async redirects() {
    return [
      // Sitemaps do Yoast / Rank Math / WordPress -> sitemap novo
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wp-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/post-sitemap:n(\\d*).xml", destination: "/sitemap.xml", permanent: true },
      { source: "/page-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/category-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/news-sitemap.xml/", destination: "/news-sitemap.xml", permanent: true },
      { source: "/feed/rss/", destination: "/feed/", permanent: true },
      { source: "/feed/atom/", destination: "/feed/", permanent: true },
      { source: "/comments/feed/", destination: "/feed/", permanent: true },
      // Páginas e arquivos do WordPress que não existem no site novo -> página inicial
      // Endereço antigo do Blogger que ainda recebe visitas do Google
      { source: "/2025/03/como-tirar-segunda-via-de-certidao.html", destination: "/2026/02/24/como-tirar-segunda-via-de-certidao-online/", permanent: true },
      { source: "/blog/", destination: "/", permanent: true },
      { source: "/news/", destination: "/", permanent: true },
      { source: "/author/:autor/", destination: "/", permanent: true },
      { source: "/:ano(\\d{4})/", destination: "/", permanent: true },
      { source: "/:ano(\\d{4})/:mes(\\d{2})/", destination: "/", permanent: true },
      { source: "/:ano(\\d{4})/:mes(\\d{2})/:dia(\\d{2})/", destination: "/", permanent: true },
      { source: "/wp-admin/:p*", destination: "/admin/", permanent: false },
      { source: "/wp-login.php", destination: "/admin/", permanent: false },
    ];
  },
};

export default nextConfig;
