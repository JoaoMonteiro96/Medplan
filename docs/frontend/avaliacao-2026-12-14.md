# Avaliação de uso do Sallos — 14/12/2026

Feita usando o app de verdade (Playwright), no celular (412×915) e no computador (1440×900), com os dados fictícios de `ferramentas/dados/teste.json` (Hospital Central, UPA Norte, Hospital São Lucas). Nenhum arquivo do app foi alterado e nada foi publicado.

Olhar usado: médico plantonista, sem paciência, abrindo o app de manhã.

Fotos:
- Oficiais: `ferramentas/saida/completo-*`, `simples-*`, `novo-guia*` (geradas hoje por `telas.cjs`).
- Próprias (rascunho, pasta temporária): `/tmp/claude-0/s/742936672174/scratchpad/aval/` (`cel-*`, `pc-*`, `x-*`).

Os números de linha são aproximados (o `app.jsx` estava sendo editado por outra tarefa durante a avaliação; procure pelo nome do componente ou do seletor).

Limites desta avaliação: sem internet no teste (cotações, dividendos e índices aparecem vazios), sem iPhone, sem microfone. A data aparece como 12/14/2026 nos campos de data só por causa do navegador de teste; não é erro do app.

---

## 1. Notas por tela (0 a 10)

Clareza = entendo em 5 segundos. Riqueza = o quanto informa. Facilidade = toques até o principal. Voltar = motivo para abrir amanhã.

| Tela | Clareza | Riqueza | Facilidade | Voltar |
|---|---|---|---|---|
| Hoje (celular) | 8 | 6 | 8 | 7 |
| Hoje (computador) | 7 | 9 | 7 | 6 |
| Plantões › Agenda | 8 | 6 | 9 | 8 |
| Plantões › Recebimentos | 7 | 9 | 7 | 7 |
| Botão + | 9 | 6 | 9 | — |
| Voice (Fale ou escreva) | 8 | 7 | 8 | 7 |
| Contas | 8 | 8 | 8 | 8 |
| Investimentos | 6 | 9 | 6 | 6 |
| Metas | 7 | 7 | 7 | 5 |
| Impostos | 6 | 8 | 7 | 4 |
| Importar | 9 | 5 | 8 | 3 |
| Configurações | 8 | 7 | 8 | — |
| Ajuda | 8 | 9 | 8 | — |
| Pessoa nova (guia + primeiros passos) | 7 | 6 | 7 | 6 |

Uma linha por nota:

**Hoje (celular)**
- Clareza 8: saldo grande e três anéis; bate o olho e entende.
- Riqueza 6: não diz o que vence hoje, quantos plantões já fiz, nem como está a carteira hoje.
- Facilidade 8: "Caiu na conta? Sim" é um toque.
- Voltar 7: a pergunta do dia puxa; o resto muda pouco de um dia para o outro.

**Hoje (computador)**
- Clareza 7: o caminho do dinheiro é bom, mas são 5 números na mesma linha.
- Riqueza 9: semana a semana, próximos lançamentos, gráfico de 12 meses.
- Facilidade 7: "Próximos lançamentos" não tem "Recebi"/"Paguei" ali; avisos só depois de 2 telas de rolagem.
- Voltar 6: sem próximo plantão e sem a pergunta do dia no topo.

**Agenda**
- Clareza 8: bolinhas por hospital e legenda embaixo.
- Riqueza 6: o dia mostra só "12h"; os dados de teste não têm SD/SN, então não vi o turno no quadradinho.
- Facilidade 9: tocar no dia e no hospital lança o plantão (2 toques). É o melhor do app.
- Voltar 8: é a escala do mês.

**Recebimentos**
- Clareza 7: os 4 cartões do topo ocupam metade da primeira tela antes da lista.
- Riqueza 9: lista, ganho por hora, por hospital, receita por hospital.
- Facilidade 7: "Recebi" na linha é ótimo; a tela tem 3 telas de altura.
- Voltar 7: conferir quem pagou.

