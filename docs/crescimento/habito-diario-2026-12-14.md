# Crescimento: o motivo para abrir o Sallos todo dia · 2026-12-14

Só diagnóstico e plano. Nenhum código foi alterado, nenhum teste foi rodado, nenhuma tela foi aberta. Não li números de uso nesta rodada: **todo efeito esperado aqui é hipótese**. Repositório público: sem números do negócio. Valores em reais nos exemplos são inventados.

Li antes, para não repetir: `CLAUDE.md` (inclusive "O que o João já recusou"), `docs/crescimento/rodada-2026-12-12.md` e `detalhes-2026-12-12.md`, `docs/gamificacao/detalhes-2026-12-12.md`, `docs/agentes/RODADA-2026-12-13.md` e `docs/agentes/DECISOES.md`. As ideias já feitas ou já propostas lá (final feliz "Dezembro em dia", primeiros passos até o 1º recebimento, convite de avisos depois do 1º plantão, instalar o ícone, "Sua primeira semana", reserva em meses, "contas cobertas com N plantões", resumo de segunda, calendário de obrigações) aparecem só como referência.

## Para o João, em poucas linhas

- Hoje o Sallos é uma ferramenta de **eventos**: o médico abre quando lança um plantão, quando o hospital paga e quando vence uma conta. Isso dá umas 2 a 3 aberturas por semana (hipótese). Para chegar a "todo dia" precisa de uma **pergunta cuja resposta muda todo dia** e que só o Sallos sabe responder.
- Essa pergunta existe e é a que o plantonista mais faz sem perceber: **"Até quando o meu dinheiro vai, antes de o próximo hospital pagar?"** Proposta de nome: **"Folga até o próximo pagamento"**. Uma linha na Hoje, dentro do cartão do saldo (sem cartão novo, a Hoje continua limpa): "Folga até dia 18: R$ 1.240".
- Ela depende de o médico marcar "Caiu na conta?" e "Paguei". Ou seja: a resposta boa **puxa** o hábito que o app já tem. Quanto mais ele confirma, mais certa fica a resposta.
- Em volta dela: aviso da manhã com uma linha do dia (sem valores), número no ícone, "Sua semana" na segunda, "Voltei" para quem sumiu uns dias (sem culpa), conta que subiu, "Caiu diferente?" e hospital que atrasa.
- A IA entra onde ela é boa e segura: **entender a pergunta** (já é assim no Voice: o app calcula, a IA só devolve a ficha) e, se o João liberar, **escrever o resumo da semana** com números sem nomes. Custo: centavos por pessoa por mês.
- Nada de sequência que zera, ranking, pontos, premiar investimento ou crédito, notificação depois do plantão.
- Esta semana dá para fazer a maior parte **sem servidor novo**. Tudo precisa do "pode fazer" do João e de imagens (celular e computador) antes de mudar tela.

---

## 1. Diagnóstico honesto

### 1.1 Por que o médico plantonista abriria (ou não) o Sallos todo dia hoje

**Fato** (CLAUDE.md): o app tem cartão de saldo, anéis, "Caiu na conta?", resumo da manhã, avisos da carteira, Voice, resumo do mês e retrospectiva. Quase tudo reage a um **evento do mundo** (plantão marcado, hospital que paga, conta que vence, mês que vira).

**Hipóteses (sem dado de uso lido):**
1. A maior parte do mês é igual: escala fixa, contas fixas, hospital paga em dia fixo. Se nada mudou, não há motivo para abrir. Isso é bom para quem usa de verdade e ruim para "todo dia".
2. O app **só sabe o que a pessoa conta a ele** (não há banco ligado). O que ele entrega depende de ela marcar. Sem marcar, a Hoje fica velha e perde a graça: o hábito "marcar" é o combustível de todo o resto.
3. O que o Sallos mostra de manhã (plantão de hoje, contas de hoje) o médico já sabe. A resposta nova, que ele **não** tem de cabeça, é "quanto de folga eu tenho até o dinheiro entrar", porque o dinheiro dele cai em datas diferentes e em blocos (vários plantões num depósito só).
4. O plantonista cansado abre o celular em momentos curtos e ao sair do plantão. O app precisa responder em menos de 30 segundos, sem rolar a tela.
5. Quem some alguns dias volta com a Hoje atrasada. Se a volta parecer cobrança (vermelho, atrasado), a pessoa não volta de novo.

