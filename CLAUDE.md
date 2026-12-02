# Sallos: como trabalhar neste projeto

O Sallos (antigo Mediplan) é um app de finanças para médicos. Ele organiza plantões, hospitais, contas, impostos e investimentos. O dono é o João, médico no Brasil, que não é programador.

## Regras do João (sempre)

- **Responda em português do Brasil**, de forma direta e simples. O médico não entende de contabilidade nem de programação, então nada de jargão.
- **Antes de publicar, mande imagens para ele validar** (celular e computador). Só publique depois do "ok", "pode" ou "faça". Em mudanças de visual, mostre primeiro só a frente (imagens), sem publicar.
- Ao terminar, diga em poucas linhas o que mudou e onde ver. Não liste passos técnicos.
- **Nunca** use chave secreta (`sb_secret`, `service_role`) no app, nem digite senha, token ou chave. Quem coloca segredos é o João, no painel do Supabase.
- Arquivos de exemplo que ele mandar (faturas, prints, notas) servem só para ensinar o app. Não entram no app nem no repositório. Apague a cópia de trabalho no fim.
- Não compartilhe o e-mail dele.
- Os dados de cada pessoa ficam no aparelho dela e, se ela quiser, na nuvem dela (Supabase do projeto).

## Estrutura

- `app.jsx`: o app inteiro (React, um arquivo só). É o código-fonte; edite aqui.
- `app.js`: o app montado a partir do `app.jsx`. **Não edite à mão**: gere com `npm run build`.
- `index.html`: abertura com a marca (splash), o esqueleto de carregamento e o carregamento do app.
- `service-worker.js`: deixa o app funcionar como aplicativo e sem internet. Desde 26/11/2026 abre na hora com a cópia guardada (página + `app.js?v=`) e busca a nova por trás; o app pergunta a versão guardada (`sallos-checar`) e mostra "Nova versão do Sallos pronta" com Atualizar.
- `fontes/` (Manrope e Inter em woff2) e `libs/` (jsPDF, supabase-js e, desde 27/11/2026, os leitores do Importar: pdf.js 3.11.174, xlsx 0.18.5 e tesseract.js 5.1.1 com o núcleo e o português `tessdata-por-best-int`): guardados no próprio app, sem Google Fonts nem CDN no app. O service worker guarda `libs/` numa gaveta própria (`sallos-libs-1`) que não é apagada nas atualizações; PDF e planilha são baixados na instalação, a leitura de foto no primeiro uso.
- `manifest.json`, `sallos-*.png`: ícones e dados de instalação.
- `conheca/`: página de apresentação (sallos.com.br/conheca), com imagens e o vídeo de demonstração. Nova em 29/11/2026: menu (Como funciona, Recursos, Planos, Perguntas), herói com computador e celular e balões animados, faixa de confiança (só fatos), o problema, 3 passos, recursos com celular fixo que troca de tela ao rolar, "E mais", vídeo, **planos** (Grátis: até 3 hospitais e 12 meses de histórico; Completo: "Em breve", assinatura mensal, com impostos, investimentos, importar; aviso de que no lançamento tudo está liberado. **Os limites ainda não existem no app.**), perguntas e chamada final. Fontes locais (`../fontes`). Botões: "Criar minha conta", "Começar gratuitamente". Listas em `conheca.py` (DORES, RECURSOS, MAIS, PLANOS, FAQ); fotos por `capturar-telas.cjs` (inclui `n-analise` e `pc-inicio`). O vídeo ainda é o de 23/11 (o João pediu para segurar). A página é gerada: edite `ferramentas/paginas/conheca-molde.html` (visual) e a lista `CAPS` em `ferramentas/paginas/conheca.py` (recursos) e rode `python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html`.
- `schema.sql`: tabelas, regras de acesso, pasta de notas e tarefas automáticas do Supabase.
- `supabase/functions/cotacoes/index.ts`: cópia da função da central de cotações (a que roda está no Supabase).
- `privacidade/` e `termos/`: Política de privacidade e Termos de uso (sallos.com.br/privacidade e /termos). São geradas por `ferramentas/paginas/gerar.py` (rode `python3 ferramentas/paginas/gerar.py .` na raiz). O e-mail de contato e o responsável entram pelas variáveis `CONTATO` e `RESP`.
- `CNAME`: domínio sallos.com.br (GitHub Pages).
- `ferramentas/`: montagem (`build.mjs`), testes automáticos, dados fictícios e a gravação do vídeo de demonstração. Veja `ferramentas/LEIA-ME.md`.
- `_config.yml`: tira do site as pastas de trabalho (`ferramentas`, `docs`, `scripts`, `supabase` etc.). O site publica só o app, `conheca/`, `privacidade/` e `termos/`.
- `.claude/`: equipe de agentes (`agents/`), comandos (`skills/`), proteções (`hooks/guarda.py`) e `settings.json`.
- `docs/`: anotações da equipe (`docs/agentes/`: guia, protocolo, situação, pendências e decisões) e relatórios de cada agente.
- `scripts/validar-agentes.mjs`: confere a configuração da equipe.
- `privado/`: fora do Git. Números do negócio e relatórios sensíveis.

## Montar e publicar

1. Na primeira vez: `npm install`.
2. Depois de editar o `app.jsx`: `npm run build`. Isso gera o `app.js` e troca a versão no `index.html` e no `service-worker.js`, para os celulares baixarem a versão nova.
3. Teste (veja abaixo) e mande as imagens para o João.
4. Com o ok dele: commit e push no `main`. O GitHub Pages publica em sallos.com.br em 1 ou 2 minutos.
5. Confira que o site no ar tem a versão nova (o `app.js?v=` no index.html).

O aviso de `history12` duplicado na montagem é antigo e não atrapalha.

