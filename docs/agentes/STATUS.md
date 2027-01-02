# Situação do projeto

Atualizado em 02/01/2027. Quem mantém: orquestrador (ou a conversa principal), ao fim de cada trabalho.

## 02/01/2027: fim da abertura com uma pergunta e conta que saía em duas linhas (publicado em 02/01/2027, versão 202701021141, com o ok do João)

- Pessoa nova: depois do modo vem "Qual é o seu próximo plantão?" (dia, turno, hospital) e o Lançar abre direto no valor. Teste: `abertura-plantao.cjs`.
- PDF do ano e Visão do ano: conta mudada "daqui em diante" numa linha só; o total sempre esteve certo. Teste: `relatorio-ano.cjs mudou`.
- `lancar.cjs` agora escolhe um dia livre em qualquer mês; continuam presos à data `pratico-dez25.cjs` e `pagamento-unico.cjs`. Passou na simulação, falta o aparelho.

## 01/01/2027: acabamento, 1ª leva (publicado em 01/01/2027, versão 202701010116, com o ok do João)

- Depois de recusar o redesign, ele escolheu "melhorar o atual aos poucos". Mesmas telas e cores; só alinhamento, espaços vazios e letra que se lê (Hoje, Recebimentos, Contas, Metas, Investimentos e o Início do computador). Detalhes no `CLAUDE.md`.
- Três roteiros de teste só passam com a data de dezembro (`pratico-dez25.cjs`, que pergunta por "janeiro", e `lancar.cjs`) ou fora do dia 1º (`pagamento-unico.cjs`). Falham igual na versão anterior; com o relógio em dezembro ou no meio do mês, passam. Falta acertar os roteiros.
- O amigo desenvolvedor está com a versão 202612311132: quando devolver, juntar com esta leva. Passou na simulação, falta o aparelho.

## 30/12/2026: JCP que demorava a aparecer nos Dividendos (publicado em 30/12/2026, versão 202612301700)

- Função `proventos` com duas fontes (B3 e brapi) e app que pergunta de novo quando a resposta é velha. Falta o João publicar a função `proventos` no Supabase. Detalhes no `CLAUDE.md`.

## Publicado em 27/12/2026 (versão 202612272025, com o ok do João): 23 consertos da revisão de 27/12

- O João respondeu à lista: "Faça 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26". Os 23 foram feitos, com o teste de aprovação `consertos-dez27.cjs`, e publicados depois que ele viu as imagens de antes e depois e respondeu "Publique".
- Falta ele rodar `ferramentas/relatorio/resumo_uso.sql` no Supabase (nº 22); sem isso o relatório de uso sai como antes. A publicação levou junto o acerto do desenho da primeira página do relatório de uso, que estava esperando.
- Saiu primeiro a versão 202612271903. Conferindo o site, a tela de entrar do celular novo ainda abria em "Entrar" com a internet lenta e na segunda visita (o app grava os dados vazios antes de a tela aparecer); acertado e publicado no mesmo dia, versão 202612272025. Lição: testar a tela de entrar com a biblioteca da nuvem atrasada.
- Abertos, sem resposta dele: nº 14, 20, 21 e 27 a 36.
- Detalhes de cada conserto no `CLAUDE.md` ("Rodada de 27/12/2026"). Passou na simulação, falta o aparelho.

## 27/12/2026: revisão completa do app (versão no ar 202612261618)

- Pedido do João, com 19 especialistas. **Nada mudou no app e nada foi publicado.** Lista de 36 sugestões numeradas em `RODADA-2026-12-27.md`; ele responde pelos números e cada conserto espera o "pode fazer".
- 132 roteiros rodados: 127 limpos; os outros 5 são roteiros velhos ou falhas antigas. Virada do ano simulada: as telas abrem certas. Passou na simulação, falta o aparelho.
- Antes de 31/12, olhar os nº 1 a 3. O erro de dados mais sério é o nº 4 (plantões em dobro ao entrar na conta).
- Desempenho (nº 29): mesma velocidade de 25/12 na simulação; três acertos sugeridos em `docs/performance/revisao-2026-12-27.md`.

## Publicado em 26/12/2026 (versão 202612261414, com o ok do João): os 30 erros baixos da revisão e dois pedidos dele

