---
name: lp-rolagem
description: Dá à /conheca a experiência de site premiado ao rolar: direção de arte escrita, primeira tela forte, cada parte entrando com um papel na história, sem pesar no celular.
argument-hint: "<parte da página, ou vazio para a página inteira>"
---
# /lp-rolagem

**Pedido:** $ARGUMENTS

- **Quando usar:** A página está certa no conteúdo, mas parada, básica ou igual a todas. Ou o João pediu algo "mais interativo, lúdico, tecnológico".
- **Quem faz:** a conversa principal. Para medir o peso no celular, pode chamar o agente `performance`.
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `ferramentas/paginas/conheca-molde.html`

"Nível de site premiado" é a régua de aceitação, nunca uma frase na página.

## Etapas

1. **Direção de arte por escrito, antes do código:** a ideia visual numa frase; a peça central da primeira tela; a hierarquia das letras; as cores; a ordem das partes; o que o movimento conta do começo ao fim; de onde vem cada imagem.
2. **Primeira tela: o momento mais forte da página.** Mensagem clara e botão, junto de uma imagem real ou de uma interação. O título, o menu e o botão ficam legíveis e funcionando **antes** de a entrada terminar. O primeiro quadro tem que estar completo mesmo sem JavaScript e sem movimento.
3. **Interação é da pessoa.** Tocar e arrastar respondem ao dedo, com um sinal claro de que dá para mexer. Funciona com dedo, mouse e teclado; se a pessoa não mexer, a tela já está inteira e bonita. O efeito soma, nunca é condição para ler.
4. **Coreografia, parte por parte.** Cada parte entra uma vez: o título primeiro (palavra por palavra, com atraso curto), depois o texto, depois a imagem. Não repete ao rolar de volta. Texto dividido em palavras mantém o nome inteiro para leitor de tela; link nunca é dividido.
5. **Um sistema de movimento só.** Aqui é o nosso: CSS e `IntersectionObserver`, sem biblioteca. Nunca dois mecanismos mexendo na mesma propriedade. Nada pendurado no evento de rolagem sem `requestAnimationFrame`.
6. **Os limites do João** (valem mais que qualquer referência):
   - Um jeito só de navegar: rolar para baixo. Nada desliza para o lado.
   - Nada fica preso na tela enquanto a pessoa rola.
   - Nada anda sozinho em laço. Sem botão de pausa, porque não há o que pausar.
   - Movimento tem que explicar o app ou a ideia de médico para médico. Só bonito, não.
7. **3D e desenho na tela só com motivo.** Um papel claro, abaixo do conteúdo. Limite de nitidez, pausa quando sai da tela ou a aba fica escondida, imagem parada no lugar quando o aparelho pede menos movimento ou não aguenta.
8. **Quem pede menos movimento** (`prefers-reduced-motion`) vê o estado final na hora. Não é animação mais curta: é sem animação.
9. **Imagens honestas.** Telas reais do app, tiradas pelos roteiros de `ferramentas/paginas/`. Nada de pessoa, cena ou objeto desenhado por código; nada de banco de imagens genérico; nada de parede de logos. Cada imagem com proporção definida, texto alternativo e o que mostrar se não carregar.
10. **Recusar:** manchas de degradê, grade de caixinhas decorativa, vidro fosco em tudo, cartões iguais em fila, movimento sem papel na história.
11. **Conferir antes de mostrar:** gerar a página; `node ferramentas/testes/conheca.cjs` em 390 e 1440; teclado com foco visível; página com JavaScript desligado; movimento reduzido; celular lento (processador 4 vezes mais devagar) sem engasgo; nada sai da tela na horizontal.

## Limitações
- Não publica, não faz commit nem push sem o ok do João.
- Não copia identidade, imagem, texto ou código de outro site.
- Simulação não é aparelho: diga "passou na simulação, falta o aparelho".

## Critérios de conclusão
Direção de arte escrita, primeira tela completa sem movimento, cada parte com entrada própria, limites do João respeitados e a conferência do item 11 feita.

## Formato da entrega
Para o João: imagens (celular e computador) e, quando há movimento, um vídeo curto de cada um. Poucas linhas dizendo o que mudou e onde ver.
