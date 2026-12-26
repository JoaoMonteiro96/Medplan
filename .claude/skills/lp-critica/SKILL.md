---
name: lp-critica
description: Revisão crítica do desenho da /conheca (ou de uma tela): olha as imagens de verdade, dá nota em cinco pontos, aponta o que tem cara de IA e lista o que consertar. Não muda nada.
argument-hint: "<endereço, parte ou imagem; vazio = /conheca no ar>"
---
# /lp-critica

**Pedido:** $ARGUMENTS

- **Quando usar:** Antes de mostrar um desenho ao João, depois de uma mudança, ou quando ele diz "não gostei" sem dizer por quê.
- **Quem faz:** a conversa principal, de preferência num agente novo, que não viu o desenho ser feito. Pode chamar o agente `frontend` ou o agente `tipografia`.
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `docs/agentes/DECISOES.md`

Critica o desenho, nunca quem fez. E critica o que está na imagem, não o que o código promete.

## Etapas

1. **Olhar de verdade.** Fotos em 390 e 1440: a primeira tela sozinha e a página inteira (`node ferramentas/testes/conheca.cjs fotos`). Abra as imagens. Sem imagem, não há crítica.
2. **Três testes rápidos.**
   - **Cinco segundos:** só com a primeira tela, dá para dizer o que é, para quem é e o que fazer?
   - **Olho apertado:** desfocando, o que sobra é o título e o botão, ou um borrão igual?
   - **Tirar:** para cada elemento, "se eu apagar, piora?". Se não piora, sai.
3. **Nota de 0 a 10 em cinco pontos.**
   | Ponto | Pergunta |
   |---|---|
   | Fiel à ideia | Cada detalhe vem da direção escolhida, ou virou mistura? |
   | Ordem do olhar | O olho vai aonde deve? O título é pelo menos 2,5 vezes o texto? |
   | Acabamento | Alinhado, espaços de uma escala só, até 4 cores, até 2 letras? |
   | Função | Cada elemento merece o lugar? |
   | Original | Tem uma decisão inesperada e certa, ou é modelo pronto? |
4. **Cara de IA** (marque cada um que aparecer): degradê roxo, rosa e azul; cartão com faixa colorida de um lado só; emoji no lugar de ícone; três cartões iguais com ícone, título e frase; título centrado, frase e dois botões; grade de caixinhas decorativa; vidro fosco em tudo; mancha de luz no fundo; pessoa ou cena desenhada por código; número, selo ou depoimento inventado; letra padrão sem escolha; texto que serve para qualquer produto.
5. **Composição.**
   - Tudo numa grade: bordas e linhas de base compartilhadas, nada "quase alinhado".
   - Coisas ligadas ficam perto; grupos separados por espaço antes de separar por caixa.
   - Canto de dentro = canto de fora menos o espaço entre eles.
   - Alinhamento pelo olho, não pela régua (ícone ao lado de texto, seta em botão).
   - Linha de texto com até 70 letras; nenhuma palavra sozinha na última linha.
   - Colunas terminam na mesma altura; nenhum buraco; nenhuma parte estreita ao lado de um vazio.
6. **Detalhes que fazem parecer feito à mão.** Números com algarismos de mesma largura; sombra suave em camadas no lugar de borda cinza; contorno fino nas imagens claras; contraste do texto pequeno; foco do teclado visível; alvo de toque de 40 px; estados de apertar e de passar o mouse.
7. **Contra as regras do João.** Tela cortada? Preço? Algo que anda sozinho? Texto demais? Algo que ele já recusou? Volta ao problema depois da solução?
8. **Escrever o resultado:** nota geral e as cinco notas; **Manter** (o que está bom, para ninguém estragar); **Consertar**, do mais grave ao menos, cada item com onde está e o que fazer; **Três ganhos rápidos**.

## Limitações
- Só relatório e imagens marcadas: não mexe na página nem no app, não publica.
- Não inventa defeito para parecer rigorosa: sem evidência na imagem, não entra.
- Só dados fictícios nas fotos.

## Critérios de conclusão
Imagens abertas e olhadas, cinco notas, lista de "cara de IA" conferida item a item, regras do João conferidas e a lista Manter, Consertar e Três ganhos rápidos escrita.

## Formato da entrega
Para o João: a nota, as três coisas que mais pesam e a imagem com os pontos marcados. Relatório em `docs/design/`.
