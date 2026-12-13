# Referências para o site do Sallos no computador · 2026-12-12

1. **Tarefa:** pesquisar como os grandes sites de investimento, de finanças pessoais e de plantão mostram as informações na tela grande (1100 px para cima) e traduzir isso em recursos para o Sallos no computador. Pedido do João em 12/12/2026: "O site precisa ser algo mais detalhado do que o aplicativo (...) quero ter mais recurso, quero que as informações fiquem mais claras".
2. **Agente responsável:** especialista-apps. Só leitura e pesquisa. Nada alterado no app, nenhum build, commit ou push.
3. **Objetivo:** dar ao orquestrador uma lista priorizada, por tela, do que vale levar para o computador, com referência, esforço e risco.

## 4. Evidências

### 4.1 Limites da pesquisa (leia primeiro)

- **Não abri nenhum site de referência.** O ambiente bloqueia quase tudo: `investidor10.com.br`, `statusinvest.com.br`, `help.sharesight.com`, `help.monarchmoney.com` e `support.ynab.com` falharam com "host fora da rede permitida" (12/12/2026). Depois de cinco falhas parei de tentar abrir sites.
- **Só o GitHub abriu.** Por isso o Ghostfolio é a única referência conferida na fonte (código das tabelas).
- **Todo o resto vem de resumos de busca** (WebSearch, 12/12/2026): páginas de ajuda, blogs das empresas, lojas de app e resenhas. Não vi nenhuma tela, nenhuma área logada, nenhum print. Comportamento ao passar o mouse e "quanta coisa cabe sem rolar" **não foram verificados em nenhum site**.
- O que escrevi sem fonte está marcado **(de memória, não conferido)**.
- Nenhum teste rodado. Dados fictícios não foram necessários.

### 4.2 O que o Sallos tem hoje no computador (fato, do código)

- Tabela "Detalhes" de Recebimentos com as colunas Data, Detalhe, Bruto, Líquido, Status (`app.jsx:9423`). Cabeçalho sem clique para ordenar.
- Tabela de Lançamentos de investimentos: Data, Ativo, Tipo, Qtd., Preço, Total (`telas/investimentos.jsx:1508`).
- Tabela de Ativos: Quant., Preço médio, Preço atual, Hoje, Rentabilidade, Saldo, % Carteira (`telas/investimentos.jsx:1329-1332`). A ordem é escolhida numa caixinha por classe (`inv-ordem-sel`), não no cabeçalho.
- **Um único arquivo para baixar em planilha:** o relatório do contador, mês ou ano (`baixarCsv` em `telas/impostos.jsx:11` e `:104-112`). Um PDF do mês (`app.jsx:4947`). Existe estilo de impressão (`@media print`, `app.jsx:6385` e outros).
- **Teclado:** só Esc fecha janelas, Enter confirma campos, setas no guia e na retrospectiva, e Tab preso nas janelas (`app.jsx:1401-1410`, `1854`, `1998`). Não há atalho para trocar de tela nem busca geral.
- **Dados do ano já existem no app:** `history12` (26 usos em `app.jsx`), `yearIncomeItems` e `yearExpenseItems` (`telas/impostos.jsx:14`), `cotacoes.__hist` (um valor por dia). Hoje só "Sobra mês a mês", Vendas (Mês/Ano/Tudo), IR do ano e a Retrospectiva usam o ano.

### 4.3 Carteira de investimentos

