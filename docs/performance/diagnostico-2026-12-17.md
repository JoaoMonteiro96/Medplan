# Desempenho: diagnóstico de 17/12/2026

Medido com a montagem atual (`app.js` + `js/`, sem `npm run build`), Chromium/Playwright, 412x915, CPU 4x, 4G lento (1,6 Mbps, 150 ms), 3 execuções, nuvem desligada, dados fictícios (normal: 69 plantões; grande: 600 plantões, 111+40 contas, 800 lançamentos, 60 papéis, proventos guardados 136 KB). Comparação com `rodada-2026-12-12.md`.

## Fatos
- Peso gzip: chunk principal 351 KB (12/12: 303 KB, +16%); telas: investimentos 36, importar 21, voz 24, computador 11, analise 8,5, impostos 8,4, metas 8,2, abertura 4,2, retrospectiva 3,6; app.js 2,2; service-worker 27 KB bruto.
- Até a Hoje: 6 arquivos, 412 KB (12/12: 339 KB). Com as telas por trás: 19 arquivos, 628 KB.
- Primeira visita, normal: Hoje em 2,91 / 3,03 / 3,15 s (12/12: 2,59-2,65 s). Pior tarefa longa 392-548 ms.
- Primeira visita, grande: 3,41 / 3,45 / 3,54 s; tarefa longa 857-973 ms (12/12, outro conjunto de dados: 2,7 s e 450-510 ms; comparação aproximada).
- Segunda visita (cópia guardada), 0 byte de rede: normal 388-472 ms (12/12: 300-360); grande 704-1060 ms.
- Memória (grande, coletando lixo): 7,1 MB ao abrir, 10,7 MB após 120 trocas sem usar "voltar" (12/12: 9,0), 8,8 MB usando voltar. Histórico do navegador: 50 entradas sem voltar, 42 com.
- DOM: 441 elementos (normal) ao abrir.
- Não medido: trocas de tela, Análise completa, listas longas no detalhe, localStorage durante uso (só tamanhos dos dados: 24 KB normal, 315 KB grande + 136 KB de proventos).

## Hipóteses
- A subida de 50 KB no chunk principal em 5 dias (Voice série/troca, Sua semana, Imposto, Impostos reescritos) explica +0,3-0,5 s no 4G lento.
- Com carteira grande o congelamento de ~900 ms vem de calcular tudo (`buildIncomeItems`, `computePortfolio`, proventos) no primeiro render.
- Pilha do voltar (`voltarPilha`) cresce sem o gesto voltar: +1 MB em 120 trocas.

## Sugestões (por prioridade)
1. Tirar do chunk principal o que a Hoje não usa (Voice, Sua semana, Ajuda com 86 respostas, CSS de telas lazy). Ganho estimado 40-60 KB gz, ~0,3 s no 4G. Risco médio, esforço médio.
2. Adiar o cálculo de investimentos/proventos da Hoje para depois da 1ª pintura (`startTransition`/`setTimeout`). Tarefa de 900 ms para menos de 400 ms com carteira grande. Risco médio.
3. Segunda visita grande (0,7-1,1 s): memorizar por mês os itens de dinheiro e a carteira. Risco médio (cálculo de dinheiro; rodar `calculos.cjs`).
4. Limitar a `voltarPilha` (ex.: 20 itens). Evita o crescimento de memória. Risco baixo, esforço baixo.
5. Janela de rolagem em Contas e Lançamentos (listas longas desenham tudo). Risco médio.
6. Pré-carregar as fontes em ordem (as 4 de peso 500-700 chegam só aos ~3,7 s; mostrar com `font-display: swap`, se ainda não). Risco baixo; não verificado.
