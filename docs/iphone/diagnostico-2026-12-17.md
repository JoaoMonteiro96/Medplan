# Diagnóstico iPhone, 17/12/2026

Simulação: `node ferramentas/testes/iphone.cjs` terminou com "Tudo certo" (375, 390, 430; Safari e Tela de Início). Passou na simulação, falta o aparelho.

## Achados (fato, com evidência)
1. **Selects do "Dia fixo do mês"** (`app.jsx:948-953`, `data-prazo-corte`, `data-prazo-dia`, `data-prazo-mes`): a regra `.prazo-fixo` (`app.jsx:8856`) tem `font-size: 14px` e não há regra `html.ios` que suba selects para 16 px. Em iPhone, 14 px daria zoom. O que protege hoje é o `maximum-scale=1` posto pelo script do `index.html:81` só no iPhone. Risco baixo, mas o conserto limpo é 16 px em `html.ios .prazo-fixo select` (passar ao frontend). O mesmo vale para outros selects de 13-14 px (`.sort-pick select`, `.escala-row select`, `.imp-ctrl select`).
2. **Largura em 375 px**: o `label` é `flex-wrap`, então "Paga todo dia [dia] [do mês seguinte]" quebra em duas linhas sem vazar. O texto das opções "de 16 a 15" é curto. Falta ver no aparelho (o select do iOS tem largura própria).
3. **Impostos, `ImpostoAjuste`** (`telas/impostos.jsx:352`): campo de % com `type=number`, `inputMode=decimal` e `font-size: 16px` (`.imp-h-in input`). Sem zoom. No `inputMode=decimal` o teclado do iPhone pode não ter vírgula em aparelho com idioma diferente: conferir.
4. **Voice**: a pausa e o ditado usam `setTimeout` (`telas/voz.jsx:579`, `:697`, `:716`), mas só depois do primeiro toque no microfone; o teclado é aberto dentro do toque. O caminho do ícone não mudou. Só o aparelho confirma.
5. **Análise com proventos** e **Sua semana**: só usam leitura de rede e cache em `localStorage` (`mediplan-anl-prov`, `mediplan-semana-ia`); nada novo de toque, teclado ou câmera. Com `localStorage` mais cheio no Safari sem ícone, pode ser apagado após 7 dias sem uso (hipótese, já em CONHECIDOS).

## Só o aparelho mostra
Zoom ao tocar nos selects de prazo, rolagem do seletor de dia (31 itens), teclado do campo de %, microfone do teclado (ícone), `--fundo-vv` com teclado aberto.

## Sugestões
1. `html.ios .prazo-fixo select, .imp-ctrl select { font-size: 16px }` (frontend).
2. Idem para selects de 13-14 px em janelas.
3. Manter `maximum-scale=1` só no iPhone (não tirar).
4. Roteiro novo em `docs/iphone/ROTEIRO-APARELHO.md`.
5. Teste novo: fazer o `iphone.cjs` medir `font-size` dos selects abertos no `PrazoFixo` (não feito aqui, fora do que pedi).
