# Movimento nos detalhes · 13/12/2026 (madrugada), segunda rodada

Só diagnóstico e proposta. Não alterei o app, não rodei build nem testes, não mexi em `/home/user/Medplan-pc` (só leitura). Atualiza `movimento-2026-12-12.md`.

## Para o João, em poucas linhas
- Quase tudo que propus de manhã já está no app: botões que afundam, anéis que desenham, saldo que conta, "Paguei" que enche o círculo, mês com direção, abertura curta, rodinha que respeita "reduzir movimento".
- Achei **um defeito de curva**: os anéis da Hoje e o risquinho do check desenham "devagar no começo e rápido no fim" (parece arrastado). Conserto de uma linha.
- Faltam três coisas de peso: a **linha de "Paguei" em Contas ainda não recolhe** (a lista pula), as caixas de Contas **não contam** os números, e as **abas internas** ainda entram do jeito antigo.
- No site do computador (a outra pasta), há quatro lugares onde um movimento bem discreto ajuda: abrir/fechar a busca, ordenar a tabela, linha que sai ao marcar "Recebi" e foco do teclado. Na tabela densa, nada se mexe.
- Nada disso foi aplicado. Se você quiser ver antes, preparo um vídeo curto com as 5 primeiras propostas.

## 1. O que da manhã foi feito (fato: `app.jsx` de hoje)
| Item da manhã | Situação | Evidência |
|---|---|---|
| Três tempos e três curvas (tokens) | **Em parte**: criados, mas só uns poucos usam | `app.jsx:8400` (`--d1 120ms`, `--d2 240ms`, `--d3 420ms`, `--sai`, `--mola`). Ainda há 167 linhas com `transition`/`animation`, e `--vai` não existe |
| M1 toque que responde | **Feito** (80 ms afunda, volta 420 ms com mola; só com movimento ligado) | `8454-8458`; inclui `.hj-bt`, `.hj-lin`, `.cx-box`, `.subtab`, `.olho-btn`, `.tb-gear`, `.tb-ajuda`. Falta `.rank-row` e `.hj-saldo-bt` |
| `:hover` grudado no celular | **Em parte**: 68 regras `:hover` continuam; só engrenagem e Ajuda foram tratadas | `8559` (`@media (hover:none)`) |
| M2 "Paguei" enche o círculo | **Em parte**: círculo estala (`chkPop`) e risca o check; a linha sai de lado (`linhaSai`); **a lista não recolhe** | `1344-1349`, `8492-8493`, uso em `12134` (`comSaida`) |
| M3 números contam | **Em parte**: saldo e anéis da Hoje contam (420 ms); **caixas de Contas não** | `10967`, `10982`; nenhuma `cx-box` usa `CountUp` |
| M4 anéis desenham ao abrir | **Feito** (700 ms), mas com a curva errada (ver 2.1) | `8491`, `8499`, `10974` |
| M5 abertura curta | **Feito** (750 ms para quem já usa) | `index.html:60`, `app.jsx:12613-12618` |
| M6 mês com direção | **Feito** (12 px, 240 ms) | `3731`, `8496`, `8501` |
| M7 abas internas com direção | **Não feito**: ainda `riseIn2` vertical, 550 ms | `7508-7509`, `7604`, `7671` |
| M8 "Caiu na conta?" sai e entra | **Feito** (180 ms sai, 240 ms entra) | `8494-8495`, `11018` |
| C1 reduzir movimento | **Feito**: rodinha em 2,4 s, barrinha do splash parada, aviso sem barra | `8506`, `index.html:74`, `8393` |
| C2 janela que fecha sem ficar translúcida | **Feito** (só o fundo some) | `8504-8505` |
| C3 aviso sem `scale .96` | **Feito**, 420 ms com mola | `8497` |
| C4 esqueleto com a forma da tela | **Não feito** | `8393` ainda só tem rodinha e blocos |
| C5 puxar para atualizar, C6 vibração iPhone | Não feitos (eram opcionais; C5 continua sem medida) | — |

## 2. Conferência de cada movimento de hoje

