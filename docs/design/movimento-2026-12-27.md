# Movimento do app · 27/12/2026

Versão revisada: 202612261618. Atualiza `movimento-2026-12-25.md`. O app não foi alterado.

## 1. Tarefa
Passar os critérios de `/lp-animacao` no movimento do app que está no ar.

## 2. Agente
designer-movimento.

## 3. Objetivo
Cada movimento ajudar a entender o que aconteceu, sem fazer esperar.

## Resumo para o João
O movimento está bom e os consertos de 25/12 entraram. Sobraram detalhes pequenos: ao fechar a tela Lançar o conteúdo pode sumir por um instante; arrastar o mês na Agenda joga a tela para o topo; o contorno do treino pisca sem parar. Nenhum muda o desenho das telas.

## 4. Evidências (leitura do código; nada foi rodado)

### 4.1 Por grupo
| Grupo | Situação | Onde |
|---|---|---|
| Abrir janelas (320 ms) | bom; nasce de baixo | `app.jsx:7455` |
| Fechar janelas (240 ms, cópia em `#saidas`) | bom no geral; defeito na Lançar (achado 1) | `app.jsx:1720-1738`, `10161` |
| Arrastar a alça | bom: segue o dedo, fecha por distância ou velocidade, volta com mola | `app.jsx:1739-1759` |
| Trocar de aba (240 ms) | bom; gráficos não se redesenham na volta | `app.jsx:9195-9214` |
| Mês pelas setas (240 ms) | bom | `app.jsx:4671-4677` |
| Mês arrastando na Agenda | achado 2 | `app.jsx:14308`, `4638` |
| Paguei / Sim | bom (cerca de 240 ms) | `app.jsx:1623`, `10279-10281` |
| Aviso e jogar para o lado | bom: segue o dedo, solta com 70 px ou gesto rápido, volta se não passar | `app.jsx:1658-1672` |
| Arrastar para apagar | bom. No plantão (`direto`) só a vibração ao soltar confirma que passou do ponto | `app.jsx:14565-14594` |
| Segurar um modelo | funciona; sem resposta no atalho do dia (achado 5) | `app.jsx:2636-2650` |
| Toque guiado | achado 4 | `telas/treino.jsx:9-10` |
| Guia de abertura | bom; o ponto "vivo" para em 3 vezes e respeita menos movimento | `app.jsx:8926`, `8968` |
| Saldo e anéis da Hoje (celular) | bom: lembram o último valor | `app.jsx:1770-1796`, `13457` |
| Abertura | o toque já passa enquanto a marca some | `app.jsx:15207` |

### 4.2 Menos movimento
Coberto por regra geral (`app.jsx:7520`, `9553`), cópia que sai (`10171`), treino (`telas/treino.jsx:26`), abertura (`index.html:78`), `CountUp` e `comSaida`.

Continua se mexendo ou fica errado:
- Rodinhas, de propósito e lentas (`app.jsx:10292`).
- Rolagem suave ao trocar de mês arrastando (`app.jsx:4638`): pedida pelo código com `behavior: "smooth"`, a regra de CSS não a desliga. O mesmo nas bolinhas dos indicadores (`telas/analise.jsx:92`), só ao toque.
- Rodinha da Análise: a regra pede 2,4 s sem `!important` (`app.jsx:9254`) e perde para `0,01 ms !important` (`7520`, `9553`), com repetição infinita. Pelo CSS, ela fica parada ou tremendo.

### 4.3 Sem fim ou caras
- Sem fim com motivo: rodinhas, esqueleto e barra da abertura, microfone gravando (`app.jsx:10690`).
- Sem fim sem motivo forte: pulso do treino (`telas/treino.jsx:10`).
- Mexem em tamanho ou posição: `.pg-zona` (altura e margem, `app.jsx:10398`), `.tr-alvo` e `.tr-bal` (esquerda, topo, largura, altura, com sombra de 9999 px, `telas/treino.jsx:9,15`), barras de progresso (largura), balão do gráfico (`app.jsx` `.chart-tip`, `left`).

