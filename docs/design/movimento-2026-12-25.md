# Movimento e fluidez · 2026-12-25

Atualiza `movimento-2026-12-12.md` e `movimento-detalhes-2026-12-12.md`. O app não foi alterado por este relatório.

## 1. Tarefa
Onde o movimento faz a pessoa esperar ou distrai, e onde falta resposta ao toque.

## 2. Agente
designer-movimento.

## 3. Objetivo
App mais prático e rápido de usar, sem tirar o movimento aprovado em 12/12.

## Resumo para o João
O movimento aprovado está bom, mas se repete demais: toda volta para a Hoje o saldo conta de novo desde zero. Na primeira vez que se abre uma tela, a janela some por um instante. E vários botões não mostram que foram tocados. São oito ajustes pequenos; nenhum muda o desenho das telas.

## 4. Evidências

Medido em cópia parada da versão 202612252039, 412 × 915, dados fictícios, processador normal e 4x mais lento. **Não testado em celular de verdade nem em iPhone.** Linhas do `app.jsx` conferidas depois das edições em andamento; procure pelo texto.

### 4.1 Medidas (fato)
| Momento | Medida |
|---|---|
| Voltar para a Hoje | saldo e anéis recomeçam do R$ 0 e só chegam ao valor em 430 a 475 ms; cartões legíveis em 360 a 410 ms; último anel termina em cerca de 860 ms. Toda vez |
| Trocar de aba (Plantões, Contas) | tela entra em 420 ms; cartões em 550 ms com atraso de até 160 ms |
| Contas | anéis das caixas 900 ms; barras 700 ms + até 330 ms de atraso. Toda vez (os números aparecem na hora) |
| "Sim" na Hoje | pergunta troca em 237 ms |
| "Paguei" em Contas | números das caixas mudam em 406 ms |
| + › Plantão, 1ª vez | cerca de 320 ms sem janela nenhuma na tela; a nova só fica sólida em ~490 ms. 2ª vez: sem buraco |
| Abertura (quem já usa) | app desenhado em 294 ms, toque só passa em 1.159 ms (4x: 1.256 e 1.770 ms) |
| Mês anterior/seguinte | 240 ms, legível em ~100 ms. Bom |
| Janelas | entram em 320 ms, saem em 240 ms, sem bloquear o toque. Bom |

### 4.2 Inventário
| O quê | Onde | Duração / atraso | Curva | Quando |
|---|---|---|---|---|
| Entrada de tela | `.pg-fwd/.pg-back` | 420 ms | `--ease` | toda troca de aba |
| Cartões sobem | `riseIn2` | 550 ms / 0 a 160 | `--ease` | toda troca de aba |
| Números contam | `CountUp` | 420 ms (Hoje), 650 (outros) | cúbica de saída | toda vez que monta |
| Anéis da Hoje | `hjDesenha` | 700 ms / 0, 80, 160 | `--sai` | toda vez |
| Anéis de Contas | `cxCresce` | 900 ms | `.22,1,.36,1` | toda vez |
| Barras | `barGrow` | 700 ms / 30 ms por barra | `--ease` | toda vez |
| Troca de mês | `changeMonth` `animate()` | 240 ms | `.22,1,.36,1` | a cada troca |
| Janela | `sheetUp` / `sheetSai` | 320 / 240 ms | `.2,.9,.3,1` / `.4,0,1,1` | abrir/fechar |
| Gavetas | `dgv-abre` / `dgv-fecha` | 260 / 180 ms (espera 180) | própria | ao tocar |
| "Paguei" | `comSaida`, `chkPop`, `linhaSai` | espera 380; 420; 200 + 220 | `--mola`, `--sai` | ao tocar |
| "Caiu na conta?" | `cartaoSai/Entra` | 180 / 240 ms (espera 200) | `--sai`, `--ease` | ao tocar |
| Aviso | `avisoIn/Sai`, barra | 420 / 200 ms; 6 s | `--mola` | ao marcar |
| Toque | `:active` | 80 ms desce, 420 volta | `--mola` | ao tocar |
| Arrastar (aviso, conta) | `useArrastaFora`, `ContaArrasta` | espera 200 / 190 ms | `ease` | gesto |
| Abrir Voice/plantão de outra tela | `setTimeout` | 150 ms | n/a | atalho |

