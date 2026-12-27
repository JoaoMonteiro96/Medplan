-- =====================================================================
-- Mediplan: estrutura do banco de dados (Supabase / PostgreSQL)
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem problema: o script não apaga dados.
-- =====================================================================

-- Tabela principal: cada item do app (vínculo, plantão, despesa,
-- investimento, meta...) é uma linha, separada por "collection".
-- Assim o app pode ganhar campos novos sem precisar mudar a tabela.
create table if not exists public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  collection text        not null,
  id         text        not null,
  data       jsonb       not null,
  deleted    boolean     not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);

create index if not exists records_user_updated_idx on public.records (user_id, updated_at);

-- Atualiza a data de modificação automaticamente
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists records_set_updated_at on public.records;
create trigger records_set_updated_at before update on public.records
for each row execute function public.set_updated_at();

-- Segurança: cada pessoa só enxerga e altera as próprias linhas
alter table public.records enable row level security;

drop policy if exists "dono pode ler" on public.records;
drop policy if exists "dono pode criar" on public.records;
drop policy if exists "dono pode alterar" on public.records;
drop policy if exists "dono pode apagar" on public.records;

create policy "dono pode ler"     on public.records for select using (auth.uid() = user_id);
create policy "dono pode criar"   on public.records for insert with check (auth.uid() = user_id);
create policy "dono pode alterar" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dono pode apagar"  on public.records for delete using (auth.uid() = user_id);

-- =====================================================================
-- Visões em formato de tabela, para consultar e fazer relatórios no
-- Supabase (Table Editor / SQL). Elas respeitam a mesma segurança.
-- =====================================================================
create or replace view public.vw_vinculos with (security_invoker = true) as
select user_id, id,
       data->>'nome'                          as nome,
       data->>'tipo'                          as tipo,
       nullif(data->>'valorMensal','')::numeric as valor_mensal,
       nullif(data->>'taxOverride','')::numeric as tributacao,
       nullif(data->>'prazoPadrao','')::int     as prazo_dias,
       nullif(data->>'prazoMeses','')::int      as prazo_meses,
       updated_at
from public.records where collection = 'vinculos' and not deleted;

create or replace view public.vw_plantoes with (security_invoker = true) as
select r.user_id, r.id,
       (r.data->>'date')::date                  as data_plantao,
       nullif(r.data->>'payDate','')::date      as data_pagamento,
       v.data->>'nome'                          as vinculo,
       nullif(r.data->>'gross','')::numeric     as valor_bruto,
       nullif(r.data->>'hours','')::numeric     as horas,
       coalesce((r.data->>'recebido')::boolean, false) as recebido,
       r.updated_at
from public.records r
left join public.records v on v.user_id = r.user_id and v.collection = 'vinculos' and v.id = r.data->>'vinculoId'
where r.collection = 'shifts' and not r.deleted;

create or replace view public.vw_despesas with (security_invoker = true) as
select user_id, id, 'pontual' as tipo,
       data->>'description'                    as descricao,
       data->>'category'                       as categoria,
       nullif(data->>'amount','')::numeric      as valor,
       nullif(data->>'dueDate','')::date        as vencimento,
       coalesce((data->>'paid')::boolean, false) as pago,
       updated_at
from public.records where collection = 'expenses' and not deleted
union all
select user_id, id, 'recorrente',
       data->>'description', data->>'category',
       nullif(data->>'amount','')::numeric, null,
       null, updated_at
from public.records where collection = 'recurringExpenses' and not deleted;

create or replace view public.vw_investimentos with (security_invoker = true) as
select user_id, id,
       nullif(data->>'date','')::date           as data,
       data->>'category'                       as categoria,
       data->>'description'                    as ativo,
       data->>'tipo'                           as tipo,
       nullif(data->>'qty','')::numeric         as quantidade,
       nullif(data->>'price','')::numeric       as preco,
       nullif(data->>'amount','')::numeric      as valor,
       updated_at
from public.records where collection = 'investments' and not deleted;

create or replace view public.vw_metas with (security_invoker = true) as
select user_id, id,
       data->>'nome'                           as nome,
       nullif(data->>'valorAlvo','')::numeric   as valor_alvo,
       nullif(data->>'valorAtual','')::numeric  as valor_atual,
       nullif(data->>'prazo','')::date          as prazo,
       updated_at
from public.records where collection = 'goals' and not deleted;

-- ============ Notas fiscais e recibos (anexos das despesas) ============
-- Cria uma pasta privada "notas". Cada usuário só vê, envia e apaga os próprios arquivos.
insert into storage.buckets (id, name, public) values ('notas', 'notas', false) on conflict (id) do nothing;
drop policy if exists "notas: ver as minhas" on storage.objects;
drop policy if exists "notas: enviar as minhas" on storage.objects;
drop policy if exists "notas: apagar as minhas" on storage.objects;
create policy "notas: ver as minhas" on storage.objects for select to authenticated
  using (bucket_id = 'notas' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "notas: enviar as minhas" on storage.objects for insert to authenticated
  with check (bucket_id = 'notas' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "notas: apagar as minhas" on storage.objects for delete to authenticated
  using (bucket_id = 'notas' and auth.uid()::text = (storage.foldername(name))[1]);
-- ============ Sallos: central de cotações ============
-- Uma função busca os preços na brapi (com o token guardado no Supabase)
-- e grava aqui. O app de cada pessoa só lê. Ninguém precisa de token.
create table if not exists public.cotacoes (
  ticker     text primary key,
  preco      numeric not null,
  atualizado timestamptz not null default now()
);
alter table public.cotacoes enable row level security;
drop policy if exists "logados leem cotacoes" on public.cotacoes;
create policy "logados leem cotacoes" on public.cotacoes for select to authenticated using (true);

-- Quais ativos cada pessoa tem (só o código), para a função saber o que buscar
create table if not exists public.cotacoes_pedidos (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ticker   text not null check (ticker ~ '^[A-Z0-9]{4}[0-9]{1,2}$'),
  visto_em timestamptz not null default now(),
  primary key (user_id, ticker)
);
alter table public.cotacoes_pedidos enable row level security;
drop policy if exists "dono le pedido" on public.cotacoes_pedidos;
drop policy if exists "dono cria pedido" on public.cotacoes_pedidos;
drop policy if exists "dono altera pedido" on public.cotacoes_pedidos;
create policy "dono le pedido"     on public.cotacoes_pedidos for select to authenticated using (auth.uid() = user_id);
create policy "dono cria pedido"   on public.cotacoes_pedidos for insert to authenticated with check (auth.uid() = user_id);
create policy "dono altera pedido" on public.cotacoes_pedidos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Atualização automática: 11h, 13h, 15h e 18h30 (horário de Brasília), dias úteis
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobname) from cron.job where jobname in ('sallos-cotacoes', 'sallos-cotacoes-fechamento');
select cron.schedule('sallos-cotacoes', '0 14,16,18 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"todos": true}'::jsonb) $$);
select cron.schedule('sallos-cotacoes-fechamento', '30 21 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"todos": true}'::jsonb) $$);

