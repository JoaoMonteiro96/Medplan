# Movimento e sensação de toque (08/12/2026)

Autor: designer-movimento. Só análise: o app não foi alterado, sem commit nem push.

## Resumo para o João
O Sallos já tem bastante movimento bom: as telas entram suaves, os números sobem, os botões afundam um pouco ao toque e tudo respeita "reduzir movimento". O que ainda entrega cara de "app feito rápido" é o **sair**: as janelas de baixo, os avisos e as gavetas só têm animação para abrir. Ao fechar, somem de uma vez. É isso que mais separa um app comum de um premium. Abaixo, as 8 melhorias que mais pesam, da mais para a menos importante.

## O que foi verificado
Fato (lido no código, com linha):
- Curva padrão do app: `--ease: cubic-bezier(.22,1,.36,1)` (`app.jsx:7004`). Boa, usada na maioria.
- Troca de tela: `.pg-fwd/.pg-back` deslizam 14 px em .42 s (`app.jsx:7050-7053`); a tela é remontada por `key={activeTab}` (`app.jsx:7915`). Cartões entram com `riseIn2` .55 s, escalonado até 5 itens (`app.jsx:7054-7056`).
- Janelas de baixo: `.sheet` usa `sheetUp` .32 s, mas só na entrada (`app.jsx:5472`); no fim, o componente sai da tela e não há saída animada. São 14 usos de `sheet-backdrop`/`aj-fundo` no `app.jsx` e 2 em `telas/investimentos.jsx`. Não achei arrastar para fechar. Fundo escuro: `fadeIn .2s`.
- Menu do botão + (`.dk-sheet`): sobe 16 px em .2 s, sem saída (`app.jsx:6071`).
- Aviso com Desfazer: entra com `avisoIn` .42 s; some com `setA(null)` após 6 s (ou 4,2 s) sem animação de saída (`app.jsx:1321-1340`). Se chega um aviso novo, o `key` muda e ele "pisca" de novo.
- Gavetas (`.gv-closed`): fechada = `display: none` (`app.jsx:6210`). Só a setinha gira. Abre e fecha de um golpe, e o resto da tela pula.
- Carregamento de tela separada: `.tela-carregando` é um bloco vazio de 70vh (`app.jsx:4669`, `app.jsx:9`). Sem esqueleto, sem aviso. O splash (`index.html`) e o esqueleto de abertura (`#boot`, brilho .skP 1.4 s) estão bons.
- Arrastar aviso da Hoje (`AvisoArrasta`, `app.jsx:9987`): acompanha o dedo, tira com 200 ms. Depois de tirado, os avisos de baixo **pulam** para cima de uma vez (sem fechar a altura). Dividendos (`DvArrasta`) usam o mesmo padrão.
- Gráficos: barras `barGrow .7s`, linha `desenha 1.1s`, patrimônio `revela 1.1s` com clip-path, anel `cxCresce .9s`. Bons. `CountUp` 650 ms com `prefers-reduced-motion` tratado (`app.jsx:1346`).
- Reduzir movimento: dois blocos globais (`app.jsx:5537` e `7299`) zeram animações e transições. Fato: cobertura boa. Ressalva: `.01ms` ainda deixa o estado final aparecer, ok; mas `CountUp` e `linha-anim` têm tratamento próprio, também ok.
- Toque: `:active scale(.97)` em `.btn`, `.chip`, abas etc.; `-webkit-tap-highlight-color: transparent` em `.app button`. Linhas de lista (`.asset-item`, linhas de contas e plantões) só têm fundo no `:active`, sem transição suave.
- Vibração: 11 usos de `vibrar(` (já existe e dá para ligar/desligar).

Não verificado: fluidez medida em celular lento (não rodei Playwright com limitação de CPU nem gravei quadros por segundo). Os números abaixo são de projeto, não de medição. Recomendo medir com `prefers-reduced-motion` ligado e desligado e CPU 4x mais lenta antes de publicar.

Hipótese: no celular lento, o `riseIn2` em todo `.card` + `backdrop-filter` no topo e no dock pode causar queda de quadros na troca de aba. Só medição confirma.

## As 8 melhorias (ordem de impacto)

