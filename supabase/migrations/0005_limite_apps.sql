-- O Tecnotube: limite de uso por pessoa nos Apps (ex.: gerador de currículo com IA).
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.
-- Não guarda IP: só um código embaralhado (hash) que muda todo dia.

create table if not exists uso_apps (
  dia date not null,
  app text not null,
  chave text not null,
  usos int not null default 0,
  primary key (dia, app, chave)
);
alter table uso_apps enable row level security;

-- Soma 1 uso e devolve quantos já foram hoje. Se passou do limite, não soma e devolve -1.
create or replace function usar_app(p_app text, p_chave text, p_limite int)
returns int language plpgsql as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  atual int;
begin
  insert into uso_apps (dia, app, chave, usos) values (hoje, left(p_app, 40), left(p_chave, 64), 0)
  on conflict do nothing;
  select usos into atual from uso_apps where dia = hoje and app = left(p_app, 40) and chave = left(p_chave, 64) for update;
  if atual >= p_limite then return -1; end if;
  update uso_apps set usos = usos + 1 where dia = hoje and app = left(p_app, 40) and chave = left(p_chave, 64);
  delete from uso_apps where dia < hoje - 7;
  return atual + 1;
end;
$$;

-- Total do dia (para o painel, se quiser acompanhar o gasto da IA).
create or replace function uso_apps_dia(p_app text)
returns table (dia date, pessoas bigint, usos bigint) language sql stable as $$
  select dia, count(*), coalesce(sum(usos), 0) from uso_apps where app = p_app group by dia order by dia desc limit 30;
$$;