-- ============================================================
-- Uso anônimo do app: quais telas são abertas, por dia
-- (só um código aleatório do aparelho; sem nome, e-mail ou valores)
-- ============================================================
create table if not exists public.uso_telas (
  aparelho text not null check (char_length(aparelho) between 8 and 64),
  dia      date not null,
  tela     text not null check (char_length(tela) between 1 and 30),
  vezes    int  not null check (vezes between 1 and 500),
  primary key (aparelho, dia, tela)
);
-- ninguém lê nem grava direto pelo app: só pela função abaixo
alter table public.uso_telas enable row level security;
revoke all on public.uso_telas from anon, authenticated;

create or replace function public.registrar_uso(p_aparelho text, p_linhas jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) > 60 or char_length(p_aparelho) not between 8 and 64 then return; end if;
  insert into public.uso_telas (aparelho, dia, tela, vezes)
  select p_aparelho, (l->>'dia')::date, left(l->>'tela', 30), least(500, greatest(1, (l->>'vezes')::int))
  from jsonb_array_elements(p_linhas) l
  where (l->>'dia')::date between current_date - 30 and current_date + 1
  on conflict on constraint uso_telas_pkey do update set vezes = greatest(public.uso_telas.vezes, excluded.vezes);
end $$;
revoke all on function public.registrar_uso(text, jsonb) from public;
grant execute on function public.registrar_uso(text, jsonb) to anon, authenticated;

-- Para ver o resumo (rode no SQL Editor do Supabase):
-- select tela, count(distinct aparelho) as pessoas, sum(vezes) as aberturas
-- from public.uso_telas where dia >= current_date - 30 group by tela order by pessoas desc, aberturas desc;

-- ============================================================
-- Resumo de uso (só totais): base do relatório em PDF a cada 72 horas
-- Devolve números somados (quantos aparelhos, quantas aberturas, por dia e por tela).
-- Não devolve o código de nenhum aparelho nem nada de pessoa nenhuma.
-- ============================================================
create or replace function public.resumo_uso(dias int default 3)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  n   int  := least(90, greatest(1, coalesce(dias, 3)));
  ate date := current_date;
  de  date := current_date - (least(90, greatest(1, coalesce(dias, 3))) - 1);
begin
  return jsonb_build_object(
    'de', de, 'ate', ate, 'dias', n,
    'aparelhos',          (select count(distinct aparelho) from uso_telas where dia between de and ate),
    'aparelhos_antes',    (select count(distinct aparelho) from uso_telas where dia between de - n and de - 1),
    'aberturas',          (select coalesce(sum(vezes), 0) from uso_telas where dia between de and ate),
    'aberturas_antes',    (select coalesce(sum(vezes), 0) from uso_telas where dia between de - n and de - 1),
    'novos',              (select count(*) from (select aparelho from uso_telas group by aparelho having min(dia) between de and ate) x),
    'aparelhos_30',       (select count(distinct aparelho) from uso_telas where dia > ate - 30),
    'aparelhos_total',    (select count(distinct aparelho) from uso_telas),
    'por_dia', coalesce((select jsonb_agg(jsonb_build_object('dia', d, 'aparelhos', a, 'aberturas', v) order by d)
                 from (select dia d, count(distinct aparelho) a, sum(vezes) v from uso_telas
                       where dia > ate - 14 group by dia) x), '[]'::jsonb),
    'por_tela', coalesce((select jsonb_agg(jsonb_build_object('tela', t, 'aparelhos', a, 'aberturas', v) order by a desc, v desc)
                 from (select tela t, count(distinct aparelho) a, sum(vezes) v from uso_telas
                       where dia between de and ate group by tela) x), '[]'::jsonb),
    'por_tela_30', coalesce((select jsonb_agg(jsonb_build_object('tela', t, 'aparelhos', a, 'aberturas', v) order by a desc, v desc)
                 from (select tela t, count(distinct aparelho) a, sum(vezes) v from uso_telas
                       where dia > ate - 30 group by tela) x), '[]'::jsonb)
  );
end $$;
revoke all on function public.resumo_uso(int) from public;
grant execute on function public.resumo_uso(int) to anon, authenticated;

