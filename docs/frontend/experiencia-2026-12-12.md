# Experiência do cliente: diagnóstico (12/12/2026)

Só diagnóstico: nada foi alterado em `app.jsx`, sem build e sem commit. Dados fictícios (`ferramentas/dados/teste.json`). Fotos em `ferramentas/saida/ux-1212/` (prefixo `t1`...`t11` = tarefas, `d-` = computador 1440). Método: Playwright real em 412 px (principal), 344 px e 1440 px; Completo, Simples e pessoa nova. Não repete os defeitos de `rodada-2026-12-12.md` (logo do login, engrenagem, alvos de toque, contraste, foco, botão do guia).

**Não verificado:** Dividendos com dados (a função `proventos` precisa de internet; no teste a aba só mostra o estado vazio); iPhone real; pessoa de verdade usando (as notas abaixo são minhas, medidas em toques e telas, não teste com usuário); letra grande do celular nestes fluxos; tema escuro (só claro nesta rodada).

## As 8 tarefas (celular 412 px)

| # | Tarefa | Toques / telas | Onde trava | Nota |
|---|---|---|---|---|
| 1 | Pessoa nova até o primeiro plantão na Hoje | Guia: 12 toques em "Continuar" (ou 3 com "Pular" + modo + "Começar"). Depois: Hoje > Lançar plantão > "Plantão, cargo ou evento" > hospital (digitar) > turno > valor (digitar) > imposto (digitar) > Salvar > Hoje = 7 toques e 3 campos, 4 telas | "Imposto da sua empresa (%)" vazio e obrigatório: o erro só aparece depois de Salvar (`t2-n3`). Três formas de receber com nomes de contador. 2 toques de passagem até o formulário | 3 |
| 2 | Lançar plantão: hospital novo / já usado | Já usado: 2 toques (dia > botão do hospital, `t11-a`). Novo: 6 a 7 toques e 3 campos | Hospital novo: imposto e forma. Salvar não mostra aviso nenhum (só uma bolinha no calendário) | 4 usado / 3 novo |
| 3 | Hospital pagou; achar atrasado e cobrar | Pagou: 1 toque ("Sim" na Hoje) ou 2 (Plantões > Recebi). Atrasado: Plantões > Recebimentos > seta do mês anterior > Cobrar > número > Enviar = 5 a 6 toques | Atraso de 20 dias não aparece na Hoje nem em Recebimentos do mês atual; só mês anterior ou um "insight" escondido (`t3-f`, `t3-g`). A janela Cobrar em si é ótima (`t3-h`) | 2 |
| 4 | Conta fixa e marcar paga | + > Despesa > rolar > nome, valor, dia, categoria > Salvar = 6 toques e 3 campos; marcar paga: 1 toque, aviso com Desfazer (`t4-f`, ótimo) | Vindo do + em outra aba, o formulário abre 1040 px abaixo da tela e nada parece acontecer (`t4-d`) | 3 |
| 5 | "Quanto tenho agora" e "no fim do mês" | Agora: 0 a 2 toques, mas há 3 respostas diferentes. Fim do mês: 3 toques (abrir "10 insights", rolar até o 7º) | R$ 331.623 (Hoje) x R$ 14.895 (Contas) x "Sobrou R$ 31.635" e "Sobra do mês R$ 30.945" na mesma Hoje do Simples. Fim do mês só num insight no pé da Hoje (`t5-b`, `hoje-simples-412`, `t3-f`) | 2 |
| 6 | Quanto separar de imposto | Mais > Contabilidade = 2 toques, 1 tela | O número grande é "Guias para pagar R$ 12.480"; o "separar R$ 7.170" é uma barra pequena. Menu diz Contabilidade, a tela diz Impostos. DAS, pró-labore, guia (`t6-b`) | 3 |
| 7 | Lançar investimento e ver dividendos | Mais > Investimentos > Novo lançamento > categoria > ativo > quantidade e preço > Salvar = 7 a 8 toques. Dividendos: 3 toques (aba 4 de 6) | Cartão do patrimônio ocupa 590 px; o formulário abre no pé da tela (`t7-e`). "Lançamentos" cortado na barra de abas. Dividendos com dados: não verificado | 3 |
| 8 | Configuração e ajuda | Engrenagem > linha = 2 toques (modo, lembretes, backup, `t8-b`); Ajuda = 1 toque com busca e passo a passo (`t8-a`) | Quase nada. Nomes: botão "Ajustes", pasta "Aba Contabilidade" | 4 |

