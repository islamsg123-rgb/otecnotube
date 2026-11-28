import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { videosDoCanal } from "@/lib/youtube";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";
import { CartaoVideo } from "@/components/Videos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Vídeos", alternates: { canonical: "/videos/" } };

export default async function Videos() {
  const config = await configuracoes();
  const videos = await videosDoCanal(config.youtubeCanalId);
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Vídeos do canal" h1 />
        {videos.length ? (
          <div className="cat-grid">
            {videos.map((v) => (
              <CartaoVideo key={v.id} v={v} />
            ))}
          </div>
        ) : (
          <Vazio titulo="Vídeos em breve" texto="Os vídeos do canal do YouTube aparecem aqui assim que o canal for ligado no painel." icone="play" />
        )}
      </section>
    </div>
  );
}
