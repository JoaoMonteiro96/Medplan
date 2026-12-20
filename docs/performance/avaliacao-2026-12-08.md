# Desempenho no dia a dia: avaliação de 08/12/2026

1. Tarefa: medir o Sallos num celular simulado lento (abrir, trocar de aba, Investimentos e Dividendos, digitar valor, rolar listas), achar o que roda à toa e listar as 8 melhorias de maior ganho. Só diagnóstico: o app não foi alterado, sem commit nem push.
2. Agente: performance. Compara com `docs/performance/analise-2026-12-05.md`.

## Resumo para o João
O Sallos abre e responde bem com poucos dados. Para quem tem anos de plantões (testei 2.760), cada troca de aba levava cerca de 0,6 a 0,7 segundo no celular lento, e isso é perceptível. Achei duas causas pequenas no código. Numa cópia de teste (fora do app), consertar as duas fez a troca de aba cair para uns 0,15 segundo e a abertura ficar 1 segundo mais rápida. Cada conserto é de uma linha. Nada foi mudado no app de verdade. Falta o seu "pode fazer".

## Como medi
- Chromium + Playwright 1.63, celular 412x915 com toque, CPU 4x mais lenta, dados de `ferramentas/dados/teste.json` (69 plantões, 6 investimentos), nuvem desligada (`mediplan-cloud-skip=1`), serviços externos bloqueados, servidor local com gzip nível 6, service worker bloqueado (primeira visita).
- Rede lenta (4G: 1,6 Mbps e 150 ms) só nas medidas de abertura; nas trocas de tela, rede livre. Abertura: 3 execuções por cenário; "Hoje pronta" = a barra de baixo (`.dock`) aparece.
- Cenário grande: os plantões de teste repetidos mês a mês, 2.760 plantões ao todo (cerca de 40 meses), 304 despesas, 66 investimentos. É inventado; serve para ver como cresce.
- Contei trocas de tela pelo número de "commits" do React (gancho `__REACT_DEVTOOLS_GLOBAL_HOOK__`), tarefas longas (`PerformanceObserver longtask`) e perfil de CPU do Chrome (`Profiler`).
- Os consertos de teste foram feitos só numa cópia do `js/` em pasta temporária (scratchpad). Os scripts ficam fora do Git.
- Aviso: durante a medição o `js/` foi remontado por outra pessoa (os nomes dos pedaços mudaram). Os tamanhos abaixo são do `js/` mais novo; o comportamento medido não mudou.

## Fatos medidos

### Peso (js/ atual)
| Pedaço | Bruto | gzip -9 |
|---|---|---|
| `app.js` (entrada) | 3,9 KB | 2,0 KB |
| `chunk-*.js` (o grosso do app, React incluso) | 1.091 KB | 292,7 KB |
| `investimentos` | 105 KB | 28,5 KB |
| `importar` | 62 KB | 19,9 KB |
| `impostos` | 44 KB | 12,6 KB |
| `metas` | 28 KB | 8,1 KB |
| `analise` | 21 KB | 7,2 KB |
| `abertura` | 16 KB | 4,1 KB |
| `retrospectiva` | 11 KB | 3,6 KB |
| Soma | 1.382 KB | cerca de 379 KB |
- Para a Hoje aparecer baixa só o `chunk` + `app.js` (cerca de 295 KB gz). Os outros 7 pedaços (cerca de 84 KB gz) baixam logo depois da primeira tela (`TELAS_DEPOIS`, `app.jsx:17` e `app.jsx:11720`).
- Dentro do chunk grande, 978 KB são do próprio `app.jsx` e 177 KB do React (metafile numa montagem de teste; sem o `define` de produção, ordem de grandeza). Em `app.jsx` 271-273 estão as listas de papéis da bolsa (`ASSET_RAW`, cerca de 50 KB brutos, **14,9 KB gz**), que só servem na busca do Novo lançamento.
- Dados no aparelho: 23 KB (teste) e cerca de 262 KB (2.760 plantões). `JSON.parse+stringify` do dado de teste: 0,6 ms com CPU 4x.

