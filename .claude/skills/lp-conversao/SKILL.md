---
name: lp-conversao
description: Confere e monta a /conheca para vender: uma oferta, um público, uma ação; ordem das partes, títulos, botões, provas e objeções.
argument-hint: "<parte da página, ou vazio para a página inteira>"
---
# /lp-conversao

**Pedido:** $ARGUMENTS

- **Quando usar:** Antes de escrever ou reordenar a página de vendas, e sempre que ela estiver bonita mas sem levar a pessoa a criar a conta.
- **Quem faz:** a conversa principal. Para o tom dos textos, pode chamar o agente `diretor-marketing`.
- **Referências:** `CLAUDE.md`, `.claude/skills/melhorar-lp/regras-conheca.md`, `ferramentas/paginas/conheca.py`

Página de vendas não é página inicial. Ela ganha uma intenção só: **uma oferta, um público, uma ação.** Aqui: o Sallos, o médico que dá plantão, criar a conta.

## Etapas

1. **Responder antes de desenhar** (o que faltar, pergunte ao João de uma vez, não uma pergunta por mensagem):
   - Qual é a ação? O que a pessoa ganha ao tocar? O que conta como resultado?
   - De onde ela vem (convite no WhatsApp, Instagram, indicação) e o que já sabe ao chegar?
   - As três razões para não criar a conta hoje. As conhecidas: "é pago?", "dá trabalho lançar?", "meus dados ficam seguros?", "só quero a agenda".
   - Que provas de verdade existem: telas reais, a simulação sem cadastro, quem fez.
2. **Ordem das partes.**
   - **Primeira tela:** título (resultado + para quem), uma frase que diz como, **um** botão, um sinal de prova e a imagem. No celular (390 px), o botão aparece sem rolar.
   - **Meio (o argumento):** o problema em uma parte só; três a cinco ganhos escritos como resultado; como funciona em três passos; a prova ao lado da afirmação que ela sustenta.
   - **Fim (as objeções):** dúvidas; tirar o risco (gratuito na fase de testes, testar sem cadastro, os dados são da pessoa); o mesmo convite do topo.
3. **Regras de venda.**
   - A página continua a frase que trouxe a pessoa. Se o convite diz "app criado por um médico", a primeira tela não pode falar de outra coisa.
   - Um botão principal por tela. Dois botões disputando é nenhum.
   - Ganho antes de função. Função é o que o app faz; ganho é o que muda na vida dela.
   - Específico e verdadeiro. "Saiba quem te deve e há quantos dias" no lugar de "organize suas finanças". Número só se for real; exemplo vem escrito como exemplo.
   - Objeção é parte da página, não nota de rodapé. Oferta que pede esforço: dúvidas mais para cima.
4. **Texto.**
   - Título: "{resultado} sem {dor}", "O {tipo} de quem {público}", ou a dor dita com as palavras do médico.
   - Botão: verbo + o que ganha ("Criar minha conta", "Testar sem cadastro"). Nunca "Saiba mais" ou "Enviar".
   - Palavras proibidas: revolucione, potencialize, transforme, descomplique, solução completa, de última geração, leve para o próximo nível. Diga o que o app faz.
   - Frase curta, letra normal (sem tudo em maiúscula), nenhuma palavra sozinha na última linha.
5. **Trabalhar parte por parte**, nesta ordem: primeira tela, ganhos, como funciona, prova, dúvidas, convite. Nunca refazer a página inteira a cada rodada.
6. **Conferir.**
   - [ ] Uma oferta, um público, uma ação
   - [ ] Nenhum botão disputando na primeira tela
   - [ ] Em 5 segundos dá para dizer o que é, para quem e o que fazer
   - [ ] Cada afirmação tem a prova ao lado
   - [ ] Pelo menos um "sem risco" à vista
   - [ ] Nada inventado; nada de preço
   - [ ] 390 px: nada sai da tela, botão com o texto dentro, ação visível sem rolar
   - [ ] Título e descrição da página, texto alternativo nas imagens, links de Privacidade e Termos no rodapé
7. **Como saber se melhorou.** O relatório de uso mostra quem chega por convite, quem cria conta e quem lança o primeiro plantão. Compare antes e depois; sem número, não diga que converteu mais.

## Limitações
- Não publica, não faz commit nem push, não posta nem gasta sem o ok do João.
- Não promete resultado nem inventa prova. O que faltar vira pergunta ao João.
- Só dados fictícios. Números do negócio só em `privado/`.

## Critérios de conclusão
Roteiro da página (partes e ordem), textos da primeira tela, ganhos, três passos, dúvidas e a lista de conferência toda marcada.

## Formato da entrega
Para o João: o que mudaria e por quê, em poucas linhas, com as imagens de antes e depois quando houver mudança de tela.