-- ============================================================
-- Excluir minha conta (botão em Configurações → Nuvem e conta)
-- Apaga os dados, os pedidos de cotação e o login de quem chamou.
-- Só apaga a própria conta (usa auth.uid()). As notas fiscais o app
-- apaga antes, pela pasta "notas".
-- ============================================================
create or replace function public.excluir_minha_conta()
returns void language plpgsql security definer set search_path = public, auth as $$
declare eu uuid := auth.uid();
begin
  if eu is null then raise exception 'sem login'; end if;
  delete from public.records where user_id = eu;
  delete from public.cotacoes_pedidos where user_id = eu;
  delete from auth.users where id = eu;
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- ============================================================
-- Renda fixa: preços do Tesouro Direto e CDI diário (dados públicos)
-- Quem grava é só a função "rendafixa" (chave de serviço). Todo mundo lê.
-- ============================================================
create table if not exists public.tesouro_precos (
  titulo      text    not null,   -- ex.: "Tesouro IPCA+"
  vencimento  date    not null,
  data        date    not null,   -- dia do preço
  taxa_compra numeric,
  taxa_venda  numeric,
  pu_compra   numeric,            -- preço de compra de 1 título nesse dia
  pu_venda    numeric,            -- preço de resgate de 1 título nesse dia
  pu_base     numeric,
  primary key (titulo, vencimento, data)
);
alter table public.tesouro_precos enable row level security;
drop policy if exists "todos leem tesouro" on public.tesouro_precos;
create policy "todos leem tesouro" on public.tesouro_precos for select to anon, authenticated using (true);

create table if not exists public.cdi_diario (
  data date primary key,
  taxa numeric not null           -- % ao dia (série 12 do Banco Central)
);
alter table public.cdi_diario enable row level security;
drop policy if exists "todos leem cdi" on public.cdi_diario;
create policy "todos leem cdi" on public.cdi_diario for select to anon, authenticated using (true);

-- IPCA do mês (série 433 do Banco Central). Usado para comparar a carteira com a inflação.
create table if not exists public.ipca_mensal (
  mes  date primary key,           -- primeiro dia do mês
  taxa numeric not null            -- % no mês
);
alter table public.ipca_mensal enable row level security;
drop policy if exists "todos leem ipca" on public.ipca_mensal;
create policy "todos leem ipca" on public.ipca_mensal for select to anon, authenticated using (true);

-- preço mais recente de cada título que ainda não venceu
create or replace view public.tesouro_hoje with (security_invoker = true) as
  select distinct on (titulo, vencimento) titulo, vencimento, data, taxa_compra, taxa_venda, pu_compra, pu_venda
  from public.tesouro_precos
  where vencimento >= current_date
  order by titulo, vencimento, data desc;
grant select on public.tesouro_hoje to anon, authenticated;

-- todo dia útil, às 10h15 e às 17h15 de Brasília
select cron.unschedule(jobname) from cron.job where jobname = 'sallos-rendafixa';
select cron.schedule('sallos-rendafixa', '15 13,20 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/rendafixa', headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 120000) $$);

-- ============================================================
-- Variação do dia na carteira: fechamento do pregão anterior de cada ativo (gravado pela função "cotacoes")
-- ============================================================
alter table public.cotacoes add column if not exists anterior numeric;

-- ============================================================
-- Análise completa de ações e FIIs: histórico de fechamento (B3, COTAHIST) e proventos (B3)
-- Dados públicos. Quem grava são as funções "historico" e "proventos". Todo mundo lê o histórico.
-- ============================================================
create table if not exists public.precos_hist (
  ticker     text    not null,
  data       date    not null,
  fechamento numeric not null,
  maxima     numeric,           -- máxima do dia
  minima     numeric,           -- mínima do dia
  primary key (ticker, data)
);
alter table public.precos_hist add column if not exists maxima numeric, add column if not exists minima numeric;
alter table public.precos_hist enable row level security;
drop policy if exists "todos leem precos" on public.precos_hist;
create policy "todos leem precos" on public.precos_hist for select to anon, authenticated using (true);

create table if not exists public.proventos_b3 (
  ticker text primary key,
  dados  jsonb not null,
  em     timestamptz not null default now()
);
alter table public.proventos_b3 enable row level security;  -- só a função lê e grava

-- todo dia útil às 8h de Brasília: fechamento do dia útil anterior
select cron.unschedule(jobname) from cron.job where jobname = 'sallos-historico';
select cron.schedule('sallos-historico', '0 11 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/historico', headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 120000) $$);

-- ============================================================
-- Proteções e contagem nova (26/11/2026)
-- Rode este bloco inteiro de uma vez. Antes, crie os dois códigos no cofre (Vault) do Supabase:
--   select vault.create_secret('<invente um código longo>', 'sallos_cron');        -- senha das tarefas automáticas
--   select vault.create_secret('<invente outro código longo>', 'sallos_relatorio'); -- senha do relatório de uso
-- O código 'sallos_cron' também vai em Edge Functions > Secrets com o nome CRON_SEGREDO.
-- Enquanto um código não existir, a parte dele continua aberta como antes (nada para de funcionar na troca).
-- ============================================================

-- cabeçalhos que as tarefas automáticas mandam para as funções (com a senha do cofre)
create or replace function public.sallos_cron_headers()
returns jsonb language sql stable security definer set search_path = public, vault as $$
  select jsonb_build_object('Content-Type', 'application/json', 'x-sallos-cron',
    coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'sallos_cron' limit 1), ''));
$$;
revoke all on function public.sallos_cron_headers() from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname in ('sallos-cotacoes', 'sallos-cotacoes-fechamento', 'sallos-rendafixa', 'sallos-historico');
select cron.schedule('sallos-cotacoes', '0 14,16,18 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := public.sallos_cron_headers(), body := '{"todos": true}'::jsonb) $$);
select cron.schedule('sallos-cotacoes-fechamento', '30 21 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := public.sallos_cron_headers(), body := '{"todos": true}'::jsonb) $$);
select cron.schedule('sallos-rendafixa', '15 13,20 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/rendafixa', headers := public.sallos_cron_headers(), body := '{}'::jsonb, timeout_milliseconds := 120000) $$);
select cron.schedule('sallos-historico', '0 11 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/historico', headers := public.sallos_cron_headers(), body := '{}'::jsonb, timeout_milliseconds := 120000) $$);

