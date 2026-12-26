---
name: lp-referencias
description: Antes de desenhar qualquer parte da /conheca, olha referências de verdade, lê o pedido em cinco medidas e propõe três direções diferentes para o João escolher.
argument-hint: "<parte da página ou pedido do João>"
---
# /lp-referencias

**Pedido:** $ARGUMENTS

- **Quando usar:** Antes de criar ou refazer uma parte da página de vendas. Sempre que o resultado correr o risco de sair "com cara de IA".
- **Quem faz:** a conversa principal. Para medir o que outros sites fazem, pode chamar o agente `especialista-apps`.
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `docs/agentes/DECISOES.md`

O defeito que este comando evita: desenhar do nada. Sem referência, o resultado é a média de tudo o que existe, e a média não tem cara de ninguém.

## Etapas

1. **Ler o que já existe.** As regras da /conheca, a página no ar (`conheca/index.html`) e o que o João já recusou. Se o pedido bate numa recusa, diga isso antes de qualquer desenho.
2. **Conferir os fatos.** O que a página afirma sobre o app tem que ser verdade hoje: abra a tela no app ou o código. Nada de memória. Site ou produto que você não conseguiu abrir não é referência: peça para liberar o endereço ou peça um print ao João. Nunca descreva de cabeça um site que não abriu.
3. **Juntar 3 a 5 referências olhadas de verdade.** Tire fotos (celular 390 e computador 1440) e guarde no rascunho, fora do repositório. Comece pelas que ele já disse que gosta (Spotify, Uber, Squarespace) e some a que ele mandou no pedido. De cada uma, anote só traços: ordem do olhar, ritmo, contraste, como a imagem é tratada, como se move. **Não copie** imagem, texto, código nem identidade: ele já recusou "cópia muito explícita".
4. **Leitura do pedido.** Escreva um bloco curto antes de escolher cor ou letra:

   ```
   Peça: [abertura / parte do meio / página inteira]
   Quem vê: [médico no celular, vindo do WhatsApp...]
   Família visual: [nome específico, nunca "moderno e limpo"]
   Modo: [acrescentar / refazer mantendo / refazer de vez]
   Variação visual: 1 a 10
   Movimento: 1 a 10
   Quantidade de informação por tela: 1 a 10
   Dependência de imagem real: 1 a 10
   Fidelidade à marca: 1 a 10
   ```

   As cinco notas são decisão, não enfeite: elas têm que mudar o desenho. Movimento 8 e informação 8 juntos brigam; resolva antes.
5. **Quatro perguntas para cada parte.** Que papel ela tem na história (abre, prova, explica, fecha)? De que distância é vista (celular na mão)? Que temperatura (calma, viva, séria)? O conteúdo cabe, sobra ou falta?
6. **Três direções de escolas diferentes.** Nunca três da mesma linha: o João não consegue ver a diferença. Cada direção traz uma referência com nome, duas linhas de por que serve aqui e três ou quatro sinais concretos (cor, letra, composição, movimento).

   | Escola | Jeito | Serve para |
   |---|---|---|
   | Informação | racional, dados, contida | confiança, números |
   | Editorial | espaço, letra refinada, calma | premium, sério |
   | Ferramenta | traço fino, um destaque só | produto, app |
   | Movimento | ousada, sensorial | lançamento, marca |
   | Crua | direta, sem enfeite | diferente, confiante |
   | Humana | próxima, feita à mão | saúde, dia a dia |

7. **Declarar o sistema antes do código.** Cores (as da marca; variações tiradas delas, nunca um tom novo), letras, escala de espaços, cantos, sombra e movimento. Tudo escrito.
8. **Mostrar cedo.** Uma primeira versão em imagem, com o que ainda é suposição marcado, vale mais que uma versão perfeita no caminho errado. Mande ao João e **espere de verdade** a escolha.

## Limitações
- Não mexe na página, não publica, não faz commit nem push sem o ok do João.
- Fotos de outros sites ficam só no rascunho e são apagadas no fim.
- Só dados fictícios. Números do negócio só em `privado/`.

## Critérios de conclusão
Leitura do pedido escrita, referências olhadas (não lembradas), três direções de escolas diferentes em imagem e a escolha do João registrada.

## Formato da entrega
Para o João: as três direções em imagem (celular e computador), cada uma com um nome e uma frase, e a recomendação. Ficha em `docs/design/`.
