-- O Tecnotube: contagem mais fiel e "Online agora".
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.

-- 1) Pessoas diferentes em cada página (antes a coluna "visitantes" da tabela de páginas
--    mostrava só a página onde a pessoa entrou no site).
alter table acessos add column if not exists pessoas int not null default 0;
update acessos set pessoas = greatest(visitantes, 1) where pessoas = 0 and visualizacoes > 0;

create or replace function registrar_acesso(p_caminho text, p_origem text, p_dispositivo text, p_novo boolean, p_novo_pagina boolean)
returns void language sql as $$
  insert into acessos (dia, caminho, origem, dispositivo, visualizacoes, visitantes, pessoas)
  values ((now() at time zone 'America/Sao_Paulo')::date, left(p_caminho, 300), left(p_origem, 80), left(p_dispositivo, 20), 1,
          case when p_novo then 1 else 0 end, case when p_novo_pagina then 1 else 0 end)
  on conflict (dia, caminho, origem, dispositivo) do update
    set visualizacoes = acessos.visualizacoes + 1,
        visitantes = acessos.visitantes + case when p_novo then 1 else 0 end,
        pessoas = acessos.pessoas + case when p_novo_pagina then 1 else 0 end;
$$;

create or replace function estatisticas(p_dias int)
returns json language sql stable as $$
  with base as (
    select * from acessos
    where dia >= (now() at time zone 'America/Sao_Paulo')::date - (p_dias - 1)
  ),
  anterior as (
    select coalesce(sum(visitantes), 0) as visitantes, coalesce(sum(visualizacoes), 0) as visualizacoes from acessos
    where dia >= (now() at time zone 'America/Sao_Paulo')::date - (2 * p_dias - 1)
      and dia < (now() at time zone 'America/Sao_Paulo')::date - (p_dias - 1)
  )
  select json_build_object(
    'total', (select json_build_object('visitantes', coalesce(sum(visitantes), 0), 'visualizacoes', coalesce(sum(visualizacoes), 0)) from base),
    'anterior', (select row_to_json(anterior) from anterior),
    'porDia', (select coalesce(json_agg(d order by d.dia), '[]') from (
      select dia, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by dia) d),
    'paginas', (select coalesce(json_agg(p order by p.visualizacoes desc), '[]') from (
      select caminho, sum(visualizacoes) as visualizacoes, sum(pessoas) as visitantes from base group by caminho order by 2 desc limit 50) p),
    'origens', (select coalesce(json_agg(o order by o.visitantes desc, o.visualizacoes desc), '[]') from (
      select origem, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by origem order by 2 desc limit 30) o),
    'dispositivos', (select coalesce(json_agg(x order by x.visitantes desc), '[]') from (
      select dispositivo, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by dispositivo) x)
  );
$$;

-- 2) Online agora: cada aparelho com o site aberto avisa a cada minuto.
--    Guarda só um código aleatório do aparelho (sem IP, sem nome) e apaga depois de 10 minutos.
create table if not exists online (
  sessao text primary key,
  caminho text not null,
  visto_em timestamptz not null default now()
);
create index if not exists online_visto on online (visto_em);
alter table online enable row level security;

create or replace function marcar_online(p_sessao text, p_caminho text)
returns void language sql as $$
  delete from online where visto_em < now() - interval '10 minutes';
  insert into online (sessao, caminho, visto_em) values (left(p_sessao, 40), left(p_caminho, 300), now())
  on conflict (sessao) do update set caminho = excluded.caminho, visto_em = now();
$$;

create or replace function online_agora()
returns json language sql stable as $$
  with agora as (select * from online where visto_em > now() - interval '3 minutes')
  select json_build_object(
    'total', (select count(*) from agora),
    'paginas', (select coalesce(json_agg(p order by p.pessoas desc), '[]') from (
      select caminho, count(*) as pessoas from agora group by caminho order by 2 desc limit 20) p)
  );
$$;

grant select, insert, update, delete on acessos, online to service_role;
grant execute on function registrar_acesso(text, text, text, boolean, boolean), estatisticas(int), marcar_online(text, text), online_agora() to service_role;
revoke execute on function registrar_acesso(text, text, text, boolean, boolean), marcar_online(text, text), online_agora() from public, anon, authenticated;
