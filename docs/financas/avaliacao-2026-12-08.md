# Avaliação financeira do Sallos, 08/12/2026

Foco: o que mudou nos últimos dias e o que o médico vê no dia a dia. Só leitura do código, nada foi alterado.

## O que NÃO foi verificado
- `node ferramentas/testes/calculos.cjs` **não foi rodado**: esta sessão não tem terminal. Conferi à mão três casos do teste (aluguel de R$ 6.000 = R$ 394,54; pró-labore de R$ 10.000 = R$ 1.584,89; IR anual de R$ 120 mil = R$ 17.487,80) e as contas batem com o código. Rodar o teste continua pendente.
- Regras de 2026 conferidas por busca na internet (consultorias e notícias), não pelo texto oficial no Planalto. Onde isso pesa, está dito abaixo.

## Achados, do mais grave ao menos grave

### 1. ALTA: "Quando posso dar menos plantões?" compara coisas que não são comparáveis e pode animar demais
Onde: `telas/metas.jsx:254`, `:273-282`, `:314-319`; `app.jsx:4217-4232`.
Fato:
- A taxa (10, 12, 13 ou 15% ao ano) é **bruta e sem descontar a inflação**. O plantão (`hospital.liq`) e o gasto são valores **líquidos e de hoje**, e ficam parados por 10 anos (`rendeEm` só cresce com o patrimônio; plantão e gasto nunca sobem).
- Resultado: o rendimento é "antes do imposto" e o plantão "depois do imposto". Nos dois casos o número sai maior que a realidade. Renda fixa paga IR de 15% a 22,5% sobre o ganho (regressivo; fonte: Receita Federal, tabela do IR sobre renda fixa).
- "Parar de vez em 2031" (`:316-318`) soa como previsão. O único aviso ("O que rendeu antes não garante o que vai render", `:335`) fica escondido dentro de "Ajustar a conta", que começa fechado.
Risco: parece promessa de rendimento e orientação individual de vida financeira (CVM).
Certo (proposta, antes → depois):
- Mostrar sempre, sem precisar abrir nada, uma linha fixa abaixo do cartão: "Simulação com os seus números. Não é promessa nem recomendação. Rendimento antes do imposto de renda e sem descontar a inflação."
- Melhor ainda: usar taxa **acima da inflação** (a ideia antiga que o João trocou por ficar "perto da Selic") ou descontar o IR. Exemplo: patrimônio R$ 500.000 a 12% bruto = R$ 4.683/mês. Com IR de 15% sobre o ganho: R$ 3.980/mês. Se o plantão líquido é R$ 1.500, "paga 3,1 plantões" vira "2,7 plantões". Com inflação de 4,5% ao ano, em 10 anos o plantão e o gasto custariam cerca de 55% mais, e o "parar de vez" demoraria bem mais.
- Trocar "Parar de vez" por "Quando o rendimento cobriria suas contas, nesta simulação".

### 2. MÉDIA: taxa "Como rendeu" é esticada para um ano a partir de pouco histórico
Onde: `app.jsx:4224`, `:4230`; usada em `telas/metas.jsx:271-275`.
Fato: com 60 dias de histórico já vale (`dias < 60` é o único corte). `taxaAno` = ganho/média elevado a 365/dias. Dois meses de bolsa boa viram 40% ao ano e esse número é projetado por 10 anos. Além disso, o "rende por mês" de hoje (`porMes = ganho / meses`) e a taxa que faz o patrimônio crescer (`taxaAno`) saem de contas diferentes, então não combinam entre si.
Certo: só aceitar "Como rendeu" com pelo menos 12 meses (ou 6 meses sem anualizar) e limitar a taxa usada na projeção a um teto (por exemplo, o maior dos botões, 15%). Exemplo: ganho de 5% em 60 dias → `taxaAno` ≈ 34%; com teto, 15%.

### 3. MÉDIA: imposto de aluguel/carnê-leão e do pró-labore calculados sozinhos, sem somar outras rendas
Onde: `app.jsx:8358-8360` (`irMensal` chama `irrfMensal2026(base, 0)`), `:9602-9611`.
Fato: cada rendimento é calculado como se fosse o único. Um médico com salário CLT ou pró-labore **e** aluguel soma tudo na mesma tabela progressiva, e a redução da Lei 15.270 depende da renda total do mês. Para quem ganha acima de R$ 7.350, o erro é menor (a redução é zero); para quem fica entre R$ 5.000 e R$ 7.350 somando tudo, o app pode dizer R$ 0 de carnê-leão e a Receita cobrar.
Hipótese (não testada com dados): afeta pouca gente, mas é justamente o médico com dois tipos de renda.
Certo: avisar no cartão "Estimativa com este rendimento sozinho. Se você tem outras rendas, o imposto pode ser maior" (texto curto dentro do formulário, como o João gosta) ou somar as rendas do mês.

