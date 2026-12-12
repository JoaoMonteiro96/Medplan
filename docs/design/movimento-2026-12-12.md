# Movimento e sensação de qualidade · 2026-12-12

Atualiza `docs/design/movimento-2026-12-08.md` (as melhorias 1, 3, 4 e 6 daquele relatório já foram feitas em 09/12: janelas saem deslizando, arrastar a alça, gavetas animadas, aviso com barra de tempo). Só diagnóstico e especificação: o app **não** foi alterado, sem `npm run build`, sem commit.

## 1. Tarefa
Diagnóstico de movimento e sensação de produto premium, celular 412 px, CPU 4x mais lenta, antes de vender a assinatura a médicos.

## 2. Agente
designer-movimento.

## 3. Objetivo
Dizer o que hoje parece "app comum", o que atrapalha em celular lento e o que fazer, com número (ms, curva, propriedade) e linha do código.

## Resumo para o João
O Sallos já tem boas animações para abrir telas e janelas. O que ainda falta é o **retorno nos momentos de dinheiro**. Quando você marca "Paguei", os números trocam de uma vez, a conta some e as de baixo pulam. Na Hoje, o saldo e os anéis aparecem prontos, sem desenhar. Os botões da Hoje, quase todos, não mostram que foram tocados. Também achei dois defeitos de "reduzir movimento" e que a abertura prende você por 1,8 s mesmo com o app pronto em 0,2 s. O pacote abaixo resolve isso com três tempos e duas curvas no app todo. Para ver, abra `docs/design/movimento-2026-12-12-prototipo.html` no navegador (é só uma demonstração, dados inventados; tem botão para simular "reduzir movimento").

## 4. Evidências

### Como medi (e o que isso não prova)
- Playwright, `ferramentas/comum.cjs`, 412 × 915, dados de `teste.json`, rede externa bloqueada, `Emulation.setCPUThrottlingRate` 4x (e 1x para comparar). Quadros e instantes lidos com `requestAnimationFrame` e leitura do estilo calculado de cada elemento. Roteiros ficaram fora do repositório (pasta de trabalho da sessão).
- Fotos em tiras (um quadro a cada 70 ms): `ferramentas/saida/movimento-1212/*.png` (pasta ignorada pelo Git). **Atenção:** o vídeo gravado com CPU 4x atrasa; use as tiras só para ver a forma. Os tempos vêm das medições, não das tiras.
- **Não verificado:** celular de verdade (GPU, bateria, Safari do iPhone). O headless não usa GPU: um teste com e sem `backdrop-filter` deu o mesmo (16,7 ms, 0 quadros lentos), então o custo do desfoque no aparelho real continua **desconhecido**. Também não testei dados da nuvem chegando (rede bloqueada), então "pulo ao chegar dado" fica não verificado.

### 4.1 Inventário (fato: `app.jsx` e `telas/*.jsx`, 148 declarações de `transition`/`animation`)
Hoje há **35 durações diferentes** (as mais usadas: .2 s ×39, .15 s ×26, .18 s ×21, .25 s ×13, .3 s ×10, .12 s ×8) e **12 curvas diferentes** (`ease` ×38, `var(--ease)` ×42, `cubic-bezier(.2,.8,.2,1)` ×14, e mais 9 usadas 1 a 3 vezes: `.4,0,1,1`, `.3,.9,.3,1`, `.5,.15,.5,.85`, `.3,1.4,.5,1`, `.2,.9,.3,1`, `ease-in-out`, `ease-out`, `linear`, e a mola `.34,1.3,.64,1` em JS, `app.jsx:1418`). A curva certa já existe: `--ease: cubic-bezier(.22,1,.36,1)` (`app.jsx:7267`), mas há dois blocos de CSS convivendo (o antigo, `app.jsx:5653-5740`, com `ease` e `.2,.8,.2,1`; o "v114", `app.jsx:7304+`, com `var(--ease)`).

