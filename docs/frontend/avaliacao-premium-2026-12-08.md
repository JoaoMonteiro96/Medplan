# Avaliação "cara de app premium" (08/12/2026)

Só avaliação: nada foi alterado no app. Fotos de prova em `ferramentas/saida/avaliacao/` (celular 412 e 344 px, computador 1440 px, modos Completo e Simples, dados fictícios). Medições feitas no celular de 412 px, tela Hoje.

## Resumo
O app já tem uma base boa (fontes, verde, cartões brancos, ícones de linha). O que denuncia "feito por IA" não é uma coisa só: é a soma de muita variedade onde deveria haver regra (tamanhos de letra, formas de botão, cartões todos iguais, avisos competindo com o saldo) e de pequenos detalhes de acabamento (alvos de toque pequenos, texto explicativo, estados vazios).

Fatos medidos (Hoje, 412 px):
- 11 tamanhos de letra diferentes na mesma tela (10, 11, 11.5, 12.5, 13, 13.5, 14, 15, 15.5, 16, 17, 21, 28, 36 px). Um app premium usa 5 ou 6.
- 18 itens tocáveis com menos de 44 px: engrenagem e Ajuda (34x34), "Ocultar valores" (34 de altura), botões "Importar agora / Já coloquei / Ligar lembretes / Agora não" (34), "Sim" (40), as 3 linhas Recebido/Contas pagas/Investido (27), "Mais 2 para confirmar" (23), "Editar" (23), o X do 2026 (32).
- 2 tipos de sombra e 4 raios de canto (0, 10, 20, 26 px) entre os cartões grandes.

## Por tela

### Hoje (celular) - `completo-hoje-412-claro.png`, `completo-hoje-344-escuro.png`
1. Topo gasta muito espaço antes do saldo: cabeçalho, botão "Ocultar valores" sozinho numa linha, data, "Boa noite", e só então o saldo (que começa a 650 px de 915). Sugestão: levar o olho para dentro do cartão do saldo (canto direito da linha "Saldo em caixa") e juntar data e saudação numa linha só. O saldo deve aparecer no primeiro terço da tela. (`DashboardTab`, `hojeNovo`, `EyeBtn`.)
2. Três cartões competem acima do saldo/abaixo dele: faixa "Seu 2026 no Sallos" (a primeira coisa colorida), cartão do saldo, próximo plantão, "Caiu na conta?", "Hora de atualizar a carteira", convite de lembretes. Tudo tem o mesmo peso (cartão branco, mesma sombra). Sugestão: só o saldo e o "Para confirmar" têm destaque; faixas de convite e da retrospectiva viram linhas discretas (sem cartão, sem sombra) ou vão para o fim. A retrospectiva no topo do dia a dia tira a atenção do dinheiro.
3. Dois cartões de convite ("Hora de atualizar a carteira" + "Quer um aviso um dia antes?") com título, texto de 2 linhas e 2 botões: parecem anúncio. Sugestão: uma linha com ícone, texto de 1 linha e um botão; mostrar um convite por vez.
4. No escuro a faixa "Seu 2026 no Sallos" quebra o título em 2 linhas e o texto em 4 (344 px): fica apertada. Sugestão: no 344, esconder o selo "2026" ou o texto de apoio.
5. "Contas pagas" encosta no valor no 344 (`completo-hoje-344-escuro.png`): o texto é cortado/colado ("Contas pagas R$ 12.620"). Sugestão: reduzir o rótulo para "Pagas" abaixo de 360 px.
6. A faixa verde fina do topo do cartão do saldo fica cortada pelo raio do canto (aparece como "meia lua" nas pontas). Acabamento: alinhar o clip ao raio do cartão.
7. Anéis: o anel de "Investido" fica vazio (R$ 0) e a legenda usa 3 pontos de cor (verde, laranja, azul) mais verde do botão "Sim" e verde do link. Sugestão: reduzir a paleta ativa para verde + um tom neutro + um alerta (âmbar), e deixar o azul só no Simples.
8. Alvos pequenos: veja a lista acima. Cada linha da legenda dos anéis precisa de 44 px de altura (ela já abre a %, então é botão de verdade).