**Botão +**
- Clareza 9: cinco opções com uma linha cada.
- Riqueza 6: é só um menu.
- Facilidade 9: plantão de hospital conhecido em 3 toques (+ › Plantão › Salvar).

**Voice**
- Clareza 8: exemplos prontos para tocar.
- Riqueza 7: confirmação editável; entende várias coisas.
- Facilidade 8: uma frase e Confirmar.
- Voltar 7: é o jeito mais rápido de lançar gasto.

**Contas**
- Clareza 8: Recebi / Paguei / Tenho agora.
- Riqueza 8: semana, lista, sobra mês a mês.
- Facilidade 8: círculo ou "Paguei" num toque.
- Voltar 8: "o que vence" mora aqui.

**Investimentos**
- Clareza 6: três números diferentes para "como estou" (ver atrito 3).
- Riqueza 9: seis abas completas.
- Facilidade 6: fica dentro do Mais; o cartão do patrimônio ocupa a primeira tela em todas as abas.
- Voltar 6: o "Hoje" da carteira está a 3 toques.

**Metas**
- Clareza 7: teto e metas claros; "Quando posso dar menos plantões?" pede leitura.
- Riqueza 7. Facilidade 7.
- Voltar 5: muda devagar.

**Impostos**
- Clareza 6: "Guias para pagar" e "Separar do que recebeu" lado a lado confundem quem não é contador (são a mesma coisa? somo os dois?).
- Riqueza 8. Facilidade 7 ("Paguei" na linha).
- Voltar 4: uma vez por mês.

**Importar**
- Clareza 9: três escolhas e um botão.
- Riqueza 5. Facilidade 8. Voltar 3 (uso mensal, é o esperado).

**Configurações**: clara (8), cada linha mostra o estado atual. **Ajuda**: 86 perguntas com busca; boa (8/9/8).

**Pessoa nova**
- Clareza 7: "Primeiros passos" com botão é bom.
- Riqueza 6: depois do guia sobra uma Hoje toda em R$ 0 e "—".
- Facilidade 7: o guia tem 12 telas (tem "Pular").
- Voltar 6: depende de lançar o primeiro plantão na hora.

---

## 2. Os 10 maiores atritos

1. **Hoje não diz o que vence hoje.** A conta do dia só aparece se for a vez dela na fila do "Caiu na conta?" (no teste era a 3ª, atrás de dois recebimentos) ou na faixa "2 avisos", no fim da tela e fechada. Componentes: `ParaConfirmar`, `#avisos-titulo`. Atrapalha porque é a pergunta mais comum da manhã. Foto: `cel-hoje-1.png`, `x-hoje-avisos.png`.

2. **"Recebi todos" no celular marca o mês inteiro, inclusive plantões que ainda vão acontecer.** Em Recebimentos, com 7 a receber (dias 14 a 21), um toque marca os 7. No computador o botão é "Recebi os 2 até hoje", que é o certo. Seletor: `.pl-todos-bt` (`app.jsx`, perto da linha 10419, usa `pendPl` inteiro). Um toque sem querer estraga o saldo; só tem o Desfazer do aviso. Foto: `x-receb-1.png`, `pc-receb-1.png`.

3. **Investimentos mostra três respostas para "como estou".** No topo: "−R$ 41,51 (−0,02%) de variação em 6 meses"; logo abaixo "Ganho desde a compra +R$ 7.664 (+4,42%)"; na aba Evolução "Carteira +0,7% nos últimos 6 meses". O médico não sabe em qual acreditar. Componente: `PatrimonioCard` (`telas/investimentos.jsx`). Foto: `cel-inv-resumo-1.png`, `cel-inv-evolucao-topo.png`.

4. **"Como estão meus investimentos hoje" custa 3 toques e uma rolagem.** Mais › Investimentos › Ativos. O cartão do patrimônio (gráfico de barras) ocupa a primeira tela inteira em todas as abas; o conteúdo da aba começa abaixo. Foto: `cel-inv-dividendos-topo.png` (as abas estão em 760 de 915 px).