**Limites reais (fato):** é PWA, sem loja. Não tem widget de tela inicial. O aviso do celular existe (Android e iPhone instalado, com os limites do iPhone). Não há conexão com banco. Lançar notificação depois do plantão está recusado.

### 1.2 Momentos reais de dinheiro e o que falta

| Momento | O que o app já entrega (fato) | O que falta (hipótese de valor) |
|---|---|---|
| **Véspera e manhã do plantão** | Resumo da manhã (Android e iPhone): plantão do dia, contas do dia, "Dia de receber"; bilhete do próximo plantão na Hoje; atalho "Lançar plantão" no ícone | Uma linha sobre o **dinheiro** do dia ("cai hoje", "dá até dia 18"). Hoje o aviso diz o que fazer, não como está o caixa |
| **Saída do plantão (de manhã, cansado)** | Lançar rápido no dia, Sallos Voice, atalho no ícone. "Notificação depois do plantão" e "Fiz/Feito" estão recusados | Nada novo para não repetir o recusado. O que ajuda é **não exigir nada**: a Hoje já mostra a folga certa quando ele abrir |
| **Dia do pagamento do hospital** | "Dia de receber" no aviso; "Caiu na conta?" com Sim; Cobrar se atrasar; dinheiro por hospital em Recebimentos | **Caiu diferente?** (valor menor que o previsto), e aprender o **prazo real** de cada hospital para a previsão ficar certa |
| **Hospital atrasado** | Cobrar pelo WhatsApp; "Quem me deve" no computador | Mostrar o **padrão** ("costuma pagar 12 dias depois do combinado") e usar isso na previsão. Dito sobre o hospital, não sobre o médico |
| **Vencimento de contas e fatura do cartão** | Contas, "Esta semana", "Paguei" no aviso; Importar fatura; categorias aprendidas | Lembrar **no fechamento** da fatura ("importe para ver para onde foi") e avisar **conta que subiu** ou **conta nova** |
| **Compra grande ("cabe no mês?")** | Teto de gastos, Voice responde "quanto gastei" | Responder "**e se eu gastar R$ X hoje?**" em termos de folga, sem oferecer parcelamento |
| **Domingo à noite e segunda de manhã** | Nada semanal (o resumo da manhã olha hoje e amanhã). Já proposto: linha de segunda | "**Sua semana**": plantões, entradas e saídas previstas, folga. Encontro semanal mesmo em semana vazia |
| **Fim de mês e escala do mês seguinte** | Resumo do mês (dia 1 a 7); "Quando posso dar menos plantões?" | **Previsão do mês que vem pelos plantões já marcados** na hora em que ele monta a escala ("Janeiro: R$ X marcados; contas fixas R$ Y; faltam N plantões para fechar") |
| **Virada do mês** | Resumo do mês com 4 números, hospital que pagou melhor | Explicação em palavras simples ("o que mudou") e fecho com ação (já proposto pela gamificação) |
| **Pregão (11h às 18h)** | Dia de cada papel, avisos de dividendo e notícias, cotações a cada 5 min | Opcional e discreto. Para o plantonista, é segundo plano; vira ritual só para quem investe ativamente. Não é a espinha |
| **Dia 20 e guias (DAS, carnê-leão, DARF)** | Guias em Impostos, carnê-leão no último dia útil | Calendário de obrigações como aviso (já proposto em 13/12) |
| **Voltou depois de dias sem abrir** | Nada específico | "**Voltei**": o que mudou desde a última visita, em tom neutro |

---

## 2. O motivo diário: candidatos e escolha

Critério: menos de 30 s, resposta que só o Sallos dá, muda todo dia, não gera culpa, não empurra para gastar nem para investir, usa o que o app já calcula.

