# Referências para a /conheca (30/12/2026)

Pesquisa pedida para refazer a página de vendas. O pedido do João: a página ainda parece "muito IA", "só tá mostrando as telas", repetir telas "fica desgastante"; ele quer mostrar "mais a essência do aplicativo", com "teor mais premium", texturas, animações e transições melhores.

**Regra desta pesquisa:** só entra o que foi aberto e fotografado em 30/12/2026, em celular (390 × 844) e computador (1440 × 900). De cada site saem **traços**, nunca imagem, texto, código ou identidade. Nome de marca aparece aqui só como fonte; nada disso vai para a página.

As fotos ficaram no rascunho da sessão (fora do repositório) e devem ser apagadas no fim do trabalho.

## O que abriu e o que não abriu

| Endereço | Situação |
|---|---|
| pt.squarespace.com | Abriu inteiro (página inicial). |
| wealthsimple.com | Abriu inteiro (página inicial e "sobre"). Os vídeos de fundo não carregaram (o endereço dos vídeos é bloqueado aqui): vi a imagem parada de cada painel. |
| copilot.money | Abriu inteiro (página inicial e "sobre"). |
| ynab.com | Abriu inteiro. |
| runway.com | Abriu pela metade: hoje o endereço é de uma empresa de vídeo por IA, e as imagens e vídeos dela ficam em endereços bloqueados. Vi só texto, letra e espaços. |
| belvo.com | Abriu inteiro. Olhado só para saber o que **não** repetir. |
| awwwards.com | Não abriu (duas tentativas, a conexão caiu). |
| winners.webbyawards.com | A lista abre, mas as imagens dos vencedores ficam em endereço bloqueado. Não conta como referência. |
| profetize.ai | Não abriu (o endereço está liberado, mas o site não respondeu). |
| Spotify e Uber | Não estão liberados neste ambiente. Não foram abertos e não são descritos aqui. |

## Como medi

- Letra: tamanho, peso e entrelinha lidos do próprio navegador.
- Palavras por tela: palavras visíveis em cada tela do celular, sem contar o rodapé.
- Fundo liso: parte da tela ocupada pela cor mais comum (quanto maior, mais espaço vazio).
- Movimento: o CSS de cada site e as animações em andamento durante a rolagem. "Curva" é o jeito de acelerar e frear (escrita como `cubic-bezier`).
- Testei se o movimento é **comandado pela rolagem** (anda junto com o dedo) ou **disparado ao entrar na tela** (começa e termina sozinho).

## Números lado a lado

| | Título no celular | Título no computador | Palavras por tela (celular) | Fundo liso (celular) | Partes com tela inteira do produto |
|---|---|---|---|---|---|
| Squarespace | 42 px, peso 300 | 64 px, peso 300 | 26 | 57% | nenhuma, em umas 8 (mostra o resultado e pedaços) |
| Wealthsimple | 34 px (peso 500) e 39 a 61 px com serifa | 48 a 64 px e 128 px com serifa | 20 | alterna 5 a 15% e 65 a 71% | 2 de umas 11 |
| Copilot Money | 40 px, peso 600 | 64 px, peso 600 | 76 | 38% | 1 de umas 10 |
| YNAB | 44 px, peso 600 | 64 px, peso 600 | 86 | 45% | 3 de 6 |
| Runway | 32 px, peso 400 | 48 px, peso 400 | 100 | 75% | não deu para ver |
| Belvo | 33 px, peso 900, maiúsculas | 61 px, peso 900, maiúsculas | 33 | 60% | 1 de 5 (um painel num notebook, em foto) |

Para comparar: a /conheca de hoje usa título na casa dos 35 px no celular e curvas parecidas com as melhores (`.22,1,.36,1`), mas **sombra de uma camada só, preta**, e **nenhum grão nem luz** no fundo. Ou seja: o movimento já está perto; a diferença maior está no material e em mostrar tela em quase toda parte.

## Fichas

### 1. Squarespace (aberto em 30/12/2026)

