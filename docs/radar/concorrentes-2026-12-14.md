# Radar de concorrentes e referências: gestor de caixa, IA e hábito diário · 2026-12-14

1. **Tarefa:** análise detalhada de concorrentes e referências (apps de plantão, finanças pessoais, investimentos, contabilidade para médico, hábito diário) para o Sallos virar um "gestor de caixa interativo" para médico com plantão avulso e/ou escala fixa. Foco: (a) IA e (b) o que faz a pessoa abrir o app todo dia.
2. **Agente:** especialista-apps. Só pesquisa e leitura. Nenhum arquivo do app alterado, sem build, sem commit. Complementa `rodada-2026-12-12.md` (preço, teste, cancelamento), `detalhes-2026-12-12.md` (primeiros minutos, retenção semanal, confiança) e `premium-2026-12-08.md` (visual). Não repito o que está lá; quando uma ideia nova encosta numa antiga, está dito.
3. **Objetivo:** dar ao João uma lista priorizada de ideias aproveitáveis, com custo de IA e riscos.

## 4. Limites da pesquisa (leia primeiro)

- **Nenhuma página abriu.** Todas as tentativas de abrir página direta (`apps.apple.com`, `9to5mac.com`, `help.monarch.com`, `businesswire.com`, `olhardigital.com.br`) falharam com "host não resolve" (fora da rede liberada do ambiente). Tudo abaixo vem de **resumos de busca** de 14/12/2026, com o link. Para abrir as lojas e os sites seria preciso liberar esses domínios no ambiente.
- Nenhum app foi instalado ou testado. **Não vi nenhuma tela real**: o que digo de "como funciona na tela" é o que as páginas e matérias descrevem.
- Notas e comentários de usuários: **quase não achei** (as lojas não abriram). Reclamações: só achei Reclame Aqui do Mobills (jul e ago/2026). Onde digo "fraqueza" sem fonte, é **hipótese minha**, marcada.
- Preços de terceiros vêm de busca e divergem entre fontes: conferir antes de citar em público. Não há número do negócio do Sallos neste arquivo.
- O que sei do Sallos vem do `CLAUDE.md` e de Grep no código (14/12/2026). Itens "não verificado" estão marcados.
- Não proponho nada da lista de recusados (notificação depois do plantão, chat longo, "Fiz/Feito", cartão do imposto na Hoje, mudar o calendário, escala por foto, WhatsApp em grupos, etc.).

## 5. Evidências por grupo

Legenda: **OBSERVADO** = está na fonte citada. **HIPÓTESE** = leitura minha.

### 5.1 Apps de plantão e escala (médico)

**Descoberta principal (OBSERVADO):** os apps de plantão para o médico/profissional de escala se dividem em quatro tipos, e **nenhum dos que achei junta caixa + imposto da PJ + investimentos**:
(a) agenda pessoal com ganhos (Tenho Plantão, Plantãozinho, MedHash, 1Plantão, Plantão Top, Midê);
(b) escala de equipe com troca e pagamento pelo coordenador (Pega Plantão, WeekDoc, MedBolso para grupos, Amion, QGenda, Lightning Bolt);
(c) vagas de plantão (Revoluna, VPS+, Soffia, MedWeek);
(d) adiantamento/recebimento (Porti, Imediato; da rodada anterior).
Uma busca por app que acompanhe **o pagamento do hospital ao médico** não achou nenhum nas lojas (só um pedido de projeto freelancer de 2021 dizendo que depende de relatório do hospital). Fonte: https://www.workana.com/job/app-de-controle-de-recebimentos-medicos e a lista de lojas (14/12/2026). Isso é um **espaço vazio que o Sallos já ocupa** com "Quem me deve" e Cobrar.

