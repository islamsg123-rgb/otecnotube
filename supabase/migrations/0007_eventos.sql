-- O Tecnotube: cliques e uso (Tecpro, Apps e Vídeos).
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.
--
-- Guarda só totais por dia: quantas vezes aconteceu (cliques) e quantos aparelhos
-- diferentes fizeram aquilo no dia (pessoas). Nada pessoal (sem IP, sem e-mail).
-- A linha com alvo '' é o total do tipo no dia (pessoas = aparelhos únicos no tipo todo).

create table if not exists eventos (
  dia date not null,
  tipo text not null,      -- tecpro, app, video, video_ig
  alvo text not null,      -- curso, etapa do app, código do vídeo… ('' = total do tipo)
  cliques int not null default 0,
  pessoas int not null default 0,
  primary key (dia, tipo, alvo)
);
create index if not exists eventos_dia on eventos (dia);
alter table eventos enable row level security;

create or replace function registrar_evento(p_tipo text, p_alvo text, p_novo boolean, p_novo_tipo boolean)
returns void language sql as $$
  insert into eventos (dia, tipo, alvo, cliques, pessoas)
  values
    ((now() at time zone 'America/Sao_Paulo')::date, left(p_tipo, 20), left(p_alvo, 100), 1, case when p_novo then 1 else 0 end),
    ((now() at time zone 'America/Sao_Paulo')::date, left(p_tipo, 20), '', 1, case when p_novo_tipo then 1 else 0 end)
  on conflict (dia, tipo, alvo) do update
    set cliques = eventos.cliques + excluded.cliques,
        pessoas = eventos.pessoas + excluded.pessoas;
$$;
