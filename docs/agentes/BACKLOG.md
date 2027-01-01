# Pendências priorizadas

Atualizado em 27/12/2026. Ordem: estabilidade (contas, dados, segurança) → publicação → operação comercial → evolução.
Detalhes de cada rodada: `RODADA-2026-11-26.md`, `RODADA-2026-12-05.md`, `RODADA-2026-12-06.md`, `RODADA-2026-12-13.md`, `RODADA-2026-12-17.md` e `RODADA-2026-12-27.md` (números entre parênteses, ex.: R13 1.1, apontam para ela).

## Rodada de 27/12

A lista que vale agora são as 36 sugestões numeradas de `RODADA-2026-12-27.md`.

- **Feitas e publicadas em 27/12 (versão 202612272025):** nº 1 a 13, 15 a 19 e 22 a 26 (teste: `consertos-dez27.cjs`). Falta o João rodar `ferramentas/relatorio/resumo_uso.sql` no Supabase.
- **Abertas, sem resposta dele:** nº 14 (convite ao colega sem fila), 20 (aviso "Nova versão" que some), 21 (juntar as publicações), 27 (testes em dia), 28 (plantões na agenda do celular), 29 (desempenho: três acertos) e 30 a 36 (segurança, custo e privacidade; detalhe só na página privada).

Itens antigos da tabela que mudaram, segundo os relatórios de 27/12 e o `CLAUDE.md`:

| Item | Situação em 27/12 |
|---|---|
| R17 Ajuda da IA e "Sair da conta" | resolvido; o que falta na resposta da IA está nos nº 26 e 36 |
| R17 dia fixo em botões e listas do iPhone | resolvido; os botões deram lugar à data escrita (26/12) |
| R17 desempenho | peso do app aberto por escolha do João; ver nº 29 |
| R17 registro de erros | aberto; proposta mínima em `docs/dados/revisao-2026-12-27.md` |
| 1 e 43 (testes) | em parte; o que falta está no nº 27 |
| 3 (Política e Termos) | contato resolvido; faltam responsável e advogado |
| 4 (assinatura) | parado: a cobrança saiu de tudo em 18/12 |
| 23 (IR e Presumido) | Presumido saiu do app em 16/12; carteira assinada aberta por escolha do João |
| 27 (/conheca) | página refeita e publicada em 26/12 |
| 28 (Política x app) | quase tudo resolvido; o resto está no nº 36 |
| 29 (porta de entrada) | resta o nº 12 |
| 32 (Ajuda) | refeita em 25/12 com 31 perguntas; restam os acertos do nº 26 |
| 33 (publicação) | juntar publicações (nº 21) e "vínculos" (nº 23) abertos; `app.jsx` no site e página de erro em inglês também |
| 35 (contagem de uso) | resta o nº 22 |
| 36 (final feliz na Hoje) | "Tudo conferido" e "tudo recebido" existem; restam os nº 8 e 10 |
| 38 (atendimento) | e-mail e "Falar com a gente" existem; falta nas telas do nº 24 |
| 39 (tipografia) | peso e números de largura igual resolvidos; restam poucos tamanhos fora da régua |
| 40 (movimento) | resta o nº 19 |

## Abertas