-- contagem de uso: limite por dia contra enchimento com aparelhos falsos
create index if not exists uso_telas_dia on public.uso_telas (dia);
create or replace function public.registrar_uso(p_aparelho text, p_linhas jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) > 60 or char_length(p_aparelho) not between 8 and 64 then return; end if;
  -- aparelho novo no dia só entra se o dia ainda tiver menos de 5.000 aparelhos
  if not exists (select 1 from uso_telas where aparelho = p_aparelho and dia = current_date)
     and (select count(distinct aparelho) from uso_telas where dia = current_date) >= 5000 then return; end if;
  insert into public.uso_telas (aparelho, dia, tela, vezes)
  select p_aparelho, (l->>'dia')::date, left(l->>'tela', 30), least(500, greatest(1, (l->>'vezes')::int))
  from jsonb_array_elements(p_linhas) l
  where (l->>'dia')::date between current_date - 30 and current_date + 1
  on conflict on constraint uso_telas_pkey do update set vezes = greatest(public.uso_telas.vezes, excluded.vezes);
end $$;
revoke all on function public.registrar_uso(text, jsonb) from public;
grant execute on function public.registrar_uso(text, jsonb) to anon, authenticated;

-- resumo de uso: só totais, e só para quem manda a senha do relatório (cabeçalho x-relatorio-key)
-- Linhas cuja tela começa com "_" não são telas: "_modo:simples" / "_modo:completo" (modo usado no dia)
-- e "_m:guia", "_m:plantao", "_m:conta", "_m:recebi" (primeiros passos de cada aparelho, uma vez só).
-- "_equipe": aparelho do dono ou de teste (sallos.com.br/?equipe=1); fica fora do resumo.
-- 27/12/2026: o resumo fecha em ontem (só dias completos), conta "lançou no 1º dia", um modo por aparelho
-- e as ações "_a:recebi", "_a:cobrar", "_a:cobrou", "_m:indicou" e "_m:convite" (só o fato). O mesmo texto está em ferramentas/relatorio/resumo_uso.sql.
create or replace function public.resumo_uso(dias int default 3)
returns jsonb language plpgsql stable security definer set search_path = public, vault as $$
declare
  n   int  := least(90, greatest(1, coalesce(dias, 3)));
  -- o relatório fecha em ontem, no horário de Brasília: o dia de hoje ainda está pela metade e puxava a comparação para baixo
  ate date := (now() at time zone 'America/Sao_Paulo')::date - 1;
  de  date := (now() at time zone 'America/Sao_Paulo')::date - 1 - (least(90, greatest(1, coalesce(dias, 3))) - 1);
  senha text := (select decrypted_secret from vault.decrypted_secrets where name = 'sallos_relatorio' limit 1);
  veio  text := coalesce(current_setting('request.headers', true)::json ->> 'x-relatorio-key', '');
