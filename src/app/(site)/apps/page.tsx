import type { Metadata } from "next";
import { CabecalhoSecao, Vazio } from "@/components/CartoesPost";

export const metadata: Metadata = {
  title: "Apps",
  description: "Aplicativos úteis do Tecno Tube para resolver coisas do dia a dia.",
  alternates: { canonical: "/apps/" },
};

export default function Apps() {
  return (
    <div className="col">
      <section>
        <CabecalhoSecao titulo="Apps" h1 />
        <Vazio titulo="Apps em breve" texto="Aqui vão ficar os aplicativos do Tecno Tube: ferramentas úteis e gratuitas para resolver coisas do dia a dia, direto no navegador." icone="apps" />
      </section>
    </div>
  );
}
