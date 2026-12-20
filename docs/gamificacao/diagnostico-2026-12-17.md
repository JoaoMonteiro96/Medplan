# Gamificação: diagnóstico de 17/12/2026

Complementa `detalhes-2026-12-12.md` (12 mecânicas já propostas, nenhuma aplicada até onde consta). Nada foi mudado no app. Não verificado: se alguma foi implementada depois de 12/12 (não conferi o código nesta rodada; o CLAUDE.md não cita nenhuma).

## O que já recompensa (fato, pelo CLAUDE.md)
Anéis da Hoje que se desenham e contam (recebido, contas pagas, investido); "Paguei" que enche o círculo; "Caiu na conta?" com a próxima pergunta entrando; aviso com Desfazer; resumo do mês (dias 1 a 7); retrospectiva do ano; metas e "Quando posso dar menos plantões?". O que falta é o **fecho**: nada diz "terminou".

## 4 mecânicas (todas já descritas em 12/12; esta é a seleção)
1. **Tudo conferido / Mês em dia** (6.1-1): linha fina com check quando acabam as perguntas da Hoje; no mês com tudo recebido e pago, "Mês em dia". Sem sequência.
2. **Hospital tudo recebido** (6.1-2): o aviso do Recebi muda de texto uma vez e o filtro do hospital ganha um check.
3. **Reserva em meses de contas, com marcas** (6.1-6): "Paga 2,3 meses de contas", marcas 1, 3 e 6 sempre em verde; conta só caixa, renda fixa e reserva (nunca ação, FII, cripto).
4. **Meta com marco só quando a pessoa guardou** (6.1-7): aviso a 25, 50, 75 e 100% apenas em meta "Eu informo"; meta ligada a investimento não avisa (evita premiar risco).

## Limites
Sem sequência, ranking, confete ou som. Sem comparar pessoas. Sem texto de rodapé. Valores pelos formatos que respeitam "Ocultar valores". Nada de "Fiz/Feito" nem aviso depois do plantão.

## Riscos (hipótese)
Check que some quando entra coisa nova pode parecer instável: mostrar só "por hoje". Cada contador novo pede linha no `resumo_uso` e texto na Privacidade.

Decisão do João: escolher quais; mostrar imagens (celular e computador) antes de qualquer mudança.
