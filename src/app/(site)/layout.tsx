import Link from "next/link";
import { banco, bancoEmDemonstracao, categoriasVisiveis, configuracoes } from "@/lib/dados";
import { SITE } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { Icone } from "@/components/Icones";
import { AbasInferiores, BotaoSalvos, BotaoTema, Chips, MenuTopo, Ticker } from "@/components/Navegacao";
import { Toast } from "@/components/Toast";
import { Rastreador } from "@/components/Rastreador";
import { AvisoEquipe } from "@/components/AvisoEquipe";
import { AjusteAncora } from "@/components/AjusteAncora";

/** A faixa "Agora" só mostra matéria publicada há até 48 horas. Sem nenhuma, ela some e volta sozinha na próxima publicação. */
const JANELA_AGORA_MS = 48 * 3600 * 1000;

export default async function LayoutSite({ children }: { children: React.ReactNode }) {
  const [cats, config, ultimas] = await Promise.all([categoriasVisiveis(), configuracoes(), banco.listarPublicados({ limite: 5 })]);
  const deAgora = ultimas.posts.filter((p) => p.publicadoEm && Date.now() - new Date(p.publicadoEm).getTime() <= JANELA_AGORA_MS);
  const base = `/${config.baseCategoria}/`;

  return (
    <>
      {config.googleTag && (
        // Só conta visitas no domínio de verdade (o site de teste não entra no Google Analytics).
        <script
          dangerouslySetInnerHTML={{
            __html: `if(/(^|\\.)otecnotube\\.com$/.test(location.hostname)){var s=document.createElement("script");s.async=1;s.src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.googleTag)}";document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",${JSON.stringify(config.googleTag)});}`,
          }}
        />
      )}
      {config.adsenseCliente && (
        // Anúncios só para leitores. Quem é da equipe (abriu o painel neste aparelho ou está logado) vê o site sem anúncios,
        // para não gerar impressões próprias (o AdSense não permite).
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var e=false;try{e=localStorage.getItem("tt-equipe")==="1"}catch(x){}if(!e&&/(^|;\\s*)sb-[^=]+-auth-token/.test(document.cookie))e=true;if(/[?&]semanuncios=1/.test(location.search)){e=true;try{localStorage.setItem("tt-equipe","1")}catch(x){}}if(e){document.documentElement.classList.add("sem-anuncios");return}var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.adsenseCliente)}";document.head.appendChild(s)})()`,
          }}
        />
      )}
      <AvisoEquipe />
      <Rastreador />
      {bancoEmDemonstracao && <div className="aviso-demo">Modo demonstração: matérias de exemplo. O banco de dados ainda não foi ligado.</div>}
      <header className="top">
        <div className="wrap gutter">
          <div className="top-row">
            <Logo />
            <MenuTopo />
            <div className="top-actions">
              <Link href="/busca/" className="icon-btn" aria-label="Buscar">
                <Icone nome="search" />
              </Link>
              <BotaoTema />
              <BotaoSalvos />
            </div>
          </div>
          <Chips itens={[{ href: "/", nome: "Tudo" }, ...cats.map((c) => ({ href: `${base}${c.slug}/`, nome: c.curto || c.nome }))]} />
        </div>
      </header>
      {config.mostrarTicker && <Ticker titulos={deAgora.map((p) => ({ titulo: p.titulo, caminho: p.caminho }))} />}
      <main className="site wrap gutter" id="conteudo">
        {children}
      </main>
      <footer className="rodape">
        <div className="wrap gutter">
          <span>
            © {new Date().getFullYear()} {SITE.nome}
          </span>
          <nav aria-label="Rodapé">
            <Link href="/sobre/">Sobre</Link>
            <Link href="/explorar/">Editorias</Link>
            <Link href="/privacy-policy-2/">Privacidade</Link>
            <Link href="/feed/">RSS</Link>
          </nav>
        </div>
      </footer>
      <AbasInferiores />
      <AjusteAncora />
      <Toast />
    </>
  );
}
