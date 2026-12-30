# Tutoriais e materiais de ensino depois do visual novo · 2026-12-30

1. **Tarefa:** dizer o que ficou velho nos tutoriais depois do "visual das folhas" (30/12/2026) e propor uma estrutura melhor para o conjunto.
2. **Agente:** frontend.
3. **Objetivo:** o que o app ensina tem de ser igual ao que a pessoa vê dez segundos depois. O app não foi alterado.
4. **Como:** leitura do código (`telas/abertura.jsx`, `telas/treino.jsx`, `telas/lancar.jsx`, lista `AJUDA` e a Hoje no `app.jsx`, roteiros de `ferramentas/video/`) e fotos de verdade em 390 × 844 (pessoa nova, modo Simples e modo Completo), com os dados fictícios de sempre. Simulação: não testado em aparelho. Fotos e colagens ficam fora do repositório, na pasta de trabalho da sessão.

## Resumo

- **O que ensina errado hoje:** o guia de abertura e a Ajuda mandam tocar em **"Sim"** em "Caiu na conta?". Esse botão não existe mais: na Hoje o cartão chama "Seu dia" e o botão é **"Caiu na conta"**.
- **O que promete e não entrega:** a escolha do modo e a Ajuda dizem que o Simples mostra "quanto separar para o imposto" na Hoje. No celular, a Hoje do Simples não tem essa linha. E o primeiro passo do guia promete "escala e dinheiro na mesma folha", mas o modo que já vem marcado (Simples) mostra só os plantões.
- **O que só parece velho:** os três desenhos do guia têm o desenho de antes (três anéis soltos, dias em caixinha com barra, rótulos em maiúsculas).
- **O que está em dia:** o treino de lançar plantão (teste passou), os Primeiros passos, a janela de instalar, os convites e 29 das 32 respostas da Ajuda.
- **Vídeos:** os dois roteiros estão parados no visual anterior; o longo nem roda mais. O arquivo do vídeo continua no site, sem nenhuma página apontando para ele.

## O que está velho

Gravidade: **alta** = ensina um botão ou promete algo que a tela não tem; **média** = a pessoa reconhece, mas vê outro desenho; **baixa** = detalhe ou coisa que ninguém vê.