### Abertura até a Hoje (primeira visita)
| Cenário | Hoje pronta | 1ª pintura | Tarefa longa principal | Heap / elementos na tela |
|---|---|---|---|---|
| 69 plantões, 4G lento + CPU 4x | 2,63 / 2,66 / 2,66 s | 330-364 ms | 265-318 ms | 12 MB / 391 |
| 69 plantões, CPU 4x, rede livre | 0,58 / 0,61 / 0,62 s | 112-140 ms | 288-303 ms | 10-12 MB / 391 |
| 2.760 plantões, 4G lento + CPU 4x | **3,86 / 3,91 / 4,06 s** | 344-356 ms | **1.014-1.087 ms**, e mais 2 tarefas de 550-720 ms nos 2 s seguintes | 22 MB / 383 |
| 2.760 plantões, CPU 4x, rede livre | 1,83 / 1,93 / 2,09 s | 100-192 ms | 1.003-1.095 ms (+2 de 560-680 ms) | 19-22 MB |
- Com poucos dados, a abertura em rede lenta (2,6 s) vai quase toda em baixar os 295 KB; a execução é uns 0,3 s. Em 05/12 foi 2,9 s: ficou um pouco melhor depois de separar as telas.
- Erros de página: nenhum em todas as execuções.

### Trocas de tela (CPU 4x, rede livre; tempo até o 2º quadro pintado)
| O que | 69 plantões | 2.760 plantões |
|---|---|---|
| Hoje → Plantões (calendário) | 72-91 ms | **576-634 ms** |
| Plantões → Contas | 73-175 ms | **596-729 ms** |
| Contas → Hoje | 83 ms | **756 ms** |
| Investimentos (pelo Mais) | 93 ms | **584 ms** |
| Investimentos › Ativos / Evolução / Dividendos / Vendas / Resumo | 31-64 ms | 26-82 ms |
| Investimentos › Lançamentos | 44 ms | 93 ms (1.645 elementos na tela, 66 lançamentos) |
- Cada troca faz 2 commits do React (Investimentos abre com 4). As sub-abas de Investimentos, incluindo Dividendos, são baratas (1 commit, abaixo de 100 ms): o custo está nas trocas de aba grandes, não nelas.
- Depois de abrir Investimentos: 5 chamadas à função `proventos` (uma por papel) saem na abertura do app (bloqueadas no teste, como as demais).

### Digitar um valor
- Novo lançamento de investimento (campo Preço médio, 6 teclas): 12-28 ms por tecla (do toque até o 2º quadro), 1 commit por tecla.
- Novo plantão (campo valor, 5 teclas): 13-21 ms por tecla (69 plantões) e 12-23 ms (2.760 plantões), 1 commit por tecla. O formulário guarda o texto no próprio estado e **não recalcula o mês a cada tecla**: não há problema aqui.

### Parado (sem mexer), 15 s na Hoje
- 0 commits, 0 disparos de timer. Timers criados na Hoje sem nuvem: 1 (`enviarUso`, a cada 120 s, `app.jsx:2584`). Com conta logada o código cria mais 2: `computeDiff` a cada 30 s (`app.jsx:3000`, roda mesmo com o app escondido) e cotações a cada 5 min (`app.jsx:3750`, esse só roda na tela visível e no pregão). Os com login **não foram medidos** (sem credenciais); isso vem da leitura do código.

### Rolagem
- Com 304 despesas e 2.760 plantões, Contas e Calendário só desenham o mês aberto: 515 e 430 elementos na tela, página de uma tela e pouco de altura. Não há lista longa para rolar nessas telas; a rolagem não mostrou quadros lentos (mediana 16 ms), mas a medida é fraca porque não havia o que rolar. A única lista grande é Investimentos › Lançamentos (1.645 elementos com 66 lançamentos).