begin
  if senha is not null and senha <> '' and veio <> senha then raise exception 'sem permissão'; end if;
  return (
  -- aparelhos marcados como da equipe (abriram sallos.com.br/?equipe=1) ficam fora de todas as contas
  with equipe as (select distinct aparelho from uso_telas where tela = '_equipe'),
       -- só dias completos: o que foi contado hoje entra no relatório de amanhã
       u as (select * from uso_telas where aparelho not in (select aparelho from equipe) and dia <= ate),
       t as (select * from u where left(tela, 1) <> '_'),
       primeiro as (select aparelho, min(dia) d0 from t group by aparelho),
       -- cada passo com o dia em que foi feito pela 1ª vez
       marcos as (select aparelho, tela, min(dia) dia from u where left(tela, 3) = '_m:' group by aparelho, tela),
       novos30 as (select aparelho from primeiro where d0 > ate - 30),
       -- quem lançou o 1º plantão já no 1º dia de uso (antes valia em qualquer dia: quem voltou e só então lançou contava como "lançou e voltou")
       lancou1 as (select p.aparelho from primeiro p where exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao' and m.dia <= p.d0)),
       -- um modo por aparelho no período: o do último dia de uso; se usou os dois nesse dia, conta no Completo
       modo as (select distinct on (aparelho) aparelho, tela from u
                where tela in ('_modo:simples', '_modo:completo') and dia between de and ate
                order by aparelho, dia desc, tela asc),
       -- 26/12/2026: até onde chegou quem abriu o Lançar pela 1ª vez nos últimos 30 dias
       lz as (select x.aparelho,
                bool_or(x.tela = '_m:lz-onde') onde, bool_or(x.tela = '_m:lz-dia') dia_, bool_or(x.tela = '_m:lz-dinheiro') dinheiro,
                bool_or(x.tela = '_m:lz-valor') valor, bool_or(x.tela = '_m:lz-cai') cai,
                exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:plantao') salvou
              from u x where left(x.tela, 6) = '_m:lz-' group by x.aparelho
              having bool_or(x.tela = '_m:lz-abriu' and x.dia > ate - 30))
  select jsonb_build_object(
    'v', 2, 'de', de, 'ate', ate, 'dias', n,
    'aparelhos',          (select count(distinct aparelho) from t where dia between de and ate),
    'aparelhos_antes',    (select count(distinct aparelho) from t where dia between de - n and de - 1),
    'aberturas',          (select coalesce(sum(vezes), 0) from t where dia between de and ate),
    'aberturas_antes',    (select coalesce(sum(vezes), 0) from t where dia between de - n and de - 1),
    'novos',              (select count(*) from primeiro where d0 between de and ate),
    'aparelhos_30',       (select count(distinct aparelho) from t where dia > ate - 30),
    'aparelhos_total',    (select count(*) from primeiro),
    'por_dia', coalesce((select jsonb_agg(jsonb_build_object('dia', d, 'aparelhos', a, 'aberturas', v) order by d)
                 from (select dia d, count(distinct aparelho) a, sum(vezes) v from t where dia > ate - 14 group by dia) x), '[]'::jsonb),
    'por_tela', coalesce((select jsonb_agg(jsonb_build_object('tela', tl, 'aparelhos', a, 'aberturas', v) order by a desc, v desc)
                 from (select tela tl, count(distinct aparelho) a, sum(vezes) v from t where dia between de and ate group by tela) x), '[]'::jsonb),
    'por_tela_30', coalesce((select jsonb_agg(jsonb_build_object('tela', tl, 'aparelhos', a, 'aberturas', v) order by a desc, v desc)
                 from (select tela tl, count(distinct aparelho) a, sum(vezes) v from t where dia > ate - 30 group by tela) x), '[]'::jsonb),
    -- quem volta: dos que começaram nos últimos 90 dias, quantos usaram de novo no dia seguinte, na 2ª semana e depois de 1 mês
    -- (só entra quem já teve o prazo inteiro para voltar, em dias completos)
    'volta', jsonb_build_object(
      'd1_base',  (select count(*) from primeiro where d0 between ate - 90 and ate - 1),
      'd1',       (select count(*) from primeiro p where d0 between ate - 90 and ate - 1 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia = p.d0 + 1)),
      'd7_base',  (select count(*) from primeiro where d0 between ate - 90 and ate - 13),
      'd7',       (select count(*) from primeiro p where d0 between ate - 90 and ate - 13 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia between p.d0 + 7 and p.d0 + 13)),
      'd30_base', (select count(*) from primeiro where d0 between ate - 90 and ate - 36),
      'd30',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 36 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia between p.d0 + 30 and p.d0 + 36))),
    -- primeiros passos de quem começou nos últimos 30 dias (cada linha é contada sozinha)
    'passos', jsonb_build_object(
      'novos',    (select count(*) from novos30),
      'guia',     (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:guia')),
      'plantao',  (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:plantao')),
      'conta',    (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:conta')),
      'recebi',   (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:recebi'))),
    -- 23/12/2026: quantos abrem pelo ícone e quantos ligaram os avisos (só contam de quem abriu o app depois dessa versão)
    'chamam', jsonb_build_object(
      'ativos30',  (select count(distinct aparelho) from t where dia > ate - 30),
      'instalou',  (select count(*) from marcos m where m.tela = '_m:instalou' and exists (select 1 from t where t.aparelho = m.aparelho and t.dia > ate - 30)),
      'avisos',    (select count(*) from marcos m where m.tela = '_m:avisos'   and exists (select 1 from t where t.aparelho = m.aparelho and t.dia > ate - 30))),
    -- quem lançou o plantão já no 1º dia volta mais? (começaram há pelo menos 7 dias, nos últimos 90; "voltou" = usou em outro dia depois do primeiro)
    'volta_plantao', jsonb_build_object(
      'no_dia', true,
      'com_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and p.aparelho in (select aparelho from lancou1)),
      'com',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and p.aparelho in (select aparelho from lancou1) and exists (select 1 from t where t.aparelho = p.aparelho and t.dia > p.d0)),
      'sem_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and p.aparelho not in (select aparelho from lancou1)),
      'sem',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and p.aparelho not in (select aparelho from lancou1) and exists (select 1 from t where t.aparelho = p.aparelho and t.dia > p.d0)),
      'com_semana', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and p.aparelho in (select aparelho from lancou1) and exists (select 1 from t where t.aparelho = p.aparelho and t.dia >= p.d0 + 7)),
      'com_semana_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and p.aparelho in (select aparelho from lancou1)),
      'sem_semana', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and p.aparelho not in (select aparelho from lancou1) and exists (select 1 from t where t.aparelho = p.aparelho and t.dia >= p.d0 + 7)),
      'sem_semana_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and p.aparelho not in (select aparelho from lancou1))),
    -- 26/12/2026: onde a pessoa para no 1º lançamento (quem salvou passou por tudo; os marcos só existem da versão de 26/12/2026 em diante)
    'lancar', jsonb_build_object(
      'guia_plantao', (select count(distinct aparelho) from u where tela = '_guia:plantao' and dia > ate - 30),
      'guia_ver',     (select count(distinct aparelho) from u where tela = '_guia:ver' and dia > ate - 30),
      'abriu',    (select count(*) from lz),
      'onde',     (select count(*) from lz where onde or dinheiro or salvou),
      'dia',      (select count(*) from lz where dia_ or dinheiro or salvou),
      'dinheiro', (select count(*) from lz where dinheiro or salvou),
      'valor',    (select count(*) from lz where valor or salvou),
      'cai',      (select count(*) from lz where cai or salvou),
      'salvou',   (select count(*) from lz where salvou)),
    -- 27/12/2026: o que as pessoas fizeram no período (aparelhos; só o fato, nunca valor, nome nem contato)
    'acoes', jsonb_build_object(
      'recebi',   (select count(distinct aparelho) from u where tela = '_a:recebi'  and dia between de and ate),
      'cobrar',   (select count(distinct aparelho) from u where tela = '_a:cobrar'  and dia between de and ate),
      'cobrou',   (select count(distinct aparelho) from u where tela = '_a:cobrou'  and dia between de and ate),
      'indicou',  (select count(distinct aparelho) from u where tela = '_m:indicou' and dia between de and ate),
      'convite',  (select count(distinct aparelho) from u where tela = '_m:convite' and dia between de and ate)),
    -- modo usado no período (cada aparelho conta uma vez)
    'modos', jsonb_build_object(
      'simples',  (select count(*) from modo where tela = '_modo:simples'),
      'completo', (select count(*) from modo where tela = '_modo:completo')),
    'equipe', (select count(*) from equipe)
  ));
