# Plano da migração do WordPress

## Feito nesta primeira etapa
- Site com o visual aprovado (protótipo): início com destaques, Em alta, Explorar, Vídeos (canal do YouTube), Salvos, busca, modo escuro, matéria com barra de leitura, tamanho da letra, salvar, compartilhar e “Leia também”.
- Painel: matérias (editor com imagens e YouTube, rascunho, agendamento, destaque, em alta, SEO), editorias, redirecionamentos, newsletter, configurações (links permanentes, AdSense, ads.txt, YouTube) e importação do WordPress.
- Endereços idênticos ao WordPress, redirecionamentos 301, sitemap, feed, dados estruturados, ads.txt.

## Falta (precisa do Islam)
1. Formato dos links permanentes do WordPress (Configurações › Links permanentes) — o importador também detecta sozinho.
2. Arquivo de exportação do WordPress (.xml).
3. Logo e cores oficiais.
4. Criar contas/projetos: Supabase e Vercel (ou usar as da Tecpro, em projetos separados).
5. Código do AdSense (ca-pub-…) e os blocos de anúncio.

## Dia da troca (checklist)
1. Importar tudo com `--baixar-imagens` com o WordPress ainda no ar.
2. Conferir no endereço provisório da Vercel: 20 matérias antigas abrindo no mesmo caminho, imagens, editorias.
3. Apontar o domínio para a Vercel.
4. Search Console: reenviar `/sitemap.xml` e `/news-sitemap.xml`; acompanhar erros 404 por 2 semanas e criar redirecionamentos se aparecer algum.
5. AdSense: conferir `/ads.txt` e se os anúncios aparecem.