- Nº 44 a 73 de `docs/testes/revisao-2026-12-26.md` (`pequenos-dez26.cjs`). Pedidos: editar plantão vale só para o mesmo dia da semana ("Todas as quartas") , o total da tela Lançar é o de um mês e a repetição vai até 31 de dezembro (`todos-do-dia.cjs`). Detalhes no `CLAUDE.md`. O João precisa publicar de novo a função `voz` (frases mais compridas). Falta aparelho de verdade.

## Publicado em 26/12/2026 (versão 202612261336, com o ok do João): os 28 erros médios da revisão

- Nº 15 a 43 de `docs/testes/revisao-2026-12-26.md`, consertados e testados (`medios-dez26.cjs`). Detalhes no `CLAUDE.md`. O João precisa publicar de novo as funções `proventos` e `noticias`. Falta aparelho de verdade.

## Publicado em 20/12/2026 (versão 202612201546, com o ok do João)

- Letra sempre no tamanho do app (não acompanha a letra grande do celular), cobrança por celular ou e-mail e "Continuar com o Google" na tela de entrar. O botão do Google só aparece depois que o João ligar o Google no Supabase. Detalhes no `CLAUDE.md`. Falta conferir em aparelho (S24 para a letra; Android e iPhone para o Google).

## 17/12/2026: diagnóstico com os 17 agentes

Lista em `RODADA-2026-12-17.md`. 67 de 68 testes passaram (o que sobra é lento, não falha). Erro real achado e consertado no ramo (não publicado): "do mesmo mês" no dia fixo podia pôr o pagamento antes do plantão. Também publicados em 16-17/12: proventos na hora na Análise e o intervalo de mês de cada hospital.

## Publicado em 16/12/2026: Impostos só lembrete e valor estimado

A tela Impostos ficou só com a guia estimada (porcentagem de cada hospital) e o lembrete de pagar. Saiu a escolha Simples/Presumido e as contas. Pagar a guia não tira mais do saldo (saía duas vezes). Teste: `imposto-guia.cjs`. Falta conferir no iPhone de verdade.

## Pronto, esperando o ok do João (15/12/2026, noite)

- Sua semana refeita em blocos (Trabalho, Dinheiro da semana, Próximos 30 dias, O que dá para fazer), selo IA no topo e frases mais completas. Função `voz` mudou (v 4): o João precisa publicar de novo. Detalhes no `CLAUDE.md`.

## Publicado em 15/12/2026 (versão 202612142147, com o ok do João)

- Sua semana em destaque na Hoje (trabalho, eventos, o que cai e o que vence), "De onde vem?" em conta simples (opção 1), Voice sem a lista de exemplos na abertura, linha da folga retirada e menu Mais no formato antigo. Detalhes no `CLAUDE.md`.

## No ar

- Site e app em sallos.com.br (GitHub Pages, push no `main`), **versão 202612131013** (13/12/2026). Página de apresentação em `/conheca`, Política em `/privacidade`, Termos em `/termos`.
- Modos Simples e Completo, guia de abertura, Hoje, Contas em 3 passos, Impostos, Investimentos (cotações, cripto, fundos de investimento, análise de ações e FIIs, dividendos, vendas e imposto das vendas, comparação com CDI, IPCA e Ibovespa), Férias, Cobrar pelo WhatsApp, avisos no celular (Android e iPhone), retrospectiva do ano, excluir conta.
- Desde 12 e 13/12: direção visual B e movimento, barra verde no celular, barra lateral nova e site do computador mais completo (Visão do ano, busca, Recebimentos em tabela, Quem me deve, plantões por hospital, planilhas), ajustes do iPhone (confirmados pelo João no aparelho), senha com olho e "Repita a senha", apagar conta arrastando, WhatsApp de cobrança com Salvar/Editar, fundos lidos do print.
- Supabase "mediplan-sp": dados de cada pessoa, central de cotações, renda fixa, histórico de preços, proventos, notícias, avisos do iPhone, contagem anônima de uso. Pendências de painel do João no `CLAUDE.md`.
- Relatório de uso em PDF a cada 3 dias (tarefa agendada "Relatório de uso do Sallos").

## Testes