- **O que ocupa o lugar das telas.** Nenhuma parte mostra a tela do painel deles. Mostra o **resultado** (sites de clientes) e, nas partes do meio, uma **foto de cena real** (vela, toalha, pedra) com dois ou três **pedaços pequenos de interface** flutuando por cima (um cartão de cobrança com valor e botão, uma etiqueta de preço). Logo abaixo da abertura, só três números grandes. Mais adiante, uma parte é só uma frase e cinco rostos redondos.
- **Textura.** Abertura com vídeo escuro e quente ocupando a tela toda. Uma mancha de luz marrom muito borrada atrás de uma parte (uma bola de 700 px com desfoque de 150 px) faz o branco virar preto sem linha de corte. Sombras em três camadas (`0 12px 20px` a 14% + `0 36px 32px -4px` a 7%). Barra de cima com vidro fosco (desfoque de 25 px). Cantos pequenos (8 px).
- **Letra.** Título fino: 42 px no celular, 64 px no computador, peso 300, letras bem juntas (−0,06 em), entrelinha 1,04. Títulos das partes: 26 px e 40 px, peso 400. Texto de apoio pequeno e cinza (12 px). O contraste vem do tamanho e da finura, não do peso.
- **Movimento.** Quase tudo é disparado ao entrar na tela, não preso à rolagem. Títulos e números aparecem só por opacidade em 1,0 a 1,2 s, curva `cubic-bezier(.23,1,.32,1)`; os três números entram um depois do outro. Um brilho passa uma vez pelos rótulos pequenos (1,8 s). Botões e menus: 0,3 a 0,35 s, curva `cubic-bezier(.645,.045,.355,1)`. Entradas com subida curta (22 px).
- **Passagem entre partes.** Corte seco entre branco e preto, ou a faixa de luz borrada. No celular, o botão principal fica preso no pé da tela a partir da segunda tela.
- **Ritmo.** 26 palavras por tela no celular; mais da metade da tela é fundo liso; uma ideia por parte.
- **Não serve ao Sallos.** O leque de cartões da abertura **gira sozinho** e troca o fundo junto (recusado: "leque que gira sozinho"). Carrosséis que andam para o lado, com botão de pausa (recusados). O mural de sites em 3D e a esfera de pontos (recusados como "cópia muito explícita"). Vídeo de fundo (a página não tem vídeo). Números de clientes (não inventamos número).
- **Suposição.** Não vi os vídeos dos cartões rodando até o fim; descrevo o quadro em que estavam.

### 2. Wealthsimple (aberto em 30/12/2026)

- **O que ocupa o lugar das telas.** É a melhor resposta ao pedido. Em 11 partes, só 2 mostram tela do produto (um celular e um monitor). No lugar das telas: **uma lista de cinco palavras enormes**, uma por linha, com uma frase curta e um fio fino embaixo de cada; **um objeto só por tela**, grande e bem iluminado (o cartão, um número, uma moeda) sobre um fundo de uma cor; um **manifesto** em letra com serifa ("por que estamos aqui"); e uma frase final gigante. Na página "sobre": frase de missão, fotos de gente de verdade no trabalho e retratos com nome.
- **Textura.** Fundo de papel, quase branco e morno (`#F5F3EF`), com texto quase preto (`#1C1B1B`). Painéis de tela cheia em degradê de uma cor só (lilás, cinza quente, verde escuro) com o objeto lançando luz no "chão". Botões de contorno fino (1 px) em pílula. Barra de cima flutuante com vidro (desfoque de 16 px) e sombra mínima (`0 1px 4px` a 10%). Fios finos separando as linhas da lista.
- **Letra.** Duas vozes. Serifa para a ideia: 128 px no computador, 39 a 61 px no celular, peso 400. Sem serifa para o produto: 48 px no computador, 33 px no celular, peso 500. O parágrafo do manifesto é grande (32 px no computador, 21 px no celular, entrelinha 1,4).
- **Movimento.** Nada é preso à rolagem. O texto entra **linha por linha**: cada linha sobe 0,4 do tamanho da letra e aparece em 914 ms, curva `cubic-bezier(.241,.969,.635,.997)` (freia bem devagar). Linhas de tabela se desenham da esquerda para a direita em 1,2 s, uma a cada 0,2 s. Detalhe de carinho: o pingo do "i" de alguns títulos sobe e cai (0,5 s e 0,26 s). O resto é calmo.
- **Passagem entre partes.** Corte seco: painel colorido de tela cheia, depois papel, depois painel. Cada painel tem a altura de uma tela, então cada rolada mostra uma ideia.
- **Ritmo.** 20 palavras por tela no celular. Alterna tela cheia de imagem (5 a 15% de fundo liso) com tela de texto sobre papel (65 a 71%).
- **Não serve ao Sallos.** Vídeos de fundo com botão de pausa (recusado). Objetos que são metáfora (montanha, escultura de gráfico, blocos de vidro): o João recusou cenário e metáfora. Moeda com o símbolo girando (parecido com "bonecos feitos do símbolo" e "animação só bonita"). O parágrafo do manifesto tem 88 palavras no celular (recusado: "textos grandes na história").
- **Suposição.** O movimento dos objetos (vídeo) não foi visto. A serifa é deles; para o Sallos a ideia é "duas vozes", não a fonte.