| # | Candidato | A resposta | Só o Sallos dá? | Muda todo dia? | Risco |
|---|---|---|---|---|---|
| A | **Folga até o próximo pagamento** | "Dá até dia 18 com R$ 1.240 de folga" | Sim: junta saldo em caixa, contas e a data real de entrada de cada hospital | Sim: cada dia se aproxima da entrada ou muda quando algo é marcado | Saldo errado se a pessoa não marca. Texto precisa dizer "pelo que você marcou" |
| B | O que cai e o que vence hoje e amanhã | "Hoje: Hospital X paga. Amanhã: luz" | Em parte (a pessoa sabe de cabeça) | Sim | O resumo da manhã já faz isso |
| C | Placar do mês em plantões | "Contas de dezembro cobertas com 7 plantões; você fez 5" | Sim | Só quando um plantão é feito (não é diário) | Soa como meta de trabalho. Premia excesso de plantões. Cuidado |
| D | Meu dia na bolsa | "Carteira +0,4% hoje" | Em parte (qualquer app de bolsa faz) | Sim, nos dias úteis | Incentiva olhar preço e negociar. Não serve para quem não investe. Deixar como opcional |
| E | Quanto vai cair nos próximos 30 dias | "R$ 18 mil previstos em 3 depósitos" | Sim | Pouco | É útil, mas é números grandes e a pessoa confere uma vez só |

**Escolha: A, "Folga até o próximo pagamento".** Motivos:
1. **Responde à dor real do plantonista autônomo**: renda em blocos, com datas diferentes. A pergunta "posso gastar?" só se responde bem sabendo quando entra o próximo dinheiro.
2. **Muda todos os dias** sem depender de evento (cada dia aproxima da entrada).
3. **Faz a pessoa alimentar o app**: a resposta só fica certa se ela confirma "Caiu na conta?" e "Paguei". Hábito e recompensa no mesmo gesto.
4. **Cabe em uma linha** dentro do cartão do saldo (o João recusou Hoje cheia e quer a tela limpa). Não é cartão novo.
5. **Sem culpa e sem empurrar**: é uma folga, não uma meta nem uma nota. Não oferece crédito nem parcelamento. Quando não há folga, o texto é neutro (âmbar, nunca vermelho): "Até dia 18, as contas passam do saldo em R$ 300. Quando o Hospital X pagar, volta."
6. Os outros candidatos viram **satélites**: B vira a linha do aviso da manhã; C é a conta "contas cobertas com N plantões", dentro de Metas (não na Hoje); D fica opcional; E vira a previsão do mês.

### Como a conta funciona (proposta, a conferir com `calculos.cjs` e o especialista de finanças)

- **Saldo em caixa**: o que o app já usa na Hoje (`conta.entra`/`conta.sai` mostram "ainda vai entrar/sair").
- **Próxima entrada**: a data prevista mais próxima, de hoje em diante, de um plantão, cargo ou receita ainda **não recebida**. Recebimento atrasado não conta como "próxima" (o dinheiro não tem data certa).
- **Contas até lá**: contas ainda não pagas com vencimento até o dia anterior à próxima entrada.
- **Folga** = saldo em caixa − essas contas. **Por dia** (só ao tocar) = folga ÷ dias até a entrada.
- Sem próxima entrada marcada: vale até o fim do mês.
- Nunca conta dinheiro que ainda não caiu. É conservador de propósito.
- Respeita "Ocultar valores" (`fmtBRL`). No aviso do celular, **sem valor**: só "Dá até dia 18" ou "Vale olhar o caixa antes de dia 18".
- **Não verificado:** se existe um jeito de corrigir o saldo em caixa para bater com o banco. Se não existir, a linha precisa de um "Ajustar saldo" simples, senão um erro antigo estraga a confiança.
- Toque na linha abre a conta (o app já tem `SaldoConta`) e o botão "E se eu gastar R$...?" (idea 4 abaixo).

---

## 3. Ideias priorizadas

Esforço: P pequeno, M médio, G grande (um arquivo só, PWA, dados locais + Supabase). Impacto: efeito esperado na **volta diária** (hipótese). Sempre: sem sequência punitiva, sem valores na tela bloqueada, sem recomendação de investimento, sem premiar risco ou dívida. Toda mudança de tela precisa de imagens antes e do "pode fazer".

Custo de IA, ordem de grandeza: considerei um modelo pequeno da família Haiku a cerca de US$ 1 por milhão de entrada e US$ 5 por milhão de saída. **Não verificado hoje**: conferir a tabela de preços no dia de publicar. Resultado: centavos de dólar por pessoa por mês.