| Referência | O que foi visto | Fonte (busca de 12/12/2026) |
|---|---|---|
| **Ghostfolio** (conferido no código) | Tabela de posições com 8 colunas: ícone, Name, **First Activity, Quantity, Value** (essas três só aparecem na tela grande), Allocation, Change, Performance. **Todas ordenam ao clicar no cabeçalho.** Tabela de lançamentos: caixa de seleção, Name, Type, Date, Quantity, Unit Price, Fee, Value, Currency, Account, comentário, menu; Quantity, Unit Price e Fee só na tela grande; filtro por tipo só na tela grande; menu com Import Activities, Import Dividends, Export Activities, Export Drafts as ICS, Delete. Páginas: activities, allocations, analysis, fire, x-ray. Períodos: Today, WTD, MTD, YTD, 1Y, 5Y, Max. | https://github.com/ghostfolio/ghostfolio (README), `libs/ui/src/lib/holdings-table/holdings-table.component.html`, `libs/ui/src/lib/activities-table/activities-table.component.html`, `apps/client/src/app/pages/portfolio` |
| **Sharesight** | Relatório de desempenho separa o retorno em **capital gain, dividends, currency gain, total return**. Ícone de exportar no canto de cima à direita de todo relatório (PDF, Excel, Google Sheets). **Multi-Period Report:** compara até 5 períodos lado a lado, em % ou em dinheiro, agrupado como a pessoa escolher. Taxable Income Report (dividendos e imposto retido do período), Sold Securities Report (retorno do que foi vendido no período), Future Income (dividendos a receber). | https://help.sharesight.com/performance_calculation_method/ · https://help.sharesight.com/multi-period-report/ · https://help.sharesight.com/reports/ · https://www.sharesight.com/blog/see-gains-on-sold-stocks-with-sold-securities-report |
| **Investidor10** | Gerenciador calcula patrimônio, preço médio, rentabilidade, proventos recebidos e a receber; gráficos de evolução, alocação por classe e setor; filtros por ativo, setor e estratégia; comparação com Ibovespa, CDI e IFIX. **Agenda de dividendos:** alterna calendário e lista, por Data-Com ou Data de Pagamento, filtro "Ativos na minha carteira". Colunas da tabela da carteira (Ativo, Quant., Preço Médio, Preço Atual, Variação, Rentabilidade, Saldo, % Carteira) **(de memória, não conferido)**. | https://investidor10.com.br/conteudo/gerenciador-de-carteira-de-investimentos-investidor10-como-funciona-e-quais-recursos-oferece-121429/ · https://investidor10.com.br/conteudo/agenda-de-dividendoso-investidor10-121437/ |
| **Status Invest** | Painel com rentabilidade, composição, patrimônio, proventos e calendário de eventos dos ativos; importação por Excel com modelo; duas bases de rentabilidade ("Ativo carteira" e "Ativo mercado"). Exportar a carteira: não achei. | https://statusinvest.com.br/produtos/carteira-de-investimentos · https://www.idinheiro.com.br/investimentos/status-invest/ |
| **TradeMap (web)** | "Meu Desempenho" (retorno por período, mínima e máxima), comparação com Ibovespa, CDI, IPCA e dólar, "Minha Agenda" (proventos e eventos), aba **Relatórios** (total de proventos do ano, que dá para ordenar, aportes e movimentações), exportar relatórios de desempenho para Excel no plano pago. | https://trademap.com.br/noticias/news-1096473 · https://trademap.com.br/planos |
| **Kinvo (web)** | Versão web existe; comparação com CDI, IPCA e Ibovespa; alocação por tipo, setor e emissor; relatório em PDF e "resumo de posição para o imposto de renda" na web. Tabela de rentabilidade mês a mês **(de memória, não conferido)**. | https://renovainvest.com.br/?p=19889 · https://apps.apple.com/BR/app/id1327335329 |
| **Gorila** | Rentabilidade mensal, ganho/perda mensal, % do CDI, comparação com CDI, IBOV e IFIX; relatório em PDF para qualquer período; exportar dados para planilha. | https://www.idinheiro.com.br/investimentos/gorila-invest/ · https://gorila.com.br/core/docs/use-cases/enhancing-your-reports |
| **Meus Dividendos** | "Agenda de proventos" em calendário do mês: marca azul no dia do pagamento, laranja na data com; clicar no dia mostra os papéis, os valores e o total do dia; botão troca para rosca do mês; filtro por carteira. | https://www.meusdividendos.com/central-de-ajuda/como-utilizar-e-configurar-a-agenda-de-proventos |
| **Mais Retorno** | Formato da tabela de rentabilidade: linhas = ANO; colunas = Jan a Dez, "No ano", "Acumulado". | https://maisretorno.com/indice/cdi |
| **Snowball Analytics** | Calendário de dividendos, rendimento sobre o preço pago (yield on cost), renda por mês, pagamentos futuros do ano. | https://snowball-analytics.com/dividend-tracker · https://snowball-analytics.com/dividend-calendar |
| **Stock Events** | Dividendos por ano, por mês e por papel; versão web "em estágio inicial"; sincroniza com a agenda (pago). | https://stockevents.app/en/blog/stock-events-now-on-web |
| **Simply Wall St** | Gráfico em cascata com as partes do retorno; gráfico de quem mais ajudou e quem mais atrapalhou no período; tabela com last price, **fair value**, 7D return, total return. | https://support.simplywall.st/hc/en-us/articles/9423775242383-Understanding-the-New-Portfolio-Analysis-Calculations |
| **Yahoo Finance** | A pessoa monta a própria visão: escolhe as colunas e a ordem delas. Importar e exportar **só no navegador do computador** (`quotes.csv`). | https://help.yahoo.com/kb/SLN5231.html · https://help.yahoo.com/kb/SLN15034.html |
| **Koyfin** | "My Views": conjuntos de colunas salvos e reaproveitados; tecla "/" abre a barra de comando (ex.: `/MOV`). | https://www.koyfin.com/help/release-notes/v3-68-views-in-client-portfolios · https://koyfin.com/help/command-bar-search |
| **Google Finance** | Gráfico do valor da carteira com 1M, 6M, YTD e botão "Compare" com índice ou papel. | https://support.google.com/websearch/answer/11330383 |
| **Morningstar** | Visões personalizadas de colunas; X-Ray; exportar para Excel (pago). | https://www.morningstar.com/help-center/portfolio/custom-views-portfolio |
| **Empower** | Investing › Holdings com Shares, Price, 1-Day % e 1-Day $; Investing › Allocation. | https://support-personalwealth.empower.com/hc/en-us/articles/201169720-Investment-Account-Details |