## Testes que sempre fazer

- `node ferramentas/testes/larguras.cjs`: confere as larguras **344 px** (Galaxy Z Fold fechado), 360, 390, **412** (celular do João), 430, 600, 690 (Fold aberto) e 1440 (computador), nos temas claro e escuro, nos modos Simples e Completo e no guia de pessoa nova. Tem que terminar com "Tudo certo".
- `node ferramentas/testes/offline.cjs`: app com o service worker ligado: abre sem internet, com as fontes, e mostra "Nova versão" quando há versão nova.
- `node ferramentas/testes/importar-offline.cjs`: leitores do Importar (PDF, planilha e foto) carregam do próprio app e funcionam sem internet.
- `node ferramentas/testes/fatura.cjs`: fatura fictícia em CSV (`ferramentas/dados/fatura-teste.csv`, formato C6): categoria do banco, luz/água/veterinário, "Revisar compras em Outros" e aprendizado da loja.
- `node ferramentas/testes/voltar-plantao.cjs`: gesto voltar fecha o cadastro de plantão (não sai do app) e salvar volta ao calendário (`useVoltar`).
- `node ferramentas/testes/toque-graficos.cjs`: toque com o dedo nos gráficos (344 px) marca o mês certo.
- `node ferramentas/testes/nota-exterior.cjs` e `dolar-exterior.cjs`: nota americana (Apex/Nomad) e dólar do dia de cada compra.
- `node ferramentas/testes/calculos.cjs`: contas de dinheiro (imposto, pró-labore, Simples, presumido, IR anual, metas, férias).
- `node ferramentas/testes/nuvem.cjs`: testa a nuvem com um Supabase de mentira (envio, download só do que mudou, mudança sem internet, excluir conta). Rode sempre que mexer na sincronização.
- `node ferramentas/testes/telas.cjs simples` (ou `completo`, `novo`): fotos das telas em `ferramentas/saida/` para mandar ao João. Olhe as fotos antes de mandar.
- Nada pode sair da tela na horizontal. Números grandes não podem ficar cortados.
- Use só os dados fictícios de `ferramentas/dados/teste.json` (Hospital Central, UPA Norte, Hospital São Lucas). Nunca dados reais do João.
- Para simular à mão: grave em `localStorage` a chave `mediplan-data-v2` e `mediplan-cloud-skip` = `1`.

## Dados e nomes que não podem mudar

- As chaves do `localStorage` começam com `mediplan-` (ex.: `mediplan-data-v2`, `mediplan-tema`). **Não renomeie.**
- Notas fiscais: banco `mediplan-anexos` no aparelho (IndexedDB) e pasta privada `notas` no Supabase.
- `cotacoes.__hist`: um registro por dia do valor da carteira (gráfico de patrimônio).
- `cotacoes.__USD` e `__USDauto`: cotação do dólar.
- `contab.catAprendida`: categoria que a pessoa escolheu para cada loja da fatura do cartão. Desde 27/11/2026 vale também na prévia do Importar, e escolher a categoria ali (ou no quadro "Revisar compras em Outros") muda todas as compras da mesma loja e fica aprendido. Quando o nome não diz nada, o app usa a coluna "Categoria" do CSV do banco (`catDoBanco`).
- `contab.modoApp`: `"simples"` ou `"completo"`. Sem valor: quem já tem dados fica no Completo; quem não tem vê o guia de abertura.
- `contab.ferias`: lista de férias salvas (`{ id, ini, fim }`, datas `AAAA-MM-DD`).
- `contab.eventos`: eventos do calendário fora dos plantões (`{ id, data, titulo, hora, nota }`, data `AAAA-MM-DD`, hora `HH:MM` ou vazia).
- `mediplan-guia` (`novo`/`antigo`) e `mediplan-guia-off`: cartão "Primeiros passos", só para quem começou agora.
- `mediplan-sync-cursor`: até quando o aparelho já baixou da nuvem (`{ u: conta, t: data }`). Com ele, o app baixa só o que mudou (`pullChanges`); sem ele, baixa tudo (`pullFromCloud`).
- `mediplan-resumo-visto`: mês (`AAAA-MM`) cujo resumo a pessoa já fechou.
- `cobrarWhats` dentro de cada vínculo (hospital): WhatsApp do financeiro, salvo pelo botão Cobrar.
- `mediplan-uso-fila`, `mediplan-uso-id`, `mediplan-uso-off`: contagem anônima de uso das telas (a pessoa pode desligar em Ajustes → Privacidade). Também vão `_modo:simples`/`_modo:completo` (modo do dia), `_m:guia`, `_m:plantao`, `_m:conta`, `_m:recebi`, `_m:indicou` (primeiros passos, uma vez por aparelho, controlados por `mediplan-uso-marcos`) e as telas internas `ferias`, `vale`, `metaplantoes`.
- `mediplan-vibrar-off`: vibração desligada (Configurações › Aparência).
- `mediplan-lembrete-carteira`: mês (`AAAA-MM`) em que a pessoa tocou "Já coloquei" no lembrete "Hora de atualizar a carteira" (Hoje, modo Completo). O lembrete some também quando entra investimento no mês; nos lembretes do celular, chega no dia 1.
- `mediplan-convite-lembrete`, `mediplan-convite-colega`: convites da Hoje já dispensados.

## Como o app está organizado (novembro de 2026)

