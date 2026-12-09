# Avaliação de testes: 08/12/2026

Quem fez: testador. Nada do app foi mudado. Só foi criado o teste novo `ferramentas/testes/passeio.cjs`.
Antes dos testes: `npm run build` (ok, versão 202612082056; o aviso antigo de `history12` repetido apareceu, como sempre).

## Resumo para o João

- Rodei os 39 testes automáticos que existem. 37 passaram. 1 só falhou por culpa do próprio teste (está velho). 1 falhou na primeira vez e passou na segunda, e depois passou também a bateria das larguras. Nenhum erro real do app.
- Fiz um passeio de uso (celular 412 px e computador 1440 px) com dados de mentira: lançar plantão, marcar recebido, pagar conta e desfazer, lançar investimento, dividendos, importar nota, trocar Simples/Completo, Ajuda e ocultar valores. Tudo funcionou. Só achei um detalhe pequeno (a tecla Esc não fecha a janela do dividendo, no computador).

## Resultado dos 39 testes (rodados um por um)

Passaram (37): avisos-arrastar, avisos-carteira, busca-papel, calculos, calendario-rapido, cargo-calendario, correcoes, dividendos-tirar, dolar-exterior (na 2ª vez), editar-todos, encerrar-fixos, fatura, fatura-nubank (na 2ª vez), importar-offline, imposto-vendas, larguras (rodado de novo sozinho: "Tudo certo: nada sai da tela e nenhum erro."), nota-exterior, nota-negociacao, nuvem, nuvem-fechar, nuvem-protecao, offline, pagamento-dia-fixo, preco-medio, push-iphone, quantidade-ativo, renda-fixa-saldo, resumo-manha, retrospectiva (97 s), salario-mes, saldo-livre, saldo-origem, telas (modo simples; fotos geradas em `ferramentas/saida/`), telas-separadas, toque-graficos, vendas, voltar-plantao, voltar-telas.
(Cada um terminou com código 0 e "Tudo certo" ou equivalente.) `telas.cjs completo` e `novo` não foram rodados: **não verificado** (só rodei `simples`).

Com problema (2 casos):

1. **explorar-2026-11-29.cjs: parou por tempo (300 s), 12 FALHA no log.** Fato: as falhas são `page.click: Timeout` em `#pa-local` (explorar-2026-11-29.cjs:27) e `.dk-item`/Contas, a 344 px. Causa provável: é erro do TESTE, não do app. Esse arquivo é uma exploração de 29/11, escrita antes de o cadastro de plantão ficar enxuto (hospital em botões, não mais um campo de texto visível). Hipótese (não verificada a fundo): o `#pa-local` ainda existe no app.jsx mas escondido. Sugestão: aposentar ou reescrever esse arquivo; os testes `calendario-rapido.cjs` e `cargo-calendario.cjs` já cobrem o cadastro atual.
2. **Falhas só na primeira rodada, depois OK:**
   - `dolar-exterior.cjs`: "FALHOU: window.__carteira não existe". Na 2ª vez passou ("Tudo certo", efeito do dólar R$ 105). O app define `window.__carteira` em app.jsx:11700 (dentro do pedaço `js/chunk-L66HUSVS.js`); o teste só espera 1,5 s após abrir (dolar-exterior.cjs:34). Causa provável: o teste é frágil com o computador ocupado (espera fixa curta). Hipótese.
   - `fatura-nubank.cjs`: 10 falhas ("leu as 9 linhas: 0") na 1ª vez, passou na 2ª. Mesma suspeita: tela do Importar baixa por trás (`telaDepois`) e o teste espera só 700 ms (fatura-nubank.cjs:14). Teste frágil, não é erro do app. Sugestão ao dono do teste: esperar o elemento aparecer em vez de tempo fixo.
   - `larguras.cjs`: na rodada em fila foi cortado pelo meu limite de 300 s ("Target page ... has been closed"). Rodado sozinho, sem limite, terminou com "Tudo certo". Ou seja, leva mais de 5 minutos (48 combinações). Não é falha.

## Passeio de uso real (fato, com fotos)

Script: `ferramentas/testes/passeio.cjs` (novo). Fotos: `ferramentas/saida/passeio-cel-*.png` e `passeio-pc-*.png`. Dados fictícios de `teste.json`; internet bloqueada (só o app local); a função de proventos foi simulada.

Nos dois tamanhos (412 e 1440 px), sem erro de console, sem erro de página, sem arquivo local faltando, sem nada saindo da tela para o lado:
- Lançar plantão (Hospital São Lucas, SN): salvou (total de plantões subiu 1).
- Recebimentos: botão "Recebi" marcou e mostrou o aviso com Desfazer.
- Contas: "Paguei" marcou, "Desfazer" devolveu o estado anterior.
- Investimentos: novo lançamento de ação com quantidade e preço médio salvou (WEGE3, 10 x 38,45).
- Dividendos: tocar num dividendo abre o detalhe (data com, valor por ação, quantidade, preço médio). Sem login mostra "Entre na sua conta ... para ver o histórico" em "Rendimento por ano" (esperado).
- Importar: a nota fictícia (`nota-exterior-teste.pdf`) leu 3 linhas (NVDA, VOO, AAPL) e mostra Cancelar/Importar acima da barra no celular.
- Modo Simples e Completo: troca e volta, `contab.modoApp` mudou nos dois sentidos.
- Ajuda: abre e a busca funciona.
- Ocultar valores: no celular 7 valores em R$ visíveis na Hoje caíram para 0; no computador (olho do topo) 38 caíram para 0.

Problemas encontrados:
1. (Pequeno, hipótese forte) No computador, a tecla Esc não fecha a janela de detalhe do dividendo (`DvDetalhe`, telas/investimentos.jsx:450). Outras janelas do app fecham com Esc (app.jsx:1811, 1868, 1977, 2000 etc.; telas/analise.jsx:147). Como reproduzir: Investimentos › Dividendos, abrir um pagamento, apertar Esc. Área: telas/investimentos.jsx. No celular não faz diferença.
2. (Observação, não é erro) Em 08/12 a Hoje mostra ao mesmo tempo "Hora de atualizar a carteira", "Quer um aviso um dia antes?" e a faixa "Seu 2026 no Sallos". No computador isso empurra o cartão do saldo para baixo da dobra (foto `passeio-pc-01-hoje.png`). Fluxo possivelmente cheio para quem abre o app em dezembro; é decisão de produto, não sugiro mudar sem o João pedir.
3. Nenhum texto cortado nem tela quebrada foi detectado pela verificação automática (largura e texto com corte), e as fotos olhadas (Hoje, Recebimentos, Ajustes, Dividendos, detalhe, Importar) estão bem.

## Não verificado

- Parcelas do cartão, renda fixa na tela, e `telas.cjs completo/novo` (não rodados).
- Rendimento por ano do dividendo com a função `fundamentos` nova (pendente do João no Supabase; aqui sem internet).
- Passeio logado na nuvem (a nuvem está desligada nos testes).
- Navegador real em celular físico (o teste usa o Chromium do Playwright).