### 4.4 Finanças pessoais na web

| Referência | O que foi visto | Fonte |
|---|---|---|
| **YNAB** | Relatório **Income v Expense só existe na web**: categorias nas linhas, meses nas colunas, mais "Average" e "Total", e o resultado de cada coluna no pé. **Spending Trends** também só na web. **Exportar só pela web** (CSV). Atalhos de teclado completos na web desde maio de 2024. | https://support.ynab.com/en_us/income-v-expense-Byu1BYWRq.md · https://support.ynab.com/en_us/how-to-export-reflection-data-Bykou09.md · https://www.ynab.com/whats-new/keyboard-shortcuts-the-fastest-way-to-ynab |
| **Monarch Money** | **Ctrl+K só na web**: busca categorias, lojas, contas, metas e relatórios salvos, e lista atalhos (ex.: `g` depois `r` abre Relatórios). Relatórios com abas Cash Flow, Spending e Income; **clicar numa parte do gráfico abre os lançamentos por trás**; na web, baixa em CSV os lançamentos do relatório. Cash Flow por mês, trimestre ou ano, quebrado por categoria, grupo ou loja; diagrama de fitas (Sankey) ou barras. Painel com botão "Customize" (tirar e arrastar blocos). Lançamentos: "Edit multiple" com caixas de seleção; painel de resumo à direita que recolhe. | https://help.monarch.com/hc/en-us/articles/38610714553108-CommandK-Search-Bar-and-Shortcuts · https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports · https://help.monarch.com/hc/en-us/articles/20504904768020-Cash-Flow · https://help.monarch.com/hc/en-us/articles/360058127551 · https://help.monarch.com/hc/en-us/articles/4402645984916 |
| **Copilot Money** | Web lançada em dez/2025, "otimizada para navegador de computador"; ainda sem Metas e sem Fluxo de caixa; forte para revisar lançamentos em lote (resenha). | https://help.copilot.money/en/articles/11780342-copilot-money-for-web · https://help.copilot.money/en/articles/13157382-web-faq |
| **Mobills** | Exportar escolhendo categorias, contas, tipo, período e formato (PDF, XLS ou CSV). O artigo descreve o celular; a web não foi confirmada. | https://ajuda.mobills.com.br/hc/en-us/articles/360051811854-How-to-export-my-data-on-Mobills |
| **Minhas Economias** | Versão web com orçamento, fluxo de caixa, metas ("sonhos"). Exportar: não achei. | https://canaltech.com.br/apps/como-controlar-melhor-seus-gastos-com-o-app-minhas-economias/ |
| **Organizze** | Nada encontrado sobre a versão web (duas buscas). | não verificado |