5. **Nova despesa pelo formulário é longa.** 21 categorias em grade ocupam uma tela; o botão Salvar fica a quase duas telas do topo. Seis categorias usam o mesmo ícone de caixa (Restaurantes, Compras, Viagens, Beleza, Assinaturas, Outros). A categoria já é adivinhada pelo nome (`guessExpCat`), então a grade inteira quase nunca é necessária. Seletor: `#desp-form`. Foto: `x-nova-despesa.png`.

6. **"Quanto posso gastar" tem duas respostas em lugares diferentes.** Contas: "Tenho agora R$ 14.405 · depois das contas R$ 4.875". Metas: "Pode gastar R$ 222 por dia". A Hoje não mostra nenhuma. Fotos: `cel-contas-1.png`, `cel-metas-1.png`.

7. **"Quanto já fiz este mês" não existe.** A Agenda mostra "Plantões 13 · Horas 156h", mas é o mês inteiro (feitos + marcados). Não há "feitos até hoje". Seletor: `.kpi-row.three`. Foto: `cel-agenda-1.png`.

8. **Modo Simples: dois "sobrou" com valores diferentes na mesma tela.** Anel "Sobrou R$ 31.145" e bloco "Sobra do mês R$ 30.455". Um é até agora, o outro é o mês inteiro, mas a tela não diz. Componentes: `HojeAneis`, `HojeBlocos`. Foto: `x-simples-hoje.png`.

9. **Bilhete do próximo plantão leva para a Agenda, não para o dia.** Tocar em "Hospital Central · Plantão hoje · 12h" abre o calendário do mês; preciso achar o dia e tocar de novo. Componente: `ProximoPlantao` (`onVer={() => setActiveTab("calendario")}`). Sem turno gravado, mostra só "12h", sem horário.

10. **Avisos e dicas com texto de máquina.** "Internet vence em 15/12/2026 (em 1d)" (em Contas é "vence amanhã"); "Meta "Reserva" em cerca de 1 meses"; "3 ativo(s) sem cotação"; "6 registro(s)"; "Limite geral do mês" (em Metas chama "Teto de gastos"). São 10 dicas de 2 a 3 linhas cada: muito texto para quem quer pouco. Linhas: `app.jsx` 5235, 5245, 5405; `telas/investimentos.jsx` 1570. Foto: `x-hoje-avisos.png`, `x-hoje-dicas.png`.

---

## 3. O que a Hoje responde de manhã

| Pergunta | Responde na Hoje? | Toques hoje |
|---|---|---|
| Quanto tenho? | Sim. "Saldo em caixa" grande no topo. | 0 |
| O que cai hoje? | Em parte. Mostra um recebimento por vez como pergunta ("Caiu na conta?"); a lista inteira pede "Mais 2 para confirmar". | 0 (o primeiro) / 1 (todos) |
| O que vence hoje? | Não de forma direta. Só na fila do "Para confirmar" ou na faixa de avisos no fim. | 1 + rolagem; ou 1 toque em Contas |
| Quanto posso gastar? | Não. | 1 (Contas, "depois das contas") ou 2 (Mais › Metas, "por dia", só com teto) |
| Quando é meu próximo plantão? | Sim. Bilhete logo abaixo do saldo. Sem horário quando o plantão não tem turno gravado. | 0 |
| Quanto já fiz este mês? | Não. Nem na Agenda (lá é o mês inteiro). | não tem |
| Como estão meus investimentos hoje? | Não. O bloco "Patrimônio investido" (opcional, em Editar) mostra só o total, sem a variação do dia. | 3 (Mais › Investimentos › Ativos) |

Resumo: das 7 perguntas, a Hoje responde bem 2, em parte 1, e não responde 4.

No computador a Hoje responde "quanto tenho" e "o que cai/vence" (lista "Próximos lançamentos"), mas não tem o bilhete do próximo plantão nem a pergunta do dia, e os avisos ficam depois de duas telas.

