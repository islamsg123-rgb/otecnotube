-- O Tecnotube: libera o site para gravar e ler "Cliques e uso" (tabela eventos) e o limite dos Apps (uso_apps).
-- As migrações 0005 e 0007 criaram as tabelas sem dar permissão ao servidor do site,
-- por isso o Supabase respondia "sem permissão" (403) e o painel ficava zerado.
-- Rodar no Supabase > SQL Editor (uma vez). Pode rodar de novo sem problema.

grant select, insert, update, delete on eventos, uso_apps to service_role;
grant execute on function registrar_evento(text, text, boolean, boolean), usar_app(text, text, int), uso_apps_dia(text) to service_role;
revoke execute on function registrar_evento(text, text, boolean, boolean), usar_app(text, text, int), uso_apps_dia(text) from public, anon, authenticated;