| # | Ideia | Como aparece (2 linhas) | Gatilho | Recompensa em 30 s | Esf. | Impacto | IA? e custo | Métrica | Riscos |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Folga até o próximo pagamento** (ESPINHA) | Linha no cartão do saldo da Hoje: "Folga até dia 18: R$ 1.240". Tocar abre a conta e o "E se eu gastar...?" | Abrir a Hoje (e o aviso da manhã, ideia 2) | Sabe se pode gastar sem abrir mais nada | M | Alto | Não | Aberturas da Hoje por dia por aparelho; toque na linha (`_m:folga-abre`) | Saldo errado se não marca; texto tem de dizer "pelo que você marcou"; sem dado do banco |
| 2 | **Linha do dia no aviso da manhã** | O aviso que já existe ganha uma linha sem valor: "Dá até dia 18" ou "Vale olhar o caixa antes de dia 18" | 7h, aparelho com avisos ligados | Já sabe o essencial sem abrir | M | Alto | Não | Aberturas até 10 min depois do aviso (`_atalho` já existe); aparelhos com avisos ligados | Não é aviso novo (não repete o recusado); iPhone depende de `push-manha` já publicado; texto honesto quando a folga é negativa |
| 3 | **Número no ícone** | Ícone do Sallos mostra "2" (itens para confirmar hoje), sem valor | Dia de receber ou de pagar | Vê pelo ícone, antes de abrir | P | Médio | Não | Aberturas por aparelho com ícone instalado (`mediplan-instalado`) | Depende da permissão de aviso e do navegador; iPhone só instalado. **Não testado em aparelho** |
| 4 | **"E se eu gastar R$ X hoje?"** | Dentro da conta da folga: campo de valor e a nova folga ("sobram R$ 340 até dia 18") | Dúvida antes de uma compra | Resposta imediata, sem planilha | P | Médio | Não (a mesma resposta pode ser pedida por voz) | Toques no campo (`_m:folga-se`) | Pode soar como licença para gastar: só mostra efeito, nunca "pode"/"não pode"; sem parcelas |
| 5 | **Sua semana** | Segunda cedo: faixa na Hoje e no aviso: "3 plantões · 2 pagamentos · 4 contas · folga ok". Some quando fecha | Segunda-feira | Plano da semana em uma olhada | P a M | Médio a alto | Não (versão base). Ver ideia 9 para a versão escrita pela IA | Aberturas de segunda x outros dias | Já proposta como "linha de segunda" (13/12); aqui ganha a folga. No iPhone, dia vazio ainda é problema (T5) |
| 6 | **"Voltei": o que mudou** | Quem não abre há 3 dias ou mais vê uma linha: "Enquanto você esteve fora: 1 recebimento previsto, 1 conta venceu. Conferir" | Voltar depois de dias | Põe em dia em um toque, sem bronca | P a M | Médio | Não | Volta na 2ª semana (já existe); toque em "Conferir" | Tom: nada de "você deixou de..."; sem vermelho; não conta dias sem uso |
| 7 | **"Caiu diferente?"** | Na pergunta "Caiu na conta?", ao lado do Sim: "Valor diferente". Toque corrige e guarda o motivo (imposto, glosa, desconto) | Dia do pagamento | Previsão passa a refletir a realidade; vê quanto aquele hospital costuma descontar | M | Médio | Opcional (explicar o padrão); base local | Toques em "Valor diferente"; "Sim" mantido | Mexe em dado de recebimento: Desfazer e testes; cuidado com plantão passado à vista (`passadoDespesa`) |
| 8 | **Hospital que atrasa (prazo real)** | Na ficha do hospital e na linha de Recebimentos: "Costuma pagar 12 dias depois do combinado". O app usa o prazo real na folga | Receber atrasado 2 ou 3 vezes | Previsão mais certa; argumento para Cobrar | M | Médio a alto (melhora a ideia 1) | Não (média de atraso dos últimos meses). IA opcional para descrever | Folga calculada com o prazo real: aparelhos que usam Cobrar | É fato do hospital, não culpa do médico (tom); mudar o prazo sem avisar é perigoso: **sugerir**, nunca trocar sozinho |
| 9 | **Resumo da semana escrito (IA)** | Botão "Escrever o resumo da semana" na faixa de segunda: 4 a 5 frases em português simples ("Semana boa: dois hospitais pagaram..., a luz subiu") | Segunda ou domingo à noite | Entende a semana lendo 5 linhas | M | Médio | **Sim**. Vai: números **sem nomes** (Hospital A/B, "conta de energia" como categoria), valores arredondados, só quando a pessoa toca no botão. Nunca vai: nome, e-mail, nota. ~1.200 tokens entrada e 350 saída por resumo: ~US$ 0,003. Quatro a cinco por mês: ~US$ 0,015 | Toques no botão (`_m:ia-semana`); % que lê até o fim (toque em "útil/não") | **Decisão do João** (a IA hoje não recebe valor): Política atualizada, escolha por pessoa. Texto da IA deve ser conferido contra os números do app antes de mostrar. Sem conselho de investimento |
| 10 | **Pergunte ao seu dinheiro** | No Voice e na busca: "quanto gastei com mercado desde setembro?", "qual hospital paga mais rápido?", "quantas horas fiz no ano?" | Curiosidade, fim de mês, hora do IR | Resposta calculada no aparelho, sem planilha | M a G | Médio a alto | **Sim**, no desenho seguro do Voice: a IA devolve só uma **ficha de consulta** (métrica, período, filtro); o app calcula. Valores e nomes continuam fora. ~US$ 0,002 por pergunta; 30 por mês: ~US$ 0,05. Limite por conta já existe na função `voz` | Perguntas por aparelho (`voz` já registra); % respondidas sem "não entendi" | Cada pergunta nova do Voice precisa de regra local e teste (`voz.cjs`). Perguntas sobre investimento: só números, nunca "compre/venda". Depende de publicar a `voz` (pendência do João) |
| 11 | **Mês que vem pelos plantões marcados** | Na última semana do mês, na Hoje e em Metas: "Janeiro: R$ 18 mil marcados · contas fixas R$ 7 mil · faltam 2 plantões para fechar" | Montar a escala do mês seguinte | Sabe se o mês fecha **antes** de começar | M | Médio a alto | Não (cálculo). IA só para a frase, se o João liberar a ideia 9 | Aberturas nos últimos 5 dias do mês; toque (`_m:prev-mes`) | Previsão errada vira desconfiança: mostrar só o que está marcado, nunca chute. Parente de "contas cobertas com N plantões" (gamificação 8, ainda sem decisão) |
| 12 | **Conta que subiu ou apareceu** | Linha na Hoje (uma por vez, arrastável): "Energia subiu 32% em relação à média de 3 meses" | Importar fatura ou marcar conta paga | Descobre um aumento sem procurar | P a M | Médio | Não (comparação local). Se liberado, IA só dá o nome da conta em linguagem simples | Toque e arrasto (`useArrastaFora` já registra) | Não virar cobrança sobre gasto. Silenciar em categorias que oscilam (mercado, lazer). Tom neutro |
| 13 | **Lembrete de fechar a fatura** | "Sua fatura do cartão fecha amanhã. Importar para ver para onde foi" | Dia de fechamento (a pessoa informa uma vez) | Importa em 1 toque e vê a categoria | P a M | Médio | Não | Importações por aparelho; toque no lembrete | A pessoa precisa informar o dia de fechamento. Linha na Hoje, sem valores no aviso. Nada de parcelamento nem limite de crédito |
| 14 | **Explicar o mês** | No resumo do mês (dia 1 a 7): botão "Explicar em palavras simples". Mostra 3 frases: o que mais mudou, o que mais pesou, o que ficou para o próximo mês | Resumo do mês | Entende o mês sem ler tabela | P (modelos de frase no aparelho) / M (IA) | Médio | Começa **sem IA** (frases montadas por regras). IA depois, igual à ideia 9: ~US$ 0,004 por mês por pessoa | Toques em "Explicar" | Mesmas regras da ideia 9. Mês ruim: texto neutro e útil ("hospital atrasou") sem vermelho |
| 15 | **Plantões e contas na agenda do celular** | Arquivo de agenda (ICS) com plantões; opcional contas | Passar escala | Família e agenda mostram o plantão | M | Baixo a médio (não puxa a Hoje; ajuda quem vê a agenda) | Não | Downloads | Já listada em 13/12 (radar). Fora da espinha |
| 16 | **Dia na bolsa, só quem pediu** | Opção em Lembretes: "Avisar o fechamento da carteira" com porcentagem, sem valores, **desligado por padrão**, só no Completo | Pregão fecha (18h30) | Vê o dia em uma linha | M | Baixo (hipótese: nicho investidor) | Não | Aparelhos que ligam a opção | Incentiva olhar preço e negociar. Só como opção; nunca como espinha; nunca no Simples. Porcentagem pode sugerir "resultado": manter neutro |
| 17 | **Marcar o dia 30 do mês de "plantão passado à vista"** (consulta no Voice) | Voice responde "quanto passei à vista este mês" | Pergunta | Resposta | P | Baixo | Não | — | Tapa-buraco do Voice. Entra na ideia 10 |
| 18 | **Medida do hábito (marcos novos)** | Nada na tela. Marcos anônimos: dias com Hoje aberta por semana, toque na folga, ligou avisos, abriu pelo aviso | Sempre | — (é para o João) | P | Alto (sem isso não dá para julgar nada) | Não | O próprio conjunto | Muda a coleta: **atualizar a Política antes**; ver 5.2 do relatório de 12/12 sobre medida frágil; sem valores nem nomes |

