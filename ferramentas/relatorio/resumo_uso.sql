-- Relatório de uso (27/12/2026): só dias completos, "lançou no 1º dia", um modo por aparelho
-- e as ações que faltavam (convite, Cobrar, Recebi: só o fato, sem valor nem nome).
-- Cole tudo no Supabase > SQL Editor e toque em Run. Só troca a função resumo_uso (só totais).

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