| App | O que é / público | Preço (busca) | Destaques (OBSERVADO) | IA | Volta todo dia por... | Fraquezas |
|---|---|---|---|---|---|---|
| **Tenho Plantão** (Bivis; só iPhone) | agenda de escala para médico, enfermeiro, bombeiro etc. https://apps.apple.com/br/app/tenho-plant%C3%A3o/id6472920612 | grátis + Pro com teste; compras de R$ 4,90 a R$ 49,90 e vitalício R$ 229,90 (a busca não liga cada valor a um plano) | widgets na tela inicial, conflito de agenda, plantão "não realizado" (troca, folga, falta), PDF de repasse e conferência de pagamentos, backup na nuvem, escalas prontas (2-6, 2-7, 1-3) | nenhuma citada | widget e agenda (ver o plantão sem abrir) | **Hipótese:** só iPhone; pouco do que acontece depois do plantão (imposto, atraso). Sem avaliações achadas |
| **Plantãozinho / Little Shift** | agenda e quanto vai receber | Premium R$ 15,90 a R$ 16,99/mês; anual R$ 159,90 a R$ 169,90 (rodada anterior); US$ 2,99/US$ 29,99 na loja em inglês | Premium: plantão recorrente, sincronizar aparelhos, filtros por data e local, backup no iCloud. A página diz ter corrigido "problemas de sincronização" https://apps.apple.com/BR/app/id1292109100 | nenhuma | agenda | sync pago; a própria página admite bug de sincronização (OBSERVADO, fala do desenvolvedor) |
| **MedWeek / MedHash / 1Plantão / Plantão Top / Midê** | agenda + ganhos + locais | não achei (alguns grátis) | MedWeek junta agenda, financeiro, lembretes e **ofertas de plantão** com duração e pagamento https://apps.apple.com/br/app/medweek/id6739798075 | nenhuma | vagas novas (MedWeek) | **Hipótese:** muita gente tentando o mesmo; difícil diferenciar |
| **Yudoc Plantões** | nota fiscal emitida por hospital + plantões pagos ou em aberto https://apps.apple.com/us/app/id1607868910 | não achei | liga **nota emitida** a **plantão pago** | nenhuma | n/d | n/d |
| **MedBolso** | cirurgias, consultas, plantões e relatórios financeiros; plano "Personal" grátis para quem não é de grupo https://apps.apple.com/mx/app/medbolso/id1479802001 | não achei | faturamento com relatórios | nenhuma | n/d | mais voltado a grupos |
| **Pega Plantão** | hoje: coordenador x profissional: ver escala, pedir troca, alertas, **check-in** de presença, subir documentos, coordenador acompanha e paga https://apps.apple.com/BR/app/id672911348 | n/d | troca e presença | nenhuma | alertas de escala | é ferramenta do coordenador |
| **Soffia** | rede social da saúde + escala e vagas; "integração dos seus plantões à Agenda Google"; gratuito, receita de anúncios (matéria de 2024) https://economicnewsbrasil.com.br/2024/10/25/startup-soffia-se-destaca-com-facilidades-e-network-para-a-area-medica/ | grátis | agenda externa | nenhuma | rede social | n/d |
| **Whitebook (Afya)** | "Gerenciador de Plantão" grátis dentro do app clínico https://apps.apple.com/BR/app/id638521744 | grátis | volta por causa do conteúdo clínico (HIPÓTESE) | nenhuma | bula/consulta clínica | financeiro raso (HIPÓTESE) |
| **Amion / QGenda / Lightning Bolt** (EUA) | escala de hospital | corporativo | Amion: pedido de folga e troca, mensagens seguras; QGenda: **Calendar Sync** com a agenda pessoal; Lightning Bolt: "Swaportunities" (pedir cobertura a um colega ou a vários) https://lightning-bolt.com/ , https://www.perfectserve.com/compare/best-qgenda-competitors/ | nenhuma citada | escala do mês e trocas | **não** descrevem controle de pagamento do médico (busca não achou) |

**Não achei de verdade ativos:** "Plantão Ativo", "Docstage", "Plantão Fácil", "PlanMed", "Plantões Financeiro" (nenhum resultado direto nas buscas; Plantão Fácil só aparece em blog de terceiro, na rodada anterior). Não os trato como concorrentes. "Dr. Plantão" e "MedPass/Meu Plantão" também não apareceram. **Não verificado** se existem fora das lojas que a busca cobre.

**O que o Sallos pode aproveitar do grupo (HIPÓTESE com base nas práticas observadas):**
- Conflito/descanso: Tenho Plantão alerta conflito de agenda. No Sallos, **não verificado** se o cadastro avisa dois plantões sobrepostos (Grep achou 3 menções soltas; não li o código). Se não avisa, é barato.
- Agenda externa (Tenho Plantão com widget; QGenda Calendar Sync; Soffia com Agenda Google): já sugerido como C2 em 12/12 (arquivo .ics). Reforço: três concorrentes têm; no Sallos Grep não achou `text/calendar` nem `share_target`.
- "Plantão não realizado" (troca, folga, falta): o Sallos tem "Não trabalhei" no cargo fixo; no plantão avulso, "passei" por voz.
- PDF de **conferência de pagamentos** (Tenho Plantão): ver ideia 3 abaixo, que vai além (comparar com o que o hospital pagou).

### 5.2 Finanças pessoais no Brasil