- 58 arquivos em `ferramentas/testes/`. Na rodada de 13/12 o testador rodou todos: **47 passaram**; só `explorar-2026-11-29` estoura o tempo (problema do teste, não do app). Novos: `computador.cjs`, `calculos-bordas.cjs` (36 verificações) e `backup-ida-volta.cjs` (33 verificações).
- Dois testes conferem números de imposto que estão errados no app (`calculos.cjs`: desconto simplificado antigo; `avisos-carteira.cjs`: JCP com 15%): passam porque repetem o erro.
- **Sem teste ainda:** Férias, Metas e "Quando posso dar menos plantões?", tela de Impostos, importar planilha da B3, OFX e PDF de extrato, importação repetida, plantão noturno na virada do mês, login e nuvem de verdade, iPhone real.

## Equipe e rodadas

- 18 agentes e 19 comandos (14/12/2026: entrou o `testador-iphone` e o `/testar-iphone`).
- Rodadas consolidadas: `RODADA-2026-11-26.md`, `RODADA-2026-12-05.md`, `RODADA-2026-12-06.md` e **`RODADA-2026-12-13.md`** (2ª rodada do diagnóstico completo, 12 e 13/12, 15 relatórios).
- Resumo da rodada de 13/12: app firme; achadas contas de imposto erradas e fáceis (JCP no aviso, desconto simplificado do IR do ano, vencimento do carnê-leão); o que atrapalha vender está em volta do app (página com teste e Pix sem cobrança, sem contato nem responsável, Termos prometendo e-mails que não existem); pessoa nova tropeça no "pago no dia" do primeiro plantão, no convite de avisos tardio e na falta de "Instalar"; Ajuda com 10 respostas desatualizadas. 19 decisões esperando o João.
- Relatório de desempenho de 12/12 (`docs/performance/detalhes-2026-12-12.md`) fechado em 13/12: abertura igual (2,6 s na primeira vez em celular fraco, 0,24 s depois); lento só com anos de dados (Lançamentos, digitar em Impostos); pessoa nova espera o guia 1 s a mais e a Hoje vazia pisca antes; a lista do "voltar" nunca esvazia (memória sobe devagar); 14 sugestões.
- Segurança e negócio ficam só em `privado/` (fora do Git); o João recebe por página privada.

## Ainda não existe

- Cobrança (assinatura mensal planejada; a página /conheca já anuncia teste e preço).
- Canal de contato (Política e Termos dizem "será publicado em breve").
- Envio de e-mail próprio (os Termos prometem avisos por e-mail).
- Instagram do Sallos (rascunho de 30 dias em `docs/marketing/detalhes-2026-12-12.md`).
- App nas lojas (App Store, Google Play); lista do que falta em `docs/publicacao/detalhes-2026-12-12.md`.

## 14/12/2026: leva 1 (menos o item 8) e leva 2 da avaliação (não publicado, aguardando o João validar as imagens)
- Feito: "Outro valor?" depois do Recebi e "Como cada hospital paga" (prazo real e valor a menos), previsão do caixa com o atraso de costume, "E se o hospital atrasar?", blocos Carteira hoje / Plantões feitos / Folga por dia, linha do dia no aviso da manhã, plantões na agenda do celular (.ics), Nova despesa mais curta, Sua semana (IA só com números), perguntas novas no Voice, Ler foto no Voice, tom da cobrança, acabamentos e atritos da avaliação.
- Teste novo: `levas-dez14.cjs`. Falta o João: validar imagens, autorizar a publicação e publicar de novo a função `voz`.

## 14/12/2026: cotação parada aparecia como "agora" (publicado, versão 202612141202)

- A Análise usava a hora do papel mais novo da carteira para todos; um preço parado desde 04/12 (RDOR3) aparecia como "agora". Agora cada papel tem a própria hora (`cotacoes.__EM`) e, se a central não atualiza um papel há mais de 26 h, o app pega o preço da lista pública da brapi. Testes: `analise-eixo.cjs` (com preço parado), `variacao-dia`, `busca-papel`, `nuvem`, `offline`, `telas-separadas`, `larguras`.

## 13/12/2026: cinco consertos do diagnóstico, botões de prazo, "a cada 4 semanas" e barra do Início (publicados, versão 202612130821)

JCP 17,5% no aviso do celular; carnê-leão no último dia útil; desconto simplificado do IR em R$ 17.640; colar valor em campo de dinheiro; "puxar para atualizar" de volta no Android e versão nova procurada com o app aberto (1 vez por hora). Teste novo: `ferramentas/testes/consertos-dez13.cjs`. No ar em sallos.com.br, conferido.

## 13/12/2026: diagnóstico concluído

