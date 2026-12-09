# Tipografia: avaliação para o app parecer premium · 2026-12-08

1. Tarefa: levantar a escala real de tamanhos, pesos e fontes, e propor uma escala enxuta. Só diagnóstico, nada foi alterado.
2. Agente: tipografia. Relatório anterior: `rodada-2026-11-26.md` (várias coisas dele já foram resolvidas: fontes agora são locais em `index.html:30-34` e `fontes/`).
3. Método: contagem por `grep` em `app.jsx` e `telas/*.jsx` (as telas quase não têm CSS próprio, usam as classes do `app.jsx`); fotos `completo-hoje-412-claro.png` e `completo-hoje-344-escuro.png` em `ferramentas/saida/`; contraste calculado pela fórmula WCAG.

## Diagnóstico em números (fato)

| Item | Resultado |
|---|---|
| Tamanhos de fonte diferentes no CSS | **42** (de 9,6 a 40 px), em **1.038** declarações |
| Mais usados | 13 px (153x), 12 px (145x), 12,5 px (136x), 14 px (107x), 13,5 px (82x), 11 px (71x), 15 px (62x), 11,5 px (60x) |
| Meios-pontos (10,5 / 11,5 / 12,5 / 13,5 / 14,5 / 15,5) | 6 tamanhos, **~300 declarações** que não se distinguem a olho |
| Menores que 12 px | **148** declarações (11 px: 71; 11,5 px: 60; 10,5 px: 14; 10 px: 2; 9,6 px: 1) |
| Pesos de fonte | 7 valores: 400 (8x), 500 (36x), 600 (186x), 650 (1x), 700 (191x), 800 (95x), 750 (3x). **650 e 750 não existem nos arquivos** (`fontes/` só tem 400/500/600/700/800), o navegador arredonda |
| Famílias | Manrope, Inter e ainda `IBM Plex Mono` (6x, `app.jsx:4694, 4741, 4758, 4920, 4959, 4969`) e `Fraunces` (1x, `app.jsx:4695`). **Plex Mono e Fraunces não estão em `fontes/`**: caem na fonte padrão do aparelho |
| Espaçamento entre letras (`letter-spacing`) | 15 valores diferentes (-0,05em a 0,09em); `-0.02em` 31x, `-0.03em` 18x, `-0.035em` 6x |
| Altura de linha | 12 valores (1 a 1,6) |
| Números de largura igual | `tabular-nums` em 14 lugares + regra geral para Manrope (`app.jsx:7007-7010`, classes `.mono`, `.kpi-value`, `.bc-value`, `.flow b`, `.stat-value`, `.num`, `.conf-v`, `.fg-tot`, `.ag-v`). Valores em classes fora dessa lista não ganham a regra (ver hipótese) |
| Contraste do cinza do texto (`--text-dim`) | Claro: `#64748B` (última regra, `app.jsx:5247`) = **4,76:1** no branco e 4,44:1 no fundo `#F6F7F9` (passa, no limite). Escuro: `#8FA39B` = 6,66:1 (bom) |
| Cinza dos números dos gráficos (`.grade-t`) | `#94A3A0` (`app.jsx:7065`) = **2,62:1** no branco (reprova; é o que está mais fraco no app) |
| Verde `#16A34A` como texto sobre branco | 3,3:1 (reprova para texto pequeno; `#15803D` = 5,02:1, passa). `#16A34A` aparece 37x como cor de texto |

## O que vi nas fotos (fato)

- 412 px claro (Hoje): hierarquia clara no topo (saudação 40 px, saldo grande, valores dos anéis em negrito). Está bom. O valor "R$ 331.623" em Manrope 800 é o ponto mais premium da tela.
- 412 px: "Terça-feira, 8 de dezembro", "Recebido", "Contas pagas" e o cinza dos subtítulos estão leves demais perto dos valores pesados: contraste de peso grande (800 contra 400).
- 344 px escuro: o cartão "Seu 2026 no Sallos" quebra em 4 linhas ("Seu 2026 no / Sallos / 69 plantões, 828 / horas. Veja seu ano em / números") e fica alto demais; "Contas pagas" encosta no valor "R$ 12.620" (a palavra aparece cortada na foto, "Contas pagas" sem folga).
- "DIA A DIA" no topo é 10-11 px em caixa alta, verde sobre claro: pequeno e de contraste baixo.

## Hipóteses (não verificadas)