### 4.4 Gestos
- Apagar arrastando x rolar: protegido (`touch-action: pan-y` e exige movimento 1,2 vez mais de lado, `app.jsx:14581`, `7621`).
- Mês x apagar plantão: não competem. O gesto do mês vale só na grade (`app.jsx:14383`) e exige 1,6 vez mais de lado.
- Segurar x menu do iPhone: seleção e lupa desligadas (`app.jsx:10949`, `10735`); mais de 10 px de dedo cancela (`2647`).
- Não verificado: tudo isso em aparelho, e o gesto de voltar da borda do iPhone.

## 5. Problemas, do mais grave ao menos grave
1. **Fechar a Lançar.** FATO: a cópia que desce é um `cloneNode` (`app.jsx:1732`) e o miolo tem animação de entrada a partir de transparência zero (`.lz-g`, `app.jsx:10936`), que nada desliga em `.saindo`. HIPÓTESE (não gravado): a janela desce vazia e o conteúdo reaparece no caminho. Se a pessoa tinha rolado, a cópia também volta ao topo.
2. **Arrastar o mês rola a página para o topo** (`app.jsx:14308` chama `goMonth`, que rola, `4638`). As setas não rolam (`11064`, `4671`). O mesmo gesto e o mesmo botão se comportam diferente.
3. **Rodinha da Análise** com menos movimento (4.2).
4. **Treino pisca sem parar**, contra a regra de 17/12 (parar depois de 3 ou 4 vezes).
5. **Atalhos do dia sem resposta ao toque**: `.dia-rap-b` ficou fora da lista de `:active` (`app.jsx:10249`; regras dele em `9842`). Quem segura 0,5 s não vê nada até a pergunta abrir.
6. **No computador o saldo recomeça do zero a cada visita** (`CountUp` sem `chave`, `app.jsx` `.dhero-s` "Saldo em caixa" e "Sobra em").

## 6. Solução recomendada (pronta, não aplicada)
1. `app.jsx:10161`, acrescentar: `.saindo .sheet *{animation:none!important}`
2. Em `trocarMes`: hoje `goMonth(ano, mês)`; proposta `changeMonth`-equivalente sem rolar, ou seja, um `goMonth(y, m, { semRolar: true })` que pule o `scrollTo`.
3. `app.jsx:9254`: `.anl-roda-c > i, .anl-giro { animation-duration: 2.4s; }` vira `.app .anl-roda-c > i, .app .anl-giro { animation-duration: 2.4s !important; }`
4. `telas/treino.jsx:10`: `trPulsa 1.5s ease-out infinite` vira `trPulsa 1.5s ease-out 4` (o contorno fixo continua; o pulso recomeça a cada passo).
5. `app.jsx:10249`: incluir `:root .app .dia-rap-b:active` na lista do `scale:.95`.
6. `chave="pc-saldo"` e `chave="pc-sobra"` nos dois `CountUp` do computador.

## 7. Alternativas
No item 4, deixar como está se o João preferir o pulso contínuo como guia.

## 8. Riscos
Item 2: conferir `larguras.cjs` e se alguma tela depende da rolagem ao trocar pelo seletor de mês. Os demais são só de aparência.

## 9. Arquivos
Só este relatório.

## 10. Testes
Nenhum teste, navegador ou montagem foi rodado. Vi só fotos paradas (`ferramentas/saida/rodada-27/`), que não mostram movimento.

## 11. Critérios de aceitação
Vídeo quadro a quadro do fechar da Lançar sem tela vazia; arrastar o mês sem pulo; com menos movimento, rodinha da Análise girando devagar.

## 12. Aprovação
Falta o João decidir. Antes de publicar, gravar o antes e depois dos itens 1 e 2.

## Do relatório de 25/12, o que ficou aberto
- `.pg-zona` anima altura e margem (não confirmado se trava).
- Régua única de tempos e curvas: não adotada por inteiro. Sem efeito visível para quem usa.