| Momento | Onde | Duração | Curva | Propriedade | Reduzir movimento |
|---|---|---|---|---|---|
| Troca de tela (barra de baixo) | `.pg-fwd/.pg-back` `app.jsx:7313-7316`; `key={activeTab}` `:8240` | 420 ms | `--ease` | transform+opacity (14 px) | sim, bloco global `:5745` e `:7592` |
| Cartões entram | `.pg .card…` `riseIn2` `:7317-7319` | 550 ms, escalonado 0/40/80/120/160 ms | `--ease` | transform+opacity (10 px) | sim |
| Indicador das abas internas | `ns-ind` `:5656` | 340 ms | `.3,.9,.3,1` | transform+width | sim |
| Janela de baixo entra | `sheetUp` `:5665,5680` | 320 ms | `.2,.9,.3,1` | transform 48 px+opacity | sim |
| Janela sai (cópia `.saindo`) | `app.jsx:8192-8194`, JS `:1372-1420` | 240 ms (celular), 200 ms (PC) | `.4,0,1,1` / `ease` | transform+opacity | sim (`.saindo{display:none}` `:8202`) |
| Soltar a alça sem fechar | JS `:1418` | 280 ms | mola `.34,1.3,.64,1` | transform | sim (global) |
| Menu do + | `dkUp` `:6279` | 200 ms | `ease` | transform 16 px+opacity | sim `:6290` |
| Aviso entra / sai | `avisoIn` `:7535,7570` / `avisoSai` `:8196` | 420 ms (com scale .96) / 200 ms | `--ease` / `.4,0,1,1` | transform+opacity | JS `:1349` e global |
| Barra de tempo do aviso | `avisoTempo` `:8198` | 6 s | linear | transform scaleX | `none` `:8202` |
| Check do aviso | `okPop` `:7567,7571` | 500 ms | `--ease` | transform scale 0→1,25→1 | global |
| Gaveta abre / fecha | `gvAbre`/`gvFecha` `:8199` | 260 ms / 180 ms | `.2,.8,.2,1` / `.4,0,1,1` | opacity+transform 6 px (conteúdo; a altura pula) | `:8202` |
| Caixa de Contas abre | `cxAbre` `:6691` | 200 ms | `ease` | transform 4 px+opacity | sim `:6690` |
| Anel da caixa (Contas) | `cxCresce` `:6689` | 900 ms | `.22,1,.36,1` | stroke-dasharray | `none` `:6690` |
| Anéis da Hoje | `.hj-arco` `:7646` | 900 ms, **só quando o valor muda** | `.2,.8,.2,1` | stroke-dashoffset | `none` `:7647` |
| Pergunta "Caiu na conta?" | `hjEntra` `:7671-7672` | 280 ms | `ease` | transform+scale+opacity | `none` `:7673` |
| Barras dos gráficos | `barGrow` `:5390,7332` | 600/700 ms | `.2,.8,.2,1` / `--ease` | transform scaleY | global |
| Linha / área do gráfico | `desenha` `:7330`, `revela` `:7343` | 1,1 s | `--ease` | stroke-dashoffset / clip-path | `linha-anim` `:7594` |
| Calendário muda o mês | `calVai/calVolta` `:6840` | 300 ms | `.2,.8,.2,1` | transform 28 px+opacity | sim `:6843` |
| Número que conta | `CountUp` JS `:1422` | 650 ms | cúbica de saída | texto | sim (`:1424`, `:1429`) |
| Barras de progresso | `.progress-fill`, `.lim-bar`, `.cx-dbar`, `.fs-bar`… (12 regras) | 250-600 ms | `ease`/`--ease` | **width** | sim (global) |
| Toque em botão/chip | `.btn:active` `:7321-7322` | 120-150 ms | `ease` | transform scale .97 | sim (global) |
| Rodinha | `.giro` `anl-gira` `:7358` | 800 ms, infinita | linear | transform | **não trata** (ver 4.3) |
| Abertura (splash) | `index.html:43-53` + `app.jsx:12053-12063` | mínimo **1,8 s** + saída 500 ms | `.22,1,.36,1`, `.65,0,.35,1` | transform/opacity/clip-path | `#splash *{.01s}` `index.html:64` |

Lacunas (fato, medidas abaixo): saldo e anéis da Hoje, trocar de mês, pagar uma conta, conteúdo das abas internas (só 1 a 3 cartões entram, com `riseIn2` vertical de 550 ms) e a saída do cartão "Caiu na conta?".