---

## 4. Melhorias que cabem sem redesenhar

Esforço: P (até 1 h), M (meio dia), G (1 dia ou mais). Nenhuma mexe no calendário, na faixa de cima, nem move gráficos; nenhuma põe imposto na Hoje.

1. **Bilhete do próximo plantão abre o dia** e ganha uma segunda informação: "Plantão hoje · SN 19h · 5 de 13 no mês". Responde "quando" e "quanto já fiz" sem cartão novo. **P/M.** `app.jsx`: `ProximoPlantao` (linha ~11850), `onVer` (~12144), `hojeInfo` (~4801).
2. **"Recebi todos" do celular igual ao do computador**: "Recebi os N até hoje" (só o que já era para ter caído). **P.** `app.jsx` ~10419 (`pendPl` filtrado pela data, como em `RecebimentosPc`).
3. **Fila do "Caiu na conta?" com o que é de hoje primeiro** e o título do link dizendo o que tem: "Mais 2: 1 recebimento, 1 conta" em vez de "Mais 2 para confirmar". **P.** `ParaConfirmar` (~11863).
4. **Três blocos novos para escolher em "Seu mês"** (a pessoa escolhe em Editar; continuam 2 por vez): "Carteira hoje" (variação do dia, de `cotacoes.__ANT`), "Plantões feitos" (feitos / marcados) e "Pode gastar por dia". **M.** `BLOCOS_HOJE` e `HojeBlocos` (~11917).
5. **No Simples, anel "Sobrou até agora"** (o nome que o próprio projeto já usa) para não brigar com "Sobra do mês". **P.** `HojeAneis` (~11809).
6. **Investimentos: uma frase só no topo.** Trocar "variação em 6 meses" por "Hoje ±R$ X (±%)" quando há cotação do dia; sem cotação, não mostrar a linha. O ganho desde a compra já está logo abaixo. **M.** `PatrimonioCard` (`telas/investimentos.jsx` ~168).
7. **Nova despesa mais curta**: mostrar 8 categorias (as mais usadas pela pessoa + a adivinhada) e "Mais categorias"; Salvar preso no pé como no plantão (`plf-salvar`). **M.** `#desp-form` (`app.jsx` ~12925 a 13067).
8. **Ícone próprio para as 5 categorias que hoje usam a caixa genérica.** **P.** lista de categorias de despesa no `app.jsx`.
9. **Avisos com a mesma fala do resto do app**: "Internet vence amanhã", "Teto de gastos: 86% usado", sem ano na data. **P.** `app.jsx` ~5405.
10. **Plural certo**: "1 mês", "3 ativos", "6 lançamentos". **P.** `app.jsx` 5235 e 5245; `telas/investimentos.jsx` 1570.
11. **Dicas do mês: uma linha por dica** (só o título; tocar abre o resto). São 10 hoje, com 2 a 3 linhas cada. **P/M.** `InsightsCaixa` / `DicaArrasta`.
12. **Agenda: "13 plantões · 5 feitos"** como linha pequena dentro da faixa dos 3 números (sem mudar o calendário). **P.** `.kpi-row.three` na `CalendarioTab`.
13. **Impostos: datas sem ano** ("vence 20/12") e "Contador" fora do título "Guias" (ou o título vira "Para pagar"). **P.** `telas/impostos.jsx` (`ContabTab`, aba Este mês).
14. **Computador: "Recebi"/"Paguei" em "Próximos lançamentos"** do Início, para os itens de hoje e atrasados. **M.** `DashboardTab` (lista `.dprox`).
15. **Pessoa nova: Hoje vazia mais curta.** Enquanto não há nenhum lançamento, esconder "Seu mês" (dois cartões com "—" e "R$ 0,00") e deixar só Primeiros passos + saldo. **P.** `DashboardTab` (`hojeNovo`).

---

## 5. O que parece quebrado ou estranho nas fotos

