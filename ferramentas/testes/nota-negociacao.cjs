// Nota de negociação no modelo "1-BOVESPA C D2S ..." (Rico/XP), com papel fracionário (PETR4F): quantidade × preço certos.
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const p = await nav.newPage(); const falhas = [];
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2000);
  const L = ['Nota de Negociação', 'Data pregão Nº Nota', '15/10/2026 0', 'Bovespa - Depósito / Vista',
    'Q Negociação C/V Tipo mercado Prazo Especificação do título Obs. (*) Quantidade Preço / Ajuste Valor Operação / Ajuste D/C',
    '1-BOVESPA C D2S MXRF MXRF11 CI ER 50 9,80 490,00 D', 'MXRF MXRF11 CI ER Quantidade Total: 50 Preço Médio: 9,8000',
    '1-BOVESPA C D2S PETR PETR4F PN N2 12 36,25 435,00 D', 'PETR PETR4F PN N2 Quantidade Total: 12 Preço Médio: 36,2500',
    '1-BOVESPA V D2S ITSA ITSA4 PN N1 200 11,10 2.220,00 C', '1-BOVESPA V D2S ITSA ITSA4F PN N1 5 11,10 55,50 C'];
  await p.evaluate(() => window.__carregarImportar()); // a leitura de notas fica na tela de Importar (telas/importar.jsx)
  const r = await p.evaluate((L) => { let x = window.__mp.parseNotaCorretagem(L); if (!x.rows.length) x = window.__mp.lerNotaGenerica(L); return x.rows.map((r) => [r.side, r.ticker, r.qty, r.price, r.amount, r.date].join(' ')); }, L);
  const esperado = ['compra MXRF11 50 9.8 490 2026-10-15', 'compra PETR4 12 36.25 435 2026-10-15', 'venda ITSA4 200 11.1 2220 2026-10-15', 'venda ITSA4 5 11.1 55.5 2026-10-15'];
  esperado.forEach((e) => { if (!r.includes(e)) falhas.push('faltou: ' + e + ' | lido: ' + r.join(' / ')); });
  // 08/12/2026: o PDF às vezes junta dois negócios numa linha (o fracionário logo abaixo do lote); antes, o primeiro sumia (475 virava 455)
  const juntas = await p.evaluate(() => {
    const soma = (x) => { const t = {}; x.rows.forEach((r) => { t[r.ticker] = (t[r.ticker] || 0) + r.qty; }); return t; };
    const rico = window.__mp.lerNotaGenerica(['Nota de Negociação', 'Data pregão', '05/12/2026', '1-BOVESPA C D2S PSSA PSSA3 ON NM 400 35,50 14.200,00 D', '1-BOVESPA C D2S PSSA PSSA3F ON NM 55 35,50 1.952,50 D 1-BOVESPA C D2S PSSA PSSA3F ON NM 20 35,52 710,40 D PSSA PSSA3F ON NM Quantidade Total: 75 Preço Médio: 35,5050', 'PSSA PSSA3 ON NM Quantidade Total: 400 Preço Médio: 35,5000']);
    const sin = window.__mp.parseNotaCorretagem(['NOTA DE CORRETAGEM', 'Data pregão', '05/12/2026', '1-BOVESPA C VISTA ENGIE BRASIL ON NM 400 45,10 18.040,00 D 1-BOVESPA C VISTA ENGIE BRASIL ON NM 90 45,12 4.060,80 D 1-BOVESPA C FRACIONARIO ENGIE BRASIL ON NM 10 45,10 451,00 D']);
    const falta = window.__mp.lerNotaGenerica(['Nota de Negociação', 'Data pregão', '05/12/2026', '1-BOVESPA C D2S PSSA PSSA3 ON NM 400 35,50 14.200,00 D', 'PSSA PSSA3 ON NM Quantidade Total: 475 Preço Médio: 35,5000']);
    return { rico: soma(rico), ricoConf: rico.confere, sin: soma(sin), falta: falta.confere };
  });
  if (juntas.rico.PSSA3 !== 475) falhas.push('linhas grudadas (Rico): ' + JSON.stringify(juntas.rico));
  if (juntas.ricoConf.length) falhas.push('conferência acusou sem motivo: ' + JSON.stringify(juntas.ricoConf));
  if (juntas.sin.EGIE3 !== 500) falhas.push('linhas grudadas (nota padrão): ' + JSON.stringify(juntas.sin));
  if (!(juntas.falta.length === 1 && juntas.falta[0].nota === 475 && juntas.falta[0].lido === 400)) falhas.push('conferência com o Quantidade Total não avisou: ' + JSON.stringify(juntas.falta));
  // 08/12/2026: total de compras/vendas do resumo da nota confere com a soma lida (pega linha perdida em qualquer modelo)
  const resumo = await p.evaluate(() => {
    const mp = window.__mp;
    const L1 = ['NOTA DE CORRETAGEM', 'Data pregão', '05/12/2026', '1-BOVESPA C VISTA ENGIE BRASIL ON NM 400 45,10 18.040,00 D', 'Resumo dos Negócios', 'Vendas à vista 0,00', 'Compras à vista 18.491,00'];
    const ok = ['NOTA DE CORRETAGEM', 'Data pregão', '05/12/2026', '1-BOVESPA C VISTA ENGIE BRASIL ON NM 400 45,10 18.040,00 D', 'Vendas à vista 0,00', 'Compras à vista 18.040,00', 'Compras à vista 18.040,00'];
    return { falta: mp.conferirResumo(L1, mp.parseNotaCorretagem(L1).rows), ok: mp.conferirResumo(ok, mp.parseNotaCorretagem(ok).rows) };
  });
  if (!(resumo.falta.length === 1 && resumo.falta[0].nota === 18491 && resumo.falta[0].lido === 18040)) falhas.push('resumo da nota não avisou: ' + JSON.stringify(resumo.falta));
  if (resumo.ok.length) falhas.push('resumo acusou sem motivo (página repetida): ' + JSON.stringify(resumo.ok));
  // 08/12/2026: "Data liquidação" no meio da nota não troca a data do pregão
  const liq = await p.evaluate(() => window.__mp.lerNotaGenerica(['Data pregão 08/12/2026', '1-BOVESPA C D2S PETR PETR4 PN 100 30,00 3.000,00 D', 'Data liquidação 10/12/2026', '1-BOVESPA C D2S VALE VALE3 ON 10 60,00 600,00 D']).rows.map((r) => r.ticker + ' ' + r.date));
  if (liq.join(',') !== 'PETR4 2026-12-08,VALE3 2026-12-08') falhas.push('data de liquidação trocou a data do pregão: ' + liq.join(','));
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
