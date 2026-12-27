#!/usr/bin/env bash
# Confere a função resumo_uso (ferramentas/relatorio/resumo_uso.sql) num Postgres de teste, com aparelhos inventados.
# Nunca roda no Supabase: cria e usa só o banco "sallos_teste" do Postgres que você indicar.
#
# Uso (com um Postgres local já ligado):
#   PG="-h /tmp -p 55432 -U postgres" bash ferramentas/relatorio/testar-resumo.sh
# Termina com "Tudo certo" ou mostra o que não bateu.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
PG="${PG:-}"
if [ -z "$PG" ]; then echo "Diga onde está o Postgres de teste. Ex.: PG=\"-h /tmp -p 55432 -U postgres\" bash $0"; exit 2; fi
# shellcheck disable=SC2086
psql $PG -d postgres -Atqc "select 1 from pg_database where datname = 'sallos_teste'" | grep -q 1 || psql $PG -d postgres -qc "create database sallos_teste"
P="psql $PG -d sallos_teste -v ON_ERROR_STOP=1 -q -At"

$P <<'SQL'
do $$ begin if current_database() <> 'sallos_teste' then raise exception 'banco errado'; end if; end $$;
set client_min_messages = warning;
drop schema if exists vault cascade; create schema vault;
create table vault.decrypted_secrets (name text, decrypted_secret text);
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
drop table if exists public.uso_telas cascade;
create table public.uso_telas (aparelho text not null, dia date not null, tela text not null, vezes int not null default 1,
  constraint uso_telas_pkey primary key (aparelho, dia, tela));
SQL
$P -f "$AQUI/resumo_uso.sql"

$P <<'SQL'
set client_min_messages = warning;
create or replace function pg_temp.h() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
insert into public.uso_telas (aparelho, dia, tela, vezes) values
 -- A: começou há 11 dias, lançou plantão no 1º dia, voltou 3 dias depois e ontem; marcou Recebi ontem
 ('A', pg_temp.h() - 11, 'inicio', 3), ('A', pg_temp.h() - 11, '_m:plantao', 1), ('A', pg_temp.h() - 11, '_modo:simples', 1),
 ('A', pg_temp.h() - 8,  'calendario', 2), ('A', pg_temp.h() - 1, 'inicio', 1), ('A', pg_temp.h() - 1, '_a:recebi', 2), ('A', pg_temp.h() - 1, '_modo:simples', 1),
 -- B: começou há 11 dias, voltou 3 dias depois e SÓ ENTÃO lançou; hoje abriu Cobrar (hoje não entra)
 ('B', pg_temp.h() - 11, 'inicio', 1), ('B', pg_temp.h() - 8, 'inicio', 1), ('B', pg_temp.h() - 8, '_m:plantao', 1),
 ('B', pg_temp.h(), 'inicio', 4), ('B', pg_temp.h(), '_a:cobrar', 1),
 -- C: começou há 11 dias, nunca lançou nem voltou
 ('C', pg_temp.h() - 11, 'inicio', 1),
 -- D: começou hoje (dia pela metade: fica fora de tudo)
 ('D', pg_temp.h(), 'inicio', 9), ('D', pg_temp.h(), '_modo:simples', 1), ('D', pg_temp.h(), '_m:convite', 1),
 -- E: novo ontem; contou Simples e Completo no mesmo dia (vale Completo); chegou por convite e convidou
 ('E', pg_temp.h() - 1, 'inicio', 2), ('E', pg_temp.h() - 1, '_modo:simples', 1), ('E', pg_temp.h() - 1, '_modo:completo', 1),
 ('E', pg_temp.h() - 1, '_m:convite', 1), ('E', pg_temp.h() - 1, '_m:indicou', 3),
 -- F: antigo; Simples anteontem, Completo ontem (vale o último); abriu Cobrar e mandou ontem
 ('F', pg_temp.h() - 20, 'inicio', 1), ('F', pg_temp.h() - 2, 'inicio', 1), ('F', pg_temp.h() - 2, '_modo:simples', 1),
 ('F', pg_temp.h() - 1, 'faturamento', 1), ('F', pg_temp.h() - 1, '_modo:completo', 1), ('F', pg_temp.h() - 1, '_a:cobrar', 1), ('F', pg_temp.h() - 1, '_a:cobrou', 1),
 -- G: só Simples, há 3 dias
 ('G', pg_temp.h() - 3, 'inicio', 1), ('G', pg_temp.h() - 3, '_modo:simples', 1),
 -- Z: aparelho da equipe (fora de tudo)
 ('Z', pg_temp.h() - 1, 'inicio', 50), ('Z', pg_temp.h() - 1, '_equipe', 1), ('Z', pg_temp.h() - 1, '_a:recebi', 1);

do $$
declare r jsonb := public.resumo_uso(3); falhas int := 0; h date := pg_temp.h();
begin
  create temp table conf (nome text, veio text, esperado text) on commit drop;
  insert into conf values
    ('versão',                    r->>'v', '2'),
    ('fecha em ontem',            r->>'ate', (h - 1)::text),
    ('começa 3 dias completos',   r->>'de', (h - 3)::text),
    ('aparelhos do período',      r->>'aparelhos', '4'),
    ('telas abertas',             r->>'aberturas', '6'),
    ('aparelhos novos',           r->>'novos', '2'),
    ('aparelhos desde o começo',  r->>'aparelhos_total', '6'),
    ('equipe fora',               r->>'equipe', '1'),
    ('modo Simples',              r#>>'{modos,simples}', '2'),
    ('modo Completo',             r#>>'{modos,completo}', '2'),
    ('lançou no 1º dia (base)',   r#>>'{volta_plantao,com_base}', '1'),
    ('lançou no 1º dia e voltou', r#>>'{volta_plantao,com}', '1'),
    ('não lançou no 1º dia (base)', r#>>'{volta_plantao,sem_base}', '3'),
    ('não lançou e voltou',       r#>>'{volta_plantao,sem}', '2'),
    ('marcaram Recebi',           r#>>'{acoes,recebi}', '1'),
    ('abriram Cobrar',            r#>>'{acoes,cobrar}', '1'),
    ('mandaram a cobrança',       r#>>'{acoes,cobrou}', '1'),
    ('tocaram em convidar',       r#>>'{acoes,indicou}', '1'),
    ('chegaram por convite',      r#>>'{acoes,convite}', '1'),
    ('voltou no dia seguinte (base)', r#>>'{volta,d1_base}', '5'),
    ('14 dias no gráfico, sem hoje', (select count(*)::text from jsonb_array_elements(r->'por_dia') x where (x->>'dia')::date >= h), '0');
  select count(*) into falhas from conf where veio is distinct from esperado;
  if falhas > 0 then
    raise exception 'FALHA: %', (select string_agg(nome || ' (veio ' || coalesce(veio, 'nada') || ', esperado ' || esperado || ')', '; ') from conf where veio is distinct from esperado);
  end if;
end $$;
select 'Tudo certo';
SQL
