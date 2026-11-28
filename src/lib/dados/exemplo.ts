import type { Categoria, Post } from "../tipos";

/** Conteúdo de EXEMPLO usado só no modo demonstração (sem Supabase). Será trocado pelas matérias reais. */

export const CATEGORIAS_EXEMPLO: Categoria[] = [
  { id: 1, slug: "celulares", nome: "Celulares", curto: null, icone: "phone", cor: "#0b63f6", cor2: "#5fd0ff" },
  { id: 2, slug: "games", nome: "Games", curto: null, icone: "game", cor: "#6a2cf5", cor2: "#ff4fd8" },
  { id: 3, slug: "inteligencia-artificial", nome: "Inteligência Artificial", curto: "IA", icone: "ai", cor: "#0d7a6b", cor2: "#6dffb8" },
  { id: 4, slug: "hardware", nome: "Hardware", curto: null, icone: "chip", cor: "#1d2a44", cor2: "#4d8dff" },
  { id: 5, slug: "ciencia", nome: "Ciência", curto: null, icone: "rocket", cor: "#14143a", cor2: "#ff8a3d" },
  { id: 6, slug: "seguranca", nome: "Segurança", curto: null, icone: "shield", cor: "#7a1230", cor2: "#ff5a1f" },
  { id: 7, slug: "carros", nome: "Carros", curto: null, icone: "car", cor: "#2f3a4a", cor2: "#ffd24d" },
  { id: 8, slug: "streaming", nome: "Streaming", curto: null, icone: "tv", cor: "#8a0f0f", cor2: "#ff6b6b" },
].map((c, i) => ({ ...c, descricao: null, ordem: i, wpId: null }));

const BASE: [number, string, string, number, number][] = [
  [1, "Celular intermediário com bateria de 6.000 mAh chega ao Brasil: vale a pena?", "Testamos por uma semana o aparelho que promete dois dias longe da tomada sem pesar no bolso.", 25, 48200],
  [3, "Como usar assistentes de IA para organizar e-mails e agenda sem perder privacidade", "Um passo a passo com as configurações que você deve revisar antes de dar acesso à sua conta.", 60, 39700],
  [2, "Os 10 jogos mais aguardados de dezembro para PC e consoles", "Lançamentos de fim de ano, datas confirmadas e o que já sabemos de cada um.", 120, 35100],
  [6, "Golpe do falso suporte no WhatsApp volta a circular; saiba como se proteger", "Criminosos se passam por atendentes de bancos e lojas. Veja os sinais de alerta.", 180, 61900],
  [4, "Placa de vídeo de entrada ou console? Fizemos as contas para quem quer jogar em 2027", "Comparamos preço, desempenho e custo por ano para ajudar na escolha.", 240, 22400],
  [5, "Telescópio registra a imagem mais nítida já feita de uma galáxia em formação", "Astrônomos explicam o que a nova observação revela sobre o universo primitivo.", 300, 18300],
  [8, "Lançamentos da semana nos streamings: séries, filmes e documentários", "A lista completa do que chega aos principais serviços até domingo.", 360, 27600],
  [7, "Carros elétricos mais baratos do Brasil: lista atualizada com preços e autonomia", "Do compacto urbano ao SUV, veja quanto custa entrar no mundo elétrico.", 480, 31000],
  [1, "5 configurações escondidas do Android que deixam o celular mais rápido", "Ajustes simples nas opções do desenvolvedor e na bateria que fazem diferença.", 540, 52800],
  [3, "Ferramentas de IA para criar vídeos curtos: testamos as gratuitas", "Qualidade, limites do plano grátis e para quem cada uma serve.", 660, 15500],
  [2, "Review: novo controle sem fio aposta em gatilhos ajustáveis e bateria longa", "Ergonomia, latência e acabamento depois de 30 horas de jogo.", 1500, 12900],
  [4, "SSD NVMe ou SATA: qual escolher para dar vida nova ao PC antigo", "Entenda as diferenças e veja quando o upgrade realmente compensa.", 1700, 19800],
];

const TEXTO = `<p>Este é um texto de exemplo. Quando as matérias do O Tecnotube forem importadas do WordPress, cada artigo aparece aqui com as imagens, vídeos e links originais, no mesmo endereço de antes, para não perder posição no Google.</p>
<p>O leitor tem barra de progresso no topo, pode aumentar a letra, salvar para ler depois e compartilhar direto no WhatsApp ou nas redes sociais.</p>
<h2>O que muda para quem lê</h2>
<p>As páginas abrem rápido no celular, com abas embaixo como um aplicativo. No computador, o menu fica no topo e a lateral mostra as mais lidas.</p>
<blockquote>Blocos como este destacam citações e frases importantes dentro da matéria.</blockquote>
<p>Reviews podem ter ficha técnica, nota final e prós e contras. Tutoriais podem ter passo a passo numerado.</p>
<ul><li>Primeiro item de uma lista</li><li>Segundo item de uma lista</li></ul>
<p>Os anúncios do AdSense entram no meio e no fim do texto, longe dos botões, como pede a política do Google.</p>`;

export function postsExemplo(agora = Date.now()): Post[] {
  return BASE.map(([cat, titulo, resumo, minAtras, views], i) => {
    const slug = titulo
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70)
      .replace(/-$/, "");
    const data = new Date(agora - minAtras * 60000).toISOString();
    return {
      id: i + 1,
      wpId: null,
      tipo: "post",
      titulo,
      slug,
      caminho: `/${slug}/`,
      resumo,
      conteudo: TEXTO,
      capaUrl: null,
      capaAlt: null,
      categoriaId: cat,
      tags: ["Tecnologia", "Novidades"],
      autor: i % 2 ? "Equipe Tecnotube" : "Redação Tecnotube",
      status: "publicado",
      publicadoEm: data,
      atualizadoEm: data,
      destaque: i < 3,
      emAlta: false,
      seoTitulo: null,
      seoDescricao: null,
      videoUrl: null,
      visualizacoes: views,
      fixado: false,
      posicao: null,
    };
  });
}