### Hoje (computador) - `completo-hoje-1440-claro.png`
1. Os dois convites lado a lado ocupam o lugar mais nobre, acima da retrospectiva e do saldo. O saldo aparece só depois de 620 px. Sugestão: saldo primeiro; convites em faixa fina.
2. O cartão de saldo tem 4 caixas com bordas e fundos diferentes (cinza, verde, tracejado verde) mais a barra de cores: é a parte mais "diagrama" do app. Sugestão: tirar a borda tracejada e as caixas, usar só números em colunas com separadores finos e uma barra. (`FluxoSobra`.)
3. Muitos tons de verde ao mesmo tempo (menu ativo, botão, título "DIA A DIA", link "De onde vem o saldo?", barra, valores). Sugestão: verde só em ação (botões) e positivo (valores); títulos de seção em cinza.
4. O "Novo lançamento" da lateral tem sombra verde forte, diferente dos outros botões. Sugestão: sombra mais suave, igual à do botão + do celular.

### Hoje no modo Simples - `simples-hoje-412-claro.png`
Mesmos pontos da Hoje. O terceiro anel vira "Sobrou" (azul): bom. Mas o "Boa noite" + olho + data empurram o saldo para baixo, e o Simples deveria ser a tela mais limpa. Sugestão: no Simples, esconder faixa 2026 e convites até o fim.

### Plantões / Agenda - `completo-calendario-412-claro.png`
1. Três cartões "Plantões / Horas no mês / Dias trabalhados" com rótulo que quebra em 2 linhas ("Dias trabalhados") e valores alinhados por baixo: ficam desiguais. Sugestão: rótulos curtos ("Plantões", "Horas", "Dias") e uma linha só; ou uma única faixa com 3 números separados por linhas finas, sem 3 cartões com sombra.
2. "Ocultar valores" e "Férias" ficam cada um sozinho numa linha, alinhados à direita, com tamanhos e posições diferentes. Sugestão: uma só barra de ferramentas acima do calendário (Férias à esquerda, olho no cabeçalho).
3. O calendário tem um vazio grande embaixo (espaço sem uso até a barra). Sugestão: usar o espaço para a lista "Próximos plantões" ou aumentar as células.
4. Células com contorno branco sobre fundo cinza e barrinhas verde/vermelha embaixo: sem rótulo claro; a legenda é um quadro de texto. Sugestão: manter, mas legenda numa linha só e discreta.

### Calendário (computador) - `completo-calendario-1440-claro.png`
1. Muito texto repetido: "Pagamento Hospital Central" em cada dia, em verde, com 2 linhas. Sugestão: "Hosp. Central +R$ 1.360" em uma linha, com o valor.
2. Cores demais dentro de uma célula (laranja do plantão, verde do pagamento, vermelho da conta, barra verde, "12h" cinza). Sugestão: plantão colorido (cor do hospital), pagamento e conta em cinza com um pontinho de cor.
3. O cartão "Sobra do mês" traz um texto explicativo ("o que entra menos as contas"). Tirar (regra do João: sem explicação no rodapé).

### Contas - `contas-real-412.png`, `completo-despesas-1440-claro.png`
1. As três caixinhas: duas brancas e uma verde escura, com o anel pequeno, a seta de abrir e 3 linhas de texto. No celular de 412 o "depois das contas: R$ 19.725" quebra em 2 linhas e o cartão fica mais alto que os irmãos. Sugestão: tirar o anel dos cartões do celular (já há a barra "3 de 6 pagas") ou o texto de apoio.
2. O cartão verde escuro é o único no app inteiro com fundo verde escuro nesta tela, enquanto a regra do João é cartão principal claro. (O CLAUDE.md fala do cartão principal da Hoje e Contabilidade; aqui o João pediu "Tenho agora" verde em 04/12, então só alinhar a cor ao verde da marca.)
3. Esta semana: os 7 dias em pílulas cinza com ponto de cor embaixo; o "ter 8" é quase preto. Sugestão: dia selecionado em verde da marca (não preto), igual ao "8" do calendário, que também é preto/verde escuro: unificar.
4. "A PAGAR" e "3 CONTAS PAGAS": cabeçalhos em maiúsculas, cinza, de 3 estilos diferentes (negrito preto, verde, cinza) e uma seta ▼ de texto. Sugestão: um só estilo de cabeçalho de grupo e usar o mesmo chevron de linha dos outros cartões.
5. Estado de valores: "R$ 12.620,00 ▼" em cinza claro com centavos grandes: o resto do app esconde centavos. Padronizar.
6. Computador: coluna "Todas as contas" termina deixando um buraco branco embaixo (o cartão é esticado até a altura do vizinho). Sugestão: não esticar, ou preencher com "Adicionar despesa" dentro do mesmo cartão.

