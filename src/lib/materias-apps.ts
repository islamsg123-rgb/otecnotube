/**
 * Matérias de cada app da aba Apps. Na vitrine (/apps/), tocar num app abre a matéria dele;
 * o botão para usar o app de verdade fica no fim da matéria. Entre as partes (secoes) entram
 * os anúncios, então cada matéria tem 5 partes = 4 anúncios no meio do texto.
 */
export interface MateriaApp {
  slug: string;
  /** Endereço da matéria. */
  caminho: string;
  /** Endereço do app. */
  appCaminho: string;
  /** Nome do app no funil do painel (alvo do evento = `${app}:...`). */
  app: "curriculo" | "foto-3x4";
  editoria: string;
  titulo: string;
  resumo: string;
  descricao: string;
  publicadoEm: string;
  atualizadoEm: string;
  tags: string[];
  secoes: string[];
  cta: { titulo: string; texto: string; botao: string };
}

export const MATERIAS_APPS: MateriaApp[] = [
  {
    slug: "curriculo",
    caminho: "/guia/curriculo/",
    appCaminho: "/apps/curriculo/",
    app: "curriculo",
    editoria: "Empregos e Carreira",
    titulo: "Currículo que passa na triagem: o que o recrutador olha primeiro e os erros que eliminam candidatos",
    resumo:
      "Antes de alguém ler o seu currículo com calma, ele passa por uma olhada rápida e, muitas vezes, por um sistema automático. Veja o que pesa nessa hora, os erros mais comuns e como deixar o seu pronto para enviar.",
    descricao:
      "O que o recrutador olha primeiro no currículo, como funcionam os sistemas de triagem das vagas e os erros que eliminam candidatos. Dicas para primeiro emprego e checklist antes de enviar.",
    publicadoEm: "2026-12-15T12:00:00-03:00",
    atualizadoEm: "2026-12-15T12:00:00-03:00",
    tags: ["currículo", "emprego", "carreira", "vagas"],
    secoes: [
      `<p>Mandar currículo para uma vaga e nunca receber resposta é uma das coisas mais frustrantes de quem está procurando emprego. Na maioria das vezes, o problema não é falta de capacidade: é o currículo que não conseguiu passar pela primeira peneira.</p>
<p>E essa peneira é rápida. Um estudo da plataforma de recrutamento americana Ladders, que acompanhou o olhar de recrutadores com rastreamento ocular, mediu cerca de <strong>7 segundos</strong> na primeira leitura de cada currículo. Nesse tempo, a pessoa decide se aquele papel vai para a pilha do "vamos conversar" ou para a do "obrigado, mas não".</p>
<p>A boa notícia é que dá para preparar o currículo justamente para esses segundos. Abaixo, você entende o que o recrutador procura logo de cara, como funcionam os sistemas automáticos que muitas empresas usam e quais erros mais eliminam candidatos, inclusive quem está atrás do primeiro emprego.</p>
<h2>O que o recrutador olha nos primeiros segundos</h2>
<p>A primeira olhada quase sempre segue o mesmo caminho: o topo da página, o cargo mais recente e as datas. Por isso, a parte de cima do currículo vale ouro. Nela precisam estar, sem enfeite:</p>
<ul>
<li><strong>Nome completo</strong>, em destaque;</li>
<li><strong>Telefone com WhatsApp e e-mail</strong> que você realmente olha;</li>
<li><strong>Cidade e estado</strong> (o endereço completo não é necessário);</li>
<li><strong>O cargo ou área que você busca</strong>, em uma linha;</li>
<li><strong>Um resumo curto</strong>, de duas a quatro linhas, dizendo o que você sabe fazer e o que já fez.</li>
</ul>`,
      `<p>Depois do topo, o olhar desce para a experiência mais recente: qual era o cargo, em que empresa e por quanto tempo. Se essa informação estiver escondida no meio de um parágrafo longo, ela simplesmente não é vista.</p>
<h2>Antes do recrutador, um robô pode ler o seu currículo</h2>
<p>Muitas empresas, principalmente as maiores, recebem centenas de candidaturas por vaga. Para dar conta, usam plataformas de recrutamento (como a Gupy, muito comum no Brasil) que organizam os candidatos e ajudam a filtrar quem combina mais com a vaga. Esses sistemas são conhecidos pela sigla em inglês ATS.</p>
<p>Na prática, isso muda três coisas no jeito de montar o currículo:</p>
<ul>
<li><strong>Use as palavras da vaga.</strong> Se o anúncio pede "atendimento ao cliente" e "pacote Office", escreva exatamente esses termos onde eles forem verdade para você. Sinônimos criativos podem não ser reconhecidos.</li>
<li><strong>Evite colunas, tabelas e texto dentro de imagens.</strong> Currículos muito "desenhados" às vezes são lidos fora de ordem pelo sistema, e informações importantes se perdem.</li>
<li><strong>Prefira títulos simples</strong>, como "Experiência", "Formação" e "Cursos". O sistema e o recrutador encontram tudo mais rápido.</li>
</ul>
<p>Uma dica que ajuda muito: guarde uma versão base do currículo e faça pequenos ajustes para cada vaga, trocando o cargo do topo e as palavras-chave do resumo. Dá cinco minutos de trabalho e aumenta bastante a chance de aparecer bem posicionado.</p>`,
      `<h2>Os erros que mais eliminam candidatos</h2>
<p>Alguns deslizes parecem pequenos, mas fazem o currículo ser descartado mesmo quando a pessoa teria o perfil da vaga. Os mais comuns são:</p>
<ol>
<li><strong>Erros de português.</strong> Para muitos recrutadores, é sinal de descuido. Leia em voz alta antes de enviar ou peça para alguém revisar.</li>
<li><strong>E-mail pouco profissional.</strong> Endereços com apelidos ou piadas passam má impressão. Crie um só para vagas, com nome e sobrenome.</li>
<li><strong>Currículo longo demais.</strong> Para a maioria das vagas, uma página basta. Duas, só para quem tem muitos anos de experiência relevante.</li>
<li><strong>Listar tarefas em vez de resultados.</strong> "Responsável pelo caixa" diz pouco. "Fechava o caixa sem diferenças e atendia cerca de 80 clientes por dia" mostra o seu valor.</li>
<li><strong>Datas confusas ou faltando.</strong> Coloque mês e ano de entrada e saída. Buracos não precisam ser escondidos, mas é bom saber explicá-los na entrevista.</li>
<li><strong>Informações que não ajudam.</strong> CPF, RG, número de filhos, religião e estado civil não precisam estar no currículo. Eles só ocupam espaço e expõem seus dados.</li>
<li><strong>Foto inadequada.</strong> No Brasil, a foto não é obrigatória. Se a vaga pedir, use uma foto simples, de frente e com fundo claro, nada de recortes de festa.</li>
<li><strong>Objetivo genérico.</strong> "Busco crescer profissionalmente" vale para qualquer pessoa. Diga a área e o tipo de vaga.</li>
<li><strong>Informação falsa ou exagerada.</strong> Inglês "fluente" que não se sustenta numa conversa de dois minutos derruba a candidatura na entrevista.</li>
<li><strong>Arquivo com nome estranho.</strong> "curriculo_final_v3_agoravai.docx" não ajuda. Use "Curriculo-Nome-Sobrenome.pdf".</li>
</ol>`,
      `<h2>Nunca trabalhou? O currículo de primeiro emprego também chama atenção</h2>
<p>Quem está começando costuma achar que não tem nada para colocar no currículo. Não é verdade: o recrutador de uma vaga de jovem aprendiz, estágio ou primeiro emprego já espera pouca ou nenhuma experiência formal. O que ele procura é sinal de responsabilidade e vontade de aprender.</p>
<p>Por isso, vale incluir:</p>
<ul>
<li><strong>Escolaridade</strong>, com o ano em que você está ou a previsão de conclusão;</li>
<li><strong>Cursos livres e online</strong>, inclusive os gratuitos, como informática, Excel, atendimento e idiomas;</li>
<li><strong>Trabalho voluntário</strong>, atividades na igreja, no grêmio da escola ou em projetos do bairro;</li>
<li><strong>"Bicos" e ajuda em negócio da família</strong>, como vender doces, ajudar numa loja ou cuidar das redes sociais de alguém;</li>
<li><strong>Habilidades práticas</strong>, como digitação, uso de redes sociais, organização e facilidade para falar com o público.</li>
</ul>
<p>Coloque a formação e os cursos logo depois do resumo, já que eles são o seu ponto mais forte neste momento. E no resumo, seja direto: "Estudante do 3º ano do ensino médio, com curso de informática e atendimento, buscando a primeira oportunidade como jovem aprendiz na área administrativa".</p>
<h2>Como escrever as experiências do jeito certo</h2>
<p>Uma fórmula simples funciona bem para cada experiência: <strong>verbo de ação + o que você fazia + resultado</strong>. Por exemplo: "Organizei o estoque da loja e reduzi o tempo de reposição das prateleiras" ou "Atendi clientes pelo WhatsApp e ajudei a aumentar as vendas da loja no fim de ano".</p>
<p>Se você não tem números exatos, use estimativas honestas ("cerca de", "em média"). Números chamam atenção porque mostram tamanho e responsabilidade.</p>`,
      `<h2>Checklist antes de enviar</h2>
<p>Antes de mandar o currículo, passe por esta lista rápida:</p>
<ul>
<li>Nome, telefone com WhatsApp, e-mail e cidade estão no topo e corretos?</li>
<li>O cargo do topo e o resumo combinam com a vaga que você vai enviar?</li>
<li>As palavras-chave do anúncio da vaga aparecem no seu texto?</li>
<li>Cabe em uma página (ou duas, se tiver muita experiência)?</li>
<li>Tem mês e ano em todas as experiências e cursos?</li>
<li>O texto foi revisado, sem erro de digitação?</li>
<li>O arquivo está em <strong>PDF</strong>, com o seu nome no título?</li>
</ul>
<p>O PDF é o formato mais seguro: ele não desconfigura quando abre em outro computador ou no celular do recrutador. Se a vaga for pelo WhatsApp, mande o arquivo junto com uma mensagem curta e educada dizendo para qual vaga você está se candidatando.</p>
<h2>Faça o seu agora, de graça e pelo celular</h2>
<p>Se você não tem computador ou não sabe por onde começar a montar o currículo, o Tecnotube tem um gerador gratuito que segue todas as dicas desta matéria. Você escreve do seu jeito, como se estivesse contando para alguém, e a inteligência artificial transforma o texto em linguagem profissional. Depois é só escolher um dos modelos prontos, que são simples e fáceis de ler pelos sistemas de triagem, e baixar o PDF.</p>
<p>Não precisa criar conta, e os seus dados ficam guardados só no seu aparelho.</p>`,
    ],
    cta: {
      titulo: "Gerador de currículo com IA",
      texto: "Monte o seu em poucos minutos, escolha o modelo e baixe o PDF grátis, sem cadastro.",
      botao: "Usar o gerador de currículo",
    },
  },
  {
    slug: "foto-3x4",
    caminho: "/guia/foto-3x4/",
    appCaminho: "/apps/foto-3x4/",
    app: "foto-3x4",
    editoria: "Serviços Digitais",
    titulo: "Foto 3x4: medidas certas, regras de uma boa foto e como tirar a sua em casa pelo celular",
    resumo:
      "Ainda pedem foto 3x4 para matrícula, crachá, carteirinha e muitos cadastros. Veja o tamanho exato, quando o documento já tira a foto na hora, as regras para não ter a foto recusada e o passo a passo para fazer a sua em casa.",
    descricao:
      "Tamanho da foto 3x4 em centímetros, onde ainda pedem, regras para não ter a foto recusada, medidas da foto 5x7 e do visto americano, e como tirar e imprimir a foto 3x4 em casa pelo celular.",
    publicadoEm: "2026-12-15T12:00:00-03:00",
    atualizadoEm: "2026-12-15T12:00:00-03:00",
    tags: ["foto 3x4", "documentos", "celular", "dicas"],
    secoes: [
      `<p>Com tanta coisa resolvida pelo celular, parece estranho, mas a velha foto 3x4 continua sendo pedida em muitos lugares. Matrícula na escola ou na faculdade, crachá da empresa, carteirinha de estudante, ficha de admissão, carteira de conselho profissional e inscrição em alguns cursos e concursos são exemplos comuns.</p>
<p>E sempre aparece a mesma dúvida na hora: qual é o tamanho certo, a foto pode ser de celular, precisa ser em fundo branco? Abaixo você encontra as respostas e um passo a passo para tirar e imprimir a sua foto em casa, sem pagar caro.</p>
<h2>Qual é o tamanho da foto 3x4</h2>
<p>O nome já diz: a foto 3x4 tem <strong>3 centímetros de largura por 4 centímetros de altura</strong>, sempre em pé (formato retrato). Em milímetros, são 30 x 40 mm.</p>
<p>Para comparar, uma foto comum de revelação (10x15 cm) cabe com folga várias fotos 3x4. É por isso que as gráficas costumam entregar uma folha com 6 a 9 fotos iguais para você recortar.</p>`,
      `<h2>RG, CNH e passaporte: a foto costuma ser tirada na hora</h2>
<p>Antes de sair correndo para tirar foto, vale saber: nos principais documentos oficiais, a foto normalmente é feita no próprio atendimento.</p>
<ul>
<li><strong>Carteira de Identidade Nacional (CIN, o novo RG):</strong> na maioria dos estados, a foto é tirada no posto de atendimento, junto com as digitais. Alguns lugares ainda pedem foto impressa, então confira no site do órgão do seu estado antes de ir.</li>
<li><strong>CNH:</strong> a foto e a assinatura são coletadas pelo Detran, na etapa de biometria.</li>
<li><strong>Passaporte:</strong> a Polícia Federal tira a foto no posto, no dia do atendimento.</li>
</ul>
<p>Ou seja, a foto 3x4 impressa é mais necessária para cadastros de escolas, empresas, clubes, conselhos e documentos internos, que ainda trabalham com papel ou pedem a foto digital no tamanho certo.</p>
<h2>As regras de uma boa foto 3x4</h2>
<p>Cada lugar pode ter uma exigência própria, mas a maioria segue o padrão das fotos de documento. Para não ter a foto recusada:</p>
<ul>
<li><strong>Fundo branco ou bem claro</strong>, liso, sem objetos atrás;</li>
<li><strong>Rosto de frente</strong>, olhando para a câmera, com os ombros aparecendo;</li>
<li><strong>Expressão neutra</strong>, de boca fechada;</li>
<li><strong>Sem boné, chapéu ou óculos escuros</strong>; óculos de grau podem ser aceitos em muitos casos, desde que sem reflexo nas lentes;</li>
<li><strong>Boa luz</strong>, sem sombra no rosto ou no fundo;</li>
<li><strong>Foto recente</strong>, que mostre como você está hoje;</li>
<li><strong>Nada de filtros</strong>, efeitos de beleza ou recortes de outras fotos.</li>
</ul>`,
      `<h2>Outros tamanhos que também aparecem</h2>
<p>Nem toda foto de documento é 3x4. Os formatos que mais aparecem por aqui são:</p>
<ul>
<li><strong>Foto 5x7:</strong> 5 cm de largura por 7 cm de altura. Ainda é pedida em alguns cadastros, certificados e documentos de instituições.</li>
<li><strong>Visto americano:</strong> foto quadrada de <strong>5 x 5 cm</strong> (2 x 2 polegadas), com fundo branco. Pelas regras do Departamento de Estado dos EUA, a foto deve ter sido tirada nos últimos seis meses e <strong>não pode ter óculos</strong>, nem de grau. Ela é enviada em formato digital no formulário do visto.</li>
<li><strong>Foto de perfil profissional:</strong> para LinkedIn, currículo (quando pedirem) e crachás digitais. Aqui as regras são mais livres, mas a mesma ideia de rosto de frente, luz boa e fundo limpo deixa a foto com cara profissional.</li>
</ul>
<p>Na dúvida, confira sempre a orientação de quem está pedindo a foto. Algumas instituições aceitam a foto enviada por e-mail ou por um site, e aí o que importa é o formato do arquivo e o tamanho máximo em megabytes.</p>`,
      `<h2>Como tirar a foto 3x4 em casa pelo celular</h2>
<p>A câmera do celular é mais do que suficiente para uma foto de documento. O segredo está na luz e na posição. Siga este passo a passo:</p>
<ol>
<li><strong>Escolha uma parede clara e lisa</strong>, de preferência branca, sem quadros ou tomadas aparecendo.</li>
<li><strong>Use luz natural.</strong> Fique de frente para uma janela durante o dia, sem sol batendo direto no rosto. Evite a luz do teto, que cria sombra embaixo dos olhos.</li>
<li><strong>Afaste-se um pouco da parede</strong>, uns 50 cm, para a sua sombra não aparecer no fundo.</li>
<li><strong>Peça para alguém tirar a foto</strong> com a câmera traseira, que costuma ter mais qualidade. Se for selfie, apoie o celular e use o temporizador.</li>
<li><strong>Deixe a câmera na altura dos olhos</strong> e a cerca de um braço e meio de distância. Muito perto, o rosto fica deformado; de cima ou de baixo, a foto fica torta.</li>
<li><strong>Não use zoom, filtro nem modo retrato</strong>. O modo retrato borra o fundo e pode cortar parte do cabelo.</li>
<li><strong>Tire várias fotos</strong> e escolha a mais nítida, com os olhos bem abertos.</li>
</ol>
<p>Depois, a foto precisa ser recortada exatamente no tamanho certo, com o rosto centralizado e na altura correta. Fazer isso à mão num editor comum dá trabalho, e é aí que muita gente desiste e vai para a gráfica.</p>`,
      `<h2>Como imprimir sem errar o tamanho</h2>
<p>Com a folha pronta, você tem duas opções baratas:</p>
<ul>
<li><strong>Revelar como foto 10x15</strong> em lojas de fotografia, farmácias com quiosque de revelação ou apps de revelação. Uma folha 10x15 com várias fotos 3x4 costuma custar bem menos do que pagar a foto no estúdio.</li>
<li><strong>Imprimir em casa ou na gráfica, em folha A4</strong>, de preferência em papel fotográfico.</li>
</ul>
<p>O cuidado mais importante: na hora de imprimir, deixe a escala em <strong>"Tamanho real" ou 100%</strong>. Se a opção "Ajustar à página" estiver ligada, a impressora aumenta ou diminui as fotos e elas deixam de ter 3x4. Depois, é só recortar com tesoura ou estilete, seguindo as marcas.</p>
<h2>Faça a sua foto 3x4 agora, de graça</h2>
<p>Para não ter trabalho com recorte e medida, o Tecnotube tem um app gratuito de foto 3x4 que faz essa parte por você. Você tira ou escolhe uma foto, ele encontra o rosto, centraliza, deixa o fundo branco e entrega uma folha 10x15 ou A4 pronta para imprimir. Também tem os tamanhos 5x7, visto americano e foto de perfil.</p>
<p>A foto não é enviada para nenhum servidor: tudo acontece no seu próprio celular.</p>`,
    ],
    cta: {
      titulo: "Foto 3x4 pelo celular",
      texto: "Tire uma selfie, o app recorta no tamanho certo com fundo branco e entrega a folha pronta para imprimir.",
      botao: "Usar o app de foto 3x4",
    },
  },
];

export const materiaAppPorSlug = (slug: string) => MATERIAS_APPS.find((m) => m.slug === slug);
export const materiaAppPorApp = (appCaminho: string) => MATERIAS_APPS.find((m) => m.appCaminho === appCaminho);
