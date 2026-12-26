---
name: melhorar-lp
description: Melhora a página de vendas (/conheca) usando os cinco comandos de design em sequência: referências, venda, rolagem, animação e crítica. Mostra imagens ao João antes de qualquer publicação.
argument-hint: "<o que o João pediu para a página>"
---
# /melhorar-lp

**Pedido:** $ARGUMENTS

- **Quando usar:** O João pede para melhorar, refazer ou "deixar mais premium" a página de vendas, ou uma parte dela.
- **Quem faz:** a conversa principal, usando os cinco comandos abaixo. Só o que o pedido precisa; nunca todos por costume.
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `.claude/skills/melhorar-lp/fontes.md`, `docs/agentes/DECISOES.md`

O Claude sozinho faz site genérico porque segue o caminho mais comum. Estes cinco comandos dão a ele outro processo: olhar referência antes, pensar na venda, cuidar da rolagem, acertar o movimento e criticar o próprio trabalho.

## Etapas

1. **Entender o pedido** e ler as regras da /conheca. Se o pedido bate em algo que o João já recusou, diga antes de começar.
2. **`/lp-critica` na página como está.** Fotos de celular e computador, nota e os três pontos que mais pesam. É o "antes".
3. **`/lp-referencias`.** Referências olhadas de verdade, leitura do pedido e três direções de escolas diferentes.
4. **`/lp-conversao`.** A ordem das partes e os textos servem a uma ação só (criar a conta)? Ajuste o roteiro antes do visual.
5. **Primeira parada: mostrar ao João.** As direções em imagem (celular e computador), com a recomendação. **Esperar a escolha.**
6. **Construir a escolhida**, parte por parte, em `ferramentas/paginas/conheca-molde.html` e `ferramentas/paginas/conheca.py`. Com **`/lp-rolagem`** para a experiência ao rolar e **`/lp-animacao`** para cada movimento.
7. **`/lp-critica` de novo**, de preferência por um agente que não viu a construção. Conserte o que for grave antes de mostrar. É o "depois".
8. **Testar:** `node ferramentas/testes/conheca.cjs` e `node ferramentas/testes/rascunho.cjs`.
9. **Segunda parada: mostrar ao João.** Imagens de antes e depois (celular e computador) e vídeo curto se houver movimento. **Publicar só com "ok", "pode" ou "faça".**
10. **Depois de publicar:** conferir no ar, atualizar o `CLAUDE.md` e as regras da /conheca com o que foi aprovado ou recusado, e fazer um arquivo novo para o irmão dele (`ferramentas/paginas/rascunho.py`).

## Quando usar só um

| O João disse | Comando |
|---|---|
| "Não gostei", sem dizer por quê | `/lp-critica` |
| "Tá com cara de IA", "muito básico" | `/lp-referencias` |
| "Tá confuso", "muita informação", "sem ordem" | `/lp-conversao` |
| "Quero mais interativo", "mais premium" | `/lp-rolagem` |
| "Esse movimento ficou estranho" | `/lp-animacao` |

## Limitações
- Não publica, não faz commit nem push no principal, não posta nem gasta sem o ok do João.
- As regras do João valem mais que qualquer referência ou comando.
- Só dados fictícios. Números do negócio só em `privado/`.
- Simulação não é aparelho: diga "passou na simulação, falta o aparelho".

## Critérios de conclusão
Direção escolhida pelo João, página gerada, testes com "Tudo certo", crítica de antes e depois, imagens aprovadas e, se ele mandou publicar, conferido no ar.

## Formato da entrega
Para o João: poucas linhas, em português simples, dizendo o que mudou e onde ver, com as imagens. Relatório no modelo de `docs/agentes/PROTOCOLO.md`.
