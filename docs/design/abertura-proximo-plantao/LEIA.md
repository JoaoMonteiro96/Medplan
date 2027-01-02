# Fim da abertura com uma pergunta (proposta de 02/01/2027, esperando a resposta do João)

Nada disto está no app. O motivo é o relatório de uso: muita gente termina a abertura sem lançar o primeiro plantão.

- **Hoje:** na última tela a pessoa escolhe o modo e, junto, decide entre lançar e ver o app. Quem escolhe lançar cai na primeira tela do Lançar, que é comprida.
- **Proposta:** a tela do modo só tem Continuar. A última tela pergunta "Qual é o seu próximo plantão?" com os próximos 13 dias, o turno e o nome do hospital. Respondeu, o Lançar abre direto no valor. O número de telas até salvar é o mesmo.
- "Outro dia" abre o Lançar inteiro; "Tenho cargo fixo" e "Ver o app primeiro" continuam à vista.

`proposta.patch` tem a mudança (`telas/abertura.jsx`, `telas/lancar.jsx` e o CSS no `app.jsx`), em cima da versão 202701010116. Falta, se ele aprovar: testes (`instalar-conta`, `funil-dez19`, `consertos-dez25c`, `passos-lancar`, `larguras`, `aparelhos`, `iphone`), o teclado aberto no nome do hospital e a repetição do plantão (fica na tela de trás, pela seta).
