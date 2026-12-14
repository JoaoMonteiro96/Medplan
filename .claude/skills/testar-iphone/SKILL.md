---
name: testar-iphone
description: Confere uma mudança só no iPhone (Safari e Tela de Início), com simulação e roteiro para o aparelho (testador-iphone).
---
# /testar-iphone

**Pedido:** $ARGUMENTS

- **Quando usar:** Antes de publicar qualquer mudança em tela, janela, campo, teclado, microfone, barra de baixo ou avisos; e sempre que o João disser que algo falhou no iPhone.
- **Agente responsável:** testador-iphone
- **Referências:** `CLAUDE.md`, `docs/iphone/CONHECIDOS.md`, `docs/agentes/PROTOCOLO.md`

## Etapas
1. Acione o agente `testador-iphone` com o pedido e a lista do que mudou.
2. Ele roda `node ferramentas/testes/iphone.cjs` e os outros testes de iPhone e olha a mudança pelos 10 pontos da lista dele.
3. Se achar problema, passe para o agente `frontend` corrigir (com aprovação) e rode de novo.
4. Entregue ao João o resumo e o roteiro de `docs/iphone/ROTEIRO-APARELHO.md`.

## Limitações
- Não há iPhone neste ambiente: a simulação não prova que funciona no aparelho. O que só o aparelho mostra vai no roteiro.
- Não publica, não faz commit nem push sem o ok do João.

## Critérios de conclusão
Simulação com "Tudo certo", cada um dos 10 pontos respondido e o roteiro do aparelho escrito.

## Formato da entrega
Relatório no modelo de `docs/agentes/PROTOCOLO.md`. Para o João: poucas linhas, em português simples, e os passos para conferir no iPhone.
