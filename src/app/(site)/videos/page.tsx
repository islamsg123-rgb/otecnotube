import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { videosDoCanal } from "@/lib/youtube";
import { lerLinkInstagram, type VideoInstagram } from "@/lib/instagram";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";
import { CartaoVideo, GradeReels } from "@/components/Videos";
import { dadosInstagram } from "@/lib/instagram-dados";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Vídeos", alternates: { canonical: "/videos/" } };

export default async function Videos() {
  const config = await configuracoes();
  const videos = await videosDoCanal(config.youtubeCanalId);
  const insta = (config.instagramVideos ?? []).map(lerLinkInstagram).filter(Boolean) as VideoInstagram[];
  const reels = await Promise.all(
    insta.map(async (v) => {
      const d = await dadosInstagram(v);
      return { v, usuario: d.usuario, legenda: d.legenda, temCapa: !!d.capa, temFoto: !!d.foto };
    }),
  );
  return (
    <div className="col">
      {insta.length > 0 && (
        <section>
          <CabecalhoSecao titulo="No Instagram" h1={!videos.length} />
          <GradeReels itens={reels} />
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