### 4.2 Medidas (CPU 4x, salvo onde diz)
| Medida | Resultado |
|---|---|
| App desenhado atrás da abertura | 202 ms (1x) e **639 ms** (4x); a abertura só sai aos **1802 ms** nos dois casos |
| Troca de aba (Hoje→Plantões→Contas→Hoje) | quadros de 16,7 ms, mas **1 quadro bloqueado de 50 a 117 ms** no início de cada troca (1x: nenhum) |
| Toque até a 1ª mudança na tela | "Sim" na Hoje 146-167 ms; "Paguei" em Contas 118 ms; mês 93-107 ms (1x: 48-73 ms) |
| "Sim" na Hoje | saldo e "Recebido" mudam **num quadro só** (sem contagem); o anel anda 61→52 de 111 ao longo de 0,9 s (pouco visível); a pergunta antiga some seca e a nova entra em 280 ms |
| Pagar uma conta em Contas | caixas "Paguei" e "Tenho agora" e a conta somem/mudam **no mesmo quadro**; a página encolhe 58 px de uma vez; nenhum anel anima (`cx-arco` 0 mudanças) |
| Trocar o mês | a página muda 310-319 px de altura num quadro; textos e anéis mudam num quadro |
| Voltar para a Hoje | anel (valor 61) e saldo **sem animação nenhuma** (1 valor distinto em 1,2 s) |
| Mudança de layout (CLS) ao abrir Hoje, Investimentos, Metas, Impostos, Importar | **0,000** em todas (fontes já vêm pré-carregadas: `index.html:26-27`) |
| Quadros perdidos ao abrir/fechar janela | 1 a 3 quadros de 33-50 ms (Ajuda, Novo lançamento); a cópia da janela ao fechar (`cloneNode`) não gerou quadro maior |
| Animações ao mesmo tempo | 10 (Plantões), 26 (Contas: 12 barras + 3 anéis), 15 (Hoje): moderado, não é gargalo |
| Rolagem com CPU 4x | 267 quadros, 0 lentos, com e sem desfoque (sem GPU, não prova nada sobre o aparelho) |

### 4.3 Reduzir movimento (medido com `reducedMotion: 'reduce'`)
- Cobertura boa na maioria: Hoje, Plantões, Novo lançamento e Paguei não deixaram animação com mais de 50 ms.
- **Falha 1 (fato):** `.giro` (a rodinha, usada em telas que carregam, busca, Importar, botão de entrar) continua com `anl-gira` em **0,01 ms, infinita** (a regra global força `.01ms` mas não tira o `infinite`). Na prática vira um borrão ou anel parado e fica gastando CPU em loop. A rodinha da Análise (`.anl-roda-c`) foi tratada (`:7371`), esta não.
- **Falha 2 (fato):** na abertura, a barrinha do splash (`spLoad`) fica em loop de 10 ms (`index.html:51,64`).
- Detalhe: `.aviso-tempo` some (certo), `CountUp` pula para o valor final (certo), `Aviso` fecha sem animar (certo).

### 4.4 Toque (estado de pressionado)
Medi quantos elementos clicáveis visíveis casam com alguma regra `:active` do CSS: **Hoje 2 de 24**, Plantões 31 de 108 (quase tudo o número do dia), Contas 8 de 30, Investimentos **1 de 25**. Sem retorno ao tocar, por exemplo: "Sim" e "Ainda não" (`.hj-bt`, `app.jsx:7683-7687`), linhas do próximo plantão (`.hj-lin`), caixa "Saldo em caixa" (`.hj-saldo-bt`), olho, mês, Ajuda e engrenagem, abas internas de Investimentos (`.subtab`), linhas de ranking (`.rank-row`), o botão "Nova despesa". Têm: `.btn`, `.chip`, `.dk-btn`, `.fab2`, `.cx-box` (scale .97).
- `:hover` aparece 68 vezes e só 2 blocos `@media (hover: hover)`: no toque, o fundo de hover pode "grudar" no último item tocado. Visto na tira `03-contas-paguei`: depois de pagar, a conta que subiu para o lugar do dedo ficou com o círculo verde (isso foi o ponteiro do teste; **no celular real é hipótese**).
- Vibração (fato, medida com `navigator.vibrate` trocado por registro): pagar/receber `[8,40,12]`, desfazer 6 ms, lançar plantão 10 ms, apagar plantões `[8,40,12]`, arrastar gráfico 4 ms, fechar janela arrastando 6 ms. Trocar de aba, abrir o +, abrir caixa, trocar mês: nada. Está na medida certa (não é demais). **iPhone:** o Safari não tem `navigator.vibrate`, então no iPhone nada vibra (ver 4.6).