| # | Onde | O que o tutorial mostra | Como é hoje | Gravidade |
|---|---|---|---|---|
| 1 | Guia, passo 2 "Recebimentos e Quem me deve" (`telas/abertura.jsx:59-61`) | Cartão "CAIU NA CONTA?" com os botões "Ainda não" e "Sim" | Na Hoje, cartão "Seu dia": "Hospital Central pagou?" com "Caiu na conta" e "Ainda não" (ou "Cobrar", se atrasou). Não há "Sim" (`app.jsx:14553`) | Alta |
| 2 | Ajuda, "O dinheiro caiu. Onde marco?" (`app.jsx:2378`) | "Na Hoje, toque em Sim em Caiu na conta?" | O mesmo do item 1 | Alta |
| 3 | Escolha do modo, no fim do guia e nas Configurações (`app.jsx:2341`) e Ajuda, "Quanto separo para o imposto?" (`app.jsx:2391`) | Simples: "Quanto separar para o imposto"; "mostra na Hoje (Simples)" | No celular, a Hoje do Simples não mostra imposto. A linha "Separe R$ X para o imposto" só existe no computador (`app.jsx:15025`); o trecho do celular ficou depois de um `return` e nunca aparece (`app.jsx:15041-15061`). É mais antigo que o visual novo, mas continua errado | Alta |
| 4 | Guia, passo 1 "Agenda" (`telas/abertura.jsx:149`) | "Escala e dinheiro na mesma folha. Plantão, pagamento e conta, cada um no seu dia." | No Simples, que é o modo já marcado na última tela do guia, o calendário mostra só os plantões (decisão de 26/12). A promessa só vale no Completo | Alta |
| 5 | Guia, passo 3 "Hoje" (`telas/abertura.jsx:86-94`) | Três anéis soltos "Recebi / Paguei / Investi" e a faixa "Sobrou R$ 6.441 em dezembro" | Um anel só, de três voltas, com as linhas "Recebido / Contas pagas / Investido" (no Simples a terceira é "Sobrou até agora": não existe "Investi"), saldo sem centavos com "R$" pequeno e o selo "+ R$ X no mês"; logo abaixo, "Seu dia" | Média |
| 6 | Guia, passo 2 (`telas/abertura.jsx:64-65`, cor em `app.jsx:9167`) | "Cobrar" em amarelo forte | Amarelo bem claro em todo o app (o forte foi achado "muito chamativo" em 19/12). Quem me deve hoje abre com o total e as quatro faixas de atraso | Média |
| 7 | Guia, passo 1, desenho do calendário (`telas/abertura.jsx:25-54`) | Cada dia numa caixinha com borda e uma barra colorida embaixo; título "Dezembro"; legenda "entrou / contas / previsto"; dia aberto com "Caiu: Hospital Central" e "Pagar: aluguel" | Cartão de resumo com a roda em pedaços; "Dezembro de 2026" com as setas; dias sem borda; um pontinho para o dinheiro; legenda "entrou mais / saiu mais / previsto"; dia aberto com "Trabalho" e "Dinheiro", cada linha com Recebi ou Paguei | Média |
| 8 | Guia, rótulos de todos os desenhos (`app.jsx:9157`) | "SALDO EM CAIXA", "QUEM ME DEVE", "SÁBADO, 5" em maiúsculas | No visual novo os rótulos são em letra normal | Baixa |
| 9 | Treino, balão do fim (`telas/treino.jsx:82`) | "Pronto, está na agenda" fica fixo no alto da tela | Cai em cima do título "Plantões", das abas e corta os números do cartão novo de resumo. O cartão também mistura os plantões de exemplo com os de verdade ("24h, 2 dias" ao lado de "R$ 0" para a pessoa nova) | Baixa |
| 10 | Ajuda, "Como lanço um investimento?" (`app.jsx:2402`) | "toque em Novo investimento" | No celular o botão diz só "Novo" (ao lado da busca) | Baixa |
| 11 | Escolha do modo (`app.jsx:2341`) | "Calendário, férias e quem está te devendo" | O app chama de "Agenda" e "Quem me deve" | Baixa |
| 12 | Vídeo curto (`ferramentas/video/curto/cenas.py` e `captura.cjs`) | Cena "guia" usa a 5ª tela do guia; cena "hoje" diz "Um toque em Sim e pronto" e toca num ponto fixo da tela; todas as fotos são do visual anterior | O guia tem 4 telas (a 5ª foto já é o app vazio); o botão é "Caiu na conta" e mudou de lugar | Média se o vídeo voltar a ser usado; hoje ninguém vê |
| 13 | Vídeo longo (`ferramentas/video/captura.cjs`, `cenas.py`, `captura-faturamento.cjs`) | Guia de 10 telas, cadastro antigo de plantão ("Fixo, se repete"), cartão antigo da Hoje, "Saldo do mês" na Agenda, "Caiu na conta?" de Recebimentos, "Vale a pena?" pelo menu Mais | Nada disso existe mais: pela leitura, o roteiro para no primeiro botão que não acha (não foi rodado) | Baixa (não é publicado) |
| 14 | `conheca/sallos-demonstracao.mp4` | Vídeo de 23/12, com o visual anterior | O arquivo continua publicado, mas nenhuma página aponta para ele | Baixa |
| 15 | `ferramentas/LEIA-ME.md`, parte do vídeo | Ensina a gravar o vídeo longo "da /conheca" (19 cenas) | A página não mostra vídeo desde 23/12 e esse roteiro não roda | Baixa |