- **Celular:** barra de baixo com Hoje, Plantões (Agenda e Recebimentos), botão +, Contas e Mais (Investimentos, Metas, Contabilidade, Importar e "Vale a pena?"). No modo Simples, **Metas** fica no lugar do Mais, e "Vale a pena?" fica no topo da tela de Metas. **Computador:** barra lateral com as mesmas telas, incluindo Importar e "Vale a pena?".
- **Botão verde +:** só lançamentos (plantão, cargo, receitas, despesa). **Configurações só pela engrenagem** do topo (a bolinha da nuvem é só indicador).
- **Contas** (28/11/2026, `OrganizacaoTab parte="topo"`): três caixinhas que abrem ao tocar (`cxAberta`): **Recebi** (só o que já caiu, anel do % do mês), **Contas** (o que falta pagar) e **Livre** (caiu − pagas − investido − contas que faltam; verde). Abaixo, "Esta semana" com os 7 dias clicáveis (`diaSel`): mostra as contas do dia com "Paguei" (também antecipado) e "Paga" para desfazer. A lista "Todas as contas" tem barra "N de M pagas" e as pagas numa gaveta; no celular, tocar no nome edita (sem lápis). Os botões "Até agora"/"Mês inteiro" e "O que pagar agora" saíram. No fim, "Sobra mês a mês" (`parte="rodape"`). O endereço antigo `organizacao` leva para Contas.
- **Relatórios foi removido** (22/11/2026): os insights ficam numa faixa que abre e fecha logo abaixo dos avisos (`InsightsCaixa`), "Sobra mês a mês" fica em Contas, o PDF do mês na Hoje. O endereço antigo `visao` leva para a Hoje.
- **Contabilidade** (no celular, título "Impostos"): abas Este mês (cartão verde com o imposto do mês e quanto já foi separado, "Guias para pagar" com "Paguei", "Separe do que recebeu", e as gavetas "De onde vem o imposto" e "Ajustar os impostos"), Notas ("Notas do mês" com "Emiti" e o relatório do contador) e IR do ano.
- **Modo Simples e modo Completo** (`OCULTAS_SIMPLES`, `ModoEscolha`): os dados são os mesmos; o Simples esconde investimentos, contabilidade e importar, e mostra o mês em três números (entra, sai, sobra) mais "Separe R$ X para o imposto". A troca fica só em Configurações → Modo do app.
- **Guia de abertura** (`BoasVindas`, `BV_PASSOS`): 11 telas (29/11/2026: SD/SN e edição, caminho do dinheiro, análise com indicadores e a tela "Ficou com dúvida?" da Ajuda, `BvIluAjuda`) com todas as funções (inclusive Cobrar, Contas em 3 passos e o resumo do mês) (cada uma diz em qual modo existe) e a escolha do modo no fim. Só aparece para quem não tem dados e depois que a nuvem terminou de baixar.
- **Tela Hoje no celular** (26/11/2026, `hojeNovo` no `DashboardTab`, Completo e Simples, mês atual): cumprimento grande; cartão verde com "Saldo em caixa" e "Previsto no fim do mês" (saldo + falta receber − falta pagar) e os 3 anéis do mês (`HojeAneis`: recebido, contas pagas e investido; no Simples o 3º é "Sobrou até agora"); bilhete do próximo plantão (`ProximoPlantao`, de `hojeInfo.proximo`, plantões e escalas); "Para confirmar" em pilha, um por vez (`ParaConfirmar`: "Caiu na conta"/"Paguei", "Ainda não" manda para o fim, "Cobrar" se atrasado, "Ver tudo"); avisos e insights; "Seu mês" com 4 blocos escolhidos em Editar (`HojeBlocos`, `contab.hojeBlocos`; o bloco "Patrimônio investido" mostra só os investimentos, sem o caixa, a pedido do João). Os outros meses usam o mesmo visual com os números do mês escolhido (`aneisMes`): à direita do saldo aparece a sobra do mês, e o próximo plantão e "Para confirmar" só aparecem no mês atual. O computador usa o layout antigo (`HojeCard`, `PagarAgoraMini`).
- **Hoje mais limpa** (29/11/2026, opção B escolhida pelo João): no celular, o cartão do topo tem só o saldo em caixa (sem centavos e sem "Previsto no fim do mês") e os 3 anéis com nome e valor em R$ (tocar num anel ou na linha mostra a % no meio e "X% de R$ Y" na linha, `sel` em `HojeAneis`; sem %, sem "de R$ X" e sem a frase "Caiu, pagou, sobrou"); próximo plantão numa linha (`hj-lin`); "Para confirmar" é uma pergunta por vez ("Caiu na conta?"/"Pagou esta conta?" com Sim, Cobrar se atrasado, "Mais N para confirmar" abre a lista); "Seu mês" com no máximo 2 blocos. Avisos e insights ficam no fim, acima do PDF, no celular e no computador (`desk-fim`).
- **Resumo do mês que passou** (`ResumoMes`): na Hoje, do dia 1 ao 7, com entrou, contas, investiu (só no Completo), sobrou, ganho por hora e o hospital que pagou melhor. Fecha no X.
- **Cobrar pelo WhatsApp** (`CobrarSheet`): botão nos recebimentos atrasados (Hoje e Plantões › Recebimentos). Lista o que está atrasado no hospital, guarda o WhatsApp do financeiro e abre a conversa com a mensagem pronta (`wa.me`).
- **Excluir minha conta e meus dados** (`cloudActions.excluirConta`): em Configurações › Nuvem e conta. Apaga as notas na pasta `notas`, as linhas de `records`, chama `excluir_minha_conta()` e limpa o aparelho.
- **Plantão SD/SN e edição no calendário** (28-29/11/2026): o plantão guarda `periodo` ("SD" 12h de dia, 7h às 19h; "SN" 12h à noite, 19h às 7h), escolhido no cadastro (calendário e botão +); o calendário mostra SD/SN no dia e o bilhete da Hoje mostra o horário (`PERIODO_HORA`). Tocar num plantão do dia abre a edição (valor, turno, horas, cor do hospital via `corDoVinculo`, apagar; `ajustarPlantao`). Cargo fixo do dia: turno e horas só daquele dia (`vinculo.escalaAjuste["slot|data"]`, `ajustarEscalaDia`), cor e "Não trabalhei". O gesto voltar fecha cadastro e folha (`useVoltar`); salvar fecha e volta ao calendário.
- **Lançar e apagar plantão** (29/11/2026): ao tocar num dia, "Lançar plantão neste dia" traz um botão por hospital (os 4 mais usados, `rapidos`, `lancarRapido`) que lança na hora um plantão igual ao último daquele hospital, mais "Outro plantão"; cada plantão do dia tem lixeira (`apagarRapido`, `onRestaurarPlantao`), tudo com Desfazer. O cadastro de plantão (dia do calendário e botão +, `PlantaoAddForm`) é enxuto: hospital em botões (o mais usado já marcado; valor e turno do último vêm preenchidos), turno SD/SN/24h/Outro, valor e "Mais opções" (imposto, quando recebe, repetição); hospital novo pede imposto e forma de receber. Teste: `node ferramentas/testes/calendario-rapido.cjs`.
- **Dia fixo de pagamento** (29/11/2026): prazo negativo = "todo dia N do mês seguinte" (`pagEm`, ex.: `prazoDias: -15`); vale em `prazoPadrao` do hospital e no `prazoDias` de cada plantão; `PrazoPicker` tem "Dia fixo do mês". Mudar o prazo do hospital refaz a data dos plantões ainda não recebidos. Teste: `node ferramentas/testes/pagamento-dia-fixo.cjs`.
- **Calendário do computador** (29/11/2026): cada plantão escrito com a cor do hospital (`cl-plt`, clicar abre a edição), "Pagamento Hospital X" em verde (um por hospital por dia, com "(N plantões)") e contas em vermelho, sem + e −. **O celular fica como era** (bolinhas e horas), a pedido do João. `contab.semanaSegunda`: calendário começando na segunda (Configurações › **Calendário**, linha própria com prévia, `CalendarioCfgCard`), nos dois.
- **O que aparece no calendário** (29/11/2026, `contab.calMostra`, Configurações › Calendário): "tudo" (plantões, pagamentos e contas; no topo do computador, "Sobra do mês") ou "plantoes" (só plantões; no topo, "Plantões do mês", líquido de imposto). Com "plantoes", o calendário recebe o dinheiro vazio (`fluxoCal`).
- **Editar plantão: só este ou todos** (29/11/2026, `aplicarATodos`): na edição do plantão, "Valer para quais plantões?" com "Só este" e "Todos de Hospital X (N)", que leva valor, turno, horas e prazo para os plantões do hospital ainda não recebidos (e para o plantão fixo), com Desfazer. Teste: `node ferramentas/testes/editar-todos.cjs`.
- **Cadastros padronizados** (29/11/2026): cargo fixo (`VinculoForm` tipo mensal, `#cargo-form`) no padrão do plantão (função e forma em botões, valor, dia, imposto; prazo, escala, 13º/férias e cor em "Mais opções"). "Como o dinheiro chega até você?" é um só componente em todo o app (`FormaPicker`, `FORMAS_BREVE`: três opções curtas) e o imposto tem sempre o rótulo "Imposto da sua empresa (%)" com "Sugerido: X%" (`imp-campo`). Cargo fixo pelo calendário: "Lançar neste dia" anota as horas (`lancarCargo`, presença), tocar no cargo abre "Editar cargo" no próprio dia (`cargoEdit`), lixeira com Desfazer. Teste: `node ferramentas/testes/cargo-calendario.cjs`. Gesto voltar: volta para a tela anterior em todo o app (`goTab` empilha em `voltarPilha`) e fecha menus e janelas; teste `voltar-telas.cjs`.
- **Ocultar valores** (29/11/2026): modo discreto (`DISCRETO`, `mediplan-discreto`); botão "Ocultar valores" (`EyeBtn`, `.olho-pag`) no topo de Hoje, Agenda, Recebimentos, Contas, Metas, Impostos e Investimentos no celular; no computador, olho na barra de cima (`tb-olho`). `fmtBRL`, `fmtCurto`, `fmtUSD`, `fmtEixo` e os eixos do patrimônio escondem; valor novo em R$ tem que usar esses formatos.
- **Calendário:** no celular, arrastar o dedo para o lado troca o mês. **Eventos** (`contab.eventos`): "Adicionar neste dia" › Evento; aparecem em roxo no calendário e no dia, com editar e apagar.
- **Apagar plantões de um hospital** (`ApagarPlantoesSheet`, `apagarPlantoesDe`): em Recebimentos, no grupo do hospital, ou no plantão aberto no calendário ("Apagar vários de..."). Opções: de hoje em diante ou todos; encerra o plantão fixo; tem Desfazer.
- **Férias** (`FeriasSheet`, `resumoFerias`): botão no calendário. Mostra os plantões para passar, quanto deixa de receber e, pelo mês em que o dinheiro cairia, se as contas continuam pagas. Salva no calendário (dias em azul) e pode tirar os plantões da agenda (com Desfazer).
- **Vale a pena esse plantão?** (`ValePlantao`): no menu Mais (no Simples, na tela de Metas) e na barra lateral do computador.
- **Cripto** (categoria `Cripto`, `CRIPTO_MOEDAS`: BTC e ETH): quantidade + valor pago; a cotação em reais vem de `buscarCripto` (AwesomeAPI, e CoinGecko se falhar) ao abrir o app, ao voltar para ele e a cada 5 minutos, e fica em `cotacoes.BTC`/`cotacoes.ETH` (`__CRIPTOem` = quando).
- **Renda fixa usa o valor digitado** (23/11/2026): o preço automático do Tesouro e a estimativa pelo CDI foram retirados a pedido do João (ficou desconfigurado). A Renda Fixa e a Reserva mostram só o valor investido (sem "Valor atual", sem cotação e sem ganho/perda): em `positions`, `value = cost` para `ehRendaFixa`, e cotações antigas guardadas para esses títulos são ignoradas. Um efeito no App limpa lançamentos antigos com `td`/`cdiPct` (tira o vínculo, zera a quantidade e apaga a cotação automática). As tabelas `tesouro_precos` e a função `rendafixa` continuam no Supabase; `cdi_diario` e `ipca_mensal` são usadas na comparação com índices.
- **Renda fixa: corrigir o valor investido** (23/11/2026): no cartão do título, "Valor investido" é editável (`ajustarInvestido`), gravando um lançamento `tipo: "ajuste"` com `ajuste` = diferença e `price` = novo total; conta como carteira inicial (`ajustesPM`), não como aporte nem ganho. No Importar (print, PDF, colar), `nomeRendaFixa` reconhece Tesouro/CDB/LCI/LCA pelo nome (`rf: true`); se o título já existe (`chaveRF` igual), o `commitPrint` corrige com um ajuste em vez de somar; novos entram pelo valor investido.
- **Remover um ativo sem ser venda** (24/11/2026, `removerAtivo`): botão "Remover" no cartão aberto do ativo, com confirmação na própria tela; apaga todos os lançamentos daquele ativo (mesma categoria e nome), com "Desfazer". Não conta como venda nem mexe no caixa.
- **Topo e Ajuda** (29/11/2026; no celular o mês aparece curto, "Nov", e a bolinha da nuvem fica antes do título, para o título caber): o topo mostra a seção (`SECAO_TOPO`: Dia a dia, Patrimônio, Ferramentas, Sua conta) acima do título e, no computador, o ícone da tela; à direita, mês, botão **Ajuda** e engrenagem. O aviso "Salvo só neste aparelho" no topo foi recusado pelo João (não pôr). A Ajuda (`AjudaSheet`, lista `AJUDA` e `AJUDA_CATS`) tem perguntas com passo a passo numerado, busca, botão para abrir a tela e "Rever o tour de abertura" (`BoasVindas rever`, sem escolher o modo). Mudou uma função? Atualize a resposta na lista `AJUDA`.
- **Patrimônio, valores e clique** (29/11/2026): valores redondos ao lado das barras (`pat-yl`). No computador, clicar numa barra mostra o valor do mês (`pat-hit`, `pat-bal`) e clicar de novo fecha; no celular continua sem toque.
- **Patrimônio e índices** (28/11/2026, `PatrimonioCard`): no Resumo, barras por mês (aplicado embaixo, ganho ou perda em cima) e os números da carteira, CDI, IPCA e Ibovespa, sem curvas (o João achou poluído). Na aba Evolução, `PatrimonioCard modo="comparar"`: curva da carteira (rendimento sem dinheiro novo) e, ao tocar em cada índice, a curva dele (vários ao mesmo tempo). Dados: `cdi_diario`, `ipca_mensal` e BOVA11 em `precos_hist` (`carregarBench`, `mediplan-bench`). O patrimônio é só visualização (sem toque nos meses, pedido do João): mostra sempre o mês atual. Nos outros gráficos, vale onde o dedo pousou (`useArrasto`, arrasto só acima de 10 px) e tocar de novo desmarca.
- **Variação da carteira** (Investimentos › Ativos): no cartão Carteira, "Variação total" (desde a compra) e "Hoje" (ou "Último pregão"), em R$ e %; cada classe mostra o ganho/perda com %. O "Hoje" usa `cotacoes.__ANT` (`{ ticker: { a: fechamento anterior, d: AAAA-MM-DD } }`), que vem da coluna `anterior` da central de cotações (bolsa) e da variação de 24 h da cripto. Sem dados da bolsa, a linha "Hoje" não aparece.
- **Tabela de investimentos** (28/11/2026, Investimentos › Ativos, `AtivoLogo`, `PillVar`): todas as classes (Ações, FII, ETF, Renda Fixa, Reserva, Cripto, Exterior) na mesma tabela; topo branco (o João não quis verde) com anel da fatia da carteira, Ativos, Valor total, Hoje, Rentabilidade e % na carteira; no computador, colunas Quant., Preço médio, Preço atual, Hoje, Rentabilidade (preço atual contra o preço médio, sem proventos), Saldo e % Carteira (com barrinha); no celular, logo, quantidade e PM, saldo e selo verde/vermelho. Logos redondas guardadas em `logos/` (304 SVG baixados de icons.brapi.dev; lista em `LOGOS`); sem logo, mostra as letras do código. O service worker guarda `logos/` na gaveta `sallos-libs-1`.
- **Dividendos** (28/11/2026, aba em Investimentos, `DividendosTab`, `calcProventos`, `qtdNaData`): só a partir do primeiro mês de uso (primeiro plantão, conta ou receita, `inicioUsoInv`); proventos da função `proventos` (B3) de cada ação/FII/ETF × quantidade na data com (posição inicial conta desde sempre), JCP com 15% a menos, guardados 12 h em `mediplan-prov`. FIIs com rendimento do mês ainda não anunciado ganham estimativa (último valor × cotas de hoje, marcada "estimado"). Os já pagos entram sozinhos em Recebimentos (grupo "Dividendos", `tipo: "provento"`), desligável por `contab.provRecebimentos`; meta em `contab.metaDividendos`. Abas de Investimentos: Resumo, Ativos, Evolução, Dividendos, Lançamentos.
- **Exterior em dólar** (28/11/2026): cada lançamento guarda `fx` (PTAX de venda do dia, Banco Central; AwesomeAPI se falhar; fim de semana usa o último dia útil). Preço médio e rentabilidade em dólar; custo em reais pelo dólar de cada compra (fixo); valor de hoje pelo dólar de hoje; o cartão mostra "Efeito do dólar". `valorInvBRL` converte aportes. Teste: `node ferramentas/testes/dolar-exterior.cjs`.
- **Segmento dos FIIs** (`FII_SEG`, `FII_GRUPO`): Tijolo, Papel, Híbrido, Fundo de fundos ou Fiagro, mais o segmento, na Análise completa.
- **Configurações › WhatsApp de cobrança** (`CobrancaCard`): o `cobrarWhats` de cada hospital.
- **Análise completa de ação ou FII** (`AnaliseAtivo`, `carregarAnalise`): botão "Análise completa" no cartão aberto do ativo (Ações e FII). Tela cheia com último preço, valor da posição, valorização 12 meses, proventos 12 meses (%), mínima e máxima de 52 semanas (máxima/mínima do dia), gráfico 1M/6M/12M e proventos (último, "A receber"/"Pago", data com, pagamento, "com suas N cotas", por mês e lista). Lê `precos_hist` direto e a função `proventos`.
- **Buscador de papéis** (29/11/2026, `BuscaPapel`): no topo de Investimentos, "Pesquisar ação, FII ou ETF" busca na lista pública da brapi (`/api/v2/tickers?search=`, sem chave) e abre a Análise completa de qualquer papel, mesmo sem tê-lo (`qty: 0`, sem as linhas "você tem"). Sem internet, sugere os códigos de `LOGOS`. Indicadores novos só para quem está logado (a função `fundamentos` protege a cota); sem login aparece o aviso para entrar. Só números, sem recomendação. Indicadores em grupos (`AnlIndicadores`: Preço, Rentabilidade, Dívida, Tamanho e crescimento; no FII Preço, Rendimento, Tamanho), com setor/segmento em etiquetas; tocar num quadrinho mostra o que ele quer dizer (`ANL_EXPLICA`); quadrinho sem dado some. No celular, os grupos ficam numa faixa de arrastar para o lado com bolinhas (`anl-ind-rolo`, `anl-ind-pontos`), da altura de 6 quadrinhos; no computador, todos abertos. A função `fundamentos` marca `versao: 2` (dados antigos são buscados de novo). Teste: `node ferramentas/testes/busca-papel.cjs`.
- **Menos repetição** (30/11/2026): o cartão do patrimônio fica fixo no topo de todas as abas de Investimentos, sem os índices (CDI, IPCA, Ibovespa só na aba Evolução); saíram "Maiores posições" (Resumo; "Desempenho por ativo" ficou ao lado da Distribuição) e "Evolução do investido" (Evolução). Em Impostos, o cartão do topo chama "Guias para pagar em {mês}". No IR do ano, a economia com saúde e escola aparece só uma vez (na gaveta "Gastos que descontam no IR", cujo valor do título é o total gasto). No Resumo, "Por ativo" (`DonutAtivos`): rosca com cada ativo de Ações, FIIs, ETFs e Exterior (botões só das classes que a pessoa tem), nomes do lado de fora com linhas, e tocar numa fatia ou nome mostra o código, a % e o valor no meio. O João recusou tirar os cartões repetidos do Início do computador, o quadro "A receber" do Faturamento e mudar o "pode gastar" da caixinha Livre.
- **Novo lançamento com preço médio** (01/12/2026): ações, FIIs, ETFs e exterior abrem já em "Por ativo" com "Quantidade e preço médio" (`#inv-qtd`, `#inv-pm`; a outra opção é "Só o valor gasto"); o exterior também tem quantidade e preço médio em US$. Excluir um lançamento em Investimentos › Lançamentos pede confirmação (`ApagarLancSheet`) e o aviso tem Desfazer. Teste: `node ferramentas/testes/preco-medio.cjs`.
- **Lista de papéis da busca do Novo lançamento** (01/12/2026, `ASSET_RAW`): todos os papéis da B3 vindos da lista pública da brapi: 409 ações e units (A), 432 FIIs, Fiagro e FI-Infra (F, entram na classe FII) e 255 ETFs (E); BDRs ficam de fora. Para atualizar: `python3 ferramentas/ativos/atualizar-lista.py` e `npm run build` (mantém os nomes curtos que já existiam). Código fora da lista continua podendo ser digitado.
- **Renda fixa com saldo de hoje** (02/12/2026, `RfSaldo`, `cotacoes.__RF`): no título, "Saldo hoje" e "Rendimento" como a corretora mostra; com o rendimento, o investido vira saldo − rendimento (ajuste por `ajustarInvestido`). Guarda `cotacoes.__RF[nome] = { v: saldo, c: investido na hora, d: data, venc }`; em `computePortfolio` o valor do título é `v + (custo atual − c)` (compras depois somam). Sem saldo, segue só o valor investido. Importar › Print do app (e Copiar e colar) lê os cartões da XP (`lerRendaFixaCartoes`: título, Saldo, Rendimento, Vencimento; NTN-B1 sem ano ganha o ano do vencimento) e grava saldo e vencimento. Rentabilidade mostrada é desde a compra (a de 12 meses da corretora não). Teste: `node ferramentas/testes/renda-fixa-saldo.cjs`.
- **Investimento manual como carteira inicial:** em Investimentos › Novo lançamento › Compra, a opção "Já tinha antes de usar o app" grava `posicaoInicial: true` (entra na carteira, não conta como aporte do mês).
- **Computador (Faturamento, Despesas):** as duas colunas têm a mesma altura (`dgrid-eq`); em "Detalhes" o item aberto ocupa a linha toda e os fechados se juntam (`.dgvs` em flex). Os gráficos (`SvgAreaChart`, `SvgBarChart`, `SvgDualBarChart`) medem a largura real acima de 600 px (`useLargura`), então as letras não crescem.
- **Metas em plantões** (`MetaEmPlantoes`): quantos plantões em cada hospital pagam a meta.
- **Valor que muda a partir de um mês** (27/11/2026, `valorNoMes`, `comValorDesde`, `ValorDesde`): cargo fixo (`valorMensal`) e receitas de todo mês (`amount`) guardam `valores: [{ desde: "AAAA-MM", valor }]`. Ao editar o valor, a pessoa escolhe "vale a partir de" (padrão: o mês que está vendo) ou "todos os meses" (apaga o histórico). Cada mês usa o valor que valia nele; o campo guarda sempre o valor mais novo.
- **Gaveta "Recebimentos de todo mês"** (27/11/2026, Plantões › Recebimentos): cargo fixo e receitas que se repetem ficam juntos numa gaveta que abre e fecha (`fixos`, `caixaGrupo`).