Notas sobre a tabela:
- A 17 é só lembrete de que o Voice responde isso; não vale como ideia à parte (conto 16 ideias úteis).
- Ordem de prioridade: **1, 2, 18, 4, 3, 5, 8, 6, 7, 11, 12, 13, 14, 10, 9, 16, 15**.
- A 1 e a 2 são o par que resolve o pedido do João ("vincular e usar todos os dias"). A 18 é obrigatória: sem medida, "melhorou" é opinião.
- Respeitam o João: pouco texto, sem texto explicativo no rodapé, sem cartão novo na Hoje, mudanças visuais só com imagens.

### Onde a IA ajuda de verdade (e onde não)

| Uso | Faz sentido? | Por quê |
|---|---|---|
| Entender a pergunta falada ou escrita | **Sim, é o melhor uso** | É o que o Voice já faz. A IA devolve só a ficha e o app calcula |
| Escrever o resumo da semana ou do mês | **Sim, com cuidado** | É onde a IA é bem melhor que modelos de frase, mas precisa de números. Exige decisão do João e Política atualizada |
| Prever caixa do mês que vem | **Não precisa de IA** | É soma de plantões marcados, contas fixas e prazos reais. Cálculo é mais seguro e testável |
| Detectar hospital que atrasa ou conta que subiu | **Não precisa de IA** | Média e comparação bastam |
| Dizer o que fazer com investimentos | **Nunca** | Recomendação individual (CVM) |
| Dar nota ao médico ("você gastou demais") | **Nunca** | Culpa; não é papel do app |