| App | Preço (busca) | Destaques OBSERVADOS | IA (como aparece) | Volta todo dia por... | Fraquezas |
|---|---|---|---|---|---|
| **Mobills** | Premium divergente entre páginas: R$ 35/mês ou 12 x R$ 19,90 (blog do próprio Mobills); Open Finance só no pago (tabela da Serasa) https://www.mobills.com.br/pricing/ | orçamento, cartão, lembretes de conta, metas, gráficos, importar OFX/PDF/Excel, integração bancária no Premium; app v6.19.0 de 29/07/2026 (loja) | **Não achei IA lançada** (busca de 14/12) | lembrete de contas e saldo automático | Reclame Aqui jul e ago/2026: cartão não sincronizou após Open Finance (usuário voltou a lançar tudo à mão), divergência de saldo app x web, suporte sem resposta https://www.reclameaqui.com.br/mobills-educacao-financeira/problemas-de-sincronizacao-e-funcionalidades-apos-ativacao-do-open-finance-na-conta-premium-mobills_ZUZD-DDnkifO6ofj/ |
| **Organizze** | grátis até 100 lançamentos/mês; pago R$ 35 (Serasa) a R$ 14,90 no anual (Richify): fontes divergem | Open Finance dos últimos 90 dias só no pago (Serasa) | não achei | n/d | não achei reclamações |
| **Minhas Economias** | grátis com anúncios; Open Finance no plano "Meu Clube" https://apps.apple.com/BR/app/id520869873 | lançar contas e gastos, automação em alguns bancos | não achei | n/d | anúncios |
| **Guiabolso** (histórico) | n/d | pioneiro do Open Finance; PicPay comprou em 2021 e encerrou o app (anúncio em out/2022; uma fonte diz fim em 31/03/2023) https://startups.com.br/negocios/guiabolso-comprado-pelo-picpay-sera-encerrado-em-novembro/ | n/d | n/d | **lição (HIPÓTESE):** app que depende de conexão bancária morre se o dono mudar de estratégia; dado do usuário apagado ao fechar |
| **Olivia** (histórico) | n/d | assistente "com IA", 19 bancos, chat; Nubank comprou e descontinuou sete meses depois (2022) https://finsidersbrasil.com.br/2022/06/15/olivia-comprada-pelo-nubank-vai-encerrar-app-no-mes-que-vem/ | chat que aprendia padrões de gasto | n/d | **lição:** assistente de chat por si só não sustentou |
| **Pierre** (CloudWalk/InfinitePay) | não achei (fala em grátis para pago) | Open Finance + conversa; arquitetura "multiagente" que monitora, analisa e age sem ser chamada; 165 mil usuários, R$ 800 milhões sob gestão (matéria) https://www.letsmoney.com.br/noticias/cloudwalk-pierre-ia-multiagente-financas-pessoais/ e https://plusdin.com.br/melhor-ia-para-financas-pessoais/ | **chat + agentes proativos** sobre dados do banco | alertas que o agente manda | **Não confirmei WhatsApp** (nenhuma fonte liga o Pierre ao WhatsApp, ao contrário do que a pergunta supunha). Depende de Open Finance |
| **Porquim IA** (WhatsApp) | cerca de R$ 67/ano ou R$ 6,81/mês (um comparativo; confirmar) https://olhardigital.com.br/2025/09/03/dicas-e-tutoriais/o-que-e-e-como-funciona-o-porquim-ia-no-whatsapp/ | lançar gasto por texto ou áudio ("mercado 130" vira despesa de R$ 130 em compras), **foto de recibo**, parcelas, gastos fixos, assinaturas, relatórios | IA lê a frase, o áudio e a foto e categoriza | **mora no WhatsApp**: sem abrir app, zero atrito de captura | segurança só por relato de blog; "uso grátis limitado" sem detalhe |
| **Mercado Pago (assistente)** | grátis | pedido por voz, texto ou imagem executa tarefas (saldo, pagar, Pix, cofrinho); "mais de 60 ações" https://www.mercadopago.com.br/blog/como-funciona-assistente-ia-mercado-pago | **agente que age**, com dado criptografado "só para atender o pedido" | n/d | exige confiança total; não vale para o Sallos (não move dinheiro) |
| **Nubank** | grátis | "Assistente de Pagamentos" (lembrete de conta com frequência e dia, débito automático, boleto), **Gerenciador de assinaturas** ("Minhas Assinaturas"; sinaliza cobrança incomum e resumo mensal com gráficos), sugestões personalizadas na home https://nubank.com.br/nu/conta/assistente-de-pagamentos e https://tecnoblog.net/noticias/nubank-lanca-ferramenta-para-visualizar-assinaturas-recorrentes/ | personalização (sem detalhe de IA) | **saldo e fatura** (motivo concreto, não hábito forçado) | n/d |
| **Inter e C6** | n/d | matérias citam assistente do Inter (maio/2026) e "conversar com a fatura" no C6 https://canaltech.com.br/apps/c6-bank-permite-conversar-com-a-fatura-do-cartao-via-ia-entenda-como-funciona/ | chat sobre a fatura | n/d | **não consegui abrir os detalhes** |
| **Wisecash** | R$ 9,90/mês ou R$ 99,90/ano (showmetech, via busca) | receitas, metas, relatórios, alertas de vencimento | não | n/d | só Android e Web (fontes divergem) |
| **Oinc, Poupa, Meu Assessor, "Zé"** | **não achei** | n/d | n/d | n/d | não consegui confirmar que existam |

### 5.3 Finanças pessoais fora do Brasil (referência de IA)

| App | Preço (busca) | O que a IA faz na tela (OBSERVADO) | Fraquezas |
|---|---|---|---|
| **Copilot Money** | US$ 119/ano (US$ 9,92/mês no anual) ou US$ 18/mês; assistente incluído (uma revisão) https://9to5mac.com/2026/10/27/copilot-money-gets-even-better-with-new-ai-powered-money-assistant/ | **Categorização** automática que aprende; "Money Assistant" (out/2026, só iPhone): responde "dá para cobrir as despesas do mês que vem?" cruzando saldos com recorrentes futuras; **pergunta antes de mudar algo**; trabalha em segundo plano e sugere. Dados não treinam modelos de terceiros (afirma o app). Detecta **recorrentes** e mostra "contas a vir" em visão mensal | Cash Flow olha só o passado e ignora recorrente não pago (nota na página de pedidos de recurso deles): **lacuna de projeção**; web sem metas nem fluxo (revisão 2026) |
| **Monarch** | US$ 14,99/mês (Penny Hoarder) | **Goldi**: assistente na aba (celular) ou menu (web); tem um **feed de insights** que acha sozinho, "cada um com estimativa em dólar quando dá"; ajuda a etiquetar e dividir transações; categorização com IA sempre ligada; resumo semanal. Dados não vão para anunciante nem treinam modelos de terceiros https://help.monarch.com/hc/en-us/articles/16116906962452-About-the-Monarch-AI-Assistant | custo e falha de sincronização (reclamações gerais) |
| **Cleo** | grátis; Plus US$ 5,99/mês, Builder US$ 14,99 (reviews antigos) | chat com **"Roast" e "Hype"**: o mesmo número dito com tom diferente (camada de apresentação) | erra o que é essencial; foco em adiantamento de salário (HIPÓTESE: não serve para médico) |
| **Rocket Money / Rowan** | Premium+ US$ 15/mês; negociação de conta cobra 35% a 60% da economia em planos menores | **Rowan por SMS** (feito com Anthropic): avisa "assinatura duplicada" ou "a conta de internet subiu US$ 15", você responde por mensagem e ele cancela ou negocia | não é app autônomo; preço |
| **Origin** | US$ 99/ano | assistente "somente leitura" (blog do próprio Origin) | conteúdo de comparação é marketing do próprio Origin |
| **YNAB** | n/d (US$ 99/ano segundo revisões) | **MCP opcional**: o médico/usuário libera que uma IA dele (ChatGPT, Claude) leia ou altere o orçamento; "Age of Money" (idade do dinheiro: quantos dias passam entre receber e gastar); "Plan Reset" no iOS https://www.ynab.com/release-notes | n/d |
| **Emma** | n/d | não consegui achar detalhes | n/d |