### 2.1 Defeito encontrado (fato no CSS; efeito visual é hipótese, não filmei)
Na manhã propus `--sai` = curva que desacelera (`.22,1,.36,1`) e `--vai` = curva de saída. No app, `--sai` ficou como `cubic-bezier(.4,0,1,1)`, que é **curva de saída** (começa devagar, termina rápido). Ela serve para o que sai (`linhaSai`, `cartaoSai`), mas está também em:
- `.hj-arco` (anéis da Hoje desenhando, `8491`, 700 ms): o anel quase não anda nos primeiros 300 ms e corre no fim.
- `chkRisca` (o check sendo riscado, `8492`, 240 ms): idem.
**Conserto:** para entrar e desenhar, usar `var(--ease)` (já existe, `.22,1,.36,1`). Mexer em 2 linhas. Trabalho: 5 minutos.

### 2.2 Tabela de conferência
| Movimento | Duração e curva | Propriedade | Reduzir movimento | Observação |
|---|---|---|---|---|
| Toque que afunda | 80 ms desce, 420 ms volta com mola | transform (barato) | sim (`no-preference`) | bom. Mola só no soltar, tudo certo |
| Anéis da Hoje | 700 ms, **curva errada** | stroke-dashoffset (barato em 3 círculos) | sim | corrigir curva. Os 3 anéis nascem juntos; antes eu sugeri 80 ms de atraso entre eles (não feito) |
| Números que contam | 420 ms (saldo, anéis), 650 ms (padrão do `CountUp`) | texto, 1 re-render por quadro | sim (`1466`: pula ao final) | `CountUp` sempre começa de 0 na primeira vez (`useState(0)`): em celular lento pode piscar "0" por 1 quadro. Hipótese |
| "Paguei" enche o círculo | 420 ms estala, check 240 ms | transform, clip-path | sim (`comSaida` não anima) | falta recolher a linha (altura) e os números das caixas |
| Linha que sai | 200 ms, atraso 220 ms | opacity+transform | sim | depois some de uma vez e a página pula (58 px, medido de manhã) |
| Troca de mês | 240 ms, 12 px | opacity+transform no `.panel` | sim | o painel todo troca de opacidade e posição: em celular lento é o movimento mais pesado (muito conteúdo). Hipótese, não medi hoje |
| Janela entra / sai | 320 ms / 240 ms | transform, opacity | sim (cópia some) | a cópia (`cloneNode`) do fundo ao fechar leva `backdrop-filter`: o desfoque some no 1º quadro (`fundoSai`), o que é bom para celular fraco |
| Alça da janela | mola 280 ms | transform | sim | ok |
| Gavetas | 260 ms abre, 180 ms fecha | opacity + transform de 6 px no conteúdo; **a altura pula** | sim | `8390`. Não é suave, mas é barato. Ver S6 |
| Aviso com barra de tempo | 420 ms entra, 6 s barra | transform | sim | ok |
| Arrastar conta / dividendo / aviso | segue o dedo | transform inline, `transition` só ao soltar | n/a (gesto) | `10840`, `6026`: tudo transform. Sem vibração ao passar do meio (ver S7) |
| Rodinhas | 800 ms em volta; 2,4 s se reduzir | transform | sim | ok. Sem `will-change` solto no app (conferido) |
| Barras de progresso (12 regras) | 250 a 600 ms | **width** (layout) | sim | `5235`, `5269`, `5710`, `6878`, `7962`. São finas e poucas; custo desprezível, não vale mexer |
| `.pg-zona` (faixa verde) | 300 ms | **height** e margem | sim (`8638`) | muda só na troca Hoje x outras telas; margem compensa, o resto não se mexe. Baixo risco |
| `.ns-ind` (pílula das abas) | 340 ms | transform + **width** | sim | ok |
| Splash | curta 750 ms / cheia 1,8 s | transform, opacity | sim | ok |

### 2.3 Celular lento e pisca-pisca
- Fato: nada novo é animado com sombra ou desfoque. As únicas sombras que mudam são `box-shadow` em `.kpi-box`, `.asset-card`, `.cal-cell` e botões (`5861-5864`, `7682`) com transição de .15 a .2 s. São pequenas e só ao tocar. Se algum dia travar em aparelho fraco, é o primeiro lugar a cortar (deixar só transform).
- `backdrop-filter` em 14 lugares: continua sem medida em aparelho real (pendente da manhã).
- Pisca-pisca do Fold: a causa (`useJanelasVivas` copiando `#saidas`) já foi tratada (CLAUDE.md, 09/12). Não vi regressão no código. Teste: `larguras.cjs` e `letra-grande.cjs` não foram rodados por mim.
- Elástico do iPhone: `overscroll-behavior-y: none` já aplicado. **Não verificado** (sem iPhone neste ambiente).