---

## 4. O que NÃO fazer

| Não fazer | Motivo |
|---|---|
| Notificação depois do plantão; "Fiz/Feito" na escala | **Recusados pelo João** |
| Lançar gastos por conversa longa (chat) | Recusado. O Voice por frase está liberado e já cumpre o papel |
| Cartão do imposto na Hoje; juntar números do mês num resumo só; mexer no calendário ou na faixa de cima; aviso "Salvo só neste aparelho" | **Recusados pelo João** |
| Um segundo cartão na Hoje para a folga | O João quer a Hoje limpa. A folga é **uma linha** dentro do cartão do saldo |
| Sequência de dias ("7 dias seguidos"), medalhas, pontos, ranking, comparação com colegas | Estudo de 2023 (resumo da universidade, citado em 12/12) mostra que sequência quebrada desanima. Médico com plantão pesado ou hospital que atrasa não pode "perder" nada |
| Premiar investir, subir risco, cripto, empréstimo, parcelamento ou cartão de crédito | Regra do João e da CVM. Nenhuma recompensa, nenhum texto de elogio por investir |
| Dizer "pode gastar" ou "não pode gastar" | É recomendação disfarçada. O app mostra o **efeito** na folga e deixa a decisão |
| Vermelho, "urgente", "atrasada" repetidos | A gamificação já mostrou que o mesmo atraso aparece até 3 vezes na Hoje. A espinha não pode piorar isso |
| Valores na tela bloqueada, em qualquer aviso novo | Regra de sempre: avisos novos **sem valores**. Dividendo já tem valor (decisão do João em aberto) |
| Mandar nomes de hospital, de conta ou valores exatos para a IA sem a pessoa tocar num botão | Hoje a IA não recebe isso. Mudar exige decisão do João e Política |
| Mais de um aviso por dia | Fadiga. O aviso da manhã continua sendo o único diário; "Sua semana" entra na **mesma** notificação de segunda |
| Ligar o app ao banco (Open Finance) agora | Custo, regra, cadastro de empresa e risco. Não é o gargalo: o hábito de marcar com um toque já é leve |
| Conteúdo de "educação financeira" genérico ou notícias do mercado | Não é o diferencial ("gestor de caixa de plantonista") e vira ruído |
| Comparar o médico com "a média dos médicos" | Dado de terceiros e culpa |
| Lembrar "você não abre há N dias" | É contagem que pune. A volta ("Voltei") fala do **dinheiro**, não da ausência |
| Gamificar horas de plantão ou "marcos de 1.000 horas" | Glorifica excesso; a gamificação já deixou de fora |
| Prometer "poupe R$ X por mês" ou rendimento | Promessa de rendimento é proibida |