### 4.5 Plantão, escala e contabilidade para médico

| Referência | O que foi visto | Fonte |
|---|---|---|
| **Amion** | Relatório de contagem (tally): escolhe contar **plantões ou horas**, agrupar **por dia ou por serviço**, e o período (pode atravessar anos); inclui férias e folgas; copia para o Excel; dá para limitar cada médico a ver só os próprios totais. | https://support.amion.com/hc/en-us/articles/26324867136275-Tally-Statistic-Reports · https://support.amion.com/hc/en-us/articles/26282053157907-Tally-Viewing-Options |
| **QGenda** | Na web, caixa "Display" troca o formato da escala (grade por tarefa, calendário por pessoa, calendário por tarefa); filtros por local, pessoa e tarefa ("Hide All" e "Show" por pessoa); aba de estatísticas. | https://www.kansashealthsystem.com/intranet/assets/HITS/QGenda-user-guide.pdf · https://www.capterra.com/p/90628/QGenda/reviews/ |
| **Lightning Bolt** | Assinatura que mantém a escala na agenda do Google/Outlook; relatórios de como noites e sobreavisos se distribuem. | https://lightning-bolt.com/ · https://www.lightning-bolt.com/blog/create-fair-physician-schedules/ |
| **Escala (escala.app)** | Para o gestor: relatórios financeiros por horas trabalhadas, painel executivo, escala do dia. O plantonista consulta, troca e sincroniza com a agenda pessoal. Um cliente diz que exporta para o Excel para calcular honorários. | https://apps.apple.com/us/app/-/id998551095 · https://www.b2bstack.com.br/product/escala/avaliacoes |
| **Pega Plantão / Plantão Ativo (hoje Soffia)** | Voltados ao gestor: relatório de produtividade, faltas, horas extras; relatório de todos os plantões. Tela financeira do plantonista: não achei. | https://apps.apple.com/BR/app/id672911348 · https://apps.apple.com/br/app/soffia/id1126420396 |
| **Apps do plantonista** (Tenho Plantão, Yudoc, 1Plantão) | São de celular. PDF para repasses (Tenho Plantão); plantões pagos e em aberto por hospital e nota emitida (Yudoc). Versão para computador: não achei em nenhum. | https://apps.apple.com/br/app/tenho-plant%C3%A3o/id6472920612 · https://apps.apple.com/us/app/id1607868910 |
| **Agilize (painel do médico PJ)** | Painel com finanças, notas fiscais, impostos e pendências; notas com valor, impostos, cliente e situação; **DAS, INSS, IRRF, vencimentos, pendências e comprovantes num lugar só**; previsão de impostos e alerta de vencimento. | https://agilize.com.br/artigos/painel-financeiro-contabilidade-medico |
| **Contabilizei, Mitfokus, Contabilidade.com** | Texto de divulgação: "valor dos impostos em tempo real", impostos pagos e pendentes, pró-labore. Telas: não achei. | https://www.contabilizei.com.br/ · https://contabilidade.com/plataforma/ |
| ShiftAdmin, Dr. Plantão, MedPlantão, Meu Plantão | Nada útil encontrado. | não verificado |