1. **Título da tela cortado embaixo (celular).** Em "Configurações" o "g" e o "ç" perdem a perna; em "Importar" o "p" também. Causa: `.pg-tit h2` com `line-height: 1.1` e `overflow: hidden` (`app.jsx` linha 8967). Conserto: altura de linha 1.25 ou um respiro embaixo. Prova: `cel-config-1.png`, recortes `crop-cel-config-1.png` e `crop-cel-importar-1.png`. **P.**
2. **Voice: dois hospitais "acesos" na confirmação.** "UPA Norte" verde (o escolhido) e "Hospital São Lucas" laranja. O laranja é o efeito de passar o mouse (`.preset-btn:hover`, `app.jsx` linha 5609), que no celular fica preso no botão que aparece embaixo do dedo. Conserto: valer só onde há mouse (`@media (hover: hover)`). Prova: `cel-voz-conf.png`. Não confirmado em aparelho de verdade. **P.**
3. **Aba "Vendas" aberta aparece apagada.** A aba escolhida fica embaixo do esmaecido da borda direita; parece desligada. Causa: `scrollIntoView({ inline: "nearest" })` (`telas/investimentos.jsx` linha 1135); com `"center"` resolve. Prova: `cel-inv-vendas-topo.png`. **P.**
4. **Férias: título e subtítulo desalinhados.** "Férias" começa mais à direita que "Veja o que muda antes de sair". `app.jsx` linha 2166. Prova: `ferramentas/saida/completo-ferias-412-claro.png`. **P.**
5. **Metas: "em 2029 · se nada mudar" quebra feio.** "mudar" cai sozinho na linha de baixo, alinhado à direita. `.mp3-parar` (`app.jsx` 5479). Prova: `cel-metas-1.png`. **P.**
6. **Gaveta "Mais" com um item sozinho na segunda linha.** 5 itens numa grade de 4; "Vale a pena?" fica órfão. `.dk-grid` (`app.jsx` 6894). Prova: `ferramentas/saida/completo-mais-412-claro.png`. **P.**
7. **Lançamentos (Investimentos): colunas tortas.** O nome do papel começa em posições diferentes em cada linha (depende da largura da data) e a etiqueta "Posição inicial" não alinha com o nome. Prova: `cel-inv-lancamentos-topo.png`. **P.**
8. **Nova despesa: "Restaurantes" e "Assinaturas" encostam na borda do quadrinho.** Prova: `x-nova-despesa.png`. **P.**
9. **Impostos: linha "último em 09/12/2026 · R$ 4.800,00" quebra em duas** em "Separe do que recebeu". Sem o ano cabe. Prova: `cel-impostos-2.png`. **P.**
10. **Dividendos vazio repete a frase**: "Nenhum dividendo ainda / Nenhum anunciado ainda." Prova: `cel-inv-dividendos-topo.png`. **P.**
11. **Computador, Início: buraco branco** embaixo da tabela "semana a semana" (o cartão estica para a altura do vizinho). Prova: `pc-hoje-2.png`. Os 3 cartões do topo de Plantões também têm muita altura vazia (`pc-agenda-1.png`). **P.**
12. **Fold fechado, escuro: "Plantão e contas do dia,…" e "Hospital Ce…" cortados com reticências.** Aceitável, mas o convite perde o sentido. Prova: `ferramentas/saida/completo-hoje-344-escuro.png`.

Não é erro do app (efeito do teste): a curva de "Sua carteira x índices" despenca no último dia e dezembro mostra −14,51% porque o histórico fictício para em 20/11 e não há cotação no teste. Vale conferir com dados reais se uma compra nova sem cotação derruba a curva.

---

## O que está bom e não deve ser mexido

- Lançar plantão pelo dia: 2 toques.
- "Caiu na conta? Sim": 1 toque, com Desfazer.
- Contas: três caixinhas + semana + lista com círculo.
- "De onde vem?" do saldo: curto e fecha a conta.
- Cadastro de plantão: hospital e valor já preenchidos.
- Nenhum erro de página nas duas passadas completas (celular e computador).