Conclusão em `RODADA-2026-12-13.md` (fim do arquivo) e na página privada do João. Cinco consertos feitos e no ar; cinco na fila esperando "pode fazer" (item vazio nos dados, "Sair da conta", Ajuda, primeiro plantão sem "No dia", contraste); quatro contas de imposto esperando contador; a venda depende das decisões do João. Também em 13/12: bolinhas do calendário na mesma linha (dia com cargo lançado à mão e escala fixa), pronto no ramo de trabalho, esperando o ok para publicar.

## 13/12/2026: correções do diagnóstico (publicadas com o ok do João)

- Publicado antes (versão 202612130854): bolinha torta no calendário.
- No ramo `claude/blissful-euler-ghex8i`, publicado: item vazio nos dados, "Sair da conta" que limpa o aparelho, nota de conta apagada, Ajuda em dia (86 perguntas) e quatro mudanças com imagem (primeiro plantão com "Quando esse hospital costuma pagar?", verde de texto mais escuro, convite de avisos depois do 1º plantão, "Ponha o Sallos na tela do celular" nos Primeiros passos).
- Achados novos, ainda abertos: ficha do hospital sem caminho direto; "Apagar este e os N seguintes" sem Desfazer; "Apagar dados" com dois textos diferentes; (o imposto padrão de pessoa nova passou a 15%, pedido do João).
- O passo de instalar no iPhone foi feito por análise (não há iPhone neste ambiente).

## 13/12/2026: Sallos Voice (no ramo de trabalho, esperando o ok do João)

- Janela "Fale ou escreva" (botão +, Agenda e Contas): plantão novo, passar, passar à vista (saída pelo líquido), mudar, despesa do mês e 4 perguntas. Regras no aparelho; a IA (função `voz`, ainda não publicada) só quando as regras não entendem. Nada grava sem Confirmar; tudo com Desfazer; histórico "Feito por voz".
- Teste novo: `ferramentas/testes/voz.cjs`. Não testado: microfone de verdade (Android) e iPhone.
- Falta o João: ok nas imagens; bloco "Sallos Voice" do `schema.sql`; publicar a função `voz`; segredo `ANTHROPIC_API_KEY`.

- 13/12/2026: Sallos Voice publicado (versão 202612131043). Três consertos de enquadramento do computador (conta do saldo, Quem me deve, Ganho por hora) prontos no ramo de trabalho, esperando o ok do João.
- 13/12/2026: os três consertos de enquadramento do computador foram publicados (versão 202612131113). Função `voz` no ar (recusa quem não está logado); falta o João testar a IA no celular.
- 13/12/2026 (tarde): publicados pausa do microfone do Voice, arrastar a linha dos avisos e das dicas, Recebimentos do computador em caixas por tipo, caminho do dinheiro equilibrado, atrasado em amarelo e gráfico Despesas mês a mês (versão 202612131206).

- 13/12/2026 (tarde): Voice passou a entender cargo fixo (trocar o dia, não trabalhei, lançar horas). Falta o João publicar de novo a função `voz`.

- 14/12/2026: Voice com IA primeiro (toda frase passa pela IA com a conta aberta; regras do aparelho de reserva) e cinco melhorias (várias coisas numa frase, recebi/paguei falando, categoria aprendida, segurar o + abre ouvindo, perguntas novas). Publicado em 14/12/2026 (versão 202612132125). Falta o João publicar de novo a função `voz`.
- 14/12/2026: Voice no iPhone pelo ícone passa a usar o microfone do teclado (a escuta do navegador não devolve palavra ali). Feito e testado na simulação (`iphone.cjs`); publicado em 14/12/2026 (versão 202612132218); falta o teste do João no aparelho.
- 14/12/2026: avaliação do app, concorrentes e hábito diário (três estudos em `docs/`); feito e ainda não publicado: "Folga até a próxima entrada" na Hoje com a janela "Seu caixa nos próximos 30 dias", pergunta da folga no Voice, número no ícone e consertos da avaliação ("Recebi os N até hoje" no celular, título cortado, plurais). Espera o ok do João.

- 14/12/2026 (2ª rodada da validação): João cortou Folga por dia, "E se o hospital atrasar?", Ler foto e a mudança da Nova despesa; pediu "Atraso dos hospitais" (combinado x real e impacto no dinheiro) e o "De onde vem?" do saldo curto. Feito, não publicado.
- 15/12/2026: publicado (versão 202612142115): folga, levas 1 e 2 com os cortes do João, Atraso dos hospitais, De onde vem em três blocos, um número só em Investimentos.