## O que achei (causa dos números ruins)
1. **O cache de contas do mês é jogado fora a cada toque.** `app.jsx:3141`: `const provFora = contab.provFora || {}` cria um objeto novo a cada renderização quando a pessoa nunca tirou um dividendo (quase todos). Isso refaz `proventosLista` (`app.jsx:3144`), que é uma das dependências do cache de `buildIncomeItems/buildExpenseItems` (`app.jsx:3231-3234`). Evidência: contando as chamadas de `buildIncomeItems0` numa cópia, ela rodou 173 vezes na abertura e mais 53 a cada troca de aba (2 commits). Com a dependência fixa, caiu para 67 na abertura e **0** em cada troca. Marcando qual dependência muda, só a nº 8 (`proventosLista`) mudava a cada commit.
2. **`inMonth` abre e converte a data em texto a cada chamada** (`app.jsx:3091-3095`: `iso.split("-").map(Number)`). É chamada para cada plantão × cada mês de cada gráfico, a cada renderização. No perfil de CPU era a função nº 1: 1.136-1.468 ms só na abertura com 2.760 plantões e cerca de 190-210 ms por troca de aba.

### Prova: os dois consertos numa cópia (fora do app)
| Medida (2.760 plantões, CPU 4x) | Hoje | Só conserto 1 | Consertos 1 + 2 |
|---|---|---|---|
| Hoje pronta, 4G lento | 3,86-4,06 s | 3,57-3,73 s | **2,77-2,86 s** |
| Hoje pronta, rede livre | 1,83-2,09 s | 1,62-1,78 s | **0,84-1,07 s** |
| Tarefa longa da abertura | 1.014-1.087 ms | 963-1.043 ms | **464-496 ms** |
| Troca de aba (calendário, Contas, Hoje) | 576-756 ms | 409-472 ms | **105-175 ms** |
| Investimentos pelo Mais | 584 ms | 446 ms | 99 ms |
- Com poucos dados os consertos mudam pouco (já era rápido). Quem tem muito histórico é quem sente.
- O que sobra no perfil depois dos dois: `monthStats`/histórico de 12 meses (`oi`, cerca de 70-90 ms por troca) e as somas por mês (`rg`, cerca de 30 ms), além da própria renderização.