---

## 5. Plano em 3 ondas

### Onda 1 · esta semana, sem servidor novo (precisa de "pode fazer" e imagens)

Tudo roda no aparelho e no service worker já existente. Ordem sugerida:
1. **Medida primeiro (18)**: marcos `_m:folga-abre`, dias com Hoje aberta por semana, "abriu pelo aviso" (já existe `_atalho`). Política atualizada antes.
2. **Folga até o próximo pagamento (1)** com a conta descrita na seção 2 e teste no `calculos.cjs` (saldo, contas, entrada atrasada, sem entrada, mês virando). Imagens do celular (344, 412) e do computador antes de publicar.
3. **"E se eu gastar R$ X?" (4)** na conta aberta.
4. **Linha do dia no aviso da manhã (2)** (mexe só no `service-worker.js` e no que o app manda em `__lembretes.json`; sem valor). Teste: `resumo-manha.cjs`. iPhone: passou na simulação, **falta o aparelho**.
5. **Número no ícone (3)**: aviso de aparelho; testar só em Android; iPhone depois.
6. **Sua semana (5)** com a folga, e **Voltei (6)**.
7. Depois, com mais calma: **Caiu diferente? (7)**, **prazo real do hospital (8)**, **conta que subiu (12)**, **lembrete de fatura (13)**, **mês que vem (11)** e **Explicar o mês sem IA (14)**.

Critério de sucesso da onda: mais aparelhos com Hoje aberta em 4 dias ou mais por semana (hipótese: dobrar a proporção; **sem linha de base, medir 2 semanas antes de comparar**).

### Onda 2 · depende de o João publicar função no Supabase

- **Publicar de novo a função `voz`** (pendência de 14/12) e **estender com consultas** (ideia 10): ficha de consulta com métrica, período e filtro; o app calcula. Limite de 600 frases por conta por mês continua.
- **Resumo da semana e "explicar o mês" por IA (9, 14)**: duas formas, o João escolhe:
  - **Forma A (recomendada)**: ação nova na função `voz` ou função nova `resumo`, que recebe **números sem nomes** (Hospital A/B, categorias) só quando a pessoa toca no botão; devolve o texto; o app confere os números contra os dele antes de mostrar.
  - **Forma B**: manter só frases montadas no aparelho (grátis, sem Política nova), um pouco mais duras.
- Necessário: atualizar a **Política de privacidade** (a IA passaria a receber valores arredondados) e a ordem do aviso na tela de ajustes ("Escrever com IA" ligado ou desligado).
- Função `push-manha` já existe: "Sua semana" no iPhone usa a mesma e não precisa de servidor novo.
- Supabase: nada novo além de contar o uso da IA (a tabela `voz_uso` já existe).

### Onda 3 · depende de cobrança e de loja

- **Teste grátis e primeira semana**: "Sua primeira semana" (gamificação 4) com a folga e o que o app já fez; só depois que a cobrança existir.
- **Plano**: decidir se IA de resumo e perguntas livres entram no plano pago e com qual limite (por pessoa, para o custo ficar previsível).
- **E-mail semanal opcional** (Termos): precisa de serviço de e-mail e consentimento.
- **Indicação com benefício** só depois da cobrança (decisão do João).
- **Loja e widget**: widget de tela inicial e aviso mais forte no Android exigem loja (por exemplo, empacotar o PWA). Só vale se os números de uso da Onda 1 mostrarem que a "folga" cria hábito. Sem isso, é gasto antes da prova.
- **Open Finance** continua fora até haver empresa, custo e razão clara.