## 5. Diagnóstico

### Fatos

1. **Nos sites de plantão, a tela grande é do gestor, não do médico.** Não achei nenhum site de plantão que mostre ao plantonista o próprio dinheiro no computador. O que serve ao Sallos vem deles em duas coisas só: a **contagem** (plantões, horas, noites, por período) e a **agenda sincronizada**. O resto do modelo vem dos sites de investimento e de finanças.
2. **O que os sites fazem só no computador** (visto em mais de uma fonte): relatório com os meses lado a lado (YNAB), exportar (YNAB, Yahoo, Monarch, Sharesight, TradeMap), busca com teclado (Monarch, Koyfin, YNAB), editar vários de uma vez (Monarch) e colunas a mais na mesma tabela (Ghostfolio: três colunas só aparecem na tela grande).
3. **O Sallos no computador tem as telas, mas poucas tabelas "de verdade":** só duas têm cabeçalho de coluna, nenhuma ordena pelo cabeçalho, só um arquivo sai em planilha, não há atalho de teclado nem busca geral, e o ano aparece em poucos lugares (4.2).

### Cinco padrões de tela grande que mais se repetem

1. **Números no topo, gráfico grande no meio, tabela densa embaixo** (Ghostfolio, Sharesight, Investidor10, Simply Wall St).
2. **A tabela é a tela:** cabeçalho que ordena, colunas escolhidas pela pessoa, linha de total, e colunas que só existem na tela grande (Ghostfolio, Yahoo, Koyfin, Morningstar).
3. **Seletor de período sempre à vista e o ano com os meses lado a lado** (Ghostfolio Today a Max; Monarch mês/trimestre/ano; Google Finance 1M/6M/YTD; YNAB Income v Expense; Sharesight até 5 períodos).
4. **Relatórios e "baixar" moram no computador**, com o botão no canto de cima à direita (Sharesight, YNAB, Monarch, Yahoo, TradeMap).
5. **Menu lateral + busca por teclado, e clicar no gráfico ou na linha abre o detalhe ao lado** sem sair da tela (Monarch Ctrl+K e painel de resumo; Koyfin "/"; calendário que troca para lista no Investidor10, Meus Dividendos e QGenda).

### Hipóteses (minha leitura, não testadas com médicos)

- O médico abre o computador em três momentos: fechar o mês, conversar com o contador e olhar a carteira com calma. Os três pedem **tabela, ano e arquivo para baixar**, mais do que gráfico novo.
- O ganho maior está em Recebimentos (quem deve, há quanto tempo) porque é a promessa da página /conheca e nenhum concorrente de plantão mostra isso na tela grande.

## 6. Alterações

Nenhuma realizada. **Propostas** (só computador, 1100 px para cima; tudo é acréscimo: nada sai do lugar, nenhum cartão ou gráfico atual é removido). Esforço: P = dias, M = 1 a 2 semanas, G = mais que isso, supondo que os dados já existem. Esforço é estimativa minha, não medida.

