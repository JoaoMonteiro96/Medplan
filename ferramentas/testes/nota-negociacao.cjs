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
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