---

## 6. Como medir (o que existe e o que falta)

**Existe (fato, CLAUDE.md):** contagem anônima de telas por dia, marcos de uma vez por aparelho (`_m:guia/plantao/conta/recebi/indicou`), `_modo`, `_atalho`, volta no dia seguinte e na 2ª semana, `?equipe=1` para tirar o aparelho do João. `resumo_uso` devolve só totais.

**Falta (e precisa de Política atualizada antes):**
- Dias da semana com a Hoje aberta, por aparelho, sem identificar ninguém. **Não verificado** se `resumo_uso` consegue isso hoje; o relatório de dados de 12/12 diz que a medida de "voltou" ainda é frágil.
- `_m:folga-abre`, `_m:folga-se`, `_m:ia-semana`, `_m:prev-mes`, abriu pelo aviso x pelo ícone.
- Nada de valores, nomes de hospital, conteúdo lançado.

**Definição de sucesso da espinha (hipótese):** aparelhos que abrem a Hoje em 4 dias ou mais por semana, nas primeiras 4 semanas de uso, comparados antes e depois da folga. O João decide a meta depois de ver 2 semanas de linha de base.

---

## 7. Riscos

- **Tudo é hipótese**: sem dado de uso lido, sem tela aberta. Os valores e frases são exemplos inventados.
- **Folga errada destrói a confiança**. A conta depende de a pessoa marcar. Mitigação: "pelo que você marcou", "Ajustar saldo", só contar dinheiro já em caixa, testes de borda em `calculos.cjs`.
- **A folga pode ser lida como licença para gastar.** Mitigação: nunca "pode", sempre efeito; sem crédito; neutra em cor.
- **IA com números**: a IA hoje não recebe valores nem nomes. Mudar isso é decisão do João e pede Política nova e consentimento claro. Sem isso, usar a Forma B.
- **Aviso da manhã no iPhone**: já tem limitações (dia vazio, T5 da gamificação). Qualquer linha nova precisa de teste no aparelho; a simulação não basta.
- **Número no ícone** depende de permissão e do navegador; **não testado em aparelho**.
- **Medir mexe na coleta**: Política antes.
- **Repetição**: várias ideias vizinhas já foram propostas (12 e 13/12). Entrar com poucas, medir e só então as outras.

## 8. Decisões que só o João toma

1. **Escolher a espinha**: "Folga até o próximo pagamento" (recomendado), outra, ou outra combinação.
2. **Nome da linha**: "Folga até dia 18", "Dá até dia 18", "Livre até dia 18".
3. **Liberar números sem nomes para a IA** no resumo da semana (Forma A) ou ficar só com frases montadas no aparelho (Forma B).
4. **Número no ícone**: ligado por padrão ou opcional.
5. **Aviso da manhã**: aceitar uma linha extra sobre a folga (sem valor).
6. **"Sua semana"** na segunda dentro do mesmo aviso, ou só na Hoje.
7. **Data de fechamento do cartão**: aceitar pedir uma vez ao usuário (para o lembrete 13).
8. **Dia na bolsa** (16): vale como opção desligada ou nem isso.

## 9. Evidências e o que não foi verificado

- Fatos tirados de `CLAUDE.md` e dos relatórios de 12 e 13/12 listados no topo. Não abri `app.jsx`, `service-worker.js` nem rodei testes: não conferi linhas.
- **Não verificado:** como a Hoje aparece com a nova linha; se o saldo em caixa pode ser ajustado para bater com o banco; se `resumo_uso` mede dias por semana; se o iPhone aceita a linha extra no aviso e o número no ícone; preço atual dos modelos de IA; resposta da função `voz` nova (ainda a publicar pelo João).
- Preços e limites de plano, Pix e CNPJ ficam em `privado/` e nas decisões do João; nada do negócio está neste arquivo.

## 10. Aprovação necessária

Nenhuma mudança foi feita. Qualquer item precisa do "pode fazer" do João; mudança de tela, de imagens (celular e computador) antes de publicar. Ideias 9 e 14 (IA com números) e a Política nova dependem de decisão dele e, para o texto legal, de revisão de advogado.
