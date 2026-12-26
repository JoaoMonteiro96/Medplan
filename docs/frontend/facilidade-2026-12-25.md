# Facilidade de uso: menu Mais, Configurações e computador · 2026-12-25

1. **Tarefa:** contar toques, campos e atritos em 15 tarefas reais (modo Completo, celular 412×915 e computador 1440×900).
2. **Agente:** frontend.
3. **Objetivo:** deixar o app mais prático, sem mudar a estrutura. O app não foi alterado.
4. **Como:** simulação (Playwright) sobre a cópia do app publicado (versão 202612252039), dados fictícios. Não testado em aparelho (teclado real, iPhone). Fotos e roteiros ficam fora do repositório, na pasta de trabalho da sessão (`scratchpad/ux/frontend/`).

## Toques por tarefa (a partir da Hoje)

| # | Tarefa | Toques | Campos | Onde trava |
|---|---|---|---|---|
| 1 | Comprar ação | 8 | 3 | Salvar incompleto não faz nada; depois de salvar não há aviso |
| 2 | Rendimento desde a compra / hoje | 2 / 3 | 0 | Nada |
| 3 | Dividendos do mês / próximo pagamento | 3 + 1 tela / 4 + 2 telas | 0 | A data do próximo fica numa gaveta no fim |
| 4 | Saldo de renda fixa | 6 | 1 | Aviso sem Desfazer |
| 5 | Venda pelo cartão do papel | 8 + rolagem | 1 | "Vender" no fim de um cartão comprido; sem aviso |
| 6 | Paguei a guia | 3 | 0 | Texto do aviso cortado |
| 7 | % de imposto de um hospital | 4 + rolagem | 1 | Digitar sem apagar vira 100%; não está em Configurações |
| 8 | Importar fatura | 5 + escolher o arquivo | 0 | Revisão comprida |
| 9 | Criar meta | 6 + rolagem | 2 | "+ Nova meta" abre atrás da barra de baixo |
| 10 | Modo / contato de cobrança / backup | 3 / 4 / 3 | 0 / 1 / 0 | Nada |
| 11 | Computador: lançar plantão | 4 cliques | 0 | Nada |
| 12 | Computador: marcar recebimento | 2 | 0 | Nada |
| 13 | Computador: lançar conta / pagar | 3 / 2 | 2 / 0 | Enter não salva; salvar não avisa |
| 14 | Computador: achar hospital (Ctrl K) | atalho + nome + Enter | 1 | Abre Recebimentos sem filtrar o hospital |
| 15 | Computador: Visão do ano e voltar | 2 | 0 | Nada (clique no mês não testado) |

## Atritos, em ordem

| # | O que acontece | Causa | Menor mudança | Tipo |
|---|---|---|---|---|
| 1 | Tocar no campo de imposto do hospital e digitar "6" transforma 15 em 100%, na hora, sem aviso | `ImpostoAjuste`, `telas/impostos.jsx:360` e `:365` | `onFocus` seleciona o número; aviso com Desfazer | pequeno |
| 2 | Salvar com campo faltando não faz nada (investimento e despesa) | `submit`, `telas/investimentos.jsx` (`if (formTotal <= 0) return`); `submit` da despesa em `app.jsx` (`if (!description \|\| !amount) return`) | mensagem curta ("Escreva o código", "Falta o valor") e cursor no campo, como em Metas | pequeno |
| 3 | Compra, venda, despesa nova e meta salvam sem aviso e sem Desfazer | `addInvestment`, `addExpense`, `addRecurringExpense` (`app.jsx`) | `avisar("Venda salva: CXSE3", desfazer)` | pequeno |
| 4 | Aviso comprido sai cortado no celular ("O imposto já tinha ...") | `.aviso-t` com `white-space: nowrap` (`app.jsx`) | sem botão, deixar quebrar em 2 linhas; encurtar para "Guia paga. O saldo não muda." | pequeno |
| 5 | Busca do computador: "UPA Norte · Plantões" abre Recebimentos de todos | `buscaItens` (`app.jsx`), `run: () => goTab("faturamento")` | abrir já filtrado (`hosp` de `RecebimentosPc`) e rotular "Recebimentos" | pequeno |
| 6 | Configurações › Hospitais não muda o imposto de cada hospital, só o de hospital novo | tela de Hospitais das Configurações | uma linha "Imposto de cada hospital" que leva a Impostos | pequeno |
| 7 | Digitando o código exato aparece "Não achou na lista?"; "Vender" não põe o cursor na quantidade | `AssetInput` só preenche o nome no toque da sugestão; `startTrade` | reconhecer código exato; focar Quantidade; botão "Tudo" | pequeno |
| 8 | A data do próximo dividendo fica 2 telas abaixo | `DividendosTab`, gaveta "Próximos pagamentos" | tocar em "A receber" abre a gaveta e rola até ela | pequeno |
| 9 | "Vender" fica no fim do cartão do papel, depois de dados repetidos | cartão aberto em `telas/investimentos.jsx` | subir Comprar mais / Vender para junto da Análise completa | desenho |
| 10 | Revisão da fatura: 4 quadros, filtros e "Inverter sinais" antes do que importa | `telas/importar.jsx` (bloco da revisão) | na fatura, começar pela caixa da fatura e recolher filtros | desenho |

## Menores

- O formulário de investimento continua aberto ao trocar de aba.
- Enter não salva a despesa no computador (testado); no investimento, mesma estrutura (só lido no código).
- "Cotação (R$)" no cartão do papel mostra ponto ("21.41").
- Fim da importação: "0 conta(s) conciliada(s)" e botão "Ver receitas" numa fatura.

## Já está prático (não mexer)

Lançar plantão no computador, Recebi na tabela, guia em Impostos, saldo da renda fixa (mostra a conta antes de salvar), escolher o arquivo da fatura, erros do formulário de meta, modo do app, backup, contato de cobrança (Enter também salva), Visão do ano.

5. **Fato x hipótese:** tudo acima foi visto na tela, salvo o que está marcado "lido no código". Hipótese: com o teclado real aberto, o botão Salvar do saldo da renda fixa pode ficar coberto.
6. **Alterações:** nenhuma no app (só este relatório).
7. **Testes:** roteiros próprios de Playwright; nenhum erro de página. A bateria de `ferramentas/testes/` não foi rodada (nada mudou).
8. **Riscos:** o item 3 cria Desfazer novo em quatro caminhos; testar com a nuvem (`nuvem.cjs`).
9. **Pendências:** conferir no aparelho o teclado nos campos.
10. **Aprovação:** itens 9 e 10 pedem imagem antes; os demais, o "pode fazer" do João.
