# Diagnóstico de interface, 17/12/2026 (frontend)

Fato: `node ferramentas/testes/larguras.cjs` terminou com "Tudo certo" (344 a 1440, claro/escuro, Simples/Completo, guia). Fotos novas não foram tiradas (o script de foto avulso falhou ao achar o playwright; não verificado visualmente).

## Achados (por leitura de código; sem foto, tratar como hipótese a confirmar)
1. Dia fixo (`app.jsx:944-960`): "Paga todo dia" é uma caixa com 31 números; no celular abre a roleta do sistema, lenta para quem quer só "15". Dia 29/30/31 em mês curto: conferir o que `pagEm` faz.
2. O "O hospital conta o mês" com 28 opções "de 2 a 1 ... de 29 a 28" lê estranho; a opção "de 16 a 15" é a comum e fica perdida no meio.
3. Letras de 11 px em rótulos (`app.jsx:5765,5791,5867` etc.) em cinza: pequeno e de contraste fraco para quem usa óculos/plantão de noite.
4. Só 113 `aria-label` e 1 imagem em todo o app; leitor de tela depende de rótulos nos botões de ícone (hipótese: vários sem nome).
5. Só 9 usos de `outline: none` contra poucos `:focus-visible` (`app.jsx:2980,6518,6574`): foco do teclado no computador pode sumir em alguns botões.
6. Nomes: "Plantões e cargos", "hospital/cargo/vínculo" já unificados; conferir "Impostos" (celular) x "Contabilidade" no computador e na Ajuda.