### 4. MÉDIA (para poucos): lucro presumido depois da LC 224/2025, vigência e exceções não confirmadas
Onde: `app.jsx:9588`, `:9645-9647`.
Fato: o app aplica +10% sobre a presunção na parte da receita acima de R$ 5 milhões por ano, para IRPJ e CSLL, desde janeiro. A conta (`32 × (1 + 0,1 × excedente)`) está certa como mecânica.
Dúvidas (da busca, fonte secundária: IOB e Judit, via resumo): (a) para a CSLL a vigência seria só a partir de abril de 2026 e o limite do ano seria R$ 3,75 milhões, não R$ 5 milhões; (b) não consegui confirmar se serviço hospitalar (8% e 12%) fica de fora do acréscimo; (c) há decisão de primeira instância afastando o acréscimo para uma clínica médica. **Não verificado** no texto oficial (LC 224/2025, arts. 4º e 5º, e IN RFB 2.306/2026).
Certo: confirmar com o contador antes de mudar. Hoje só atinge empresa com mais de R$ 5 milhões de faturamento, então é raro entre médicos.

### 5. BAIXA: "Ainda pode vender R$ X este mês sem imposto" soa como orientação
Onde: `telas/investimentos.jsx:341`.
Fato: a regra da isenção está certa (vendas de ações em swing trade até R$ 20 mil no mês; acima disso, 15% sobre o lucro; Receita Federal, "Renda variável"). Mas a frase "ainda pode vender" empurra a pessoa a decidir por causa do imposto.
Certo: "Falta R$ X para chegar ao limite de R$ 20 mil de vendas no mês." Também: "Passou do limite: o lucro paga 15%" só vale se houve lucro; com prejuízo no mês não há imposto. Sugestão: "Passou do limite: se houve lucro nas ações, ele paga 15%."

### 6. BAIXA: dividendos e FII descritos como "isentos" sem a condição
Onde: `app.jsx:11370` (comentário), `:8364` (texto de receita "Dividendos"), `:3205` (etiqueta "isento" nas receitas fixas de dividendos).
Fato: dividendos de empresas são isentos até R$ 50 mil por mês da mesma empresa; acima disso, retenção de 10% sobre o total (Lei 15.270/2025; o app já explica isso em `:8364`, certo). Mas a etiqueta "isento" em `:3205` aparece sempre. Rendimento de FII é isento para pessoa física só se o fundo é negociado em bolsa, tem mais de 100 cotistas e a pessoa tem menos de 10% das cotas.
Certo: etiqueta "dividendos" sem "isento", ou "isento até R$ 50 mil/mês". Imposto mínimo anual para renda acima de R$ 600 mil (também Lei 15.270) não existe no app; vale citar na Ajuda, sem calcular.

### 7. BAIXA: "Rendimento por ano" (dividend yield) tem rótulo que confunde
Onde: `telas/investimentos.jsx:476-483`; conta em `supabase/functions/fundamentos/index.ts:80-103`.
Fato: a conta está coerente: proventos com data com no ano ÷ média dos fechamentos mensais do ano, preço sem ajuste e provento da época (os dois na mesma base, sem distorção por desdobramento). Pontos de atenção: (a) é **bruto** (JCP entra sem os 17,5%); (b) o ano atual ("até agora") tem poucos proventos contra preço médio parcial e pode parecer queda; (c) "rendimento" e "média de N anos" lidos por um leigo viram expectativa.
Certo: título "Quanto pagou por ano, em % do preço"; nota curta dentro do quadro: "Antes do imposto. O que pagou antes não garante o que vai pagar."

### 8. BAIXA: comentário e código de `qtdNaData` não dizem a mesma coisa
Onde: `app.jsx:11384-11385` e `:11388`.
Fato: o comentário diz que a posição inicial importada "conta desde sempre, seja qual for a data do lançamento", mas a linha 11385 só soma o ajuste com `i.date <= dia`, e a janela de 180 dias só vale para `posicaoInicial` comum. Se um dia a posição vier só como `ajuste` com `qtyAj`, dividendos anteriores à data do lançamento não entram (o que é seguro), mas o texto da Ajuda (`:1772`) fala só de 6 meses.
Hipótese: pode ser intencional. Sugiro ajustar o comentário para não enganar a manutenção. Sem impacto de conta hoje.