## Achados por impacto para o cliente

### 1. O app dá três respostas para "quanto eu tenho?" (ALTA)
- Telas: Hoje (Completo e Simples), Contas. Fotos: `t5-b-tenho-agora-412.png`, `hoje-simples-412.png`, `t5-c-de-onde-vem-412.png`.
- Problema: "Saldo em caixa R$ 331.623" na Hoje, "Tenho agora R$ 14.895" em Contas, e na mesma Hoje do Simples "Sobrou R$ 31.635" (anel) e "Sobra do mês R$ 30.945" (bloco). O próprio app precisa de duas perguntas na Ajuda para explicar (`app.jsx:1876`, `1918`).
- Proposta: um nome para cada número. "Saldo em caixa" = tudo desde o começo (fica); o do mês passa a ter o mesmo nome em todo lugar ("Sobrou no mês até agora"); no Simples tirar o bloco "Sobra do mês" de "Seu mês" quando o anel já diz "Sobrou" (o bloco usa outra conta, 30.945 contra 31.635); em Contas, a linha "você tem R$ X em caixa" sobe do rodapé da caixa para o topo dela. Onde: `HojeAneis` (`app.jsx:10785`), caixas de Contas (`app.jsx:9667`), `HojeBlocos` ("sobra", `app.jsx:10563`). Esforço M.
- Esbarra: "Tenho agora" foi pedido do João em 04/12/2026 (CLAUDE.md). NÃO renomear; só alinhar os outros nomes e o bloco repetido.

### 2. "Quanto vou ter no fim do mês" está escondido (ALTA)
- Tela: Hoje no celular. Foto: `t3-f-insights-412.png` (o 7º card, "Saldo previsto no fim do mês: R$ 326.852,60"). No computador aparece ("Vai sobrar no mês", `d-hoje-1440.png`).
- Problema: a pergunta mais comum de quem recebe com atraso só se responde abrindo "10 insights" e rolando.
- Proposta: sem recolocar na Hoje. Duas linhas no que já abre: na conta de "De onde vem?" (`SaldoConta`) e na caixa aberta "Tenho agora" em Contas, acrescentar "Ainda vai entrar R$ 8.840 · ainda vai sair R$ 9.530 · no fim do mês R$ X" (os dados já existem: `app.jsx:4601`). Esforço P.
- Esbarra: o João tirou "Previsto no fim do mês" do cartão da Hoje (29/11/2026, opção B). Por isso a proposta é só dentro do que abre, não no cartão.

### 3. Hospital atrasado de mês anterior some (ALTA, dinheiro parado)
- Telas: Hoje e Plantões > Recebimentos (mês atual). Fotos: `t3-g-rec-nov-412.png` (só aparece indo ao mês anterior), `t3-f-insights-412.png`.
- Problema: com 3 plantões de novembro sem receber há 20 dias, a Hoje não mostra "Cobrar" e Recebimentos de dezembro não lista. O único sinal é um texto de insight que manda marcar "em Faturamento", nome que não existe no celular (`app.jsx:4589`), e sem botão Cobrar.
- Proposta: (a) em Recebimentos do mês atual, grupo no topo "Atrasados de meses anteriores" reaproveitando a lista e o botão Cobrar (a lista já é montada em `app.jsx:4585`, `buildIncomeItems`); (b) incluir esses itens em `ParaConfirmar` (`app.jsx:10507`; hipótese: ele só lê o mês atual, não verifiquei a fonte da lista); (c) trocar "Faturamento" por "Recebimentos" no texto. Esforço M.

### 4. O primeiro plantão exige imposto sem ajudar (ALTA, primeiro uso)
- Tela: cadastro de plantão. Fotos: `t2-n3-form-baixo-412.png`, `t2-n5-hoje-pos-412.png`.
- Problema: campo "Imposto da sua empresa (%)" vazio, obrigatório, o erro vem só ao tocar Salvar ("Use 0 se não tiver"); a promessa do passo da Hoje é "o hospital é cadastrado junto". O padrão "recebe no dia" faz a Hoje perguntar "Caiu na conta?" do plantão lançado agora, o que um hospital nunca faz.
- Proposta: (a) para "Pix como sócio" e "Carteira assinada" não pedir imposto (já cai líquido) e para "Nota da minha empresa" mostrar o "Sugerido: X%" que o texto de erro promete (`app.jsx:8873`) ou "Ainda não sei" que grava 0 e deixa editar depois; (b) pergunta "Quando o hospital paga?" com botões (No dia, 30 dias, Dia fixo) para hospital novo, em vez de escondido em "Mais opções". Onde: `PlantaoAddForm`, `app.jsx:11166`, `imp-campo`. Esforço M.