### 5.4 Acompanhamento de investimentos

| App | Preço (busca) | Destaques | IA | Volta por... | Fraquezas |
|---|---|---|---|---|---|
| **Investidor10** | PRO R$ 238,80/ano (rodada anterior) | carteira manual ou sincronizada com a B3, alocação, dividendos, IR e DARF; "Análise Inteligente de Carteira" "com IA", insights quase em tempo real (página comercial) https://investidor10.com.br/assine/ | rótulo de IA em página de venda; **não achei assistente de chat nem descrição técnica** | cotação e dividendos | claim de IA não confirmada |
| **Status Invest** | Plano Bull R$ 29,90/mês ou R$ 299,90/ano, Alpha R$ 129,90 (loja, divergente) | carteira em abas (patrimônio, proventos, metas, subcarteiras, composição, rentabilidade), **calendário de eventos** dos ativos, histórico de dividendos | nenhuma citada | agenda de proventos | calcula preço médio só com todas as transações (quantidade pode divergir da B3) |
| **Kinvo** (BTG) | grátis até 10 ativos (rodada anterior) | importação B3, alertas de preço | nenhuma citada | alertas | preço atual não achado |
| **Gorila (GorilaVIEW)** | n/d | preço médio, alocação, integração B3; **assistente de IA para perguntas sobre a carteira** (Investidor10, via busca) | pergunta e resposta | n/d | n/d |
| **Grana Capital** | R$ 29,90/mês ou R$ 239,90/ano (loja) | importa da B3 e gera arquivo do IR | n/d | época do IR | sazonal |
| **MyProfit, Trademap, Real Valor, B3 Área do Investidor** | **não achei** nos resultados | n/d | n/d | n/d | não verificado |
| **Sharesight** | n/d | **Calendário de dividendos** (data, valor, pago ou não, total por dia e mês); **leitor de arquivo com IA** que entende planilha, PDF e print de corretoras diferentes https://www.sharesight.com/us/dividend-tracker/ | importador | dividendos | n/d |
| **getquin** | n/d | calendário e previsão de dividendos; "Holly" gera "ideias de trade diárias" | **recomendação** (não fazer: CVM) | ideia do dia | modelo oposto ao do Sallos |
| **Empower, Delta** | n/d | calendário de dividendos grátis (Empower); Delta multi-ativo | n/d | n/d | não achei detalhes |

### 5.5 Contabilidade e PJ médica

OBSERVADO (marketing das próprias empresas, via busca): médico não abre MEI, vai de ME/EPP com contabilidade obrigatória; plantão exige NFS-e e, para emitir, certificado e-CNPJ A1 e inscrição municipal; a dor é emitir e consolidar dezenas ou centenas de notas por ano e a DMED https://agilize.com.br/artigos/emitir-nota-fiscal-medico-pj . Agilize e Contabilizei descrevem painel com visão financeira, notas, pendências e atalhos; Contabilizei promete resposta "em até 3 minutos" https://www.contabilizei.com.br/experts/medicos/ . Selvia lançou conta PJ que **retém tributos** (rodada anterior). **Mitfokus e Conta Azul: nenhum resultado** (não verificado).
**Leitura (HIPÓTESE):** o contador resolve emitir e declarar; ninguém mostra ao médico, no dia a dia, "quanto do que caiu é meu depois do imposto e quando cai o próximo". Isso é o espaço do Sallos. O que o contador tem e o Sallos pode imitar sem virar contador: **painel de pendências** ("nota não emitida para o plantão X") e **pacote mensal do contador**.

### 5.6 Mecânica de hábito (só o que adapta a dinheiro sem premiar risco)

- **Duolingo, sequência:** 7 dias seguidos = 2,4 vezes mais chance de voltar no dia seguinte (dado da própria empresa, correlação, não prova); separar "congelar" da sequência subiu 3,3% a retenção do dia 14. Contra-evidência: análise de 859 telas de sequência diz que faltar um dia quase não muda o hábito e que muita gente usa a perda como saída https://blog.duolingo.com/how-duolingo-streak-builds-habit e https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs
- **Strava (relatório próprio 2025):** usuários pensam em **semanas**; quem põe meta semanal tem 10 vezes mais chance de cumprir 10 semanas seguidas; sequência de ano inteiro ainda tem 2 dias de descanso por semana (relatório 2026). O recap anual de 2026 virou coleção de "cartas" e passou a exigir assinatura https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport e https://9to5mac.com/2026/12/11/strava-revamps-its-annual-fitness-recap-with-new-insights-collectible-cards-more/
- **Nubank:** o motivo de abrir é saldo, fatura e lembrete de conta; ferramentas de finança pessoal são pouco usadas (matéria) e por isso eles investem em avisos dentro do app https://nubank.com.br/nu/conta/assistente-de-pagamentos
- **Rowan (SMS) e Pierre (agentes):** o app te procura quando acha algo (conta que subiu, cobrança duplicada), em vez de esperar abrir.
- **Porquim:** "voltar todo dia" é trocado por "lançar onde você já está" (WhatsApp).

