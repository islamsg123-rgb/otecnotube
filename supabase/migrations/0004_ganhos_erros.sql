-- O Tecnotube: ganhos do AdSense e páginas com erro (para a Visão geral do painel).
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.

-- 1) Ligações com serviços de fora (ex.: AdSense). O acesso fica cifrado e só o servidor lê.
create table if not exists integracoes (
  chave text primary key,
  valor jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table integracoes enable row level security;

-- 2) Ganhos por dia, copiados do AdSense algumas vezes por dia.
create table if not exists ganhos_dia (
  dia date primary key,
  ganhos numeric(14, 4) not null default 0,
  visualizacoes int not null default 0,
  impressoes int not null default 0,
  cliques int not null default 0,
  moeda text not null default 'BRL',
  atualizado_em timestamptz not null default now()
);
alter table ganhos_dia enable row level security;

-- 3) Endereços que deram "página não encontrada" (para criar redirecionamentos).
create table if not exists erros_404 (
  caminho text primary key,
  vezes int not null default 0,
  origem text,
  primeiro_em timestamptz not null default now(),
  ultimo_em timestamptz not null default now()
);
create index if not exists erros_404_ultimo on erros_404 (ultimo_em desc);
alter table erros_404 enable row level security;

create or replace function registrar_404(p_caminho text, p_origem text)
returns void language sql as $$
  insert into erros_404 (caminho, vezes, origem) values (left(p_caminho, 300), 1, left(p_origem, 80))
  on conflict (caminho) do update set vezes = erros_404.vezes + 1, origem = excluded.origem, ultimo_em = now();
$$;

grant select, insert, update, delete on integracoes, ganhos_dia, erros_404 to service_role;
grant execute on function registrar_404(text, text) to service_role;
revoke execute on function registrar_404(text, text) from public, anon, authenticated;