### 1. Janelas de baixo com saída animada (esforço: médio)
Hoje: abre com deslize, fecha de repente. É o defeito mais visível.
- Fechar: fundo escurece de volta e a folha desce 100% (`translateY`), **duração 240 ms**, curva `cubic-bezier(.4,0,1,1)` (acelera ao sair; sair é mais rápido que entrar).
- Abrir: trocar `sheetUp` (48 px + opacidade) por deslize de **100% → 0, 380 ms, curva `--ease`**. Fundo `fadeIn` 220 ms.
- Como: um pequeno componente/hook `useSaida(aberto)` que mantém a folha montada por 240 ms com a classe `.saindo`. Muda o CSS de `.sheet`, `.sheet-backdrop`, `.aj`, `.aj-fundo`, `.dk-sheet`, `.dk-scrim` e o ponto onde cada janela é fechada (16 lugares, dá para trocar por um envoltório único).
- No computador (centralizada): escala .97 → 1 + opacidade, 220 ms.
- Reduzir movimento: só opacidade, 100 ms.

### 2. Arrastar a folha para baixo para fechar (esforço: médio)
Hoje: não existe. No celular todo mundo tenta.
- Arrastar pela alça ou pelo topo: a folha acompanha o dedo 1:1; passou de 25% da altura ou velocidade > 0,5 px/ms, fecha (animação da melhoria 1); senão volta com mola `cubic-bezier(.34,1.3,.64,1)` 280 ms. Fundo clareia junto.
- Reaproveitar o padrão de `AvisoArrasta` (pointer capture, limiar de 8 px, `touch-action: pan-y` só na alça para não brigar com a rolagem do conteúdo).
- Usa só `transform`, sem recalcular layout.

### 3. Gavetas que deslizam em vez de aparecer (esforço: médio)
Hoje: `display: none` ao fechar. Conteúdo abaixo pula.
- Abrir/fechar com **altura animada 260 ms, curva `--ease`**, conteúdo com opacidade 0 → 1 em 180 ms (atrasada 60 ms). Setinha gira 200 ms (já existe).
- Técnica leve: `display: grid; grid-template-rows: 0fr → 1fr` com `overflow: hidden` no filho (sem JS de medir altura). Troca a regra de `.gv-closed` (`app.jsx:6210`).
- Cuidado: gaveta com gráfico dentro não deve refazer a animação do gráfico a cada abrir.
- Reduzir movimento: troca direta.

### 4. Aviso com Desfazer: saída suave, barrinha de tempo e troca sem piscar (esforço: baixo)
- Sair: **200 ms**, desce 12 px + opacidade 0 (curva de saída). Hoje some seco.
- Entrar: reduzir para **320 ms** com leve mola (`cubic-bezier(.34,1.4,.64,1)`), sem `scale(.96)` (parece pulo).
- Barra fina de 2 px na base que esvazia em 6 s (`transform: scaleX`, linear). Mostra que o Desfazer tem prazo, sem texto.
- Aviso novo no lugar de um aberto: trocar o texto com fade de 120 ms, sem remontar (hoje o `key` remonta e a animação de entrada roda de novo).
- Botão Desfazer: área de toque mínima 44 px de altura (hoje padding 7 px).
- Mexe: `Aviso()` (`app.jsx:1321`) e o CSS `.aviso` (`app.jsx:7248`).

### 5. Esqueleto no lugar do vazio ao abrir telas separadas (esforço: baixo)
Hoje: `.tela-carregando` é um espaço em branco de 70vh enquanto a tela baixa (acontece no 1º uso e em rede ruim). Parece travado.
- Mostrar 3 blocos cinza com o mesmo brilho de `#boot .sk` (1.4 s), mas só **depois de 150 ms** de espera (evita piscar quando a tela chega rápido). Entrada do esqueleto com fade de 150 ms; troca para a tela real com fade de 200 ms.
- Mesma cor e raio dos cartões (`--surface-3`) para o esqueleto ser a "sombra" da tela.
- Reduzir movimento: blocos parados, sem brilho.
- Mexe: `telaDepois` (`app.jsx:9`) e um CSS novo.

### 6. Tirar um aviso da Hoje ou um dividendo: fechar o buraco com suavidade (esforço: baixo)
Hoje: depois de arrastar, o item some e os de baixo saltam.
- Ao passar do limite: item sai 180 ms (já faz), depois **altura vai a 0 em 220 ms** com `--ease` (margem e padding junto), então remove do estado.
- Dar resistência ao arrastar além do limite (fator 0,6) e vibração curta (`vibrar(8)`) quando cruza o limite.
- Mexe: `AvisoArrasta` (`app.jsx:9987`) e `DvArrasta` em `telas/investimentos.jsx`.