**Leitura (HIPÓTESE):** num app de finanças, o hábito diário saudável **não é sequência**; é "evento": plantão hoje, conta vence, dinheiro caiu, hospital atrasou. O Sallos já tem: resumo da manhã, "Caiu na conta?", Cobrar, retrospectiva. O que falta é (1) fazer o app **achar sozinho** coisas úteis (conta que subiu, assinatura nova, "o hospital pagou menos"), como Rowan e Goldi fazem, e (2) reduzir o atrito de captura (foto, voz). Sequência diária de abrir o app: **não recomendo** (pode virar culpa; e para plantonista cansado é ruim).

## 6. Quadro comparativo

Legenda: **S** = tem; **P** = parcial; **N** = não achei (não prova que não tem); **?** = não verificado. Sallos conforme `CLAUDE.md`; concorrentes conforme as fontes acima.

| Critério | Sallos | Tenho Plantão | Plantãozinho | MedWeek | Mobills | Organizze | Porquim (WhatsApp) | Pierre | Copilot | Monarch | Investidor10 / Status Invest |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Agenda de plantão e escala fixa | S | S | S | S | N | N | N | N | N | N | N |
| 2. Prazo de pagamento por hospital e "quem me deve" | S | P (previsão e PDF de repasse) | P (quanto vai receber) | P | N | N | N | N | N | N | N |
| 3. Cobrar hospital atrasado (mensagem pronta) | S | N | N | N | N | N | N | N | N | N | N |
| 4. Imposto da PJ (guias, "separe R$ X", IR do ano) | S | N | N | N | N | N | N | N | N | N | P (IR/DARF de investimentos) |
| 5. Contas a pagar e fatura de cartão | S | N | N | N | S | S | S | S | S | S | N |
| 6. Investimentos, dividendos, imposto das vendas | S | N | N | N | P | P | N | P | P | S | S |
| 7. Importar nota de corretagem, fatura e print | S | N | N | N | P (OFX, PDF, Excel) | ? | P (foto de recibo) | N | N | N | S (sincroniza B3) |
| 8. IA: conversa/pergunta sobre os seus dados | S (Voice: perguntas) | N | N | N | N | N | S | S | S | S | P (rótulo "IA", sem detalhe) |
| 9. IA: captura por voz, texto ou foto | P (voz e texto; foto só leitura de nota/print) | N | N | N | N | N | S (texto, áudio, foto) | ? | N | N | P (Sharesight lê PDF e print) |
| 10. Insight proativo sem a pessoa pedir | P (avisos e dicas por regras) | N | N | N | N | N | ? | S (agentes) | S | S (feed Goldi) | N |
| 11. Resumo diário ou semanal no celular | P (manhã diário; semanal só sugerido) | ? | ? | ? | ? | ? | ? | ? | ? | S (semanal) | N |
| 12. Widget ou agenda externa (.ics / Google) | N | S (widget) | ? | ? | N | N | N (está no WhatsApp) | N | S (widgets iOS, **não verificado**) | N | N |
| 13. Conexão bancária (Open Finance) | N | N | N | N | S (pago) | S (pago) | N | S | S (Plaid) | S (Plaid) | S (B3) |
| 14. Funciona sem loja e sem internet (PWA) | S | N (só iPhone) | N | N | N | N | N | N | N | N | N |
| 15. Preço de entrada visível (busca) | n/d aqui | R$ 4,90 a 49,90 | R$ 15,90 a 169,90 | ? | R$ 19,90 a 35 | R$ 14,90 a 35 | cerca de R$ 7 | ? | US$ 9,92 a 18 | US$ 14,99 | R$ 19,90 a 29,90 |

Observação: linhas 12 e 13 mostram onde o Sallos perde. A linha 11 mostra que quase nenhum app (nem os grandes) fala em resumo diário na busca.

## 7. Onde o Sallos já é melhor (FATO do app; comparação com o que as fontes mostram)

1. **Única mistura:** plantão + prazo do hospital + atraso + Cobrar + imposto da PJ + contas + investimentos + dividendos + imposto das vendas. Nenhum concorrente achado junta duas dessas pontas além de agenda+ganhos.
2. **"Quem me deve" com cobrança pronta** (WhatsApp): os apps de plantão da lista só têm previsão ou PDF.
3. **Imposto da empresa do médico** (guias, IR do ano, relatório do contador): ausente nos apps de plantão e nos generalistas.
4. **Voice com IA com ficha confirmável** e várias ações numa frase, sempre com Desfazer: mais seguro que o chat livre da Cleo e do Pierre (a pessoa vê o que vai ser gravado). Cobre cargo fixo, "passei à vista", recebi/paguei, perguntas.
5. **Privacidade na IA já desenhada:** a IA só devolve "pagar/receber + nome dito" e o app casa os valores no aparelho (CLAUDE.md). Copilot e Monarch dizem o mesmo no marketing; o Sallos faz por desenho.
6. **Sem Open Finance = sem falha de sincronização** (a maior reclamação do Mobills em 2026, HIPÓTESE de que isso também vale como argumento de confiança).
7. **Funciona sem loja, sem internet e no computador** com visão do ano, Recebimentos em tabela e planilhas (a maioria dos apps de plantão é só iPhone).
8. **Retrospectiva do ano, resumo do mês e avisos da carteira** sem recomendação (CVM): getquin e outros misturam "ideias de trade".

## 8. Lacunas do Sallos (FATO do app ou do código, quando indicado)