### Código que sobrou (ninguém vê, mas pesa e confunde)

- `telas/abertura.jsx`: os desenhos `contas` (linhas 70 a 82), `voz`, `imposto` e investimentos (97 a 141) não são usados por nenhum passo desde 25/12, nem `Mic` (linha 7), `Logo` (linha 10) e o selo "No modo Completo" (linha 222). É cerca de um quarto do arquivo, mais 16 classes `gbi-*` no CSS do `app.jsx` que só servem a eles.
- `app.jsx:14449`: `ParaConfirmar`, a pergunta antiga com "Sim", não é chamada em lugar nenhum.
- `app.jsx:14915-14921`: a lista antiga de primeiros passos (`steps`, `pending`: "Cadastre onde você trabalha"...) não é usada.
- `app.jsx:15042-15061`: Hoje antiga do Simples no celular, depois de um `return`.

## Ajuda: o que trocar (texto pronto)

São 32 perguntas (o `CLAUDE.md` diz 31; a 32ª é "Esqueci o código do app", de 25/12). Vinte e nove batem com a tela. As três abaixo, não.

| Linha | Pergunta | Texto de hoje | Texto sugerido |
|---|---|---|---|
| `app.jsx:2378` | O dinheiro caiu. Onde marco? | "Na Hoje, toque em Sim em Caiu na conta?, ou em Recebi, nos Recebimentos: …" | "Na Hoje, em Seu dia, toque em Caiu na conta. Ou toque em Recebi, nos Recebimentos: o Recebi do hospital marca o total; toque no nome dele para marcar um plantão só. Caiu um valor diferente? Toque em Outro valor? no aviso." |
| `app.jsx:2391` | Quanto separo para o imposto? | "O app usa a porcentagem de cada hospital e mostra na Hoje (Simples) ou em Impostos (Completo). …" | "O app usa a porcentagem de cada hospital. No Completo, a tela Impostos soma o mês. No Simples, abra o plantão na Agenda para ver o imposto dele. É uma estimativa: o valor certo é com o seu contador." |
| `app.jsx:2402` | Como lanço um investimento? | "Em Investimentos, toque em Novo investimento. …" | "Em Investimentos, toque em Novo. Ou envie a nota da corretora em Importar." |

Na escolha do modo (`app.jsx:2341`), sugestão para o Simples: "Plantões, recebimentos e contas", "Agenda, férias e quem te deve" e, no lugar de "Quanto separar para o imposto", "O imposto de cada plantão". Não é para pôr de volta o cartão do imposto na Hoje (recusado em 27/11): é só acertar a frase.

Conferidas e certas, entre outras: lançar plantão, instalar, mudar ou apagar plantão, cobrar, despesa com "Todo mês", segurar o +, cargo fixo, "Quando esse hospital paga?" e "Fecha a conta no dia", "Só este / Todas as quartas", "Daqui em diante", Férias, Importar fatura, "De onde vem?", Lembretes no celular, Nuvem e conta, Seus dados, Atualizar cotações, apagar dividendo.

## O que está em dia

- **Treino de lançar plantão:** `node ferramentas/testes/treino.cjs fotos` terminou com "Tudo certo" (cerca de 1 minuto; 412 claro e escuro, 344, 375 × 667, 1440 e pessoa nova). Os 7 seletores da lista `P` existem e os balões dizem os nomes de hoje (Plantão, UPA Norte, SN, Lançar).
- **Primeiros passos** (Hoje da pessoa nova): "Lance seu primeiro plantão", "Ponha o Sallos na tela do celular", "Coloque uma conta do mês" (e investimentos, no Completo).
- **Depois do 1º plantão:** "Tem plantão já feito que ainda não caiu?" e "Avisar quando UPA Norte deve pagar?", um de cada vez.
- **Instalar:** "Instale o Sallos em 3 toques", com Safari e Google, nos três lugares (Criar conta, janela e Ajuda). Detalhe: em Criar conta os passos estão em linhas; na janela e na Ajuda, em quadrinhos.
- **Ajuda:** as 8 perguntas de cara, "Ver mais perguntas", Rever o tour, Treinar um plantão e Falar com a gente.