| # | Prioridade | Pendência | Quem | Situação |
|---|---|---|---|---|
| R26 | Alta | Revisão de 26/12/2026: 73 erros numerados em `docs/testes/revisao-2026-12-26.md`. Os 14 altos e o nº 25 estão consertados (publicados em 26/12/2026); os 28 médios também (publicados em 26/12/2026); os 30 baixos estão consertados | frontend + testador | tudo publicado em 26/12/2026 |
| R17 | Alta | Imposto estimado infla quando o hospital paga menos ("Outro valor?"): usar `esperado` nas contas de imposto | frontend + especialista-financas | esperando o ok |
| R17 | Alta | Ajuda errada sobre a IA (app.jsx:2028) e "Sair da conta" sem apagar `mediplan-semana-ia` | frontend + privacidade-lgpd | esperando o ok |
| R17 | Média | Desempenho: app 0,3 s mais lento para abrir; tirar Voice/Semana/Ajuda do pedaço principal; limitar a pilha do voltar | performance | esperando o ok |
| R17 | Média | Dia fixo em botões (dias comuns, atalho "de 16 a 15"); listas de escolha com 16 px no iPhone | frontend + testador-iphone | feito em 17/12/2026 no ramo (botões e `html.ios select`); esperando o ok para publicar |
| R17 | Média | Registro de erros sem dado pessoal (91 catch vazios) | analista-dados | esperando o ok |
| 1 | Alta | Testes das contas de dinheiro que faltam: Férias, Metas, "Vale a pena", "Quando posso dar menos plantões?", tela de Impostos, guias do mês | testador + especialista-financas | em parte: `calculos.cjs` (39) e `calculos-bordas.cjs` (36, 13/12) |
| 2 | Alta | Proteger as funções públicas do Supabase com o segredo do agendador | auditor + João | João publicou; conferido por fora em 13/12 (`noticias` na versão nova, `cotacoes` e `push-manha` recusam sem senha; as outras não dá para ver por fora) |
| 3 | Alta | Política e Termos: e-mail de contato e responsável; advogado revisar | João + privacidade-lgpd | esperando o João (R13 d3) |
| 4 | Média | Plano da assinatura: teste grátis, meio de pagamento, anual, devolução, tolerância (números só no privado) | negocio + especialista-apps + privacidade-lgpd | esperando decisões do João (R13 d1 a d5) |
| 5 | Média | Instagram | diretor-marketing | rascunho de 30 dias pronto (`docs/marketing/detalhes-2026-12-12.md`); esperando o João criar o perfil |
| 6 | Baixa | Lojas (App Store e Google Play) | gestor-release | João vai abrir a conta pessoal do Google (01/01/2027); Apple só quando o app estiver quase pronto; falta preparar o pacote e a ficha: lista em `docs/publicacao/detalhes-2026-12-12.md` (F) |
| 7 | Alta | Painel do Supabase: rodar o bloco "Proteções de 12/12/2026", segredo do relatório de uso no Vault, remetente de e-mail próprio e modelos em português | João | bloco rodado (conferido por fora em 13/12); falta o segredo do relatório no Vault e o remetente de e-mail |
| 8 | Alta | Excluir conta: apagar todas as notas (não só as primeiras 1000) | frontend + testador | não verificado nesta rodada; o aviso de falha já existe |
| 9 | Alta | Fechar `resumo_uso` para quem é de fora | auditor + analista-dados + João | falta o segredo no Vault (item 7) |
| 11 | Alta | Imposto padrão pelo jeito de receber; "Separe R$ X" no Simples | especialista-financas + frontend | aberto; aviso de faturamento digitado já existe no Completo |
| 17 | Média | "Todos os meses" apagar os valores de "Só este mês" | frontend + testador | não verificado nesta rodada |
| 20 | Média | Apagar código que não aparece em tela (`OverviewTab` e as contas que só ela usa, CSS sem uso) | performance + frontend | aberto (R13 3.1) |
| 21 | Baixa | Simples: investido igual nas duas contas; gráficos acessíveis; "Esta semana" com o começo escolhido | frontend | aberto |
| 23 | **Alta** | IR do ano com carteira assinada (confirmar com teste) e guia do trimestre do Presumido (somar os 3 meses) | especialista-financas + testador + contador | confirmar antes de mexer (R13 1.4, 1.5) |
| 24 | Alta | Sócio com mais de R$ 50 mil/mês da mesma empresa; imposto mínimo somando lucros; imposto das vendas com ETF de renda fixa, FI-Infra e BDR; avisar que cripto e exterior ficam de fora | especialista-financas + contador | a fazer depois do contador (R13 1.6, 1.7) |
| 25 | Alta | Item vazio numa lista dos dados deixa o app sem abrir | frontend + testador | feito em 13/12/2026 no ramo de trabalho (`soItens`, teste `dados-protegidos.cjs`); publicado em 13/12/2026 |
| 26 | Alta | "Sair da conta" limpar notas e restos do aparelho; apagar despesa apagar a nota na nuvem; computador de uso comum (juntar dados no 1º login, sessão que não expira) | frontend + privacidade-lgpd + testador | limpar o aparelho e apagar a nota: feito em 13/12/2026 no ramo de trabalho (testes `nuvem.cjs` 4b e `nota-apagada.cjs`), publicado em 13/12/2026; computador de uso comum continua aberto (decisão do João) |
| 27 | Alta | Página /conheca: oferta sem cobrança, quem vende, frases que prometem mais, fotos velhas, imagem do link no WhatsApp | diretor-marketing + João | esperando decisões (R13 2.1, 2.10, 2.11) |
| 28 | Alta | Política e Termos x app (frases que não batem, e-mails prometidos, aceite só no aparelho, aviso de Termos novos) e a Ajuda "Só você lê" | privacidade-lgpd + advogado + frontend | a fazer (R13 2.3, 2.4) |
| 29 | Alta | Porta de entrada: "Criar conta" marcada para pessoa nova, frase do teste, erro sempre em português, tirar "Desconectar este banco" do alcance | crescimento + frontend | depende da decisão de conta obrigatória (R13 2.5) |
| 30 | Média | Primeiro hospital sem "No dia" marcado e "Plantão lançado · cai dia DD/MM" | frontend | feito em 13/12/2026 no ramo de trabalho; aprovado e publicado em 13/12/2026 |
| 31 | Média | Convite de avisos depois do 1º plantão (texto certo) e "Instalar o Sallos" nos Primeiros passos | frontend + crescimento | feito em 13/12/2026 no ramo de trabalho (`ConviteHoje` com `temPlantao`; `InstalarSheet`); aprovado e publicado em 13/12/2026; iPhone não testado em aparelho |
| 32 | Média | Ajuda: 10 respostas desatualizadas, 15 incompletas, 10 perguntas novas; nomes antigos nas mensagens | suporte-cliente + frontend | Ajuda: feito em 13/12/2026 no ramo de trabalho (33 respostas corrigidas, 24 novas), publicado em 13/12/2026; nomes antigos nas mensagens continuam abertos |
| 33 | Média | Publicação: juntar publicações do dia; teste `publicacao.cjs`; tirar `app.jsx` do site; 404 em português; descrição sem "vínculos"; roteiros de vídeo com a engrenagem antiga | gestor-release + testador | a fazer, com "pode fazer" (R13 2.13, 3.9); versão nova ao voltar e "puxar para atualizar" no Android feitos e publicados em 13/12 |
| 34 | Média | Desempenho para quem tem anos de dados: Lançamentos com "Ver os outros", digitar em Impostos, formatação de R$, contas do app guardadas, dividendos por papel | performance + frontend | relatório em andamento (R13 3.1) |
| 35 | Média | Contagem de uso: consertar furos e PDF de 6 números; marcadores novos só depois da Política | analista-dados + privacidade-lgpd | a fazer; João decide a coleta nova (R13 2.12) |
| 36 | Média | Final feliz e menos culpa na Hoje (tudo conferido, hospital em dia, primeiros passos até o 1º recebimento, avisos repetidos e em vermelho) | gamificacao + frontend | imagens antes (R13 3.2, sug. 6 a 8) |
| 37 | Média | Entrada e teclado: calendário pelo teclado, lista de papéis com setas, apagar sem arrastar, rótulos, erros lidos, abas do tablet, zoom do iPhone | frontend | a fazer (R13 1.11, 3.6); colar valor feito e publicado em 13/12 |
| 38 | Média | Atendimento: e-mail único, botão "Falar com o Sallos" com a versão, respostas prontas | suporte-cliente + João | depende do contato (item 3) |
| 39 | Baixa | Tipografia: verde de ganho legível, cinzas claros, escala de tamanhos, peso 800, números de largura igual | tipografia | verde de ganho e cinzas claros: feito em 13/12/2026 no ramo de trabalho, aprovado e publicado em 13/12/2026; o resto aberto |
| 40 | Baixa | Movimento: curva dos anéis, linha paga que recolhe, caixas que contam, abas internas | design | vídeo antes (R13 3.5) |
| 41 | Baixa | Site do computador: conferir na versão publicada os achados restantes (cores dos meses futuros, busca, foco, tela baixada no celular, lacunas do `computador.cjs`) | frontend + testador | a conferir (R13 3.10) |
| 42 | Baixa | Acabamento: janelinhas do navegador, backup `sallos-backup-...`, sincronização com o dia, telas vazias com botão | frontend | imagens (R13 3.7) |
| 43 | Baixa | Testes: consertar `explorar-2026-11-29`; cobrir importar B3/OFX/PDF, duplicados, SN na virada, login de verdade | testador | a fazer (R13 3.11) |
| 44 | Baixa | "Rende por ano" sem esticar poucos meses; reserva sem renda fixa longa; textos de simulação mais cuidadosos | especialista-financas | a fazer (R13 sug. 19) |

## Feitas (para não reabrir)

| # | Pendência | Quando |
|---|---|---|
| 10 | Tabela do IR 2026 (mensal e anual) | conferida pelo financas em 12/12; falta só o desconto simplificado (item 22) |
| 22 | JCP 17,5% no aviso do celular, desconto simplificado de R$ 17.640 no IR do ano (conferido no texto da Lei 9.250, art. 10, X) e carnê-leão no último dia útil | feito e publicado em 13/12/2026 |
| 12 | Abrir com a cópia guardada e avisar "Nova versão" | 26/11/2026 |
| 13 | Fontes, PDF e nuvem guardados no app | 27/11/2026 |
| 14 | Medir volta, primeiros passos e modo | em parte; furos novos no item 35 |
| 15 | Configurações entre dois aparelhos (`juntarConfig`) | 05/12/2026 |
| 16 | Encerrar em vez de apagar conta fixa, receita e cargo | 05/12/2026 (`encerrar-fixos.cjs`) |
| 18 | Tabela mensal do IR | conferida pelo financas em 12/12 (não lida na Receita) |
| 19 | Ajuda e guia com textos novos | substituído pelo item 32 |