- Valores em classes que não estão na lista de Manrope podem estar saindo em Inter com número de largura variável. Não conferi classe por classe. Para verificar: listar todo elemento com `R$` e ver a fonte calculada no navegador.
- A mistura Manrope + Inter está certa em princípio (títulos e números em Manrope, texto em Inter). Fica estranha onde um mesmo cartão mistura Manrope 700 no título e Inter 600 em rótulos de mesmo peso visual (parece "quase igual, mas diferente"). Precisa de protótipo para confirmar.
- Subir 11/11,5 para 12 px pode quebrar linhas em 344 px. Só dá para saber rodando `node ferramentas/testes/larguras.cjs` depois.
- Não foi feito protótipo em imagem antes/depois nesta rodada (o app não pode ser alterado). Faço na próxima, se o João aprovar a direção.

## Proposta de escala enxuta: 6 tamanhos e 3 pesos

Tamanhos (celular; no computador pode crescer só o herói):

| Papel | Tamanho | Peso / fonte | Exemplos de onde aplicar |
|---|---|---|---|
| Legenda e rótulo | **12 px** | Inter 500; rótulo em caixa alta com espaçamento 0,06em | tudo que hoje é 9,6 a 12,5 px: `.hero-label`, `.kpi-label`, `.section-sub`, `.brand-sub`, "DIA A DIA", etiquetas, eixos dos gráficos (hoje 11 px) |
| Texto | **14 px** | Inter 400 (ênfase 600) | tudo que hoje é 13 a 14,5 px: listas, subtítulos de cartão, botões, `.tab-btn` |
| Título de cartão e valor de linha | **16 px** | Manrope 800 (valor) / 600 (título) | tudo que hoje é 15 a 17 px: "Caiu na conta?", "Hospital Central", valores das linhas |
| Título de tela e valor médio | **22 px** | Manrope 800 | títulos de tela, valores dos cartões KPI, "Boa noite" no computador (hoje 18 a 24 px) |
| Valor grande | **32 px** | Manrope 800, `tabular-nums` | saldo em caixa, valor do cartão verde de Impostos (hoje 26 a 36 px) |
| Herói | **40 px** | Manrope 800 | saudação da Hoje e números das retrospectivas (hoje 38 a 40 px, e 34 a 36 px) |

Pesos: **400** (texto), **600** (ênfase, rótulos, botões), **800** (títulos e valores). Sai o 500, o 650 e o 750, e o 700 vira 600 ou 800 conforme for texto ou valor. Assim `fontes/` pode perder `inter-500`, `inter-700`, `manrope-500`, `manrope-700` (menos peso para baixar, a conferir).

Regras de acabamento (valem para todos):
- Nunca menos de 12 px (hoje 148 declarações abaixo disso).
- Espaçamento entre letras só em 3 valores: títulos e valores -0,02em; texto 0; rótulo caixa alta 0,06em.
- Altura de linha em 3 valores: 1,15 (valores e títulos), 1,35 (títulos de várias linhas), 1,5 (texto corrido).
- Todo valor em R$ ou % usa Manrope com `tabular-nums` (uma classe única `.num`), inclusive nas tabelas e no SVG dos gráficos.
- Tirar `IBM Plex Mono` e `Fraunces` (as fontes não estão no app mesmo): o ticker dos ativos (`.asset-tk`, `.pos-tk`) passa a Manrope 700/800.
- Cinza do texto: manter `#64748B` no claro e subir o dos eixos dos gráficos de `#94A3A0` para pelo menos `#64748B`. Texto verde pequeno usa `#15803D`, não `#16A34A`.
- Títulos de cartão que quebram em 344 px (como "Seu 2026 no Sallos"): pôr o botão de fechar no canto e deixar o texto ocupar a largura toda.

## Risco e ordem sugerida

1. Passo seguro: pesos 650/750, famílias Plex/Fraunces, cinza dos eixos e `letter-spacing` (quase não muda o layout).
2. Passo médio: juntar os meios-pontos (10,5, 11,5, 12,5, 13,5, 14,5, 15,5) no tamanho vizinho inteiro.
3. Passo maior: subir tudo abaixo de 12 px para 12. Muda quebras de linha: rodar `larguras.cjs` em 344 e 412 px antes de mostrar.
4. Mostrar ao João imagens antes e depois (Hoje, Contas, Investimentos em 344, 412 e 1440) antes de qualquer publicação. Mudar `app.jsx` não faz parte deste relatório.

## Resumo para o João (simples)

O app usa 42 tamanhos de letra diferentes e 7 pesos, muitos quase iguais (13 e 13,5, por exemplo). Isso deixa o visual um pouco "solto". O saldo grande e os valores estão bonitos; o que pesa é o miolo: letras muito pequenas, textos cinza claros nos gráficos e alguns cartões que quebram feio no celular estreito. Proponho 6 tamanhos e 3 pesos, sem mudar o desenho do app. Quer que eu faça imagens de antes e depois para você escolher?

## Observação

`node ferramentas/testes/telas.cjs completo` refez a montagem e trocou a versão em `index.html` e `service-worker.js`; desfiz isso (`git checkout`) para não deixar alteração fora de `docs/tipografia/`.