| # | Tela | O que é | Visto em | Por que ajuda o plantonista | Esforço | Risco regulatório |
|---|---|---|---|---|---|---|
| 1 | Recebimentos | **Tabela completa de plantões e cargos**: Data, Hospital, Turno, Horas, Bruto, Imposto, Líquido, R$/hora, Previsto para, Recebido em, Dias de atraso, Nota emitida; filtro por hospital e situação; total no pé | Ghostfolio (tabela de lançamentos), Monarch, Agilize (notas) | Confere o repasse do hospital linha a linha, como faria numa planilha | M | Nenhum |
| 2 | Recebimentos | **Quem me deve e há quanto tempo**: uma linha por hospital com A vencer, 1 a 30 dias, 31 a 60, mais de 60, Total e o botão Cobrar | Yudoc (pagos e em aberto por hospital); formato em faixas de atraso é de programas de contabilidade (de memória, não conferido) | É a pergunta da página /conheca; mostra de uma vez qual hospital cobrar | M | Nenhum |
| 3 | Geral | **Botão "Baixar" em toda tabela** (planilha e PDF), no canto de cima à direita | Sharesight, YNAB, Monarch, Yahoo, TradeMap | Manda para o contador ou guarda sem copiar à mão | P a M | Nenhum (o arquivo fica com a pessoa) |
| 4 | Geral | **Visão do ano**: tabela com Jan a Dez, Média e Total; linhas Recebido (por hospital), Impostos, Contas (por categoria), Investido, Sobra | YNAB Income v Expense (só web) | Renda de plantão varia muito; ver os 12 meses lado a lado mostra o mês fraco e o forte | M | Nenhum |
| 5 | Geral | **Ordenar clicando no cabeçalho** em todas as tabelas | Ghostfolio (conferido) | Acha o maior, o mais atrasado, o mais antigo num clique | P | Nenhum |
| 6 | Impostos | **Guias do ano em tabela**: meses nas colunas; linhas por guia (imposto da empresa, INSS, carnê-leão, DARF das vendas); situação paga, a vencer, vencida; total do ano | Agilize (DAS, INSS, IRRF e vencimentos num lugar só) | Vê num quadro se ficou alguma guia para trás no ano | M | Baixo: é estimativa de imposto; manter o aviso de `ANO_TABELAS` |
| 7 | Investimentos › Evolução | **Rentabilidade mês a mês**: anos nas linhas, Jan a Dez, "No ano", "Acumulado"; linha do CDI para comparar | Mais Retorno (formato), Gorila, TradeMap | Lê o desempenho passado sem interpretar curva | M | Baixo: só passado da própria carteira, sem projeção e sem promessa |
| 8 | Investimentos › Dividendos | **Dividendos por ano e por papel**: tabela ano × mês com total; e por papel: Recebido no ano, Recebido em 12 meses, Rendimento sobre o preço médio, Próximo pagamento | Stock Events, Snowball, TradeMap Relatórios, Sharesight | Mostra quanto do mês os dividendos já pagam, ano contra ano | M | Baixo: só o que foi pago ou anunciado; sem renda futura estimada |
| 9 | Contas | **Tabela de contas com filtros**: Vencimento, Conta, Categoria, Valor, Situação, Pago em, Nota anexada; filtro por categoria e situação; total | Monarch (lançamentos), Mobills (exportar com filtros) | Acha "tudo de saúde no ano" para o IR sem rolar mês a mês | P a M | Nenhum |
| 10 | Geral | **Busca e atalhos (Ctrl+K)**: digita e pula para tela, hospital, conta ou papel; letras para trocar de tela | Monarch (só web), Koyfin "/", YNAB | Quem usa teclado navega sem caçar no menu | M | Nenhum |
| 11 | Plantões | **Contagem do mês ao lado do calendário**: plantões por hospital, horas, noites, fins de semana, dias livres | Amion (tally), QGenda (estatísticas), Lightning Bolt | Vê o peso do mês (quantas noites, quantos fins de semana) sem contar no dedo | P a M | Nenhum. Atenção: o calendário em si não muda (ver Riscos) |
| 12 | Investimentos › Ativos | **Colunas a mais, que a pessoa escolhe**: Dividendos recebidos, Retorno total (valorização + dividendos), Rendimento sobre o preço médio, Primeira compra | Ghostfolio (First Activity), Sharesight, Yahoo, Koyfin | Vê o ganho inteiro de cada papel, não só a variação de preço | M | Médio se copiar errado: **não** trazer "valor justo", "% ideal", "comprar?", nota ou estrela |
| 13 | Investimentos › Vendas | **Relatório do ano para o IR**: mês a mês Vendas, Lucro ou prejuízo, Prejuízo a compensar, Imposto, DARF; e posição em 31/12 com custo | Kinvo web (resumo para o IR), Sharesight (relatórios de imposto), Investidor10 | Entrega pronto o que o contador pede em abril | M | Baixo: informativo; dizer "confira com seu contador" no arquivo |
| 14 | Contas | **Gasto por categoria mês a mês** (categoria nas linhas, meses nas colunas, média); clicar abre as compras | YNAB Spending Trends (só web), Monarch | Mostra qual gasto subiu sem a pessoa perceber | M | Nenhum |
| 15 | Geral | **Comparação com o mês anterior** ao lado dos números do topo (seta e %) | Sharesight Multi-Period; Copilot (de memória, não conferido) | Dá contexto ao número sem abrir outra tela | P | Nenhum |
| 16 | Investimentos › Dividendos | **Calendário de proventos**: mês em grade, pagamento em verde, data com em outra cor; clicar no dia lista os papéis e o total; troca para lista | Meus Dividendos, Investidor10 (agenda) | Vê em que dia do mês o dinheiro cai, ao lado dos pagamentos dos hospitais | M | Nenhum (fatos anunciados) |
| 17 | Hoje | **Próximos lançamentos com "saldo depois"**: a lista que já existe ganha uma coluna com o saldo previsto após cada linha | Monarch (fluxo de caixa adiante, segundo resenha), Agilize (alerta de vencimento) | Mostra o dia em que o caixa aperta antes de o hospital pagar | P a M | Nenhum (é o caixa da pessoa, não rendimento) |
| 18 | Recebimentos e Contas | **Marcar vários de uma vez**: caixas de seleção e "Recebi os selecionados" / "Paguei os selecionados", com Desfazer | Monarch "Edit multiple", Ghostfolio | O hospital paga 6 plantões num depósito: um clique em vez de seis | P | Nenhum |
| 19 | Geral | **Valor ao passar o mouse em todo gráfico e clique que abre a lista por trás** | Monarch (clicar no gráfico abre os lançamentos) | Tira a dúvida "de onde veio esse número" na hora | M | Nenhum |
| 20 | Plantões | **Levar a agenda para o Google/Outlook** (arquivo de agenda com plantões e férias) | Lightning Bolt, Escala, Ghostfolio (exporta ICS), Stock Events | Família e secretária veem os plantões sem abrir o Sallos | P (arquivo) / G (sincronia contínua) | Nenhum. Privacidade: o arquivo leva nomes de hospitais; a pessoa escolhe |
| 21 | Impostos | **Pacote para o contador**: uma planilha com abas Receitas, Guias, Despesas dedutíveis e Vendas de investimentos | Sharesight (relatórios de imposto), Tenho Plantão (PDF de repasses), cliente do Escala (exporta para calcular honorários) | Hoje sai um arquivo só com receitas, guias e despesas; o contador pede o resto por mensagem | P a M | Baixo: informativo |
| 22 | Investimentos › Evolução | **Botões de período** no gráfico: 1M, 6M, No ano, 12M, Tudo | Ghostfolio, Google Finance | Compara a carteira com os índices no prazo que interessa | P | Baixo: só passado |
| 23 | Metas | **Teto de gastos em tabela**: Categoria, Teto, Gasto, Sobra, % usado, Média de 3 meses | YNAB (tabela do orçamento; nomes das colunas de memória, não conferido), Monarch | Vê todas as categorias de uma vez em vez de cartão por cartão | P | Nenhum |

