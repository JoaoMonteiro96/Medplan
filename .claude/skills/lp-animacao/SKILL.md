---
name: lp-animacao
description: Acerta cada movimento da /conheca e do app nos detalhes: quando animar, quanto tempo, qual curva, de onde nasce, como responde ao dedo.
argument-hint: "<elemento, parte ou tela>"
---
# /lp-animacao

**Pedido:** $ARGUMENTS

- **Quando usar:** Um movimento parece duro, lento, de brinquedo ou "de IA". Ou depois do `/lp-rolagem`, para acertar cada peça.
- **Agente responsável:** `designer-movimento`
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `docs/agentes/DECISOES.md`

## Etapas

1. **Perguntar primeiro: precisa animar?** Movimento serve para orientar (de onde veio, para onde foi), responder (o toque foi sentido) ou explicar (o que mudou). Se não faz nenhuma das três, tire.
2. **Medir pela frequência.** O que a pessoa vê cem vezes por dia quase não se move. O que ela vê uma vez (a abertura da página) pode ser mais rico.
3. **Tempo.**
   | O quê | Quanto |
   |---|---|
   | Resposta ao toque | 80 a 150 ms |
   | Cor e transparência ao passar o mouse | 200 a 300 ms |
   | Elemento que entra ou muda de lugar | 200 a 500 ms |
   | Parte da página entrando ao rolar | 600 a 800 ms |
   | Itens em fila | 40 a 60 ms entre um e outro, no máximo 400 ms no total |

   Sair é mais rápido e mais discreto que entrar.
4. **Curva.** O que entra chega rápido e desacelera: `cubic-bezier(0.22, 1, 0.36, 1)`. O que se desloca na tela acelera e desacelera. Nunca a curva padrão do navegador, nunca linear (só em barra de progresso). O que foi arrastado e solto volta com mola.
5. **Só posição, tamanho e transparência** (`transform` e `opacity`). Nunca animar largura, altura, margem ou a posição pelo canto: engasga no celular.
6. **De onde nasce.** A janela cresce a partir do botão que a abriu. Nada surge do tamanho zero: começa em 95% com transparência. O que entra ao rolar sobe pouco (24 a 32 px), não atravessa a tela.
7. **Toque.** O botão afunda um pouco ao apertar (97%) e volta. Efeito de passar o mouse só onde existe mouse. Alvo de toque com pelo menos 40 px.
8. **Arrasto.** Segue o dedo na hora, sem atraso. Ao soltar, encaixa no ponto mais próximo com mola. Antes do primeiro toque, um sinal de que dá para arrastar (uma vez, não em laço).
9. **Interrompível.** Se a pessoa muda de ideia no meio, o movimento volta de onde estava, sem pular para o fim. Estado que vai e volta usa transição, não sequência fixa.
10. **Números** contam até o valor, com algarismos de mesma largura, para não tremer.
11. **Nada pisca sem fim.** Chamada de atenção para depois de três ou quatro vezes. Rodinha de carregamento é a exceção.
12. **Menos movimento.** Quem pede isso no aparelho recebe o estado final, sem deslocamento.
13. **Conferir olhando.** Grave um vídeo do movimento (celular e computador) e veja quadro a quadro: tremor, salto, texto que troca de linha, sombra que pisca. Repita com o processador 4 vezes mais lento.

## Limitações
- Não publica, não faz commit nem push sem o ok do João. Mudança no app passa por `npm run build` e pelos testes do `CLAUDE.md`.
- Movimento só bonito, que não explica nada, o João já recusou.
- Simulação não é aparelho: diga "passou na simulação, falta o aparelho".

## Critérios de conclusão
Cada movimento com motivo, tempo e curva anotados; nada animando largura ou altura; vídeo conferido quadro a quadro; movimento reduzido funcionando.

## Formato da entrega
Para o João: um vídeo curto de antes e depois e uma frase por mudança. Relatório em `docs/design/`.