- **Sua semana: só um parágrafo da IA** (15/12/2026, escolha do João: "Parágrafo em IA e o restante gerado pelo celular"; **publicado em 15/12/2026, versão 202612142246**). No topo da janela, o cartão lilás "O principal da semana" (`#semana-principal`, selo `#semana-ia`) é a única parte escrita pela IA (2 ou 3 frases que ligam trabalho, dinheiro e os próximos 30 dias; enquanto chega, "Lendo sua semana…"). Os três blocos, as opções e a linha da carteira são **sempre** do `semanaResumo` (aparelho), na hora. Sem conta, sem internet ou com a função antiga, o cartão some e o topo mostra "Sem IA agora" (`#semana-sem-ia`). A função `voz` (modo `semana`) devolve `{ principal, v: 5 }`; cache `mediplan-semana-ia` = `{ v: 5, sem, principal }`. Gancho de teste `window.__sallosSemanaIA(n)` devolve o texto. **O João precisa publicar de novo a função `voz`.** Teste: `levas-dez14.cjs`.

- **Tabela de ativos, Desempenho e Contas (15/12/2026, pedidos do João; publicado em 15/12/2026, versão 202612142246)**: (1) no computador, os cabeçalhos Quant., Hoje, Rentabilidade e Saldo da tabela de Ativos ordenam os papéis: um clique mostra o maior primeiro (seta ↓), outro clique o menor (↑) (`COLS`, `ordCol`, `clCol`, `data-col`; ordens novas `valorMin`, `qtdMin`, `dia`, `diaMin` em `sorters`; papel sem variação do dia fica no fim); a caixinha "Ordenar por" ganhou Menor patrimônio, Maior alta/queda hoje e Menos ações/cotas. O "Hoje" de cada papel foi conferido com a lista pública da brapi (diferença só do horário do preço). (2) "Desempenho por ativo" (Resumo de Investimentos) com Total, Ações, FIIs, ETFs (`#perf-filtro`, `perfCat`; só as classes que a pessoa tem). (3) Contas no computador: a caixa de "Nova despesa"/"Falar" dentro da gaveta perdeu a borda que parecia uma pílula sem espaço (`.dgv-b>div>.card` sem borda).

- **Sua semana: motivo quando a IA não escreve** (15/12/2026, a IA não respondeu no celular do João; **publicado em 15/12/2026, versão 202612142312**; o motivo era a chave `ANTHROPIC_API_KEY` recusada: o João criou uma nova no Supabase e a IA voltou a responder): embaixo da data aparece "IA: {motivo}" (`#semana-motivo`, `motivo`, `MOT`: sem internet, sem conta, chave, limite, serviço falhou, resposta cortada/vazia, função antiga, demorou). Na função `voz`, modo `semana`: `max_tokens` de 1000 para 4000 (o raciocínio da IA conta no limite e a resposta podia sair cortada) e as falhas devolvem `{ erro, v: 5 }` (`cortada`, `vazia`, `recusa`). Função publicada pelo João em 15/12/2026.
- **Voice: série, escala inteira e troca com colega** (15/12/2026, pedidos do João; **publicado em 15/12/2026, versão 202612150708**). (1) **Série** (`lerCada`, `datasSerie`, `ateSerie` em `telas/voz.jsx`): "toda semana" e "toda segunda" viram série semanal; "quinzenal", "de 15 em 15 dias", "a cada 14 dias" ou "semana sim, semana não" viram quinzenal (semana sim, semana não, no mesmo dia da semana; botões Não, Semanal e Quinzenal; `cada` em dias, `ate`; padrão: fim do 2º mês depois do atual, no máximo 40 datas); a confirmação mostra "Primeiro plantão", "Repete" (`#voz-repete`, `data-cada`), "Até" (`#voz-ate`) e as datas (`#voz-serie`; as que já estão na agenda aparecem riscadas e são puladas); Confirmar lança todos com um Desfazer só. (2) **Escala inteira numa frase** ("faço SD quinzenal na UPA X, SN semanal na UTI Y e por aí vai"): cada parte vira uma série na lista (até 10 coisas por frase); sem o primeiro dia, a linha pede "Diga o dia do primeiro plantão." (3) **Troca com colega** (`acao: "troca"`, `lerTroca`, `lugarDe`, `RE_TROCA`, `RE_EU_VOU`): onde deixa de ir (hospital ou cargo) e onde vai (hospital, cargo ou nome novo), dias, turno, colega (`#voz-colega`) e **"Quem paga você?" sem resposta pronta** (`#voz-quem`, `data-quem`: `meu` = "Cada um recebe do seu hospital": o seu fica e a troca vira evento "Troca com X · Hospital Y" no calendário, op `evento` no `vozNucleo`; `onde` = "Recebo de onde trabalhei": o plantão sai da agenda (cargo: dia não trabalhado) e entra o plantão novo com valor e prazo, ou as horas no cargo). Função `voz`: campos `cada`, `ate`, `outro`, `colega`, ação `troca` e até 10 fichas (função publicada pelo João em 15/12/2026 e testada por ele no celular). Ajuda com 2 perguntas novas. Teste: `voz-serie.cjs`.