end $$;
revoke all on function public.resumo_uso(int) from public;
grant execute on function public.resumo_uso(int) to anon, authenticated;

-- ============================================================
-- Plano Pro da brapi (29/11/2026)
-- ============================================================
-- Indicadores de FIIs e ações (função "fundamentos"), guardados 24 horas. Leitura pública, como os preços.
create table if not exists public.fundamentos (
  ticker     text primary key,
  dados      jsonb not null,
  atualizado timestamptz not null default now(),
  hist_em    timestamptz            -- quando o histórico longo (10 anos) foi gravado em precos_hist
);
alter table public.fundamentos enable row level security;
drop policy if exists "todos leem fundamentos" on public.fundamentos;
create policy "todos leem fundamentos" on public.fundamentos for select to anon, authenticated using (true);

-- cabeçalhos das tarefas automáticas (igual ao bloco de proteções; repetido aqui para este bloco rodar sozinho)
create or replace function public.sallos_cron_headers()
returns jsonb language sql stable security definer set search_path = public, vault as $$
  select jsonb_build_object('Content-Type', 'application/json', 'x-sallos-cron',
    coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'sallos_cron' limit 1), ''));
$$;
revoke all on function public.sallos_cron_headers() from public, anon, authenticated;

-- Cotações a cada 5 minutos durante o pregão (10h às 18h de Brasília = 13h às 21h UTC), mais o fechamento às 18h30
select cron.unschedule(jobname) from cron.job where jobname in ('sallos-cotacoes', 'sallos-cotacoes-fechamento');
select cron.schedule('sallos-cotacoes', '*/5 13-20 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := public.sallos_cron_headers(), body := '{"todos": true}'::jsonb, timeout_milliseconds := 60000) $$);
select cron.schedule('sallos-cotacoes-fechamento', '30 21 * * 1-5',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/cotacoes', headers := public.sallos_cron_headers(), body := '{"todos": true}'::jsonb, timeout_milliseconds := 60000) $$);

-- ============================================================
-- Resumo da manhã no iPhone (06/12/2026)
-- Rode este bloco inteiro de uma vez. Depois, em Edge Functions, crie a função "push-manha" com o código de
-- supabase/functions/push-manha/index.ts e desligue "Verify JWT". Não precisa criar segredo: a função cria
-- as próprias chaves na primeira vez.
-- O servidor guarda só o endereço de aviso de cada celular (sem nome, e-mail nem valores). Às 7h ele manda
-- um "toque" vazio e o celular monta o resumo com o que já tem guardado.
-- ============================================================
create table if not exists public.push_inscricoes (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  criado timestamptz not null default now(),
  visto timestamptz not null default now(),
  falhas int not null default 0
);
alter table public.push_inscricoes enable row level security; -- sem regras: ninguém de fora lê nem grava direto

create table if not exists public.push_chaves (
  id int primary key check (id = 1),
  publica text not null,
  privada text not null
);
alter table public.push_chaves enable row level security; -- só a função lê

-- o app inscreve e tira o celular por estas duas funções (só aceita endereços dos serviços de aviso conhecidos)
create or replace function public.registrar_push(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_endpoint is null or length(p_endpoint) > 1000 or length(coalesce(p_p256dh, '')) not between 40 and 200 or length(coalesce(p_auth, '')) not between 10 and 100 then
    raise exception 'inscrição inválida';
  end if;
  if p_endpoint !~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'serviço de aviso desconhecido';
  end if;
  -- 09/12/2026: limite para ninguém encher a lista com celulares inventados
  if not exists (select 1 from public.push_inscricoes where endpoint = p_endpoint)
     and (select count(*) from public.push_inscricoes) >= 50000 then
    raise exception 'lista de avisos cheia';
  end if;
  if not exists (select 1 from public.push_inscricoes where endpoint = p_endpoint)
     and (select count(*) from public.push_inscricoes where criado > now() - interval '1 hour') >= 500 then
    raise exception 'muitas inscrições agora, tente mais tarde';
  end if;
  insert into public.push_inscricoes (endpoint, p256dh, auth) values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, visto = now(), falhas = 0;
end $$;
create or replace function public.remover_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_inscricoes where endpoint = p_endpoint;
$$;
revoke all on function public.registrar_push(text, text, text) from public;
revoke all on function public.remover_push(text) from public;
grant execute on function public.registrar_push(text, text, text) to anon, authenticated;
grant execute on function public.remover_push(text) to anon, authenticated;

-- celular que não abre o app há 60 dias sai da lista
create or replace function public.limpar_push() returns void language sql security definer set search_path = public as $$
  delete from public.push_inscricoes where visto < now() - interval '60 days';
$$;
revoke all on function public.limpar_push() from public, anon, authenticated;

-- todo dia às 7h de Brasília (10h UTC)
select cron.unschedule(jobname) from cron.job where jobname in ('sallos-push-manha', 'sallos-push-limpar');
select cron.schedule('sallos-push-manha', '0 10 * * *',
  $$ select net.http_post(url := 'https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/push-manha', headers := public.sallos_cron_headers(), body := '{}'::jsonb, timeout_milliseconds := 120000) $$);
select cron.schedule('sallos-push-limpar', '30 9 * * 0', $$ select public.limpar_push() $$);

-- =====================================================================
-- Histórico dos dados (06/12/2026): rede de segurança.
-- Antes de qualquer item ser mudado ou apagado na tabela records, a versão
-- anterior é copiada para records_hist e fica 60 dias. Ninguém lê pelo app
-- (sem regras de acesso); só pelo painel, para recuperar algo se precisar.
-- =====================================================================
create table if not exists public.records_hist (
  hist_id bigserial primary key,
  user_id uuid not null,
  collection text not null,
  id text not null,
  data jsonb,
  deleted boolean,
  updated_at timestamptz,
  guardado_em timestamptz not null default now()
);
create index if not exists records_hist_user_idx on public.records_hist (user_id, collection, id, guardado_em desc);
alter table public.records_hist enable row level security;
revoke all on public.records_hist from anon, authenticated;

create or replace function public.guardar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' or old.data is distinct from new.data or old.deleted is distinct from new.deleted then
    insert into public.records_hist (user_id, collection, id, data, deleted, updated_at)
    values (old.user_id, old.collection, old.id, old.data, old.deleted, old.updated_at);
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists records_guardar_historico on public.records;
create trigger records_guardar_historico before update or delete on public.records
for each row execute function public.guardar_historico();

select cron.unschedule(jobname) from cron.job where jobname = 'sallos-hist-limpar';
select cron.schedule('sallos-hist-limpar', '30 6 * * *',
  $$ delete from public.records_hist where guardado_em < now() - interval '60 days' $$);

-- Excluir a conta apaga também o histórico da pessoa (LGPD)
create or replace function public.excluir_minha_conta()
returns void language plpgsql security definer set search_path = public, auth as $$
declare eu uuid := auth.uid();
begin
  if eu is null then raise exception 'sem login'; end if;
  delete from public.records where user_id = eu;
  delete from public.records_hist where user_id = eu;
  delete from public.cotacoes_pedidos where user_id = eu;
  delete from auth.users where id = eu;
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- =====================================================================
-- Notícias da carteira (08/12/2026): fatos relevantes, comunicados, avisos e relatórios dos fundos,
-- vindos da B3 (dados públicos). A função "noticias" guarda aqui 2 horas a lista de cada empresa ou fundo.
-- Ninguém lê pelo app (sem regras de acesso): só a função. Depois de rodar, crie em Edge Functions a
-- função "noticias" com o código de supabase/functions/noticias/index.ts e desligue "Verify JWT".
-- =====================================================================
create table if not exists public.noticias_b3 (
  raiz  text primary key,          -- 4 primeiras letras do código (PETR, HGLG)
  dados jsonb not null,
  em    timestamptz not null default now()
);
alter table public.noticias_b3 enable row level security;

-- ============ Sallos: preço de cada papel ao longo do dia (10/12/2026) ============
-- A função cotacoes grava aqui cada preço lido no pregão (a cada 5 minutos) e apaga o que tem mais de 3 dias.
-- O app lê para desenhar o gráfico do dia na janela "Ver o dia de cada papel".
create table if not exists public.cotacoes_dia (
  ticker text not null,
  em     timestamptz not null,
  preco  numeric not null,
  primary key (ticker, em)
);
alter table public.cotacoes_dia enable row level security;
drop policy if exists "logados leem cotacoes do dia" on public.cotacoes_dia;
create policy "logados leem cotacoes do dia" on public.cotacoes_dia for select to authenticated using (true);

-- =====================================================================
-- Proteções de 12/12/2026 (diagnóstico antes de vender). Pode rodar o bloco
-- inteiro mais de uma vez. Nada aqui muda o que o app mostra.
-- =====================================================================

-- 1) Códigos que a brapi recusou: a função "cotacoes" não tenta de novo por 7 dias
--    (ninguém gasta a cota paga com código inventado). Só a função lê e grava.
create table if not exists public.cotacoes_recusados (
  ticker text primary key,
  em     timestamptz not null default now()
);
alter table public.cotacoes_recusados enable row level security;
revoke all on public.cotacoes_recusados from anon, authenticated;

-- 2) Cada conta pode pedir cotação de até 300 papéis; o que passar disso é ignorado em silêncio.
create or replace function public.limitar_pedidos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.cotacoes_pedidos where user_id = new.user_id and ticker = new.ticker) then return new; end if;
  if (select count(*) from public.cotacoes_pedidos where user_id = new.user_id) >= 300 then return null; end if;
  return new;