### 5. Despesa pelo + parece não fazer nada (MÉDIA-ALTA, bug de fluxo)
- Tela: + > Despesa a partir de Hoje ou Contas. Foto: `t4-d-despesa-de-hoje-412.png` (nada mudou na tela; medido: campo "Descrição" a 1041 px do topo, `scrollY` 0, também a 344).
- Problema: o formulário nasce no fim da página de Contas e a pessoa fica olhando a lista.
- Proposta: ao abrir, rolar até ele (`scrollIntoView` no efeito de `showForm`, `app.jsx:11646`) ou abrir em janela como o plantão. Esforço P.

### 6. Cada tela tem dois nomes (MÉDIA-ALTA, navegação)
- Telas: menu, títulos, computador. Fotos: `t6-a-mais-412.png`, `d-hoje-1440.png`, `t6-b-impostos-412.png`.
- Problema: celular Hoje/Plantões/Contas/Impostos; computador Início/Calendário/Faturamento/Despesas/Contabilidade. Menu "Contabilidade" abre tela "Impostos"; Ajustes tem "Aba Contabilidade". "Vale a pena?" e "Contabilidade" usam o mesmo ícone de calculadora. "vínculo" ainda na tela: "Nome do vínculo", "Salvar vínculo", "Cadastre um vínculo...", "Impostos por vínculo", "Receitas por vínculo" (`app.jsx:1312`, `8921`, `8959`, `9150`, `9181`).
- Proposta: uma lista de nomes só: Hoje, Plantões, Recebimentos, Contas, Impostos (no computador também; `NAV` em `app.jsx:2397`, `1312`, `1447`), "vínculo" vira "hospital"; ícone de moeda/cifra no "Vale a pena?". Esforço P.
- Esbarra: nada recusado. "Contas" é nome que o João escolheu, então o computador é que muda.

### 7. Hoje: cinco cartões antes de "Seu mês" e jargão nas faixas (MÉDIA)
- Tela: Hoje 412 e 344. Fotos: `t9-a-seu-mes-412.png`, `t9-b-hoje-344.png`.
- Problema: saldo, próximo plantão, "Caiu na conta?", "Mais 2", retrospectiva, convite, e só então "Seu mês". As faixas do pé dizem "1 aviso · 1 perto do prazo" (qual prazo?) e "10 insights" (palavra em inglês) com o título cortado ("Despesas 137% acima da sua m...", `app.jsx:10383`, `10366`).
- Proposta: "insights" vira "Dicas do mês" (ou "Observações"); "perto do prazo" vira "conta vencendo" ou o nome da conta; título da faixa em 2 linhas no 344. A ordem dos cartões não muda.
- Esbarra: a ordem saldo > retrospectiva > convites foi pedida pelo João (09/12/2026), então mantenho. Esforço P.

### 8. Salvar um plantão não dá retorno (MÉDIA)
- Tela: cadastro de plantão. Fotos: `t2-n4-apos-salvar-412.png`. Medido: nenhum `.aviso` na tela ao salvar (`t2c`).
- Problema: a janela fecha e aparece só uma bolinha pequena no calendário; marcar conta paga e lançar rápido já têm aviso com Desfazer, salvar não.
- Proposta: aviso "Plantão lançado · Hospital X · Desfazer" no mesmo padrão (`avisar`). Esforço P.

### 9. Impostos: o número grande não é o que o médico pergunta (MÉDIA)
- Tela: Impostos > Este mês. Foto: `t6-b-impostos-412.png`, `d-contabilidade-1440.png`.
- Problema: o destaque é "Guias para pagar em dezembro R$ 12.480" (imposto do mês passado); "quanto separar do que recebi" (R$ 7.170) é uma barra fina e só soma dentro dela. Termos DAS, pró-labore, guia.
- Proposta: dois números lado a lado no cartão do topo: "Pagar até dia 20: R$ 12.480" e "Separar do que recebeu: R$ 7.170"; entre parênteses o nome técnico ("DAS do Simples" fica, o resto em frase curta). Esforço M (`telas/impostos.jsx`, cartão "Guias para pagar").
- Esbarra: não é o cartão de imposto da Hoje (recusado em 27/11/2026); fica dentro de Impostos.

