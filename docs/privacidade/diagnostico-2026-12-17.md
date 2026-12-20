# Diagnóstico de privacidade · 2026-12-17

Checklist e recomendações. Não diz que o app "está conforme a LGPD" (isso pede advogado). Nada foi rodado: só leitura de código. Aparelho real e painel do Supabase: não verificado.

## Mapa do que sai do aparelho (Fato)
- Nuvem (com conta): `records` e pasta `notas`; `records_hist` 60 dias.
- IA da função `voz` (`telas/voz.jsx:627-631`): frase (300 letras), nomes de hospitais e apelidos, cargos e dias, plantões de -7 a +60 dias (data, hospital, turno). Frase pode ter nome de colega e valor.
- Sua semana (`app.jsx:12401`): só números.
- Contagem de uso (`app.jsx:2864`): código sorteado do aparelho; desligável.
- Aviso do iPhone: `registrar_push` (`app.jsx:11038`).
- Cotações: brapi (busca de papel, `app.jsx:4657`), AwesomeAPI e CoinGecko, direto do aparelho (IP vai junto).

## Política x app (`privacidade/index.html:98-99`)
- Fato: a Política já descreve a IA (frase, hospitais, cargos, dias) e o microfone. Bate com o código.
- Lacuna: não cita nome de colega (terceiro) nas frases, nem país e guarda da Anthropic, nem se ela treina com os dados. Não verificado: o contrato da Anthropic.
- Lacuna: o histórico "Feito por voz" (`contab.vozHist`, frases) vai para a nuvem e para o backup. Não consegui confirmar que a Política cita isso.

## Consentimento
- Fato: só há aceite no criar conta (`mediplan-aceite`, `app.jsx:3027`). IA e contagem não têm pedido próprio: a IA liga sozinha com a conta aberta; a contagem é opt-out.
- Hipótese: base de legítimo interesse para a contagem sem teste escrito. [ADV]

## Exclusão e guarda após sair
- Fato: `limparAparelho` (`app.jsx:3673-3678`) cobre dados, `mediplan-anl-prov`, `-prov`, `-intradia`, notas e a gaveta de lembretes. `mediplan-anl-prov` guarda só proventos públicos por papel (baixo risco), mas mostra quais papéis a pessoa abriu; já é apagado.
- Falha (Fato): `limparAparelho` não apaga `mediplan-semana-ia` (texto da IA sobre a semana, ligado às finanças), `mediplan-voz-segurou`, `mediplan-bench`, `mediplan-notif-tipos`, `mediplan-convite-*`, `mediplan-pc-colunas`, `mediplan-instalado`, `mediplan-dica-pagar`. A `semana-ia` é a única sensível. Em aparelho de uso comum, o próximo login pode ver o texto.
- Fato: "Excluir conta" apaga linhas, notas e login; `uso_telas` é anônimo e fica.

## Exportação
- Fato: existe backup em arquivo. Hipótese: serve como portabilidade (art. 18, V); não conferi se inclui o histórico de voz.

## Sugestões
1. Incluir `mediplan-semana-ia` e as demais chaves `mediplan-*` pessoais em `limparAparelho`.
2. Política: citar nome de colega nas frases, histórico de voz na nuvem, país e guarda da Anthropic. [ADV]
3. Aviso curto na primeira vez que usa o Voice com IA ("a frase vai para um serviço de IA"), com opção de só regras.
4. Aviso no Voice para não ditar nome completo de colega nem paciente; hoje nada impede.
5. Interruptor "Usar IA" em Privacidade, ao lado de "Parar de enviar".
6. Conferir a região do Supabase e o contrato da Anthropic e registrar a transferência internacional. [ADV]
