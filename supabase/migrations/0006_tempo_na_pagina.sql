-- O Tecnotube: tempo que as pessoas ficam em cada página.
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.
--
-- Como funciona: enquanto a página está aberta e à vista, o site soma os segundos
-- (para de contar se a pessoa ficar 2 minutos sem mexer, ou se trocar de aba).
-- Ao sair da página, manda só o número de segundos. Nada pessoal é guardado:
-- só um total por página e por dia.

create table if not exists tempo_pagina (
  dia date not null,
  caminho text not null,
  leituras int not null default 0,   -- quantas aberturas mandaram tempo
  segundos bigint not null default 0, -- soma do tempo ativo
  primary key (dia, caminho)
);
create index if not exists tempo_pagina_dia on tempo_pagina (dia);
alter table tempo_pagina enable row level security;

create or replace function registrar_tempo(p_caminho text, p_segundos int, p_nova boolean)
returns void language sql as $$
  insert into tempo_pagina (dia, caminho, leituras, segundos)
  values ((now() at time zone 'America/Sao_Paulo')::date, left(p_caminho, 300), case when p_nova then 1 else 0 end, least(greatest(p_segundos, 0), 1800))
  on conflict (dia, caminho) do update
    set leituras = tempo_pagina.leituras + case when p_nova then 1 else 0 end,
        segundos = tempo_pagina.segundos + least(greatest(p_segundos, 0), 1800);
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
  ),
  tempo as (
    select caminho, sum(leituras) as leituras, sum(segundos) as segundos from tempo_pagina
    where dia >= (now() at time zone 'America/Sao_Paulo')::date - (p_dias - 1)
    group by caminho
  ),
  tempo_anterior as (
    select coalesce(sum(leituras), 0) as leituras, coalesce(sum(segundos), 0) as segundos from tempo_pagina
    where dia >= (now() at time zone 'America/Sao_Paulo')::date - (2 * p_dias - 1)
      and dia < (now() at time zone 'America/Sao_Paulo')::date - (p_dias - 1)
  )
  select json_build_object(
    'total', (select json_build_object('visitantes', coalesce(sum(visitantes), 0), 'visualizacoes', coalesce(sum(visualizacoes), 0)) from base),
    'anterior', (select row_to_json(anterior) from anterior),
    'tempo', (select json_build_object('leituras', coalesce(sum(leituras), 0), 'segundos', coalesce(sum(segundos), 0)) from tempo),
    'tempoAnterior', (select row_to_json(tempo_anterior) from tempo_anterior),
    'porDia', (select coalesce(json_agg(d order by d.dia), '[]') from (
      select dia, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by dia) d),
    'paginas', (select coalesce(json_agg(p order by p.visualizacoes desc), '[]') from (
      select b.caminho, sum(b.visualizacoes) as visualizacoes, sum(b.pessoas) as visitantes,
             coalesce(max(t.leituras), 0) as leituras, coalesce(max(t.segundos), 0) as segundos
      from base b left join tempo t on t.caminho = b.caminho
      group by b.caminho order by 2 desc limit 200) p),
    'prendem', (select coalesce(json_agg(p order by p.segundos::numeric / p.leituras desc), '[]') from (
      select caminho, leituras, segundos from tempo where leituras >= 5 order by segundos::numeric / leituras desc limit 100) p),
    'origens', (select coalesce(json_agg(o order by o.visitantes desc, o.visualizacoes desc), '[]') from (
      select origem, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by origem order by 2 desc limit 30) o),
    'dispositivos', (select coalesce(json_agg(x order by x.visitantes desc), '[]') from (
      select dispositivo, sum(visitantes) as visitantes, sum(visualizacoes) as visualizacoes from base group by dispositivo) x)
  );
$$;

grant select, insert, update, delete on tempo_pagina to service_role;
grant execute on function registrar_tempo(text, int, boolean), estatisticas(int) to service_role;
revoke execute on function registrar_tempo(text, int, boolean), estatisticas(int) from public, anon, authenticated;