end $$;
drop trigger if exists cotacoes_pedidos_limite on public.cotacoes_pedidos;
create trigger cotacoes_pedidos_limite before insert on public.cotacoes_pedidos
for each row execute function public.limitar_pedidos();
-- pedidos que ninguém renova há 60 dias saem
select cron.unschedule(jobname) from cron.job where jobname = 'sallos-pedidos-limpar';
select cron.schedule('sallos-pedidos-limpar', '40 6 * * 0',
  $$ delete from public.cotacoes_pedidos where visto_em < now() - interval '60 days';
     delete from public.cotacoes_recusados where em < now() - interval '30 days' $$);

-- 3) Tamanho por conta na nuvem: cada item até 1 MB e até 60.000 itens por conta
--    (um uso normal de vários anos fica muito abaixo disso).
create or replace function public.limitar_records() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if octet_length(new.data::text) > 1048576 then raise exception 'item grande demais'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.records where user_id = new.user_id) >= 60000 then raise exception 'limite de itens da conta'; end if;
  return new;
end $$;
drop trigger if exists records_limite on public.records;
create trigger records_limite before insert or update on public.records
for each row execute function public.limitar_records();

-- 4) Histórico (rede de segurança de 60 dias): quando a única coisa que mudou na linha de
--    configurações foi a cotação dos papéis, guarda no máximo uma versão por dia
--    (antes guardava uma a cada 5 minutos e o banco enchia). Qualquer outra mudança
--    continua guardando a versão anterior na hora, como antes.
create or replace function public.guardar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' or old.data is distinct from new.data or old.deleted is distinct from new.deleted then
    if tg_op = 'UPDATE' and old.collection = 'settings'
       and old.deleted is not distinct from new.deleted
       and (old.data - 'cotacoes') is not distinct from (new.data - 'cotacoes')
       and exists (select 1 from public.records_hist h
                    where h.user_id = old.user_id and h.collection = old.collection and h.id = old.id
                      and h.guardado_em > now() - interval '24 hours') then
      return new;
    end if;
    insert into public.records_hist (user_id, collection, id, data, deleted, updated_at)
    values (old.user_id, old.collection, old.id, old.data, old.deleted, old.updated_at);
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create index if not exists records_hist_guardado_idx on public.records_hist (guardado_em);
-- a limpeza diária também tira o histórico de contas que já não existem (LGPD)
select cron.unschedule(jobname) from cron.job where jobname = 'sallos-hist-limpar';
select cron.schedule('sallos-hist-limpar', '30 6 * * *',
  $$ delete from public.records_hist where guardado_em < now() - interval '60 days';
     delete from public.records_hist h where not exists (select 1 from auth.users u where u.id = h.user_id) $$);