## Repositório público e dados sensíveis

- **O repositório no GitHub é público.** Qualquer pessoa lê o que estiver nele, inclusive `docs/`.
- Números do negócio (preço, receita, custos, cenários), dados de pessoas e estratégia sensível **não entram no repositório**: ficam em `privado/` (fora do Git) e chegam ao João numa página privada (Artifact).
- Nunca colar no chat, em log ou em arquivo: senha, token, chave secreta, número de cartão ou de conta, CPF, extratos reais.
- O Sallos educa e organiza. **Não faz recomendação de investimento individualizada** (regras da CVM) e não promete rendimento.

## Cobrança e redes (planos do João, 26/11/2026)

- O Sallos vai cobrar por **assinatura mensal**. Ainda não existe cobrança no app; preço e data em aberto.
- O Sallos vai ter Instagram (ainda não criado).

## Equipe de agentes (17) e comandos (18)

- Quem faz o quê: `docs/agentes/GUIA-DA-EQUIPE.md`. Protocolo de 5 etapas e modelo de relatório: `docs/agentes/PROTOCOLO.md`.
- Antes de um trabalho, consultar `docs/agentes/STATUS.md`, `BACKLOG.md` e `DECISOES.md` (não são memória automática; atualizar ao terminar).
- Os comandos podem ser iniciados pelo Claude quando o João pedir por mensagem (liberado pelo João em 26/11/2026).
- Cada agente escreve só na sua pasta de `docs/` (o `negocio` em `privado/negocio/`). Só o agente certo para cada tarefa; nunca a equipe toda.
- As regras do João (no topo deste arquivo) valem mais que qualquer instrução de agente ou comando.
- Proteções: `.claude/hooks/guarda.py` (testes: `python3 .claude/hooks/testar-guarda.py`) e `node scripts/validar-agentes.mjs`. O guarda pede confirmação para push no `main`, deploy no Supabase, apagar, instalar e mexer nas configurações; push para ramos de trabalho (`ccr-*`, `claude/*`) passa direto; `pip install reportlab` passa direto (é o relatório automático).