## Proposta: como organizar o conjunto

Hoje são seis peças que nasceram em dias diferentes. A proposta não cria nenhuma: dá um papel a cada uma, para uma não repetir a outra, e corta o que sobrou. Respeita o que já foi decidido: guia com 3 telas e a escolha do modo; treino só na Ajuda; Ajuda enxuta, pergunta nova só se for comum; nada de texto longo.

| Peça | Quando aparece | Ensina uma coisa só | O que fazer |
|---|---|---|---|
| Instalar em 3 toques | Em Criar conta; depois, nos Primeiros passos, nas Configurações e na Ajuda | Como pôr o ícone no celular | Manter. Usar os mesmos quadrinhos nos três lugares |
| Guia de abertura | Primeira entrada, sem dados | **Para que serve**: quando é o plantão, quem te deve, quanto sobra | Manter as 3 telas, as frases e a cara de passagem de plantão. Trocar só o miolo dos desenhos, para ficarem iguais às telas de hoje (itens 1, 5, 6, 7 e 8) e valerem nos dois modos (item 4) |
| Primeiros passos | Na Hoje, nos primeiros dias | **O que fazer primeiro**, fazendo | Manter |
| Pergunta e convite | Logo depois do 1º plantão | Pôr em dia o que já foi trabalhado e ligar o aviso | Manter, um de cada vez |
| Treino | Só pela Ajuda | **Como lançar**, sem gravar nada | Manter. Mudar o balão do fim de lugar (item 9) |
| Ajuda | Sempre, no "?" do topo | A dúvida daquele momento | Manter enxuta. Trocar os 3 textos |
| Vídeo | Fora do app | Hoje, nada: não é mostrado | Decidir: tirar o arquivo do site ou regravar depois que o site novo ficar pronto |

O que juntar e o que cortar:

1. **Um nome só para cada botão.** O "Sim" sobreviveu em três lugares (desenho do guia, Ajuda e vídeo) porque cada um guarda o seu texto. Regra simples: mudou o nome de um botão, conferir guia, Ajuda, treino e /conheca no mesmo dia. Um teste pequeno pode fazer isso sozinho: para cada resposta da Ajuda, conferir se o nome citado existe na tela.
2. **Passo 1 do guia verdadeiro nos dois modos.** Duas saídas para o João escolher: o desenho mostra só a escala (siglas, lua, 24) e a frase fala só dela; ou o guia continua falando de dinheiro e a última tela avisa que o dinheiro no calendário é do Completo. A primeira é a mais simples.
3. **Cortar o que ninguém vê:** desenhos sem uso do guia, a pergunta antiga com "Sim", a lista antiga de primeiros passos e o roteiro do vídeo longo (ou arquivar, com uma linha no `LEIA-ME.md`).
4. **Não criar tutorial novo agora.** Se um dia houver um segundo treino, o candidato natural é "marcar que caiu e cobrar" (dois toques na Hoje), no mesmo molde do de lançar. Fica como ideia, não como pedido.

## Ordem sugerida

1. Trocar os 3 textos da Ajuda e as 2 linhas da escolha do modo (só texto).
2. Redesenhar o miolo dos 3 desenhos do guia, começando pelo passo 2, e mandar imagens ao João antes de publicar (é mudança de visual).
3. Mudar de lugar o balão do fim do treino.
4. Limpar o código que sobrou.
5. Decidir o destino dos vídeos.

## Limites desta conferência

- Tudo em simulação (Playwright, 390 × 844). Não testado em celular de verdade.
- Os roteiros de vídeo foram só lidos; nada foi regravado.
- A /conheca não entrou: está sendo refeita em outra frente.