### 4.5 Esqueleto e abertura
- Splash e `#boot` (esqueleto): bons e sem pulo (CLS 0). Mas o splash sai sempre em 1,8 s (`app.jsx:12056`), e a animação de entrada dos cartões roda **escondida atrás dele**: quem abre vê a Hoje já parada.
- Telas separadas (primeira vez): `.tela-carregando` mostra rodinha e 2 blocos cinza (`app.jsx:8200`); na tira `06-mais-investimentos` a tela fica vazia ~300 ms (4x) e depois vem de uma vez, com a forma diferente do esqueleto.

### 4.6 Referências (observado x opinião)
Observado (o que a fonte diz):
- NN/g, tempo de animação: a maioria das animações de interface fica entre 100 e 500 ms; feedback simples (marcar, ligar) por volta de 100 ms; janela 200-300 ms; entrar um pouco mais longo que sair (ex.: 300 ms entra, 200-250 ms sai). https://nngroup.com/articles/animation-duration (consulta em 12/12/2026, via busca; não abri a página inteira)
- Apple HIG, Movimento: feedback breve e preciso parece leve; animação exagerada distrai; com "Reduzir movimento" eliminar ou trocar por dissolver/destaque; não fazer a pessoa esperar a animação acabar. https://developer.apple.com/design/human-interface-guidelines/motion.md (resumo da busca, 12/12/2026; citação de cópia, conferir no original antes de citar em público)
- Material: curva padrão `cubic-bezier(.2,0,0,1)`, desacelerando `(.05,.7,.1,1)`, acelerando `(.3,0,.8,.15)` (fontes secundárias: https://camoa.github.io/dev-guides/css/css-craft/motion-design-tokens e https://docs.rs/crate/bevy_material_ui/latest/source/src/motion.rs, 12/12/2026). **Não consegui abrir m3.material.io** (o endereço não está liberado na rede da sessão), então os tempos dos "tokens" do Material não foram conferidos; precisa liberar o domínio se quiserem a fonte oficial.
- web.dev: animar só `transform` e `opacity` (rodam no compositor, mesmo com a thread principal ocupada); animar propriedade de layout obriga a refazer pintura e composição. https://web.dev/articles/animations-guide e https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count (12/12/2026)
- Safari não tem `navigator.vibrate`; o truque conhecido é um `<input type="checkbox" switch>` escondido (iOS 17.4/18+), mas uma biblioteca diz que parou de funcionar no iOS 26.5 (fonte única, não conferi). https://github.com/ionic-team/ionic-framework/issues/29942 e https://app.unpkg.com/ios-haptics@0.0.8/files/README.md (12/12/2026)
- Stripe e Linear: não achei texto oficial sobre microinterações. A página da Stripe dá só "mostre o indicador de carregamento assim que a busca começar" (https://docs.stripe.com/stripe-apps/patterns/loading). Sobre a Linear só há análises de terceiros ("sensação de instantâneo = resposta abaixo de 100 ms, atualização otimista"; https://performance.dev/how-linear-feels-instant), **não verificadas**.
- Nubank e Revolut: sem fonte oficial sobre animação. Só comentário de terceiros elogiando "microinterações precisas" no Revolut (https://goodface.agency/insight/top-10-fintech-product-interface-designs/). Não vou afirmar nada específico sobre o que eles fazem.

Opinião (minha, a partir do acima): (a) o retorno ao toque tem de ser imediato (<100 ms) e independente do trabalho do React; (b) só vale animar o que muda de estado ou de lugar (dinheiro confirmado, anel, lista); (c) 3 durações e 2 curvas bastam e fazem o app parecer "uma coisa só"; (d) sem som, sem confete, sem enfeite: é app de dinheiro de médico.

## 5. Diagnóstico (fato x hipótese)

### Os 5 problemas de hoje (ordem de efeito para o cliente)
1. **Pagar/receber não dá retorno.** (fato) Números, caixas e linha mudam num quadro; a linha some e a página pula 58 px. É o momento mais frequente e mais gostoso do app.
2. **Toque sem resposta visível na tela principal.** (fato) 22 de 24 clicáveis da Hoje e 24 de 25 em Investimentos não mudam ao pressionar; e em celular lento o 1º sinal vem 120-170 ms depois (fato, 4x).
3. **Abertura presa em 1,8 s.** (fato) App pronto em 0,2 s (1x) ou 0,64 s (4x); a Hoje aparece parada porque a entrada rodou escondida.
4. **Reduzir movimento falha em dois lugares.** (fato) `.giro` e a barrinha do splash giram a 0,01 ms em loop.
5. **Troca de mês e de aba interna sem direção e com salto.** (fato) Mês: altura muda 310 px num quadro; abas internas entram com `riseIn2` vertical de 550 ms em 1 a 3 cartões, longe do padrão do calendário (`calVai`, horizontal). E em celular lento cada troca de aba bloqueia 50-117 ms antes de animar (fato).

Hipóteses (não medidas em aparelho): o desfoque do topo e da barra (`backdrop-filter` ×14) pesa em celular fraco; o `hover` grudado aparece no celular real; o Safari do iPhone se comporta como o Chromium em todos os itens acima.

O que está bom (não mexer): CLS zero; saída das janelas; arrastar a alça; aviso com barra de tempo e Desfazer; `CountUp`; gráficos que desenham; vibração; 10-26 animações ao mesmo tempo (ok); sem `will-change` solto.

## 6. Alterações propostas

### 6.1 Conjunto único (tokens)
Colocar em `:root` (`app.jsx:7267`, onde já está `--ease`) e trocar aos poucos, começando pelo que mexer.

| Token | Valor | Uso |
|---|---|---|
| `--d1` | **120 ms** | toque, cor, check pequeno, desfazer |
| `--d2` | **240 ms** | entrar/sair padrão: gaveta, aviso (sai), aba interna, mês, linha que recolhe, janela que sai |
| `--d3` | **420 ms** | peças grandes: janela entra, aviso entra, troca de tela, volta elástica do toque |
| `--dados` | **700 ms** (exceção única) | desenhar anéis, barras e contar números |
| `--sai` | `cubic-bezier(.22,1,.36,1)` | entrar e mover (é a `--ease` de hoje) |
| `--vai` | `cubic-bezier(.4,0,1,1)` | sair (já usado na saída das janelas) |
| `--mola` | `cubic-bezier(.34,1.3,.64,1)` | só: soltar o dedo, check e a volta do toque (reservada, no máximo 3 usos) |
Regra: saída usa `--vai` e dura no máximo 75 % da entrada. `linear` só em loops e na barra de tempo. Resultado: de 35 durações para 4 e de 12 curvas para 3.

### Microinterações, por efeito ÷ esforço
Em todas: só `transform`/`opacity` onde possível, nada de `will-change` permanente, valor em R$ sempre por `fmtBRL`/`fmtCurto` (modo "Ocultar valores").

**M1. Toque que responde (esforço baixo, efeito alto)**
- O que anima: botões, linhas e cartões clicáveis. Ao pressionar: afunda e escurece 4 % em **80 ms**; ao soltar, volta em **420 ms** (`--d3`, `--mola`).
- Propriedade: `transform: scale(.97)` + `background-color`. Cartões grandes (`.card.hj-lin`, `.cx-box`, linhas de lista): só o fundo (escalar cartão inteiro parece estranho).
- Onde: um bloco único depois de `app.jsx:7321` com `.app :is(button,[role=button],.clickable):not(:disabled):not(.dk-btn)`; passar os 68 `:hover` para dentro de `@media (hover:hover)`. Incluir `.hj-bt` (`:7683`), `.hj-lin`, `.hj-saldo-bt`, `.subtab`, `.rank-row`, `.olho-btn`, `.tb-ajuda`, `.tb-gear`.
- Risco: baixo (compositor). Conferir que não afeta botões dentro de arrastar (avisos, `DvArrasta`) nem campos de texto.
- Movimento reduzido: fica só a troca de cor (sem scale).

**M2. Confirmação de pagamento/recebimento (esforço médio, efeito muito alto)**
Linha do tempo (protótipo mostra tudo):
| t | O que | Propriedade | Duração | Curva |
|---|---|---|---|---|
| 0 | círculo enche de verde e cresce 1,12 | background-color, transform | 120 ms, 420 ms | `--d1` / `--mola` |
| 0+60 | check desenha | stroke-dashoffset (path de 20) | 240 ms | `--sai` |
| 120 | números das caixas contam e o anel anda | texto (CountUp), stroke-dashoffset | 420 ms / 700 ms | `--sai` |
| 260 | a linha recolhe e sai da lista | grid-template-rows 1fr→0fr + opacity | 240 ms | `--sai` / `--vai` |
| 0 | vibração (já existe) `[8,40,12]` | | | |
| 260 | aviso entra (sem `scale .96`) | transform, opacity | 420 ms | `--mola` leve |
- Onde: `comAviso` (`app.jsx:1336`) dispara; o círculo é `.xl-check` (`:5848`, uso em `:11581`; ele já tem `transition` de .15 s mas a linha some antes de se ver); lista "A pagar" em Contas (`OrganizacaoTab`): guardar um conjunto local `saindo` por 500 ms antes de mudar a conta de lugar para "pagas" (mesmo padrão da `useJanelasVivas`). Hoje: `ParaConfirmar` (`:10507`), botão "Sim".
- Desfazer: volta em `--d1`, sem recolher ao contrário (a linha reaparece em 240 ms).
- Risco: médio. A altura da linha é layout, mas é uma linha só (custo desprezível; teste com CPU 4x). Cuidado com `fmtBRL` e discreto: no modo "Ocultar valores" não contar.
- Movimento reduzido: círculo troca de cor, números e linha mudam direto, aviso só com opacidade em 100 ms.

**M3. Números que contam ao mudar (esforço baixo, efeito alto)**
- O que anima: saldo em caixa e os 3 valores dos anéis (`HojeAneis`, `app.jsx:10454`), "Recebi/Paguei/Tenho agora" em Contas (caixas `cx-box`), "Sobra" do mês.
- Como: usar o `CountUp` que já existe (`:1422`), `duration` **420 ms** quando o valor muda com a tela aberta e **700 ms** só na primeira vez da sessão (ver M4). Hoje, na Hoje do celular, o saldo é texto puro (medido: 1 mudança).
- Propriedade: texto (sem custo de layout se o número usa largura igual, como já está em Manrope com `.mono`; conferir `font-variant-numeric: tabular-nums`).
- Risco: baixo (re-render pequeno por quadro). Em modo "Ocultar valores", sem contar. Não contar na troca de mês para o mês passado (rápido: 240 ms, ver M6).
- Movimento reduzido: pula para o valor (o `CountUp` já faz).

**M4. Anéis da Hoje desenham ao abrir (esforço baixo, efeito alto na tela principal)**
- O que anima: os 3 arcos (`.hj-arco`, `app.jsx:10476`) crescem de 0 ao valor; o saldo conta de 0 ao valor, **uma vez por abertura do app** (bandeira em módulo, não toda volta à Hoje).
- Propriedade: `stroke-dashoffset` (do comprimento total ao valor), **700 ms**, `--sai`, atraso 0 / 80 / 160 ms (anel de fora para dentro). Hoje o CSS `transition` (`:7646`, .9 s) só roda quando o valor muda; o arco nem é desenhado se `p ≤ 0,004` (`:10476`), o que impede animar de 0.
- Onde: `HojeAneis` (`:10454`), `.hj-arco` (`:7646`), sincronizar com a saída da abertura (M5).
- Risco: baixo (3 círculos de SVG, pintura pequena).
- Movimento reduzido: aparece pronto.

**M5. Abertura que sai quando o app está pronto (esforço baixo, efeito alto; precisa do ok do João porque mexe na marca)**
- O que muda: `fecharAbertura` (`app.jsx:12053-12063`) segura o splash por no mínimo 1800 ms. Proposta: quem já usa o app (existe `mediplan-data-v2`) vê uma versão curta: marca aparece em 0-300 ms, mantém até a Hoje estar desenhada e **mínimo 700 ms** no total, sai em **350 ms** com `scale 1.06` (já existe, `index.html:53`). Primeira vez na vida: continua a abertura completa de hoje.
- Efeito colateral bom: a cascata de cartões (`riseIn2`) e os anéis (M4) passam a rodar **depois** que o splash sai, à vista.
- Propriedade: opacity/transform (já). Risco: baixo; falta medir em rede real e com a cópia do service worker (aqui o servidor é local). **Hipótese:** com rede ruim o app chega depois de 1,8 s e o limite deixa de importar.
- Movimento reduzido: sai em 100 ms (hoje `.01s`) e a barrinha de carregamento para (corrige o problema 4).

**M6. Trocar o mês com direção (esforço baixo a médio, efeito médio)**
- O que anima: ao tocar em ‹ ou ›, o bloco de números e anéis troca em **240 ms**: sai/entra com deslocamento horizontal de 12 px no sentido do toque (`calVai` de hoje usa 28 px e 300 ms: igualar) e opacidade; os números usam M3 (contam) e o resto da página só aparece com `opacity` 160 ms, sem remontar.
- Onde: `changeMonth` (`app.jsx:3564`, guardar o sentido em estado como `navDir`, `:2723`) e os blocos que dependem do mês (topo da Hoje, caixas de Contas). Não usar `key` no painel inteiro (`:8240`): remonta tudo, zera gavetas abertas e custa os 50-117 ms medidos.
- Risco: médio no desenho (manter a altura estável para não pular 310 px: reservar `min-height` do bloco do topo). Compositor-only.
- Movimento reduzido: troca direta.

**M7. Abas internas com a mesma direção (esforço baixo, efeito médio)**
- O que anima: conteúdo das abas de Investimentos, Plantões e Impostos entra horizontal 8 px + opacidade em **240 ms** (`--sai`) no sentido da aba (esquerda/direita), **um só elemento** (o contêiner), em vez de 1 a 3 cartões subindo 10 px em 550 ms. O indicador (`ns-ind`, `:5656`) vai de 340 para 240 ms.
- Onde: contêiner do conteúdo das abas; reaproveitar `pgFwd2/pgBack2` (`:7315`) com 8 px e `--d2`. Excluir essas abas da regra `riseIn2` dos cartões (`:7317`).
- Risco: baixo (medi 5-54 ms para trocar o conteúdo; a animação não bloqueia). Movimento reduzido: troca direta.

**M8. "Caiu na conta?" sai e a próxima chega (esforço baixo, efeito médio)**
- O que anima: ao tocar "Sim", o cartão atual sai para a esquerda 24 px e some (**180 ms**, `--vai`); a próxima pergunta entra de baixo 8 px (**240 ms**, `--sai`), sem `scale`. Hoje a antiga some seca e a nova usa `hjEntra` de 280 ms com `ease` (`:7671`).
- Onde: `ParaConfirmar` (`app.jsx:10507`): manter o cartão anterior 180 ms em estado local antes de trocar (`key={top.key}`).
- Risco: baixo. Movimento reduzido: troca direta.

### Correções que não são "microinteração" (fazer junto, baixo esforço)
- **C1. Reduzir movimento (problema 4):** em `app.jsx:7592-7595` e `:5745-5747`, para `.giro`, `.spin`, `.anl-giro` e `bvPulso`: trocar por `animation: none` (ou 2,4 s como a rodinha da Análise, `:7371`) em vez de `.01ms` infinito. No `index.html:64`, `#splash .sp-bar i{animation:none}`. Teste: `getAnimations()` sem nenhuma `Infinity` com duração menor que 1 s.
- **C2. Janela que sai sem ficar translúcida:** hoje `.saindo` aplica `fadeSai` ao conjunto e a folha ainda desliza (`app.jsx:8192`), e na tira `05-novo-fecha` o texto da folha aparece transparente sobre a página. Deixar o **fundo** sumir em 240 ms e a **folha** só deslizar `translateY(100%)` (240 ms, `--vai`), sem opacidade.
- **C3. Aviso:** tirar o `scale(.96)` de `avisoIn` (`app.jsx:7570`), entrar em 420 ms com `--mola` leve, sair em 240 ms (hoje 200 ms): só consistência com os tokens.
- **C4. Esqueleto com a forma da tela** (telas separadas, `app.jsx:8200`): em vez de rodinha + 2 blocos, mostrar a forma real (cartão grande do topo + linha de abas + 2 cartões) depois de 150 ms de espera (o atraso já existe). Só abre diferente na 1ª vez e com rede lenta. Movimento reduzido: sem brilho.
- **C5. Puxar para atualizar (opcional, esforço médio):** não existe (busca por "puxar"/`pull` no `app.jsx`: nada). **Hipótese não verificada:** no Chrome do Android com o app instalado, puxar a página no topo pode recarregar tudo. Se for verdade, trocar por puxar-para-atualizar próprio em Investimentos (chama "Atualizar cotações"): arrastar 64 px, rodinha `.giro` e vibração de 6 ms, com `overscroll-behavior-y: contain`. Só vale a pena em Investimentos e Hoje. Medir antes de decidir.
- **C6. Vibração no iPhone:** o app tem push para iPhone, então há público. Não recomendo o truque do `checkbox switch` (pode ser corrigido pela Apple e ainda precisa de gesto do usuário). Deixar como está e avisar em Configurações › Aparência que "vibração só no Android" se o João quiser.

## 7. Testes (comando · resultado real)
- Medições da seção 4 com Playwright 1x/4x: rodadas de verdade nesta sessão (números acima). Rolagem, quadros e `getAnimations` do reduzir-movimento também.
- Protótipo `docs/design/movimento-2026-12-12-prototipo.html`: aberto com Playwright (412 px): sem erro de script, pagar a 1ª conta leva Paguei de R$ 3.000 para R$ 3.150, o "Tenho agora" de R$ 33.255 para R$ 33.105, a linha recolhe (`item sai`), e o mês muda de Dez para Jan. Tira dos quadros: `ferramentas/saida/movimento-1212/proto-paguei-fotos.png`.
- **Não rodados** (não alterei o app): `larguras.cjs`, `offline.cjs` e os demais da lista do CLAUDE.md. Quem aplicar as propostas deve rodar `larguras.cjs`, `toque-graficos.cjs`, `patrimonio-barras.cjs`, `avisos-arrastar.cjs`, `voltar-telas.cjs`, `offline.cjs` e `letra-grande.cjs`, e repetir as medições acima.

## 8. Riscos
- M2 e M6 mexem em listas e na altura da página: testar 344 px com letra grande (`letra-grande.cjs`) e o Fold.
- M5 mexe na marca (ok do João) e depende de medir com rede real.
- Mudar durações em massa (35 → 4) pode alterar a "alma" do app: migrar por tela, começando pelos itens acima, não em bloco.
- Recusas do João respeitadas: sem linha de batimento nos cartões, sem textos explicativos no rodapé, nada de emoji nem confete; sem número em cima das barras; sem reorganizar telas ou gráficos.

## 9. Pendências
- Medir em um celular de verdade (Android com pouca memória e um iPhone) as quatro coisas: desfoque, quadros na troca de aba, vibração, hover grudado.
- Liberar `m3.material.io` na rede da sessão para citar os tempos oficiais do Material.
- João escolhe se a abertura curta (M5) pode valer só para quem já usa o app.
- Protótipo em vídeo curto (não gravei vídeo; a tira de fotos e o HTML bastam por enquanto).

## 10. Aprovação necessária
Do João, em duas etapas: (1) ver o protótipo e as tiras e dizer quais microinterações quer; (2) depois do "pode fazer", aplicar no `app.jsx` pela ordem M1, M3, M4, C1, M2, M5, M6, M7, M8 (e C2-C4), com imagens/vídeo antes de publicar (regra do CLAUDE.md: mudança de visual mostra primeiro, sem publicar).

## Resumo para o João
Achei o que falta para o Sallos ter cara e toque de produto caro, e não é mais animação: é **resposta nos momentos certos**. Ao marcar "Paguei", o círculo deveria encher, os números contarem e a conta sair deslizando. Os anéis da Hoje deveriam desenhar ao abrir o app. Todo botão deveria afundar ao toque. A abertura deveria sair quando o app está pronto, em vez de esperar 1,8 s. Corrigi no papel os dois defeitos de "reduzir movimento". Nada foi mudado no app. Abra o protótipo `docs/design/movimento-2026-12-12-prototipo.html` e diga quais quer.