### 9. INFORMAÇÃO: não verificado, desconto simplificado do IR anual de 2026
Onde: `app.jsx:9695` (`IR_SIMPLIFICADO_LIMITE = 16754.34`).
Fato: o limite de R$ 16.754,34 vale para o ano-calendário 2025. Para 2026 (declaração de 2027) achei fontes que divergem (mantém R$ 16.754,34, ou R$ 17.640 pela Lei 15.329/2026). Não consegui confirmar na fonte oficial. A redução anual de R$ 2.694,15 e a fórmula `8.429,73 − 0,095575 × renda` batem com o que conheço da Lei 15.270, mas também sem fonte primária lida agora.
Certo: conferir na instrução da Receita antes do IR 2027 e anotar a data da conferência no código.

## O que está certo (conferido)
- **JCP:** retenção de 17,5% a partir de 1º/01/2026 (LC 224/2025, art. 8º, altera o art. 9º, § 2º, da Lei 9.249/1995). Vale pela data do **pagamento**, não da aprovação, e o app usa a data de pagamento (`app.jsx:11371`, `0,825` se `pag >= 2026-01-01`, `0,85` antes; data ainda sem dia marcada usa 17,5%). Fontes: [Nota Cetad/Receita Federal 009/2026](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/estudos/notas-cetad/notas-tecnicas/2026/nota-cetad-coest-no-009-2026), [B3, OC 026/2025](https://www.b3.com.br/data/files/0F/23/BA/E4/1117B9105B12E5A9AC094EA8/OC%20026-2025-VPE%20ATUALIZACAO%20NA%20TRIBUTACAO%20DE%20JCP%20DE%20CONTRATOS%20FUTUROS%20E%20OPCOES%20A%20PARTIR%20DE%202026_PT.pdf), conferidas em 08/12/2026. O rótulo no detalhe do dividendo calcula a % pelos números (`investimentos.jsx:473`), então mostra "17,5%" sozinho.
- **Onde ainda aparece "15%":** `app.jsx:11370-11371` (JCP de 2025 e antes, certo), `telas/investimentos.jsx:341` (ações acima de R$ 20 mil, certo), `:1231` (exterior, 15% na declaração anual, certo pela Lei 14.754/2023), `app.jsx:9654` (IRPJ do presumido, certo). **Nenhum "15%" velho de JCP sobrando.**
- **Dividendos:** retenção de 10% acima de R$ 50 mil/mês por empresa (`app.jsx:9587`, `:9678`) bate com a [Lei 15.270/2025](https://planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm) (incide sobre o total, não só sobre o excedente).
- **Data com (`qtdNaData`):** conta compras até o dia da data com, inclusive (`i.date <= dia`), que é a regra da B3. JCP e rendimento comparados só com o mesmo tipo (`calcProventos`, `:11408`).
- **Imposto das vendas (`impostoVendas`, `app.jsx:11482-11525`):** ações swing 15% com isenção até R$ 20 mil de vendas; ETF 15% sem isenção; day trade 20%; FII 20%; prejuízo de ações e ETF se compensam, day trade e FII ficam separados; DARF 6015; vence no último dia útil do mês seguinte (feriados, Carnaval, Sexta-feira Santa e Corpus Christi tratados em `feriadosBR`); abaixo de R$ 10 soma no mês seguinte. Tudo coerente com a regra da Receita (fonte: Receita Federal, "Renda variável", conferido de memória e não relido hoje; a rodada de 26/11 não trata disso). Limitações já avisadas no cartão (`:360`): sem custos da nota e sem IR retido na fonte. Cripto não entra (ok).
- **Imposto do médico 2026:** tabela mensal do IRRF (`:9585`) e desconto simplificado de R$ 607,20 (`:9586`), redução da Lei 15.270 até R$ 5.000 e entre R$ 5.000 e R$ 7.350 (`:9608-9609`), teto do INSS R$ 8.475,55 e salário mínimo R$ 1.621 (`:9583`), tabelas do Simples Anexos III e V (`:9580-9581`), Fator R de 28%, lucro presumido (8%/12% hospitalar, 32%, PIS 0,65%, Cofins 3%, CSLL 9%, adicional de 10% acima de R$ 20 mil/mês) e a tabela anual (= mensal × 12) estão certos.

## Resumo para o João (simples)
- O que mais merece atenção: o cartão "Quando posso dar menos plantões?". Ele soma rendimento antes do imposto e sem inflação, e compara com plantão já líquido. O resultado fica animador demais, e "Parar de vez em 2031" parece promessa. Proposta: aviso fixo visível e conta mais prudente.
- Os impostos dos dividendos (JCP em 17,5% desde janeiro), das vendas na bolsa e do médico (Simples, presumido, pró-labore) estão certos. Não sobrou "15%" velho de JCP.
- Pontos pequenos: texto "ainda pode vender X sem imposto", etiqueta "isento" em dividendos e o nome "Rendimento por ano".
- Falta rodar o teste de contas (esta sessão não tinha terminal) e confirmar com a Receita o limite do desconto simplificado do IR anual de 2026.