### 2.4 Em falta e em excesso
**Em falta:** recolher a linha paga; números das caixas de Contas; abas internas; esqueleto com a forma da tela; retorno do toque em `.rank-row` e `.hj-saldo-bt`; vibração ao passar do meio ao arrastar para apagar.
**Em excesso:** `riseIn2` de 550 ms nos cartões a cada troca de aba (a cascata 0/40/80/120/160 ms soma 700 ms até o último cartão ficar pronto) e `riseIn2` em `7604`/`7671` nos cartões grandes da Hoje. Em tela nova isso parece vida; em quem troca de aba 30 vezes por dia, parece espera. Sugestão S4.

## 3. Site do computador (`/home/user/Medplan-pc`, só leitura)
Fato: o CSS novo já respeita reduzir movimento na busca (`app.jsx:8834` da pasta) e no resto quase não tem movimento. Tabelas só têm `:hover` de fundo, sem transição.

**Onde um movimento discreto ajuda**
1. **Abrir a busca** (`BuscaGeral`, `telas/computador.jsx:185`): hoje entra em 140 ms (fundo) e 180 ms (caixa sobe 8 px com escala .985). Está bom. **Falta a saída**: fecha seco. Pôr 120 ms de opacidade na saída (a caixa some, sem deslizar). Curva `--vai`. Trabalho: pequeno.
2. **Item da lista da busca** (`.bg-it.on`): o fundo cinza troca de linha de uma vez, e o ícone da seta (`>`) estala. 80 ms de cor de fundo basta. Pequeno.
3. **Ordenar a tabela** (`rc-tb` `314`, seta `Seta`): a seta troca de sentido seca. Uma virada de 120 ms (`transform: rotate(180deg)`) na seta, e **nada** nas linhas (reordenar linhas com animação em tabela de 40 linhas é lento e cansativo). Pequeno.
4. **Linha que sai ao marcar "Recebi"** (`pl-rb`, `335`): hoje a linha muda de seção sem aviso. Usar o mesmo `comSaida` do celular: o texto "Recebi" vira "recebido" com um risquinho de 240 ms e a linha **só some depois**, com 200 ms de opacidade, **sem recolher altura** (no computador o salto de 40 px é pequeno e o olho acompanha pelo aviso Desfazer). Médio.
5. **Passar o mouse na linha** (`.rc-tb tbody tr:hover`, `.an-tb ... :hover`, `8795`, `8855`): trocar a cor de fundo em 80 ms (hoje corta seco). É o único movimento permitido na tabela densa, e só cor.
6. **Foco do teclado**: `grep` não achou `:focus-visible` para `.rc-tb`, `.an-tb`, `.bg-it` na pasta do computador (só na busca, por `.on`). Para quem usa Tab, faltam um contorno de 2 px verde em botões da tabela (`.an-tb td button`, `.rc-tb th button`, `.pl-rb`). Não é animação, mas é o que mais falta ali. Pequeno.
7. **Barra lateral e topo**: nada a mudar. O botão `tb-busca` (`8741`): `:hover` sem transição; 120 ms na cor da borda.

**Onde não deve ter nenhum movimento**
- Números das tabelas de visão do ano (`an-tb`, 34 px de linha, 12 meses × muitas linhas). Contagem de números ali cansa e atrapalha comparar.
- Linhas da tabela ao ordenar, filtrar ou trocar o mês: trocar direto.
- Cabeçalho fixo, coluna fixa do nome (`.an-n` sticky): não animar.
- Qualquer `scale` em tabela (arrasta a borda de células vizinhas).