### 4.3 Régua (estático: `app.jsx`, `telas/`, `index.html`)
Há 38 valores de duração e 17 jeitos de escrever curva. Proposta:
- `--d1` 120 ms: cor, toque, troca de estado.
- `--d2` 240 ms: o que entra ou sai (tela, cartão, gaveta, janela, linha).
- `--d3` 420 ms: o que comemora ou desenha (número, anel, volta do toque, check).
- Duas curvas: `--ease` (`.22,1,.36,1`) para o que entra; `--sai` (`.4,0,1,1`) só para o que sai. `--mola` fica como exceção no toque e no check, já aprovados.
- Fora da régua: barra do aviso (6 s), abertura, rodinhas.
- Regra: nenhum valor para ler leva mais de 240 ms para ficar legível numa volta à tela.

### 4.4 Sem resposta ao toque
O destaque cinza do navegador está desligado (`rgba(0,0,0,0)`), então sem `:active` não acontece nada. Medido forçando `:active`:
- Hoje (12 de 29): saldo, três legendas dos anéis, "Mais N", Sua semana, retrospectiva e seu X, "Agora não", "Editar", linhas de avisos e dicas.
- Plantões: abas Agenda/Recebimentos, "Falar", "Férias", "Ver os outros", gaveta de receitas, "Adicionar", linhas "Por hospital".
- Contas: "Paguei" da semana, "N contas pagas". Janela +: microfone e "Vale a pena?".
- Lançar (19 de 50): voltar, fechar, Plantão/Cargo, hospitais, turnos/repetição, "Novo hospital", "Mudar".
- Quem me deve: linha do hospital e "Recebi". Dia aberto: fechar, "Lançar mais".

### 4.5 Reduzir movimento
Respeitado. Com a preferência ligada, nenhuma animação acima de 50 ms nas telas medidas; só a rodinha, lenta de propósito (2,4 s). Contagem, anéis, mês e janelas vão direto.

### 4.6 Animações pesadas e sem fim (leitura de código)
- `.pg-zona` anima `height` e `margin-bottom` (300 ms) ao entrar e sair da Hoje: mexe no layout. Trabalho do agente de desempenho confirmar se trava.
- Barras de progresso animam `width` (finas, custo baixo). Treino anima `left/top/width/height` com sombra grande (uso raro).
- Sem fim: rodinhas, microfone gravando, esqueleto e barrinha da abertura, pulso do treino. Todas fazem sentido.

## 5. Problemas
Alta: números que recomeçam a cada volta; janela que some na 1ª abertura. Média: entrada de tela longa; botões sem resposta; espera do "Paguei"; toque preso na abertura. Baixa: anéis de Contas; curva dos anéis.

## 6. Solução recomendada
Trechos prontos entregues à sessão principal, nesta ordem:
1. `telaDepois`: tela já baixada abre sem `Suspense` (sem o buraco de 320 ms).
2. Hoje: número conta a partir do último valor visto; anéis desenham só na 1ª vez.
3. Tela 420→240 ms; cartões 550→240 ms, atraso máximo 60 ms.
4. Um `:active{scale}` para os botões da lista 4.4.
5. "Paguei": espera 380→240 ms.
6. Abertura: `pointer-events:none` ao começar a sumir.
7. Anéis de Contas 900→420 ms.
8. Anéis da Hoje com `--ease`.

Para ver antes: comparar em vídeo curto (antes e depois) as propostas 2 e 3, que mudam a sensação.

## 7. Alternativas
Tirar a subida dos cartões e deixar só a entrada da tela (mais seco, decisão do João).

## 8. Riscos
2: ao sair da conta na mesma sessão, a contagem pode partir do valor anterior por 0,4 s. 1: conferir `telas-separadas.cjs` e `offline.cjs`. 4: conferir que nada com arrastar muda (`avisos-arrastar.cjs`).

## 9. Arquivos
Só este relatório.

## 10. Testes
Nenhum teste do projeto foi rodado. As propostas **não foram aplicadas nem medidas**; os ganhos esperados são estimativa.

## 11. Critérios de aceitação
Volta à Hoje sem passar por R$ 0; nenhum instante sem janela no + › Plantão; botões da lista 4.4 reagem; `larguras.cjs` e `lancar.cjs` passam; com reduzir movimento nada muda.

## 12. Aprovação
Falta o João ver as imagens ou o vídeo antes de publicar.