### 3. Copilot Money (aberto em 30/12/2026)

- **O que ocupa o lugar das telas.** Tela inteira só uma vez, na abertura, dentro do celular. E mesmo ali **um pedaço sai do celular**: um cartão de aviso maior que o aparelho, legível de longe. Depois disso, cada parte mostra **um pedaço só**, ampliado: uma linha de transação, duas falas de conversa, um gráfico pequeno. A conversa (pergunta da pessoa em balão azul, resposta em balão branco) explica o produto sem tela. A parte de privacidade é um painel escuro com uma lista de cinco linhas. Na página "sobre": fotos da equipe como fotos instantâneas levemente tortas.
- **Textura.** Grão: uma imagem pequena de ruído (128 × 128 px) repetida por cima dos fundos, a 35% de força. Sombras em três camadas **tingidas com a cor da marca**, não pretas (`0 0 0 .5px` a 8% + `0 1px 2px` a 8% + `0 2px 8px` a 6%). Um reflexo de luz no canto dos cartões. Vidro fosco (desfoque de 24 px com mais saturação). Na parte de privacidade, uma faixa de letrinhas repetidas vira textura. Cantos grandes (24 a 32 px). Texto azul-escuro, não preto.
- **Letra.** Título 40 px no celular e 64 px no computador, peso 600; partes com 30 px e 48 px. Texto de apoio a 70% de força.
- **Movimento.** Feito só com CSS e pouco código (46 KB), sem biblioteca. Cada pedaço fica **parado até entrar na tela** e então toca uma cena curta, uma vez: o cartão surge (sobe 10 px, de 97% para 100% do tamanho, 760 ms, curva `cubic-bezier(.25,1,.5,1)`), o texto "imprime" da esquerda para a direita (560 ms), uma linha se desenha (1,1 s), o botão é "apertado" (encolhe para 98% por 420 ms, 1,65 s depois) e a resposta chega. Nas entradas, a **opacidade termina antes do movimento** (0,5 s e 0,9 s, curvas `.25,1,.5,1` e `.16,1,.3,1`).
- **Passagem entre partes.** Fundo branco contínuo com cartões arredondados empilhados. O símbolo da marca voa pela página acompanhando a rolagem (é a única coisa presa à rolagem).
- **Ritmo.** 76 palavras por tela no celular: mais carregada que as duas primeiras. Duas ideias por tela em vários trechos.
- **Não serve ao Sallos.** Os cartões em degradê pastel com pedaço de tela dentro lembram o que ele recusou ("telas recortadas em caixas coloridas"). O símbolo voando (enfeite; recusado). Faixas de logos e depoimentos que andam sozinhas. Notas de loja, imprensa e preço (não temos ou não mostramos). O visual azul-claro arredondado é o mais comum entre apps: sozinho, tem "cara de IA".
- **Suposição.** A cena de cada cartão foi lida no código e em quadros soltos; não vi cada uma do começo ao fim.

