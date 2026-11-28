# O Tecnotube — site novo

Site de notícias com cara de app (abas embaixo no celular, menu no topo no computador) e painel próprio para publicar.
Feito do mesmo jeito do site da Tecpro: **Next.js + Supabase + Vercel**.

## Rodar no computador
```bash
npm install
npm run dev      # abre em http://localhost:3000  (painel: /admin)
```
Sem o Supabase configurado, roda em **modo demonstração**: matérias de exemplo e painel liberado para `admin@demo.tecnotube`.

## Colocar no ar (resumo)
1. Criar um projeto no **Supabase** e rodar `supabase/migrations/0001_estrutura.sql` no SQL Editor.
2. Em Authentication > URL Configuration, colocar o endereço do site e `https://SEU-DOMINIO/admin/auth/callback/` nas URLs permitidas.
3. Importar o repositório na **Vercel** e cadastrar as variáveis do `.env.example`.
4. Entrar em `/admin`, ir em **Configurações** e escolher o mesmo formato de link permanente do WordPress.
5. Importar as matérias (ver abaixo), conferir, e só então apontar o domínio para a Vercel.

**Como está montado hoje:** Supabase projeto `otecnotube` (região São Paulo) e Vercel projeto `otecnotube` no time tecpro-site.
Enquanto o PR #1 não entra na `main`, a Vercel publica a branch `fundacao-site` como produção
(Settings > Environments > Production). Depois do merge, voltar para `main`.

## Onde mexer
- Cores e visual: `src/app/globals.css` (variáveis no topo, claro e escuro)
- Logo: `src/components/Logo.tsx`, `public/logo.svg` e `public/icone.svg` (provisórios)
- Páginas do site: `src/app/(site)/` · Painel: `src/app/admin/`
- Banco: `src/lib/dados/` (Supabase e versão de demonstração)

## Como os endereços continuam iguais ao WordPress
- Cada matéria guarda o **endereço exato** (`caminho`). Na importação ele é copiado do link original, então
  `otecnotube.com/2024/05/minha-materia/` continua no mesmo lugar, seja qual for o formato usado no WordPress.
- Matérias novas seguem o formato escolhido em Configurações (mesmas tags do WordPress: `%postname%`, `%year%`, `%category%`…).
- Também funcionam: editorias `/category/nome/`, tags `/tag/nome/`, páginas `/page/2/`, `/?p=123`, `/?s=busca`,
  `/feed/`, `/materia/amp/` (leva para a matéria), sitemaps antigos do Yoast/Rank Math (levam ao `/sitemap.xml`)
  e imagens em `/wp-content/uploads/...` (servidas do Supabase depois de copiadas).
- Mudou o endereço de uma matéria publicada? O antigo passa a redirecionar sozinho. Outros casos: painel › Redirecionamentos.

## Importar do WordPress
No WordPress: **Ferramentas › Exportar › Todo o conteúdo**. Depois:
- **Pelo painel** (`/admin/importar/`): para arquivos até ~4 MB. Marque “só conferir” na primeira vez.
- **Pelo computador** (arquivos grandes e para copiar as imagens), com o `.env.local` preenchido:
  ```bash
  npm run importar -- exportacao.xml --simular          # só confere
  npm run importar -- exportacao.xml --baixar-imagens   # importa e copia as imagens para o Supabase
  ```
  Para copiar as imagens, o WordPress precisa ainda estar no ar. Pode rodar quantas vezes quiser: nada duplica.

O importador traz: título, texto (convertendo parágrafos, legendas e vídeos do YouTube), resumo, autor, datas,
editorias (com a principal do Yoast/Rank Math), tags, imagem destacada, título e descrição de SEO (Yoast, Rank Math, AIOSEO)
e as páginas fixas (Sobre, Contato, Política de Privacidade).

## SEO e AdSense
- Título e descrição por matéria, link canônico, Open Graph, dados estruturados `NewsArticle` + trilha.
- `/sitemap.xml`, `/news-sitemap.xml` (Google Notícias), `/robots.txt`, `/feed/`.
- `/ads.txt` gerado a partir do código do AdSense salvo no painel.
- Anúncios em 4 posições (início, meio e fim da matéria, lateral), com espaço reservado para a página não “pular”.
  Nenhum fica perto das abas de baixo. Nos anúncios automáticos, deixe a âncora **no topo**.
