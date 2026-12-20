---
name: testar-aparelhos
description: Confere se o Sallos sai igual em todos os celulares de 2020 para cá (iPhone e Android), com qualquer letra e zoom (testador-aparelhos).
---
# /testar-aparelhos

**Pedido:** $ARGUMENTS

- **Quando usar:** Antes de publicar qualquer mudança em tela, janela, campo, letra ou no `index.html`; e sempre que o João ou alguém disser que o app apareceu diferente num celular.
- **Agente responsável:** testador-aparelhos
- **Referências:** `CLAUDE.md`, `docs/aparelhos/CONHECIDOS.md`, `docs/agentes/PROTOCOLO.md`

## Etapas
1. Acione o agente `testador-aparelhos` com o pedido e a lista do que mudou.
2. Ele roda `node ferramentas/testes/aparelhos.cjs` e os testes de largura, letra e iPhone, e olha a mudança pelos 10 pontos da lista dele.
3. Se achar problema, passe para o agente `frontend` corrigir (com aprovação) e rode de novo.
4. Entregue ao João o resumo e o roteiro de `docs/aparelhos/ROTEIRO-APARELHO.md`.

## Limitações
- Não há celular neste ambiente: a simulação não prova que funciona no aparelho. O que só o aparelho mostra vai no roteiro.
- Não publica, não faz commit nem push sem o ok do João.

## Critérios de conclusão
Simulação com "Tudo certo", cada um dos 10 pontos respondido e o roteiro do aparelho escrito.

## Formato da entrega
Relatório no modelo de `docs/agentes/PROTOCOLO.md`. Para o João: poucas linhas, em português simples, e os passos para conferir no celular.