## 4. Sugestões novas, em ordem de ganho
| # | Sugestão | Onde | Duração e curva | Trabalho |
|---|---|---|---|---|
| S1 | **Corrigir a curva dos anéis e do check** | `app.jsx:8491` e `8492`: `var(--sai)` por `var(--ease)` | 700 ms e 240 ms, `.22,1,.36,1` | 5 min |
| S2 | **Linha paga recolhe e a lista sobe junto** (completa o M2) | `.xl-row.xl-indo` (`8493`): depois de sair de lado, `grid-template-rows 1fr→0fr` no contêiner da linha; `comSaida` espera 380 ms | 200 ms lado + 240 ms recolher, `--ease` | 2 a 3 h. Testar 344 px e letra grande |
| S3 | **Caixas de Contas contam** (Recebi, Paguei, Tenho agora) | `OrganizacaoTab`, valores das `.cx-box` com `CountUp`, 420 ms; só quando muda com a tela aberta | 420 ms | 1 h. Em "Ocultar valores" não contar (o `CountUp` já usa `fmtBRL`) |
| S4 | **Abas internas com direção, no lugar da subida de 550 ms** (é o M7 da manhã, não feito) | contêiner das abas de Investimentos, Plantões e Impostos; sair do `riseIn2` | 240 ms, 8 px de lado, `--ease` | 2 h |
| S5 | **Retorno em tudo que falta** | juntar `.rank-row`, `.hj-saldo-bt` na lista de `8455-8457`; mover os `:hover` para `@media (hover:hover)` | 80 ms / 420 ms | 1 h (mover `:hover` é a parte longa: 68 regras) |
| S6 | **Gaveta com altura suave** | `DvGaveta` e `Gaveta`: `grid-template-rows 0fr→1fr` no lugar do salto; só no celular com CPU boa não custa; em celular lento fica como hoje | 260 ms abre, 180 ms fecha | 2 h. É propriedade de layout (única do app que eu aceitaria, num elemento só) |
| S7 | **Vibração curta ao passar do meio no arrastar para apagar** | `ContaArrasta`, `DvArrasta`, `AvisoArrasta`: 6 ms uma vez ao passar a linha | 6 ms | 30 min. No iPhone não vibra (Safari não tem) |
| S8 | **Esqueleto com a forma da tela** (C4 da manhã) | `telaDepois` (`app.jsx:9`), `.tela-carregando` | espera 150 ms, depois brilho de 1,4 s sem mover o layout | 2 h |
| S9 | **Anéis nascem em sequência**: fora, meio, dentro, atrasos 0/80/160 ms | `.hj-arco:nth-child` | 700 ms + atraso | 15 min |
| S10 | **Cartões do saldo não sobem a cada troca de aba**: só na primeira vez da sessão | `riseIn2`, via classe no `.page` | 550 ms só 1ª vez | 1 h |
| S11 | **Computador**: itens 1, 2, 3, 5 e 6 da seção 3 | pasta `Medplan-pc`, blocos `.bg-*`, `.rc-*`, `.an-*` | 80 a 120 ms, `--ease`/`--vai` | 2 h no conjunto; "Recebi" com saída (item 4) mais 1 h |

Respeito às recusas do João: sem linha de batimento, sem texto no rodapé, sem número em cima das barras, sem confete nem som, sem reorganizar telas.

## 5. Testes
- **Rodei:** `grep` e leitura de `app.jsx`, `telas/computador.jsx`, `index.html` das duas pastas.
- **Não rodei** (a pedido: sem build nem teste, bateria em andamento no outro lado): `larguras.cjs`, `offline.cjs`, `toque-graficos.cjs`, etc. Nenhuma medição de tempo novo foi feita; os tempos de hoje vêm das regras no CSS, não de aparelho.
- **Não verificado:** se a curva errada dos anéis é visível a olho (a leitura do CSS é clara, mas não gravei). Celular real, iPhone, custo do desfoque.

## 6. Riscos
- S2 e S6 mudam altura: testar `letra-grande.cjs` e Fold antes de mostrar.
- S4 e S10 mexem na percepção geral: aplicar por tela, mostrar vídeo antes.

## 7. Pendências e aprovação
- Preciso do ok do João sobre quais sugestões entram (sugiro S1, S2, S3, S4, S5, S9 como pacote 1).
- Posso gravar um vídeo curto do pacote 1 num rascunho fora do app (não altera `app.jsx`) quando o João pedir.
- Medir em celular fraco e no iPhone continua pendente.