**Ideias que deixei de fora, e por quê**

- Diagrama de fitas do dinheiro (Monarch): o Início já tem o "Caminho do dinheiro"; seria mais um gráfico e o João costuma achar poluído.
- Painel que a pessoa arruma (Monarch "Customize"): esbarra em "manter os gráficos onde estão".
- "Quem mais ajudou e quem mais atrapalhou" (Simply Wall St): o Resumo já tem "Desempenho por ativo"; e "Maiores posições" saiu em 30/11.
- Tabela ano a ano de "Quando posso dar menos plantões?": é projeção; mais números de futuro aumentam o risco de parecer promessa.
- Filtro de hospitais em cima do calendário e visão em lista no lugar do calendário (QGenda): mexem no calendário, que o João não quer mudar.
- Pagamentos futuros estimados de dividendos (Snowball): o app só estima o FII do mês; ir além seria prometer renda.

## 7. Testes

Nenhum teste executado (pesquisa). Comandos de leitura usados: buscas no `app.jsx` e em `telas/` por tabelas, exportação, teclado e impressão (resultados em 4.2). Nenhuma foto de tela foi gerada: este agente não tem terminal.

## 8. Riscos

- **Fonte fraca:** fora o Ghostfolio, nada foi visto na tela. Nomes de colunas e de abas podem ter mudado. Antes de desenhar, alguém precisa abrir Investidor10, Status Invest, Monarch e YNAB num navegador de verdade e tirar prints.
- **Itens perto de algo que o João recusou** (mostrar imagem antes, sem insistir):
  - Item 11 fica ao lado do calendário; ele não quer mudar a estrutura do calendário. A proposta é um quadro lateral, o calendário fica igual.
  - Itens 4 e 14 são telas ou quadros novos; ele recusou "juntar os números do mês num resumo só". Aqui nada é juntado nem tirado: é uma visão a mais, do ano.
  - Item 1 mantém os 4 cartões e a lista de um por linha; só ganha colunas no computador.
  - O item 2 é por hospital; a gaveta "Por hospital" do ganho por hora foi recusada. É outro assunto (dívida, não ganho por hora), mas vale avisar.