### 4. YNAB (aberto em 30/12/2026)

- **O que ocupa o lugar das telas.** Abre com **uma pergunta sobre a dor** ("você se preocupa com dinheiro?"), não com o produto. Depois, quatro números em caixas, **uma frase do fundador com marca-texto** em cima das palavras, três passos, depoimentos com foto e o convite. Tela do produto em 3 de 6 partes.
- **Textura.** Cores chapadas e vivas (azul-violeta, verde-limão, creme). Ondas e manchas separando as partes. Desenho de celular com notas voando. Sombra simples.
- **Letra.** Título 44 px no celular, 64 px no computador, peso 600, fonte arredondada. Texto 16 px. Usa a mesma fonte de texto que a /conheca (Figtree).
- **Movimento.** Usa biblioteca de fora para animar na rolagem. Transições simples de 0,2 a 0,4 s.
- **Ritmo.** 86 palavras por tela no celular; bastante texto.
- **Não serve ao Sallos.** Desenhos, notas voando, ondas e manchas (recusado: desenhos e cenário). Números de pesquisa e depoimentos (não inventamos). Biblioteca de fora (regra da página).
- **O que fica.** A ordem: dor em forma de pergunta, depois a prova. E a fala de quem criou com marca-texto (o guia de abertura do app já usa marca-texto verde, aprovado).

### 5. Runway (aberto pela metade em 30/12/2026)

- **Observado.** Página branca e sóbria, título de peso 400 com letras juntas (48 px no computador, 32 px no celular), texto cinza-esverdeado, fios finos entre as partes, três números grandes como prova, uma citação em letra grande.
- **Movimento (lido no código).** Fios que se desenham (0,24 s), texto que sobe 16 px em 480 ms com curva `cubic-bezier(.22,1,.36,1)` e atraso de 0,14 s.
- **Ritmo.** 100 palavras por tela no celular: densa, tom de empresa.
- **Suposição.** Imagens e vídeos não carregaram; não sei como o produto aparece. Vale pouco como referência.

### 6. Belvo (aberto em 30/12/2026, só para saber o que não repetir)

- **O que é.** Títulos em maiúsculas, peso 900, entrelinha apertada (0,86). Mosaico de fotos de pessoas sorrindo com celular na mão e etiquetas de interface coladas por cima. Parede de logos de clientes. Carrossel de cartões com setas. Números grandes. Convite num bloco azul forte. Todo movimento é igual (`all .3s ease`) e a faixa de logos anda sozinha.
- **Por que não repetir.** O João recusou duas propostas nesse estilo. É o molde mais comum de site de empresa: foto de banco de imagens, logos, números. Nada ali é do produto nem de quem fez.

## Traços que servem ao Sallos