1. **Sem conciliação automática do que caiu:** depende do toque em "Caiu na conta?". Mobills, Organizze, Copilot, Monarch e Pierre sincronizam (com problemas). **Não verificado** se o extrato em OFX que o Importar lê marca recebimentos como recebidos.
2. **Sem agenda externa nem widget** (Grep: nenhum `text/calendar`, `share_target`, `setAppBadge`). Tenho Plantão tem widget; QGenda e Soffia, agenda sincronizada. PWA não faz widget de tela inicial (HIPÓTESE; não conferi no iOS 18/26).
3. **Sem projeção do dia mais apertado:** o app mostra "Previsto no fim do mês" e o fluxo semana a semana, mas não "em que dia o caixa fica mais baixo". Copilot tem a mesma lacuna (fonte: pedido de recurso deles).
4. **Insights proativos sobre contas e fatura:** não achei no código detecção de conta que subiu, assinatura nova ou cobrança repetida (Grep por "assinatura/recorrente" só encontra categorias; **não li a fundo**). Nubank, Copilot, Rowan e Monarch fazem.
5. **Captura por foto de gasto:** só voz e texto; a foto serve para nota de corretagem e print de corretora (Porquim aceita foto de recibo).
6. **Conferir o que o hospital pagou:** o app marca "recebi" mas **não compara o que veio com o previsto** (valor a menos, plantão esquecido). Tenho Plantão fala em "conferência de pagamentos" só em PDF.
7. **Trazer o passado:** sem importação de planilha de plantões (já apontado em 12/12; Sharesight tem leitor de arquivo com IA para vários formatos).
8. **Pacote mensal para o contador** só em CSV de Impostos; as contabilidades mostram painel de pendências.
9. **Sem escala compartilhada nem troca com colega** (Amion, Lightning Bolt, Pega Plantão). Fora do foco pessoal, mas "plantão passado a prazo" tem um buraco (ideia 15).
10. **Sem prova social e sem loja** (já dito em 12/12).

## 9. Ideias aproveitáveis, priorizadas (18)

Esforço: P pequeno, M médio, G grande. Impacto no uso diário: baixo, médio, alto. **Custo de IA** é estimativa minha: assume Voice como hoje (Claude Haiku, uma frase curta por chamada, algumas centenas de tokens). O preço do Haiku 5.5 que a busca mostra (US$ 0,10/0,50 por milhão, de blog de terceiros) e o do Haiku 4.5 (US$ 1/5) **não estão confirmados na página oficial**. Com US$ 1/5 por milhão, uma frase de cerca de 800 tokens de entrada e 150 de saída custa cerca de US$ 0,0016 (menos de R$ 0,01); 100 frases por mês por pessoa ficam em cerca de R$ 1. O limite atual de 600 por mês seria cerca de R$ 5 a R$ 6 no pior caso. Tudo HIPÓTESE.
Todas as ideias abaixo respeitam: sem recomendação de investimento, nenhuma IA recebe valores nem nomes de contas, tudo com Confirmar e Desfazer, e mudança visual só com imagens para o João antes.

