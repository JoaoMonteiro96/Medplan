# Fim da abertura com uma pergunta (02/01/2027, aprovada em imagem; no ramo de trabalho, esperando o ok para publicar)

O motivo é o relatório de uso: muita gente termina a abertura sem lançar o primeiro plantão.

- **Hoje:** na última tela a pessoa escolhe o modo e, junto, decide entre lançar e ver o app. Quem escolhe lançar cai na primeira tela do Lançar, que é comprida.
- **Proposta:** a tela do modo só tem Continuar. A última tela pergunta "Qual é o seu próximo plantão?" com os próximos 13 dias, o turno e o nome do hospital. Respondeu, o Lançar abre direto no valor. O número de telas até salvar é o mesmo.
- "Outro dia" abre o Lançar inteiro; "Tenho cargo fixo" e "Ver o app primeiro" continuam à vista.

O código está em `telas/abertura.jsx`, `telas/lancar.jsx` e no CSS do `app.jsx`. Teste: `ferramentas/testes/abertura-plantao.cjs`.