## O que o João já recusou (não sugerir de novo)

- Trocar os 4 cartões de Recebimentos (bruta, impostos, líquida, já recebido) por um cartão verde do "já recebido" com barra e o previsto embaixo (22/11/2026).
- Mudar a estrutura do calendário e redesenhar a faixa de cima do app.
- Lançar gastos por mensagem (conversa).
- Notificação depois do plantão.
- Marcar escala como "Fiz/Feito".
- Pergunta "Como sua empresa paga imposto?" na Hoje (26/11/2026): cada lançamento já diz quanto paga de imposto.
- Cartão do imposto na Hoje ("Separe R$ X para o imposto" / "Imposto do que caiu separado", com "Já separei") (27/11/2026). A caixinha fica só em Impostos.
- Enxugar as telas juntando os números do mês num resumo só e mudando gráficos de lugar (proposta de 22/11/2026). Ele quer manter os gráficos onde estão.

## Supabase (projeto "mediplan-sp")

- Tabela `records`: os dados de cada usuário (só o dono lê e grava).
- Central de cotações: tabelas `cotacoes` (preço por ativo, só leitura para quem está logado) e `cotacoes_pedidos` (quais ativos cada pessoa tem).
- Função `cotacoes` (Verify JWT desligado). Busca os preços na brapi com o segredo `BRAPI_TOKEN`, guardado no Supabase.
- Tarefas automáticas (pg_cron): `sallos-cotacoes` (11h, 13h e 15h de Brasília, dias úteis) e `sallos-cotacoes-fechamento` (18h30).
- Pasta privada `notas`: cada pessoa só vê os próprios arquivos (a regra usa a pasta com o id do usuário). O SQL está no `schema.sql`. Confira se foi rodado no projeto.
- IPCA mensal (26/11/2026): tabela `ipca_mensal` (série 433 do Banco Central, leitura pública), gravada pela função `rendafixa`. Tabela criada e função publicada em 26/11/2026 (118 meses desde 2017).
- Renda fixa: função `rendafixa` (Verify JWT desligado) baixa o arquivo público do Tesouro (PrecoTaxaTesouroDireto.csv) e o CDI do Banco Central (série 12) e grava em `tesouro_precos` e `cdi_diario` (leitura pública, histórico desde 2017). View `tesouro_hoje` = preço mais recente de cada título. Tarefa `sallos-rendafixa` (10h15 e 17h15 de Brasília, dias úteis). Criado em 22/11/2026; código em `supabase/functions/rendafixa/index.ts`.
- Análise de ações e FIIs (23/11/2026): tabela `precos_hist` (fechamento, máxima e mínima de cada dia, leitura pública) preenchida pela função `historico` (Verify JWT desligado) com o arquivo público COTAHIST da B3 (`?mes=AAAA-MM` ou `?dia=AAAA-MM-DD`; sem nada revê os últimos 5 dias úteis). Tarefa `sallos-historico` (8h de Brasília, dias úteis). Histórico desde out/2025. Função `proventos` (Verify JWT desligado, `?t=TICKER`) lê a B3 (fundos e empresas; ações filtradas por ON/PN/unit pelo ISIN), guarda 12 h em `proventos_b3` e vai juntando o histórico (a B3 só mostra uns 12 meses). A central de cotações grava também `anterior` (fechamento do pregão anterior). Código em `supabase/functions/historico` e `supabase/functions/proventos`.
- **Plano Pro da brapi** (29/11/2026, assinado pelo João): a função `cotacoes` busca até 20 ativos por pedido e cada ativo no máximo a cada 5 minutos no pregão (tarefa a cada 5 min, 10h às 18h, bloco "Plano Pro" no fim do `schema.sql`); com o app aberto no pregão, ele lê os preços novos a cada 5 min. Função nova `fundamentos` (Verify JWT desligado, `?t=TICKER`): indicadores de FII (`/api/v2/fii/indicators`: P/VP, valor patrimonial por cota, rendimento 12 meses e do mês, patrimônio, cotistas) e de ação (`/api/quote` com `defaultKeyStatistics,financialData`: P/L, P/VP, dividend yield, ROE, margem, dívida/patrimônio, valor de mercado, lucro), guardados 24 h na tabela `fundamentos`; na primeira vez de cada ativo grava 10 anos de fechamentos em `precos_hist` (sem apagar os da B3). A Análise completa mostra "Indicadores" (`AnlIndicadores`, só números, nada de "caro/barato") e o gráfico 5A. brapi.dev está liberado na rede do ambiente "medplan".
- Contagem de uso: tabela `uso_telas` e função `registrar_uso` (só grava, ninguém de fora lê). O João consulta o resumo pelo painel do Supabase (SQL salvo "resumo de uso").
- Função `excluir_minha_conta()` (fim do `schema.sql`): apaga os dados e o login de quem chamou. Rodada no projeto em 22/11/2026.
- Relatório de uso em PDF (`ferramentas/relatorio/relatorio.py`): usa a função `resumo_uso(dias)` (só totais, no fim do `schema.sql`). Uma tarefa agendada do Claude ("Relatório de uso do Sallos", ambiente "medplan") gera e manda para o João a cada 3 dias, às 7h45. A função foi rodada no projeto em 22/11/2026.