### Investimentos - `investimentos-412-claro.png`, `investimentos-1440-claro.png`
1. O campo de busca é um cartão enorme (140 px de altura no celular) antes do patrimônio. Sugestão: campo de 44 px, sem cartão, ou ícone de lupa no cabeçalho.
2. O texto "caiu nos últimos 6 meses, sem contar o dinheiro novo" é longo e explicativo, em cinza, sob um número em vermelho. Sugestão: selo "-0,02% em 6 meses" e nada mais; a explicação vai para o toque.
3. "Aplicado" e "Ganho desde a compra" em linhas soltas, com tamanhos diferentes do valor principal. Sugestão: duas colunas com mini-rótulo e valor.
4. Gráfico: no celular o rótulo do eixo ("150 mil") e os meses estão em letras de 12 px muito claras; no computador, as barras são largas e muito grossas e o "Tudo" fica longe. Sugestão: barras mais finas, eixo mais discreto, seletor 1M/6M/1A/Tudo menor e à direita do título.
5. Abas: no celular as 6 abas se apertam ("Lançamentos" colado na borda direita, sem rolagem visível). Sugestão: ícone + texto só na ativa, ou 4 abas e "Mais".
6. "Novo lançamento" é um botão verde largo grande no meio da tela, além do botão + da barra e do da lateral. É a ação mais repetida do app. No celular o + já faz isso: tirar daqui.

### Metas - `metas-412-claro.png`
1. O título do cartão "Quando posso dar menos plantões?" tem ícone verde claro quadrado e o cartão interno verde claro, com 3 níveis de texto. É a tela mais cheia de texto. Sugestão: uma frase de resultado grande, as barras e um link "Ajustar a conta".
2. "Teto por categoria 1 categoria" é uma linha com ícone verde, título verde e chevron: o único item de lista do app em verde. Usar o estilo de linha comum (texto escuro + chevron cinza).
3. "editar" no canto é um texto minúsculo (23 px de altura): vira ícone de lápis de 44 px.
4. Números "0,5 de 7 / 1,2 de 7": o "de 7" repetido 4 vezes é ruído; mostrar só "7" no título.

### Impostos - `contabilidade-412-claro.png`
1. O cartão do topo traz uma caixa dentro de outra ("Separado do que recebeu R$ 0,00 de R$ 6.750,00") com 3 tamanhos de letra na mesma linha. Sugestão: uma linha de texto e barra, sem caixa.
2. "Guias para pagar" repete o título do cartão de cima ("Guias para pagar em dezembro"). Trocar o de cima por "Imposto de dezembro".
3. Selos "a pagar" em âmbar em todas as linhas: ruído. Mostrar selo só se atrasada/hoje.
4. O botão "Paguei" é de contorno verde com 40 px de altura; igual ao de Contas (bom), mas com estilo diferente do "Sim" cheio da Hoje: unificar (cheio para a ação principal, contorno para as demais).

### Importar - `importar-412-claro.png`
1. Muito texto: 3 cartões de opção com título + selo + 2 linhas, e embaixo o bloco "Serve para qualquer corretora" com 4 parágrafos. Contra a regra do João de sem explicação. Sugestão: opções só com título e ícone (1 linha); o bloco de explicação vira "Como funciona" fechado.
2. Os selos verdes "Todo mês" e "Uma vez, no começo" são parecidos com os de estado em outras telas: dica de frequência vira texto cinza pequeno.
3. A área tracejada de arrastar no celular não serve (ninguém arrasta arquivo no celular): vira um botão grande "Escolher arquivo ou foto".

### Mais (menu celular) - `completo-mais-412-claro.png` (em `ferramentas/saida/`)
Não detalhei: sem problemas óbvios além do padrão geral.

