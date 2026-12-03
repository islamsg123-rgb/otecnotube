import type { Metadata } from "next";
import { configuracoes } from "@/lib/dados";
import { videosDoCanal } from "@/lib/youtube";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";
import { GradeVideos } from "@/components/Videos";

// O feed do YouTube é lido de novo a cada 15 min (a página acompanha). Vídeo novo aparece em até ~15-20 min.
export const revalidate = 1800;
export const metadata: Metadata = { title: "Vídeos", alternates: { canonical: "/videos/" } };

export default async function Videos() {
  const config = await configuracoes();
  const videos = await videosDoCanal(config.youtubeCanalId, config.youtubeDesde);
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Vídeos" h1 />
        {videos.length ? (
          <GradeVideos itens={videos.map(({ id, titulo, publicadoEm, short, descricao }) => ({ id, titulo, publicadoEm, short, descricao }))} />
        ) : (
          <Vazio titulo="Vídeos em breve" texto="Os vídeos novos do nosso canal no YouTube aparecem aqui sozinhos." icone="play" />
        )}
      </section>
    </div>
  );
}
