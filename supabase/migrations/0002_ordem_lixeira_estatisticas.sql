-- O Tecnotube: ordem manual, lixeira e estatísticas de acesso.
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.

-- 1) Ordem manual das matérias dentro de cada editoria.
--    fixado: fica sempre no topo da editoria.
--    posicao: ordem escolhida no painel (matérias novas, sem posição, entram logo abaixo das fixadas).
alter table posts add column if not exists fixado boolean not null default false;
alter table posts add column if not exists posicao int;
create index if not exists posts_categoria_ordem on posts (categoria_id, fixado desc, posicao asc nulls first, publicado_em desc);

-- 2) Lixeira: matéria excluída vai para a lixeira e pode ser restaurada.
alter table posts drop constraint if exists posts_status_check;
alter table posts add constraint posts_status_check check (status in ('rascunho', 'publicado', 'lixeira'));
alter table posts add column if not exists status_antes text;
alter table posts add column if not exists excluido_em timestamptz;

-- 3) Estatísticas de acesso (sem guardar dados pessoais: nada de IP, só contagens por dia).
create table if not exists acessos (
  dia date not null,
  caminho text not null,
  origem text not null,
  dispositivo text not null,
  visualizacoes int not null default 0,
  visitantes int not null default 0,
  primary key (dia, caminho, origem, dispositivo)
);
create index if not exists acessos_dia on acessos (dia);
alter table acessos enable row level security;

create or replace function registrar_acesso(p_caminho text, p_origem text, p_dispositivo text, p_novo boolean)
returns void language sql as $$
  insert into acessos (dia, caminho, origem, dispositivo, visualizacoes, visitantes)
  values ((now() at time zone 'America/Sao_Paulo')::date, left(p_caminho, 300), left(p_origem, 80), left(p_dispositivo, 20), 1, case when p_novo then 1 else 0 end)
  on conflict (dia, caminho, origem, dispositivo) do update
    set visualizacoes = acessos.visualizacoes + 1,
        visitantes = acessos.visitantes + case when p_novo then 1 else 0 end;
$$;

-- Tudo o que a página de estatísticas do painel precisa, de uma vez.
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
      select caminho, sum(visualizacoes) as visualizacoes, sum(visitantes) as visitantes from base group by caminho order by 2 desc limit 50) p),
    'origens', (select coalesce(json_agg(o order by o.visitantes desc, o.visualizacoes desc), '[]') from (
      select origem, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by origem order by 2 desc limit 30) o),
    'dispositivos', (select coalesce(json_agg(x order by x.visitantes desc), '[]') from (
      select dispositivo, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by dispositivo) x)
  );
$$;

grant select, insert, update, delete on acessos to service_role;
grant execute on function registrar_acesso(text, text, text, boolean), estatisticas(int) to service_role;
revoke execute on function registrar_acesso(text, text, text, boolean), estatisticas(int) from public, anon, authenticated;

-- 4) Lixeira fora dos "mais lidos".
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
revoke execute on function mais_lidos(int, int) from public, anon, authenticated;
