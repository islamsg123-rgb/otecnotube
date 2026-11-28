import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { videosDoCanal } from "@/lib/youtube";
import { lerLinkInstagram, type VideoInstagram } from "@/lib/instagram";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";
import { CartaoVideo, GradeReels } from "@/components/Videos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Vídeos", alternates: { canonical: "/videos/" } };

export default async function Videos() {
  const config = await configuracoes();
  const videos = await videosDoCanal(config.youtubeCanalId);
  const insta = (config.instagramVideos ?? []).map(lerLinkInstagram).filter(Boolean) as VideoInstagram[];
  const reels = insta.map((v) => ({ v, legenda: config.instagramLegendas?.[v.codigo] }));
  const perfil = { usuario: config.instagramUsuario || undefined, foto: config.instagramFoto || undefined };
  return (
    <div className="col">
      {insta.length > 0 && (
        <section>
          <CabecalhoSecao titulo="No Instagram" h1={!videos.length} />
          <GradeReels itens={reels} perfil={perfil} />
        </section>
      )}
      {(videos.length > 0 || !insta.length) && (
        <section>
          <CabecalhoSecao titulo="Vídeos do canal" h1={!insta.length} />
          {videos.length ? (
            <div className="cat-grid">
              {videos.map((v) => (
                <CartaoVideo key={v.id} v={v} />
              ))}
            </div>
          ) : (
            <Vazio titulo="Vídeos em breve" texto="Os vídeos do YouTube e do Instagram aparecem aqui assim que forem ligados no painel." icone="play" />
          )}
        </section>
      )}
    </div>
  );
}