-- 5) Contagem anônima de uso: guarda só os últimos 400 dias
select cron.unschedule(jobname) from cron.job where jobname = 'sallos-uso-limpar';
select cron.schedule('sallos-uso-limpar', '50 6 * * 0', $$ delete from public.uso_telas where dia < current_date - 400 $$);

-- 6) Pasta das notas fiscais: o servidor recusa arquivo acima de 10 MB e o que não for PDF ou foto
update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
 where id = 'notas';

-- 7) Funções internas de gatilho: ninguém chama pela internet
revoke execute on function public.guardar_historico() from public, anon, authenticated;
revoke execute on function public.limitar_pedidos() from public, anon, authenticated;
revoke execute on function public.limitar_records() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'set_updated_at') then
    revoke execute on function public.set_updated_at() from public, anon, authenticated;
  end if;
end $$;

-- 8) Resumo de uso: hoje responde a qualquer visitante porque o segredo "sallos_relatorio"
--    não existe no Vault. Para fechar: Supabase > Project Settings > Vault > New secret,
--    nome sallos_relatorio, com uma senha longa escolhida por você (a mesma que o relatório
--    automático usa no cabeçalho x-relatorio-key). Não há SQL para isso: é você quem digita.

-- ============================================================
-- Sallos Voice (13/12/2026): quantas frases de cada conta foram para a IA em cada mês.
-- Só a função "voz" (com a chave do servidor) lê e grava; ninguém de fora enxerga.
-- Rodar este bloco uma vez e depois publicar a função "voz" (Verify JWT desligado)
-- com o segredo ANTHROPIC_API_KEY.
-- ============================================================
create table if not exists public.voz_uso (
  user_id uuid not null references auth.users(id) on delete cascade,
  mes text not null,
  n integer not null default 0,
  primary key (user_id, mes)
);
alter table public.voz_uso enable row level security;
revoke all on public.voz_uso from public, anon, authenticated;

-- soma 1 e devolve o total do mês; devolve -1 (sem somar) se a conta já chegou ao limite
create or replace function public.voz_contar(p_user uuid, p_mes text, p_limite integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  insert into public.voz_uso (user_id, mes, n) values (p_user, p_mes, 1)
  on conflict (user_id, mes) do update set n = public.voz_uso.n + 1
    where public.voz_uso.n < p_limite
  returning n into v;
  return coalesce(v, -1);
end $$;
revoke execute on function public.voz_contar(uuid, text, integer) from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname = 'sallos-voz-limpar';
select cron.schedule('sallos-voz-limpar', '40 6 1 * *', $$ delete from public.voz_uso where mes < to_char(now() - interval '400 days', 'YYYY-MM') $$);

-- ============================================================
-- Gráfico de velas na Análise completa (20/12/2026): abertura e volume de cada dia em "precos_hist".
-- Rodar este bloco uma vez e depois publicar de novo as funções "historico" e "fundamentos".
-- A função abaixo só é chamada pela "fundamentos" (com a chave do servidor): põe os dias que faltam e, no dia
-- que já existe, só completa a abertura e o volume quando o fechamento é o mesmo (o preço da B3 não é trocado).
-- ============================================================
alter table public.precos_hist add column if not exists abertura numeric, add column if not exists volume numeric;

create or replace function public.precos_hist_completar(linhas jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  insert into public.precos_hist (ticker, data, fechamento, maxima, minima, abertura, volume)
  select distinct on (x.ticker, x.data) x.ticker, x.data, x.fechamento, x.maxima, x.minima, x.abertura, x.volume
  from jsonb_to_recordset(linhas) as x(ticker text, data date, fechamento numeric, maxima numeric, minima numeric, abertura numeric, volume numeric)
  where x.ticker is not null and x.data is not null and x.fechamento > 0
  order by x.ticker, x.data
  on conflict (ticker, data) do update set
    abertura = case when public.precos_hist.abertura is null and excluded.abertura > 0
                     and abs(excluded.fechamento - public.precos_hist.fechamento) <= public.precos_hist.fechamento * 0.006
                    then excluded.abertura else public.precos_hist.abertura end,
    volume   = case when public.precos_hist.volume is null and excluded.volume > 0
                     and abs(excluded.fechamento - public.precos_hist.fechamento) <= public.precos_hist.fechamento * 0.006
                    then excluded.volume else public.precos_hist.volume end;
  get diagnostics v = row_count;
  return v;
end $$;
revoke execute on function public.precos_hist_completar(jsonb) from public, anon, authenticated;