1. **Tela inteira é exceção, não regra** (Wealthsimple: 2 de 11 partes; Copilot: 1 de 10; Squarespace: nenhuma). Proposta: celular inteiro só na abertura que responde ao toque e no teste; as outras partes passam a ideia de outro jeito.
2. **Frase grande no lugar da tela** (Wealthsimple). Uma frase por tela, 13 a 25 palavras, com a tela seguinte quase vazia. A dor do João cabe nisso: o hospital paga num dia, o boleto tem dia certo.
3. **Lista de palavras grandes com fio fino** (Wealthsimple). Para "E ele ainda faz isso por você": o nome grande, uma frase, um fio; sem tela. A página já tem as seis linhas; falta o tamanho e o fio.
4. **Um objeto real por tela, com luz** (Wealthsimple, Squarespace). No Sallos o objeto tem de ser coisa de verdade da vida do médico, que ele já aprovou: a mensagem do grupo, o aviso "Dia 20, na sua conta", o boleto. Tratado como objeto (luz, sombra, leve inclinação), não como desenho nem metáfora.
5. **Um pedaço que sai do celular** (Copilot, abertura). A tela continua inteira dentro do aparelho e uma linha dela (por exemplo, quem não pagou) aparece maior, fora, legível de longe. Não corta a tela.
6. **Conversa como explicação** (Copilot). Pergunta e resposta em balões explicam sem tela. O João já aprovou conversas de grupo; aqui elas ficam paradas, sem prender a rolagem.
7. **Texto que entra linha por linha** (Wealthsimple: sobe 0,4 do tamanho da letra, 914 ms, curva `.241,.969,.635,.997`; Squarespace: só opacidade, 1,0 a 1,2 s). Disparado ao entrar na tela, nunca preso à rolagem.
8. **A opacidade termina antes do movimento** (Copilot: 0,5 s e 0,9 s). Dá a sensação de peso sem demorar.
9. **Cena curta que explica, uma vez** (Copilot). Ao entrar na tela, o pedaço mostra o que o app faz: a linha aparece, o botão é apertado (98% por 420 ms), o valor muda. É animação que explica, como o João pediu. Melhor ainda se for disparada pelo toque, como a abertura aprovada.
10. **Grão e luz no fundo** (Copilot: ruído de 128 px a 35%; Squarespace: mancha de luz com desfoque de 150 px). No verde-noite: um grão leve e uma luz verde-limão atrás do objeto. Feito por nós, sem biblioteca.
11. **Sombra em camadas e na cor da marca** (Copilot, Squarespace). Três sombras leves esverdeadas no lugar de uma preta.
12. **Ritmo cheio e vazio** (Wealthsimple). Uma tela de imagem, uma tela quase só de texto, e cada parte com a altura de uma tela: cada rolada, uma ideia. Passagem por corte seco ou por uma faixa de luz, sem efeito.
13. **Quem fez, com rosto e marca-texto** (Wealthsimple e Copilot "sobre"; YNAB). Fala curta em primeira pessoa, palavras-chave com marca-texto, foto de verdade levemente torta. Depende de o João mandar a foto dos dois (decisão dele, ainda aberta).
14. **Botão preso no pé no celular** (Squarespace). A partir da segunda tela, "Criar minha conta" sempre à mão.

## O que evitar

- Qualquer coisa que **ande sozinha em laço**: leque, carrossel, faixa de logos, depoimentos rolando (Squarespace, Copilot, Belvo). Pede botão de pausa, que ele recusou.
- **Navegar para o lado** (carrosséis com setas ou bolinhas): um jeito só, rolar para baixo.
- **Prender a rolagem** ou comandar animação pelo quanto se rolou: nenhuma das duas melhores faz isso.
- **Metáfora e cenário** (montanha, moeda, blocos de vidro, desenhos, ondas, notas voando) e **símbolo animado** de enfeite.
- **Pedaço de tela dentro de caixa colorida em degradê** (Copilot): bate em "telas recortadas em caixas coloridas". O pedaço, se usado, é um componente inteiro do app sobre o fundo da própria página, e precisa da aprovação dele em imagem.
- **Maiúsculas pesadas, fotos de banco de imagens, parede de logos, números grandes** (Belvo): é o estilo que ele recusou duas vezes, e os números e clientes não podemos inventar.
- **Vídeo de fundo, biblioteca de fora, fonte de fora**: regra da página.
- **Texto comprido** no manifesto ou na história: o melhor exemplo usa 88 palavras; ele já recusou textos grandes.
- **Movimento igual em tudo** (`all .3s ease`): é o sinal mais claro de página feita no automático.

## Limites desta pesquisa

- Spotify e Uber, que ele cita, não puderam ser abertos aqui. Vale pedir um print a ele ou liberar os endereços.
- Vídeos do Wealthsimple e imagens do Runway não carregaram.
- A simulação não mostra o toque de verdade nem o desempenho num celular; os tempos foram lidos do código.
- Awwwards e Webby não abriram: nenhuma página premiada foi vista além das listadas.