### 10. Investimentos: o gráfico ocupa a primeira tela inteira em todas as abas (MÉDIA)
- Tela: Investimentos 412. Fotos: `t7-a-invest-topo-412.png`, `t7-e-novo-lanc-412.png`, `t7-d-dividendos-vazio-412.png`.
- Problema: ao trocar de aba ou tocar em "Novo lançamento", o conteúdo começa no pé da tela e parece que nada mudou; a barra de abas corta "Lançamentos"; Dividendos é a 4ª aba de 6.
- Proposta: sem mexer no cartão fixo (decisão do João, 30/11): ao trocar de aba e ao abrir o formulário, rolar até as abas (`inv-tabs`) com `scrollIntoView`; ligar o esmaecido da borda (`.rola`) a um segundo ponto. Esforço P.

### 11. Passagem extra até o formulário do primeiro plantão (MÉDIA-BAIXA)
- Tela: Hoje (primeiros passos) > Agenda. Fotos: `t2-n1-dia-412.png`, `t2-n2-form-412.png`.
- Problema: "Lançar plantão" leva ao calendário com folha "Plantão, cargo ou evento" e só depois ao formulário; para quem acabou de dizer "lançar plantão" são 2 toques sem decisão.
- Proposta: `quickGo("plantao")` (`app.jsx:10743`) abrir direto o formulário de plantão de hoje (`id="day-add-abrir"` já aberto). Esforço P.

### 12. Computador: Faturamento e Despesas parecem celular esticado (MÉDIA-BAIXA)
- Telas: `d-faturamento-1440.png`, `d-despesas-1440.png` (Hoje e Contabilidade usam bem a largura: `d-hoje-1440.png`, `d-contabilidade-1440.png`).
- Problema: em "Caiu na conta?" o nome e o valor ficam a 1100 px um do outro; em Despesas o cartão "Esta semana" é quase todo vazio e "Todas as contas" tem espaço sobrando.
- Proposta: "Caiu na conta?" em duas colunas (hospital de um lado, valor e Recebi coladinhos); "Esta semana" com a lista do dia selecionado ocupando o espaço. Sem mudar gráficos de lugar. Esforço M. Não repete os itens 7 e 8 da rodada de hoje (Configurações e barras).

### 13. Menores
- Calendário, "Lançar neste dia": os cargos fixos (Diarismo...) aparecem junto dos hospitais como se fossem plantões (`t11-a`). Separar com um subtítulo "Cargo fixo". P.
- Impostos/Contas: dar o mesmo selo de "paguei" com aviso e Desfazer nas guias (verificar; não testei o toque).
- Dividendos vazio diz "Nenhum anunciado ainda" também sem internet: não verificado com internet; se a busca falha, melhor "Não consegui buscar agora" (`t7-d`).

## O que está bem (não mexer)
- Marcar conta como paga e janela Cobrar (`t4-f`, `t3-h`): toque único, aviso com Desfazer, mensagem pronta.
- Lançar plantão em hospital já usado: 2 toques.
- Ajuda com busca e passo a passo, Ajustes limpos (`t8-a`, `t8-b`), Hoje vazia ensina o próximo passo (`t1-h01-hoje-vazia-412.png`).
- Guia de abertura: 12 telas, mas com Pular e o modo escolhido no fim; só o botão final já está em `rodada-2026-12-12.md`.
- Computador: Hoje e Contabilidade com boa largura; calendário com a rotina clara.

## Hierarquia em 3 segundos (resumo)
- Hoje: dá para ver o saldo e o que fazer ("Sim"); compete com o resto por causa do saldo grande x "Seu mês" abaixo da dobra.
- Contas: três caixinhas, a verde escura de "Tenho agora" domina; a lista do que pagar começa só na metade da tela.
- Plantões/Recebimentos: 4 cartões de totais empurram "Caiu na conta?" para baixo (recusado mexer: João manteve os 4 cartões em 22/11).
- Impostos: ver achado 9. Investimentos: ver achado 10.