## As 8 melhorias de maior ganho (por prioridade; nada foi feito)
| # | O que fazer | Onde | Ganho esperado | Esforço | Risco |
|---|---|---|---|---|---|
| 1 | Trocar `contab.provFora \|\| {}` por um valor fixo (constante vazia ou `useMemo`) para o cache de contas do mês deixar de ser descartado a cada renderização. Depois, auditar outros `\|\| {}` / `\|\| []` que entram em listas de dependências. | `app.jsx:3141` (e dependências de `app.jsx:3231`) | **Medido:** troca de aba 600-750 para 410-470 ms (sozinho) com 2.760 plantões; chamadas de refazer contas 53 por troca para 0. | Uma linha | Baixo (rodar `calculos.cjs`, `larguras.cjs`) |
| 2 | `inMonth` comparar pedaços do texto (`slice`) em vez de `split + map(Number)`. Mesmo cuidado nos outros lugares que quebram datas em loops. | `app.jsx:3091-3095` (17 usos) | **Medido:** com o 1, troca de aba cai para 105-175 ms e a abertura em rede lenta de 3,9 para 2,8 s (2.760 plantões). | Uma linha | Baixo (datas vazias ou mal formadas: manter `if (!iso) return false`) |
| 3 | Guardar com `useMemo` o histórico de 12 meses e as somas por mês (`monthStats`, `history12`, `investmentsHistory12`, `rg`), usando as mesmas dependências do cache de contas. Hoje são refeitos a cada renderização (cerca de 32 chamadas de `oi` e 13 de `rg` por renderização). | `app.jsx:3944` e `app.jsx:3955`, `app.jsx:4064` | Hipótese: tira os 70-120 ms que sobram por troca com 2.760 plantões; com os dados de teste, quase nada. | Médio | Médio (conta de dinheiro: comparar valores antes e depois) |
| 4 | Criar um teste automático de desempenho (`ferramentas/testes/desempenho.cjs`) com os dois cenários (dados de teste e 2.760 plantões) e limites: troca de aba abaixo de 250 ms, abertura abaixo de 3,2 s em rede lenta, contagem de refazer contas por troca igual a zero. | `ferramentas/testes/` (os scripts desta avaliação servem de base) | Não acelera, mas teria pego o erro nº 1 (o cache de contas existe, mas nenhum teste notou que ele não funcionava). | Baixo a médio | Nenhum |
| 5 | Tirar do pedaço de abertura o que só serve numa tela: listas de papéis da bolsa (`ASSET_RAW`, 14,9 KB gz), texto da Ajuda (`AJUDA`), Férias, Cobrar, "Vale a pena?", Configurações. Mover para `telas/` (mesmo método de `telaDepois`). | `app.jsx:271-273`, `app.jsx:1757` e as telas citadas | **Medido:** só `ASSET_RAW` vale 14,9 KB gz (cerca de 75 ms em 4G). Hipótese: somando as outras, o pedaço de abertura de 293 KB cai para uns 230-250 KB e a Hoje em rede lenta ganha 0,2-0,3 s. | Alto | Médio a alto (offline: o service worker precisa guardar cada pedaço; rodar `telas-separadas.cjs` e `offline.cjs`) |
| 6 | Baixar as 7 telas de trás (84 KB gz) e pedir os proventos de cada papel quando o celular estiver ocioso (`requestIdleCallback`), e pedir os proventos de todos os papéis numa chamada só (hoje 5 chamadas na abertura, 1 por papel, em lotes). | `app.jsx:11720` (telas), pedidos de `proventos` por volta de `app.jsx:3100-3130` | Hipótese: menos disputa de banda e de CPU logo depois da primeira tela, resposta ao primeiro toque mais cedo em celular fraco. A chamada única exige o João publicar a função no Supabase. Não medi o efeito em separado. | Médio | Baixo a médio |
| 7 | Em Investimentos › Lançamentos (e em qualquer lista que cresça), mostrar os últimos meses e um botão "Ver mais antigos" (ou desenhar só o que aparece). | `telas/investimentos.jsx` (aba Lançamentos) | **Medido:** 1.645 elementos com 66 lançamentos e 93 ms para abrir; cresce com o histórico (na análise de 05/12, 2.011 elementos com 1.200 despesas). Hipótese: abaixo de 40 ms e cerca de 600 elementos. | Médio | Baixo a médio (manter busca e totais) |
| 8 | Dividir o `App` (cerca de 8.000 linhas numa função só, nenhum `React.memo`): separar estado de tela (aba aberta, menus, janelas) do estado dos dados, e embrulhar as telas pesadas com `React.memo` para trocar de aba não refazer tudo. Cada troca faz hoje 2 commits do App inteiro. Aproveitar também para só rodar o `computeDiff` de 30 s com o app visível. | `app.jsx:2528` em diante; `app.jsx:3000` | Hipótese: troca de aba abaixo de 80 ms mesmo com muito histórico; menos bateria. É a obra grande; só vale depois dos itens 1 a 3 e do teste do item 4. | Alto | Alto (mexe em tudo; testar a lista completa) |

Sugestão de ordem: 1, 2 e 4 juntos (rápidos e com prova); depois 3; depois 7, 6 e 5; o 8 só se, depois dos outros, ainda houver queixa.

## Testes
- Rodei: os scripts de medição (abertura, trocas, digitação, parado, rolagem, perfil de CPU, contagem de chamadas) no `js/` do repositório, sem erro de página. Rodei também a cópia com os dois consertos (só em pasta temporária) para dar o "antes e depois".
- **Não rodei** `larguras.cjs`, `calculos.cjs`, `offline.cjs` etc.: o app não foi alterado.
- **Não verificado:** segunda visita com service worker ligado (bloqueado nesta rodada; em 29/11 foi 463 ms), uso sem internet, chamadas ao Supabase com conta logada (sem credenciais; não medi tempo de rede da nuvem), memória em uso longo (só vi 10-22 MB logo após abrir), aparelho real (o limite de CPU do Chromium só aproxima), os timers de 30 s e 5 min (só pelo código), Dividendos com dados reais da B3 (as chamadas à função `proventos` ficam bloqueadas no teste, então a aba abriu com a lista vazia ou antiga de teste), brotli (o GitHub Pages usa gzip).

## Riscos
Os itens 1 e 2 são pequenos, mas mexem em quem monta as contas do mês: antes de publicar, rodar `calculos.cjs`, `larguras.cjs` e comparar os valores de Hoje, Contas e Recebimentos nos dados de teste. O item 5 mexe no uso sem internet.

## Aprovação necessária
"Pode fazer" do João para qualquer mudança no app. Nenhuma foi feita.