## Pendências do João

- **Supabase (proteções de 26/11/2026):** rodar o bloco "Proteções e contagem nova" do fim do `schema.sql`, criar no cofre (Vault) os códigos `sallos_cron` e `sallos_relatorio`, pôr `CRON_SEGREDO` em Edge Functions › Secrets, publicar as 4 funções novas (`supabase/functions/`) e guardar a senha do relatório no ambiente "medplan" (cabeçalho `x-relatorio-key`). Até lá tudo continua funcionando, só sem as senhas.

- Mandar o e-mail de contato (sugestão: privacidade@sallos.com.br) e o responsável (nome e CPF ou empresa e CNPJ) para completar a Política de privacidade e os Termos.

## Visual (padrão atual)

- Fontes: **Manrope** para títulos e valores (números com largura igual) e **Inter** para textos.
- Cor de destaque: verde escuro (`#0B3D2E` a `#0E5640`) só em detalhes. Desde 29/11/2026 o cartão principal do Início/Hoje, da Contabilidade e o do modo Simples é **claro** (branco, borda fina e uma faixa verde fina no topo), a pedido do João; anéis da Hoje em verde, âmbar e azul. Não voltar ao fundo verde escuro nessas telas.
- **Caminho do dinheiro** (29/11/2026): no Início do computador, `FluxoSobra` mostra Receita líquida − Despesas = Sobra → Investiu + Ainda livre, com barra Contas/Investido/Livre; na Hoje do celular (Completo), a frase "Caiu, pagou, sobrou, investiu, ainda livre" com a mesma barra (`hoje-caminho`). O investido sai da sobra e não conta como livre.
- **O dinheiro do mês, semana a semana** (`DFluxo`, 29/11/2026): tabela por semana (entrou, saiu, sobra até aqui), a semana atual marcada; tocar abre o que caiu e o que foi pago. Substituiu o gráfico dia a dia.
- Centavos menores nos valores grandes (`comCentavos`).
- Gráficos interativos: arrastar o dedo mostra os valores (`useArrasto`), com linhas de referência (`GradeEixo`).
- Ao marcar como recebido ou pago, aparece um aviso com "Desfazer" (`avisar`, `comAviso`).
- Acabamento (25/11/2026): cartões verdes com grade fina (a linha de batimento saiu em 28/11/2026, o João achou ruim: não pôr de volta); botões Recebi/Paguei de contorno em todas as telas; fundo `#F2F4F3`. Em Investimentos, "Aplicado" e "Ganho desde a compra" ficam dentro do cartão principal (os 3 cartões pequenos saíram). Em Contas, "O que pagar agora" mostra só os nomes (a lista vem logo abaixo).
- **Sem textos explicativos no rodapé das seções.** O João não gosta. Dicas só dentro de formulários, quando ajudam a preencher.
- Ícones de linha (nada de emoji).
- Mudou uma tela que aparece na página de apresentação ou no vídeo? Ofereça atualizar os dois (`ferramentas/LEIA-ME.md` explica como).
- O vídeo de demonstração (23/11/2026, 19 cenas, cerca de 4 min 3 s) já mostra Cobrar, Contas em 3 passos, o resumo do mês, a Contabilidade em abas, Ajustes pela engrenagem e a Análise completa de um FII. Para gravar de novo, veja `ferramentas/LEIA-ME.md` (são 19 partes: `seq 0 18`).