## Padrões que atravessam o app (o que mais pesa)
- **Escala de letra solta**: 11 a 14 tamanhos. Definir uma escala (por exemplo 12, 14, 16, 20, 28, 40) e trocar os valores no CSS do `app.jsx`.
- **Alvos de toque**: lista acima; corrigir no CSS de `.btn.sm`, `.tb-gear`, `.tb-ajuda`, `.link-btn`, `.hj-bt`.
- **Cartões**: uma só receita (raio, borda, sombra) e só 2 níveis de elevação (normal e destaque).
- **Cores**: verde (marca), laranja, azul, roxo, vermelho, âmbar convivem na mesma tela. Reservar cor para significado: verde = entrou/ação, vermelho = atenção, âmbar = pendente.
- **Botões**: cheio verde, contorno verde, fantasma cinza, texto verde ("link-btn") e pílula escura aparecem na mesma tela. Fixar 3 (primário, secundário, texto).
- **Texto explicativo**: ainda há em Importar, Investimentos, Metas, Hoje (convites) e no card do calendário.
- **Chrome do celular**: cabeçalho + linha do olho + abas internas + título do cartão = 250 px antes do conteúdo.

## As 10 mudanças que mais deixam o app com cara de premium (por impacto)

1. **Hoje: saldo logo no começo da tela e um só destaque.** Tirar a linha do "Ocultar valores" para dentro do cartão do saldo, juntar data e saudação, e rebaixar a retrospectiva e os convites (linha fina, um de cada vez, no fim). Esforço: pequeno a médio.
2. **Uma escala de tipografia fixa (5 a 6 tamanhos) e um peso só para valores e outro para títulos.** Esforço: médio (CSS espalhado).
3. **Todos os toques com 44 px (engrenagem, Ajuda, olho, "Sim", Editar, linhas dos anéis, botões `sm`).** Parece "firme" na mão. Esforço: pequeno.
4. **Uma receita de cartão e de botão.** Mesmo raio, borda e sombra em todo cartão; 3 tipos de botão. Sombra verde do "Novo lançamento" mais suave. Esforço: médio.
5. **Cortar o texto explicativo restante** (Importar, Investimentos "caiu nos últimos 6 meses...", Metas, "Sobra do mês", legendas). Esforço: pequeno.
6. **Reduzir cor: verde só para ação e positivo; resto neutro.** Aneis e cartões podem manter as 3 cores, mas títulos de seção, links e ícones de lista em cinza escuro. Esforço: médio.
7. **Calendário mais limpo (celular e computador):** barra de ferramentas única (Férias), 3 números em uma faixa, e no computador "Hosp. Central +R$ 1.360" numa linha em vez de "Pagamento Hospital X" em 2 linhas. Esforço: médio.
8. **Estados e movimento:** esqueleto de carregamento nas telas separadas (hoje mostra a tela em branco até baixar), transição suave ao trocar de aba/mês e animação curta nos anéis e números ao marcar "Paguei" (com o Desfazer atual). Esforço: médio.
9. **Estados vazios com desenho e uma ação** (por exemplo "Sem plantões neste dia - Lançar plantão", Investimentos sem ativos, Vendas sem vendas), em vez de espaço branco ou texto. Esforço: médio.
10. **Investimentos e Metas mais enxutos:** campo de busca de 44 px sem cartão, sem "Novo lançamento" duplicado no celular, abas com ícone só na ativa, "N de 7" sem repetição. Esforço: pequeno a médio.

Não sugeri nada do que o João recusou (cartões de Recebimentos, estrutura do calendário, faixa de cima do app, cartão do imposto na Hoje, enxugar números juntando tudo).

## Não verificado
- Faturamento e Recebimentos no celular, Configurações, folhas de cadastro, tema escuro fora da Hoje, Fold aberto (600/690 px): não fotografei nesta rodada.
- Pulos ao carregar (layout shift) e desempenho: não medi; só observei que o esqueleto não existe nas telas separadas (hipótese, ver `telaDepois`).
- Contraste exato de cinzas claros (rótulos de eixo, "vence 20/12/2026"): impressão visual, sem medição.