- **Regras da CVM:** nada de "valor justo", "% ideal", "comprar/vender", carteira recomendada, nota ou estrela para papel (Simply Wall St e Investidor10 têm; não copiar). Tabelas de rentabilidade e de dividendos só com o passado e o já anunciado.
- **Pouco texto:** tabela nova não leva frase explicativa embaixo. Nome de coluna curto e em português simples.
- **Tamanho do app:** tudo isso só para o computador deve baixar separado (como as telas de `telas/`), para o celular não ficar mais pesado. Hipótese, a confirmar com o agente de performance.
- **Ocultar valores:** toda coluna nova em R$ tem que usar os formatos que escondem (`fmtBRL` e parecidos), e o arquivo baixado precisa de decisão: sai com valores mesmo com o olho fechado?

## 9. Pendências

- Abrir os sites de verdade e fotografar as telas de carteira e de relatório (precisa liberar na rede: `investidor10.com.br`, `statusinvest.com.br`, `help.sharesight.com`, `help.monarchmoney.com`, `support.ynab.com`).
- Não conferido: Organizze web, Fundamentei e Fundamentus, Real Valor atual, ShiftAdmin, telas do Contabilizei e da Mitfokus, lista de atalhos do YNAB e do Koyfin, o que aparece ao passar o mouse em qualquer site, e quanta coisa cabe sem rolar.
- Decidir com o João quais itens viram imagem primeiro (sugestão: 1, 2, 3 e 4).
- Conferir com o agente de finanças os itens 6, 13 e 21 (imposto) antes de desenhar.

## 10. Aprovação necessária

"Pode fazer" do João para qualquer mudança no app. Toda mudança visual: 2 ou 3 opções em imagem (computador) antes. Nenhum commit, push ou publicação feito.

## Resumo para o João

Olhei como os grandes sites de investimento, de finanças e de escala médica usam a tela do computador. O que eles fazem lá e não no celular é sempre parecido: tabelas grandes que dá para ordenar e filtrar, o ano inteiro lado a lado, botão para baixar em planilha e busca pelo teclado. Os sites de plantão quase só atendem o gestor do hospital; nenhum mostra ao médico o dinheiro dele na tela grande, então aí o Sallos sai na frente. Montei 23 ideias por tela; as quatro primeiras são: tabela completa dos plantões, "quem me deve e há quanto tempo", baixar qualquer tabela e a visão do ano. Aviso importante: não consegui abrir os sites (a rede daqui bloqueia), então trabalhei com textos de ajuda e resenhas; antes de desenhar, vale conferir as telas de verdade.
