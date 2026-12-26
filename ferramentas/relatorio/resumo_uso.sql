-- Relatório de uso: agora também onde a pessoa para ao lançar o 1º plantão (26/12/2026)
-- Cole tudo no Supabase > SQL Editor e toque em Run. Só troca a função resumo_uso (só totais).

create or replace function public.resumo_uso(dias int default 3)
returns jsonb language plpgsql stable security definer set search_path = public, vault as $$
declare
  n   int  := least(90, greatest(1, coalesce(dias, 3)));
  ate date := current_date;
  de  date := current_date - (least(90, greatest(1, coalesce(dias, 3))) - 1);
  senha text := (select decrypted_secret from vault.decrypted_secrets where name = 'sallos_relatorio' limit 1);
  veio  text := coalesce(current_setting('request.headers', true)::json ->> 'x-relatorio-key', '');
begin
  if senha is not null and senha <> '' and veio <> senha then raise exception 'sem permissão'; end if;
  return (
  -- aparelhos marcados como da equipe (abriram sallos.com.br/?equipe=1) ficam fora de todas as contas
  with equipe as (select distinct aparelho from uso_telas where tela = '_equipe'),
       u as (select * from uso_telas where aparelho not in (select aparelho from equipe)),
       t as (select * from u where left(tela, 1) <> '_'),
       primeiro as (select aparelho, min(dia) d0 from t group by aparelho),
       marcos as (select aparelho, tela from u where left(tela, 3) = '_m:' group by aparelho, tela),
       novos30 as (select aparelho from primeiro where d0 > ate - 30),
       -- 26/12/2026: até onde chegou quem abriu o Lançar pela 1ª vez nos últimos 30 dias
       lz as (select x.aparelho,
                bool_or(x.tela = '_m:lz-onde') onde, bool_or(x.tela = '_m:lz-dia') dia_, bool_or(x.tela = '_m:lz-dinheiro') dinheiro,
                bool_or(x.tela = '_m:lz-valor') valor, bool_or(x.tela = '_m:lz-cai') cai,
                exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:plantao') salvou
              from u x where left(x.tela, 6) = '_m:lz-' group by x.aparelho
              having bool_or(x.tela = '_m:lz-abriu' and x.dia > ate - 30))
  select jsonb_build_object(
    'de', de, 'ate', ate, 'dias', n,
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
    'volta', jsonb_build_object(
      'd1_base',  (select count(*) from primeiro where d0 between ate - 90 and ate - 1),
      'd1',       (select count(*) from primeiro p where d0 between ate - 90 and ate - 1 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia = p.d0 + 1)),
      'd7_base',  (select count(*) from primeiro where d0 between ate - 90 and ate - 13),
      'd7',       (select count(*) from primeiro p where d0 between ate - 90 and ate - 13 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia between p.d0 + 7 and p.d0 + 13)),
      'd30_base', (select count(*) from primeiro where d0 between ate - 90 and ate - 36),
      'd30',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 36 and exists (select 1 from t where t.aparelho = p.aparelho and t.dia between p.d0 + 30 and p.d0 + 36))),
    -- primeiros passos de quem começou nos últimos 30 dias
    'passos', jsonb_build_object(
      'novos',    (select count(*) from novos30),
      'guia',     (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:guia')),
      'plantao',  (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:plantao')),
      'conta',    (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:conta')),
      'recebi',   (select count(*) from novos30 x where exists (select 1 from marcos m where m.aparelho = x.aparelho and m.tela = '_m:recebi'))),
    -- 23/12/2026: quantos abrem pelo ícone e quantos ligaram os avisos (marcos novos; só contam de quem abriu o app depois dessa versão)
    'chamam', jsonb_build_object(
      'ativos30',  (select count(distinct aparelho) from t where dia > ate - 30),
      'instalou',  (select count(*) from marcos m where m.tela = '_m:instalou' and exists (select 1 from t where t.aparelho = m.aparelho and t.dia > ate - 30)),
      'avisos',    (select count(*) from marcos m where m.tela = '_m:avisos'   and exists (select 1 from t where t.aparelho = m.aparelho and t.dia > ate - 30))),
    -- quem lançou o 1º plantão volta mais? (começaram há pelo menos 7 dias, nos últimos 90; "voltou" = usou em outro dia depois do primeiro)
    'volta_plantao', jsonb_build_object(
      'com_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao')),
      'com',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao') and exists (select 1 from t where t.aparelho = p.aparelho and t.dia > p.d0)),
      'sem_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and not exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao')),
      'sem',      (select count(*) from primeiro p where d0 between ate - 90 and ate - 7 and not exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao') and exists (select 1 from t where t.aparelho = p.aparelho and t.dia > p.d0)),
      'com_semana', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao') and exists (select 1 from t where t.aparelho = p.aparelho and t.dia >= p.d0 + 7)),
      'com_semana_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao')),
      'sem_semana', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and not exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao') and exists (select 1 from t where t.aparelho = p.aparelho and t.dia >= p.d0 + 7)),
      'sem_semana_base', (select count(*) from primeiro p where d0 between ate - 90 and ate - 14 and not exists (select 1 from marcos m where m.aparelho = p.aparelho and m.tela = '_m:plantao'))),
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
    -- modo usado no período
    'modos', jsonb_build_object(
      'simples',  (select count(distinct aparelho) from u where tela = '_modo:simples' and dia between de and ate),
      'completo', (select count(distinct aparelho) from u where tela = '_modo:completo' and dia between de and ate)),
    'equipe', (select count(*) from equipe)
  ));
end $$;
revoke all on function public.resumo_uso(int) from public;
grant execute on function public.resumo_uso(int) to anon, authenticated;