- **Guia de abertura refeito** (15/12/2026, pedido do João com prints de referência; publicado em 15/12/2026): tela cheia, desenho grande, título com palavra sublinhada, uma frase, setas e bolinhas; 7 telas + modo (calendário igual ao do app, dinheiro que cai, contas, sobra, Voice, imposto, carteira ao vivo a cada 5 min). Arquivo `telas/abertura.jsx`, estilos `gb-*`/`gbi-*` no `app.jsx`.

- 15/12/2026: guia de abertura 2ª versão (passagem de plantão, régua 07h-19h, marca-texto) e /conheca com Voice, Sua semana e Visão do ano: publicados. Troca de mês sem piscar: publicada.
- 16/12/2026: vídeo curto da /conheca regravado com o guia de abertura e o Sallos Voice (publicado).
- 17/12/2026: lote pedido pelo João depois do diagnóstico, publicado em 17/12/2026 (versão 202612170835): dia fixo em botões, "Tudo conferido"/"tudo recebido", Falar com a gente e versão nas Configurações, convite da digital na primeira semana, Sua semana virou "Como fechar o mês" (o app faz as contas de 7, 15 e 30 dias e fim do mês, a IA só interpreta; nada de investimento vai para a IA nem aparece na janela; função `voz` v6 a publicar), menos tamanhos de letra, toque que afunda nas linhas, cores do "Por ativo", listas com 16 px no iPhone, animações que param, linhas de valor no "Mês a mês" dos dividendos.

- 26/12/2026: revisão completa do código (pedido do João, só leitura): 73 erros numerados (14 altos, 29 médios, 30 baixos) em `docs/testes/revisao-2026-12-26.md`; relatório numa página privada. Nada mudou no app; esperando o João dizer quais consertar.
- 26/12/2026: consertados os 14 graves e a média da retrospectiva, e feita a data de pagamento escrita (dia, mês e até que dia contam) com o grupo "Pagam com atraso" em Quem me deve. Publicado em 26/12/2026, versão 202612261244.
- 26/12/2026: sete ajustes do João (prazo com lista curta, dia em que fecha a conta, Recebimentos só com o total, Lançar sem contar o ano nem avisar horário repetido, editar plantão com Salvar, hospital salvo sem valor). Publicado em 26/12/2026, versão 202612261508.
- 26/12/2026: segurar um modelo de lançar para apagar (plantões ficam), calendário do modo Simples só com plantões e aviso que some ao ser jogado para o lado. Publicado em 26/12/2026, versão 202612261508.
- 31/12/2026: /conheca nova (papel, três datas, Sem o Sallos / Com o Sallos com a tela do calendário e o valor de cada hospital, teste em quatro etapas, "Para quem é e não é") aprovada e publicada em 31/12/2026, junto com o conserto da linha atrasada de Recebimentos no iPhone (versão 202612302320). Aberto: imagem do link nova e dados reais para a página (fala autorizada, número, foto dos dois).
- 31/12/2026: o que ficou atrasado de meses anteriores continua no topo da Hoje até ser marcado (celular: linha embaixo de "Recebido"; computador: entra em "Ainda falta"). Aprovado e publicado em 31/12/2026, versão 202612311105. 2ª parte no mesmo dia (versão 202612311132): vale para qualquer mês que estiver na tela, e "Quem te deve" aparece também nos meses à frente.
