-- O Tecnotube: estrutura do banco. Rodar no Supabase > SQL Editor (uma vez).

create table if not exists categorias (
  id bigserial primary key,
  slug text not null unique,
  nome text not null,
  curto text,
  descricao text,
  cor text not null default '#0b63f6',
  cor2 text not null default '#5fd0ff',
  icone text not null default 'grid',
  ordem int not null default 0,
  wp_id bigint unique
);

create table if not exists posts (
  id bigserial primary key,
  wp_id bigint unique,
  -- 'post' = matéria; 'pagina' = página fixa (Sobre, Contato, Política de Privacidade)
  tipo text not null default 'post' check (tipo in ('post', 'pagina')),
  titulo text not null,
  slug text not null,
  -- Endereço exato da matéria (ex.: /2024/05/meu-post/). É o que garante que as URLs antigas continuem iguais.
  caminho text not null unique,
  resumo text,
  conteudo text not null default '',
  capa_url text,
  capa_alt text,
  categoria_id bigint references categorias(id) on delete set null,
  tags text[] not null default '{}',
  autor text,
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  publicado_em timestamptz,
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  destaque boolean not null default false,
  em_alta boolean not null default false,
  seo_titulo text,
  seo_descricao text,
  video_url text,
  visualizacoes bigint not null default 0
);
create index if not exists posts_publicados on posts (status, publicado_em desc);
create index if not exists posts_categoria on posts (categoria_id, publicado_em desc);
create index if not exists posts_tags on posts using gin (tags);

-- Visualizações por dia (para o "Em alta").
create table if not exists visualizacoes_dia (
  post_id bigint not null references posts(id) on delete cascade,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  total int not null default 0,
  primary key (post_id, dia)
);

create or replace function registrar_visualizacao(p_post bigint) returns void
language sql as $$
  update posts set visualizacoes = visualizacoes + 1 where id = p_post;
  insert into visualizacoes_dia (post_id, dia, total)
  values (p_post, (now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (post_id, dia) do update set total = visualizacoes_dia.total + 1;
$$;

-- Mais lidos dos últimos N dias (marcados "em alta" no painel vêm primeiro).
create or replace function mais_lidos(p_dias int, p_limite int)
returns table (id bigint, pontos bigint)
language sql stable as $$
  select p.id,
         (case when p.em_alta then 1000000000000 else 0 end) + coalesce(sum(v.total), 0) * 1000000 + least(p.visualizacoes, 999999) as pontos
  from posts p
  left join visualizacoes_dia v
    on v.post_id = p.id and v.dia >= (now() at time zone 'America/Sao_Paulo')::date - (p_dias - 1)
  where p.status = 'publicado' and p.tipo = 'post' and p.publicado_em <= now()
    and (p.em_alta or p.publicado_em > now() - make_interval(days => greatest(p_dias, 7)))
  group by p.id
  order by pontos desc, p.publicado_em desc
  limit p_limite;
$$;

-- Redirecionamentos 301 (URL antiga -> nova).
create table if not exists redirecionamentos (
  origem text primary key,
  destino text not null,
  criado_em timestamptz not null default now()
);

create table if not exists configuracoes (
  chave text primary key,
  valor jsonb not null
);

create table if not exists newsletter (
  email text primary key,
  criado_em timestamptz not null default now()
);

-- Segurança: o site usa só a chave secreta (service_role) no servidor.
alter table categorias enable row level security;
alter table posts enable row level security;
alter table visualizacoes_dia enable row level security;
alter table redirecionamentos enable row level security;
alter table configuracoes enable row level security;
alter table newsletter enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- Ninguém de fora chama as funções direto (só o servidor do site).
revoke execute on function registrar_visualizacao(bigint), mais_lidos(int, int) from public, anon, authenticated;

-- Imagens (capas e fotos das matérias): bucket público "imagens".
insert into storage.buckets (id, name, public) values ('imagens', 'imagens', true)
on conflict (id) do nothing;