### 7. Resposta ao toque uniforme, em listas também (esforço: baixo)
Hoje: botões afundam (`scale .97`), mas linhas de lista, cartões clicáveis (`cx-box`, `asset-item`, bilhetes da Hoje) mudam de cor de uma vez ou nada.
- Regra única para tudo que é clicável: ao pressionar, **escala .98 e fundo 4% mais escuro em 80 ms**; ao soltar, volta em **220 ms** com `--ease` (a volta lenta é o que dá a sensação de elástico).
- Cartões grandes: só fundo (escalar um cartão inteiro parece estranho).
- Adicionar `touch-action: manipulation` nos botões (tira o atraso de toque duplo) e `hover` só em aparelhos com mouse (`@media (hover: hover)`), para o fundo não "grudar" no celular.
- Botão verde + e abas de baixo: mola leve na volta (`cubic-bezier(.34,1.5,.64,1)` 260 ms).
- Reduzir movimento: manter só a troca de cor.

### 8. Troca de tela e de aba mais leve e com direção certa (esforço: médio)
Hoje: toda troca remonta a tela e anima cada cartão (.55 s, escalonado), mesmo quando a pessoa só trocou de aba dentro de Investimentos ou mudou o mês.
- Entre telas da barra: manter o deslize de 14 px, mas **reduzir a duração para 300 ms** e animar só os 4 primeiros blocos (acima da dobra); o resto aparece já pronto. Menos trabalho para o celular lento e menos "show" repetido.
- Mudar o mês na mesma tela: **não** repetir a entrada dos cartões; só trocar os números (`CountUp` já existe) com fade de 150 ms.
- Abas internas (Investimentos, Plantões, Impostos): conteúdo troca com fade + 8 px lateral, 220 ms, no sentido da aba (esquerda/direita); o indicador deslizante (`ns-ind`, .34 s) já é bom, igualar para 300 ms.
- Voltar (gesto): entrada vinda da esquerda já existe (`pg-back`); manter.
- Medir antes: tempo de quadro na troca Hoje → Plantões com CPU 4x mais lenta. Se passar de 16 ms por quadro, cortar o escalonado.
- Mexe: CSS `.app .pg ...` (`app.jsx:7050-7056`) e `key` do painel (`app.jsx:7915`) para a mudança de mês.

## Resumo de esforço
| # | Melhoria | Esforço | Efeito no "premium" |
|---|----------|---------|---------------------|
| 1 | Saída das janelas de baixo | médio | muito alto |
| 2 | Arrastar para fechar | médio | alto |
| 3 | Gavetas deslizando | médio | alto |
| 4 | Aviso com saída e barra de tempo | baixo | alto |
| 5 | Esqueleto das telas separadas | baixo | médio |
| 6 | Fechar o buraco ao tirar item | baixo | médio |
| 7 | Toque uniforme em listas | baixo | médio-alto |
| 8 | Troca de tela mais leve | médio | médio |

Sugestão de ordem: 4, 7, 5, 6 (rápidas, uma tarde), depois 1 + 2 juntas, depois 3, depois 8.

## Regras para todas
- Toda animação nova entra no bloco de "reduzir movimento": troca por fade de até 100 ms ou nada.
- Só `transform` e `opacity` (nada de animar `height` direto, `top`, `left`); `will-change` só durante a animação.
- Sair mais rápido que entrar (saída ~65% do tempo da entrada).
- Nada de animação em loop (exceto o brilho do esqueleto, que para com reduzir movimento).
- Valores novos em R$ continuam usando `fmtBRL` e afins (modo discreto).

## Referências
Não consultei links novos nesta rodada; a comparação com Apple, Material, Nubank, Revolut, Stripe e Linear foi de conhecimento geral (não verificada com fonte datada). Os princípios usados: saída mais rápida que entrada e folha arrastável (Apple HIG e Material "bottom sheets"), esqueleto só após atraso curto (padrão comum em Stripe/Linear). Para fechar o relatório com link e data, falta uma rodada de consulta.

## Protótipo
Não entregue ainda. Próximo passo: um protótipo em HTML separado (fora do `app.jsx`) com as melhorias 1, 3 e 4 para o João ver em imagens/vídeo curto antes de qualquer mudança no app.