| # | Ideia | De quem veio | Como ficaria (2 linhas) | Esf. | Impacto diário | IA e custo | Riscos |
|---|---|---|---|---|---|---|---|
| 1 | **"O hospital pagou certo?"**: conferir o pagamento | Yudoc (nota x pago), Tenho Plantão (PDF de conferência), Sharesight (ler PDF e print) | Importar › "Pagamento do hospital" (print do Pix, PDF ou extrato). O app acha os plantões do hospital, soma, compara com o previsto e diz "faltaram R$ X: 2 plantões não vieram" com botão Cobrar. | G | alto | Leitura local (Tesseract já existe); regras casam valor, data e hospital. IA opcional só para o texto bruto sem valores: custo perto de zero | Erro de leitura marca "recebi" errado: sempre prévia editável. Texto do comprovante tem nome de pessoa: ler no aparelho |
| 2 | **Dia mais apertado do mês** | lacuna do Copilot (Cash Flow só olha o passado), Nubank (aviso de fatura) | Linha na gaveta "De onde vem?" e no Contas: "Dia mais apertado: dia 18, faltam R$ X se tudo cair no prazo". Mesmo cálculo do "Previsto no fim do mês", só com o menor ponto. | M | alto | Sem IA | Depende dos prazos estarem certos: dizer "se tudo cair no prazo". Não mexe na estrutura da Hoje (linha dentro de caixa que já existe) |
| 3 | **"E se o hospital atrasar?"** | HIPÓTESE própria + Quem me deve | No "Quem me deve", toque num hospital: "se atrasar 30 dias, o dia mais apertado vira dia 12 e faltam R$ X". Simulação, nada gravado. | P | médio | Sem IA | É simulação: rotular. Não mostra no celular se poluir |
| 4 | **Projeção em frase: "Dá para cobrir o mês que vem?"** no Voice | Copilot Money Assistant | Pergunta nova no Voice: o app calcula (recebimentos previstos menos contas e média de gastos) e responde em 2 linhas com os números. A IA só entende a pergunta. | P | médio | Já existe a IA do Voice; custo marginal igual ao de uma frase | Não virar conselho ("você deve..."): só a conta e "se tudo cair no prazo" |
| 5 | **Conta que subiu / cobrança nova na fatura** | Rowan (conta de internet subiu), Nubank (cobrança incomum, assinaturas), Copilot (recorrentes) | Ao importar a fatura (ou olhando Contas fixas), dica do mês: "A luz veio 30% maior que a média" e "3 cobranças que se repetem: R$ X/mês". Toque abre a lista. Só avisa. | M | médio | Sem IA (regras sobre o histórico do próprio aparelho) | Falso alerta cansa: mostrar só mudança de 20% ou mais e dispensar arrastando (já existe `DicaArrasta`) |
| 6 | **Dias de caixa**: "seu caixa cobre N dias" | YNAB "Age of Money" (idade do dinheiro) | Uma linha no saldo (dentro de "De onde vem?"): "Seu caixa cobre 41 dias de contas". Muda quando entra e sai dinheiro. Combina com renda irregular do plantonista. | P | médio | Sem IA | Pode virar número que dá ansiedade: sem cor vermelha, sem meta |
| 7 | **Foto do comprovante vira despesa** | Porquim IA (foto de recibo), Sharesight (leitor de print) | No Voice e no +, "Foto do comprovante": o aparelho lê (Tesseract), traz valor, loja e categoria numa ficha para confirmar. Categoria escolhida fica aprendida. | M | médio | Leitura local; custo de IA zero (se usar IA, só o nome da loja, sem valor) | Foto tem dados de terceiros: apagar a cópia de trabalho após ler. Não funciona no iPhone se OCR pesar (**não testado**) |
| 8 | **Importar o passado por planilha, lendo só o cabeçalho** | Sharesight (leitor com IA para vários formatos); lacuna já apontada em 12/12 | "Trazer meus plantões": a pessoa escolhe a planilha; o app (ou a IA, vendo **só os títulos das colunas**) adivinha data, hospital e valor, e mostra a prévia. Os valores nunca saem do aparelho. | M | alto (primeiros dias) | IA só no cabeçalho: custo cerca de R$ 0,01 por importação | Cabeçalho pode ter nome do hospital: cortar antes de enviar. Hospital novo entra como novo |
| 9 | **Tom da cobrança**: gentil, direto ou formal | Cleo (Roast e Hype: mesmo número, tom diferente) | Em Cobrar, três textos prontos e uma "segunda cobrança" mais firme depois de 15 dias. A pessoa escolhe e edita antes de abrir o WhatsApp. | P | médio | Modelos locais; sem IA | Texto de cobrança é relação com o cliente: não sugerir ameaça. A pessoa edita |
| 10 | **"Pergunte à carteira"** (só fatos) | Gorila (assistente para perguntas sobre a carteira), Voice atual | Voice aceita "quanto recebi de dividendos este ano?" e "quanto tenho em FIIs?"; o app calcula, a IA só entende a frase. Resposta traz "Dado do app, não é recomendação". | M | baixo a médio | Mesma IA do Voice; custo marginal | CVM: nada de "devia comprar/vender", nada de "está caro". Bloquear frases que pedem opinião |
| 11 | **Pacote do contador em um toque** | Agilize e Contabilizei (painel de pendências), Yudoc | Em Impostos › Notas: "Enviar ao contador" abre o menu de compartilhar do celular com PDF e CSV do mês, e um quadro "pendente: 2 plantões sem nota emitida". | P a M | médio (uma vez por mês) | Sem IA | Não emitir nota nem opinar. Se o relatório já cobre, é só o botão compartilhar |
| 12 | **Frases do mês geradas por modelo local** ("seu mês em 3 linhas") | Monarch Goldi (feed de insights com valor em dólar), Strava Year in Sport | Uma linha curta no Resumo do mês: "Entrou mais que o mês passado; o hospital X atrasou 2 vezes". Escrita por modelos de frase no aparelho, não por IA. | M | médio | **Não usar IA aqui**: mandaria valores e nomes. Modelos locais custam zero | Frase errada destrói confiança: testar com `teste.json` |
| 13 | **Semana do plantonista com descanso** | Strava (meta semanal 10 vezes mais cumprida; pessoas pensam em semanas) com cuidado | Em Plantões, uma linha da semana: "esta semana: 3 plantões, 36 h, 1 dia livre". Aviso de dois plantões sobrepostos ou mais de X horas seguidas ("confira o descanso"). | M | médio | Sem IA | **Não premiar mais plantões**: nada de meta que empurre a pessoa a trabalhar mais (saúde). Só aviso. **Não verificado** se o conflito de agenda já existe |
| 14 | **Marcos discretos, sem sequência diária** | Duolingo (sequência, mas com contraprova), Strava | Selo de 1 segundo e frase curta uma vez só: "primeira semana de contas em dia", "primeiro mês fechado". Sem número de dias, sem perda ao falhar. | P | baixo a médio | Sem IA | Sequência diária **não recomendada** (culpa, nicho cansado). O João já aprovou movimento discreto; mostrar em imagem |
| 15 | **Plantão passado a um colega, a pagar depois** | Amion e Lightning Bolt (troca e cobertura entre colegas) | "Passei o plantão e o colega me paga R$ X dia Y" entra em Quem me deve como pessoa, com Cobrar. O Voice "passei à vista" já existe; esta é a versão a prazo. | M | baixo a médio | Voice atual; custo marginal | Dado de colega (nome): fica só no aparelho, nada vai à IA. Nicho (HIPÓTESE) |
| 16 | **Agenda do celular (.ics) e conflito** | Tenho Plantão (widget), QGenda (Calendar Sync), Soffia (Agenda Google) | Reforço da sugestão C2 de 12/12: arquivo do mês para a agenda. Com isso o plantão aparece todo dia onde o médico já olha. | M | médio | Sem IA | Mantém privacidade (arquivo sai só quando a pessoa pede). Agenda "viva" é G |
| 17 | **Resumo diário e semanal "só o que mudou"** | Monarch Weekly Recap, Rowan | Reforço da sugestão C1: no aviso de segunda, adiciona "mudou desde ontem" só se mudou algo (conta subiu, atraso novo). Aviso silencioso quando nada mudou. | P | médio a alto | Sem IA | O João já recusou aviso depois do plantão; este é o resumo da manhã que já existe. Mostrar texto antes |
| 18 | **Open Finance só para o extrato dos recebimentos** (longo prazo) | Mobills, Organizze, Pierre, Copilot, Monarch | Conexão opcional (somente leitura) que marca "caiu" sozinho quando entra um valor igual ao esperado de um hospital. Sem categorizar o resto. | G | alto | Pode usar IA para casar nome do pagador com hospital; **sem valores** | **Custo e risco reais:** os agregadores brasileiros não publicam preço; relatos não confirmados falam em piso de cerca de R$ 2,5 mil/mês (Pluggy) e cerca de R$ 6 mil/mês (Belvo, caso único) (TabNews), e outro provedor a R$ 9,90 por banco conectado; 25 conexões no limite menor da Belvo. Exige consentimento LGPD, mudança de Política e Termos, suporte para falha de sincronização (principal reclamação do Mobills em 2026). **Hipótese:** não vale antes de ter centenas de pagantes. Caminho barato antes: ideia 1 |

