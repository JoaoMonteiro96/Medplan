# Relatório da banca: página de vendas do Sallos (/conheca)

26/12/2026. Dez revisores, duas avaliações, com correções entre elas. A página nova está pronta e **ainda não foi publicada**.

## A. Diagnóstico executivo

**Nota: de 7,1 para 8,4. Aprovada com ressalvas.**

- **O maior erro era crítico e está no ar hoje:** todo botão "Criar minha conta" abre a tela de Entrar. Quem é novo digita um e-mail que não existe. Na versão nova, abre em Criar conta.
- A página ficou com uma história só: quem pagou, quem não pagou, como o Sallos mostra isso, como cobrar.
- **Não está provado** que a página nova cria mais contas. Isso só se sabe com médicos de verdade usando.

## B. Notas individuais

| Revisor | Peso | Antes | Depois | Parecer curto |
|---|---|---|---|---|
| 1. Arte e design | 15 | 7,0 | 8,0 | Abertura limpa e com cara própria. "E ele ainda faz isso por você" ainda parece modelo pronto. |
| 2. Facilidade de uso | 12 | 6,5 | 8,3 | O caminho até a conta funciona. O cadastro continua comprido. |
| 3. Conversão | 18 | 6,5 | 8,2 | A cobrança virou o melhor argumento. Falta prova de fora. |
| 4. Textos | 10 | 8,0 | 8,8 | Curtos e verdadeiros. As frases sobre dados foram corrigidas. |
| 5. Movimento | 10 | 7,0 | 8,5 | Nada pisca, nada demora. Falta sentir num celular de verdade. |
| 6. Engenharia | 10 | 7,0 | 8,5 | Aguenta internet ruim e toque duplo. |
| 7. Velocidade | 8 | 8,0 | 9,0 | Rápida nos dois. No computador baixa o dobro, sem demorar mais. |
| 8. Tamanhos de tela | 7 | 7,5 | 8,8 | 14 tamanhos sem quebra. As letrinhas dentro das telas seguem pequenas. |
| 9. Google, acessibilidade, confiança | 5 | 7,5 | 8,8 | Bate com a Política. Falta testar com leitor de tela de verdade. |
| 10. Direção | 5 | 6,5 | 8,3 | Entende-se em cinco segundos. A história é uma só. |

**Onde os revisores discordaram:** o diretor achava altas demais as primeiras notas de textos, confiança, conversão e velocidade. A direção queria tirar "na fase de testes"; ficou, porque é a verdade. A arte queria encurtar as três telas; elas ficaram inteiras, regra do João.

## C. Problemas encontrados

**Crítico**
- "Criar minha conta" abria Entrar. **Corrigido.**

**Altos**
- "Fica na sua nuvem" não batia com a Política. **Corrigido.**
- A resposta sobre inteligência artificial dizia "só números", e não é só isso. **Corrigido.**
- A parte das conversas demorava mais de 2 segundos para aparecer; quem rolava rápido não via. **Corrigido: cerca de 0,3 segundo no celular.**
- Com internet lenta, tocar cedo deixava o celular em branco. **Corrigido.**
- Com o celular deitado e em notebook baixo, a abertura quebrava. **Corrigido.**
- A primeira tela do celular não dizia que era um aplicativo para médicos. **Corrigido.**
- Abertura e teste repetiam os mesmos passos. **Corrigido.**
- Cadastro comprido (nome, nascimento, especialidade, senha duas vezes). **Aberto: decisão do João.**

**Médios**
- Hospitais diferentes em cada parte da página. **Corrigido.**
- A lista dizia R$ 1.700 e a cobrança, R$ 2.000. **Corrigido.**
- Se a internet caísse na hora do toque, o botão travava. **Corrigido.**
- Quem usa o teclado perdia o lugar na página. **Corrigido.**
- A página não dizia que é a pessoa que marca o que caiu. **Corrigido.**
- Só os fundadores falam, sem foto. **Aberto: depende do João.**
- No celular, "quem te deve" só aparece depois da imagem da abertura. **Aberto.**

**Baixos**
- Imagem do link antiga, palavras soltas em linhas, espaços grandes, falta de mapa do site para o Google. **Corrigidos.**
- Contagem de cliques da página e uma pergunta sobre "já uso planilha". **Abertos.**

## D. Melhorias recomendadas

| Elemento | Problema atual | Solução | Benefício esperado | Prioridade |
|---|---|---|---|---|
| Criar conta | Muitos campos de uma vez | Pedir nascimento e especialidade depois do primeiro plantão | Menos gente desiste no meio (hipótese) | Alta |
| Prova | Só os donos falam | Uma fala real, autorizada, de um médico que usa; fotos dos dois fundadores | Mais confiança | Alta |
| Primeira tela no celular | "Quem te deve" vem depois | Subir a frase sem aumentar o texto | Promessa vista logo | Média |
| Medição | Não se sabe onde a pessoa para | Contar, sem identificar ninguém: abriu, tocou, criou conta (ver a Política antes) | Decidir com número | Média |
| Dúvidas | "Já uso planilha" sem resposta | Uma pergunta curta no lugar de outra | Responde uma objeção comum (hipótese) | Baixa |

## E. Plano de implementação

1. João confere as imagens e responde.
2. Publicar a página junto com o ajuste do app que abre em Criar conta.
3. Conferir no iPhone e no Android, também abrindo o link pelo WhatsApp e pelo Instagram.
4. Pedir a cinco médicos de fora que usem a página no celular deles.
5. Decidir o cadastro mais curto e as fotos.

## F. Resultado após as melhorias

**O que mudou**
- Abertura nova: três toques e o caixa muda.
- Teste com três etapas: Lançar, Cobrar, Investir.
- Conversas que aparecem logo, com os mesmos hospitais do resto da página.
- Textos sobre dados e inteligência artificial iguais à Política.
- Telas iguais às do app de hoje.
- Imagem nova para quando alguém manda o link.

**Medidas** (simulação; "celular lento" é um aparelho fraco com internet ruim)

| | No ar hoje | Nova |
|---|---|---|
| Parte principal aparece, celular lento | 0,9 a 1,0 s | 1,0 s |
| Tela do app aparece, celular lento | 1,5 s | 1,0 s |
| Parte principal aparece, computador | 0,3 a 1,1 s | 0,2 a 0,3 s |
| Coisas que pulam de lugar | quase nada | nada |
| Peso ao abrir, celular | 259 KB | 319 KB |
| Peso ao abrir, computador | 259 KB | 506 KB |

**Ainda precisa de atenção:** nada foi testado em iPhone, Android, WhatsApp ou Instagram de verdade. O teste oficial de velocidade do Google não respondeu hoje, por limite de uso.

## G. Nota final da banca

**8,4 em 10: Profissional**, a um décimo de "Excelente".

- **Por que não é mais:** falta prova de fora, o cadastro é comprido e nada foi visto num aparelho de verdade.
- **Críticos em aberto:** nenhum na versão nova. O da página no ar continua até publicar.
- **Decisão: aprovada com ressalvas.** Ela depende do João confirmar a abertura nova, a troca de "UPA Central" por "Hospital Central" e a saída das etapas Receber e Pagar.
