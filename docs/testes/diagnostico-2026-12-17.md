# Diagnóstico de testes, 17/12/2026 (testador)

## Placar (fato, rodado hoje, um por vez)
- 67 de 68 arquivos de `ferramentas/testes/*.cjs` passaram na 1ª rodada. Fora da rodada (geram só fotos): telas, passeio, explorar-2026-11-29 e os `*-fotos`.
- `larguras.cjs` estourou meu limite de 300 s na rodada geral; sozinho, com 600 s, terminou "Tudo certo: nada sai da tela e nenhum erro". É lento, não falha.
- `calculos-bordas.cjs` falhou: **falha do teste, não do app**. Ele lia `pagEm` como uma linha só e o `pagEm` agora tem várias linhas (e usa `prazoFixo`). Consertado (passa, 36 verificações).
- imposto-guia, pagamento-dia-fixo, proventos-rapido e calculos: passaram.

## Falha real do app (fato, `ferramentas/testes/fechamento-mes.cjs`)
Hospital que "conta o mês de 16 a 15" e paga **"do mesmo mês"** num dia menor ou igual ao do fechamento gera pagamento **antes do plantão**. Ex.: `pagEm("2026-01-11", prazoFixoNum(10,15,true))` dá 10/01, antes do plantão de 11/01 (`app.jsx:64-72`: com `mesmo`, o mês de pagamento é o do plantão, sem conferir o dia). 564 casos nos meses de 2026. A tela deixa escolher isso (`PrazoFixo`, `app.jsx:940`). Dono: frontend. Sugestão: mesmo mês só se dia > fechamento; senão avisar ou usar o mês seguinte.

## Testes novos
- `fechamento-mes.cjs`: ida e volta do número guardado (31 x 29 x 2), dia 31 em fevereiro (comum e bissexto), fechamento 15 e 28, virada de ano, "mesmo mês", pagamento nunca antes do plantão. Falha só no caso acima.
- `dinheiro-bordas2.cjs`: JCP 15% até 2025 e 17,5% desde 01/01/2026, centavos (`r2`), repetição de plantão (semanal, 4 semanas, dia 31, "mês" antigo), quantidade na data do provento. Passa (29 verificações).
- `prazo-hospital-refaz.cjs` (navegador, 412 px): mudar fechamento/prazo do hospital refaz a data dos plantões não recebidos e não mexe no recebido. Passa.

## Não verificado
iPhone real, microfone, push, nuvem de verdade (só simulação).