### Ordem sugerida (HIPÓTESE minha, por impacto no caixa e esforço)

1. **Primeiro (maior valor, esforço razoável):** 2 (dia mais apertado), 1 (o hospital pagou certo?), 8 (importar o passado), 4 (dá para cobrir o mês?).
2. **Depois (baratas e boas):** 6 (dias de caixa), 3 (e se atrasar?), 9 (tom da cobrança), 17 (aviso "o que mudou"), 11 (pacote do contador).
3. **Quando houver tempo:** 5 (conta que subiu), 7 (foto do comprovante), 13 (semana com descanso), 16 (.ics), 10 (pergunte à carteira), 12 (frases do mês), 14 (marcos), 15 (passei a prazo).
4. **Só depois de ter escala:** 18 (Open Finance).

### O que não proponho e por quê

- **Chat longo tipo Cleo/Pierre:** recusado pelo João (conversa longa). O Voice com ficha confirmável é o formato aceito.
- **Ideias de trade ou "análise inteligente" que diga o que comprar (getquin/Holly, rótulo "IA" do Investidor10):** recomendação individual, CVM.
- **Agente que age sozinho (Mercado Pago, Rowan que cancela):** o Sallos não move dinheiro; ficar só em avisar e mostrar.
- **Sequência diária de abrir o app (Duolingo):** culpa; contraprova de que faltar um dia quase não muda o hábito.
- **Escala por foto, grupos de WhatsApp, "Fiz/Feito", notificação depois do plantão, cartão do imposto na Hoje:** já recusados.

## 10. Alterações

Nenhuma. Nenhum arquivo do app foi tocado, sem build, commit ou publicação. Único arquivo escrito: este.

## 11. Testes

Nenhum teste rodado (pesquisa). Conferências: Grep no `app.jsx`, `telas/*.jsx`, `service-worker.js` e `manifest.json` para `text/calendar`, `share_target`, `setAppBadge`, sequência, "Sua semana" (nenhum resultado), OFX (existe no Importar para fatura), conflito de agenda (3 menções soltas, **não lido**), assinatura/recorrente (só categorias, **não lido a fundo**).

## 12. Riscos

- Fontes só por resumo de busca: preços, nomes de plano e datas podem estar errados. Pierre no WhatsApp **não foi confirmado**; "Plantão Ativo", "Docstage", "Plantão Fácil", "Oinc", "Poupa", "Zé", MyProfit, Trademap, Real Valor, Mitfokus e Conta Azul não apareceram.
- Preço de Open Finance vem de relatos não oficiais (TabNews). Preço do Haiku vem de blogs de terceiros.
- Ideias 1, 7 e 8 leem arquivo do usuário: apagar cópia de trabalho; nada vai ao repositório.
- Ideias 13 e 14 tocam em hábito e saúde do médico: evitar qualquer incentivo a mais plantões.
- Ideia 17 mexe com aviso: o João já recusou um tipo de notificação; mostrar o texto antes.

## 13. Pendências

- Abrir e ler na fonte (precisa liberar `apps.apple.com`, `9to5mac.com`, `help.monarch.com`, `businesswire.com`, `olhardigital.com.br`): Tenho Plantão (avaliações), Plantãozinho, Pierre (preço e canal), Porquim (planos), Goldi, Money Assistant do Copilot.
- Conferir no código: aviso de plantões sobrepostos; se o extrato OFX marca recebimentos; se há detecção de recorrência.
- Instalar Tenho Plantão e Plantãozinho 1 hora cada (já pendente desde 12/12).

## 14. Aprovação necessária

"Pode fazer" do João para qualquer mudança no app. Mudança visual: imagens de celular e computador antes. IA nova: manter a regra de que valores e nomes de contas não vão para a IA.

## Resumo para o João

O Sallos é o único app achado que junta plantão, quanto cada hospital deve, imposto da empresa, contas e investimentos; os apps de plantão só fazem agenda e ganhos, e nenhum confere se o hospital pagou certo. Onde perdemos: não sabemos sozinhos quando o dinheiro caiu (os grandes ligam ao banco, mas o Mobills tem queixa de falha nisso), não temos widget nem agenda do celular, e não avisamos sozinhos quando uma conta sobe. As melhores ideias novas: mostrar o dia mais apertado do mês, conferir o pagamento do hospital por comprovante, trazer o passado por planilha e responder "dá para cobrir o mês que vem?" no Voice. Não consegui abrir nenhum site: tudo veio de resumos de busca, então preços e detalhes precisam ser conferidos.
