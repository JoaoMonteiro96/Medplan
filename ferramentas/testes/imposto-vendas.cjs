// Imposto das vendas na bolsa: limite de R$ 20 mil em ações, 15% swing, 20% day trade e FII, prejuízo que abate depois e DARF abaixo de R$ 10.
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const p = await nav.newPage(); const falhas = [];
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2000);
  const r = await p.evaluate(() => {
    const v = (data, cat, tipo, valor, lucro) => ({ data, cat, tipo, valor, lucro, custo: valor - lucro, usd: false });
    const L = [
      v('2026-01-10', 'Ações', 'swing', 15000, 3000),   // jan: até 20 mil → isento
      v('2026-02-10', 'Ações', 'swing', 30000, 5000),   // fev: passou → 15% de 5000 = 750
      v('2026-03-10', 'Ações', 'swing', 25000, -2000),  // mar: prejuízo 2000
      v('2026-04-10', 'Ações', 'swing', 25000, 3000),   // abr: 3000 − 2000 = 1000 → 150
      v('2026-04-11', 'Ações', 'day', 5000, 500),       // abr: day 20% de 500 = 100
      v('2026-04-12', 'FII', 'swing', 3000, 200),       // abr: FII 20% de 200 = 40
      v('2026-05-10', 'ETF', 'swing', 1000, 40),        // mai: 15% de 40 = 6 → abaixo de 10, fica
      v('2026-06-10', 'ETF', 'swing', 1000, 40),        // jun: 6 + 6 = 12 → paga
    ];
    const f = (m) => { const x = window.__impostoVendas(L, 2026, m); return { pagar: Math.round(x.pagar * 100) / 100, isento: x.isento, guardado: Math.round(x.guardado * 100) / 100, vence: x.vence }; };
    // ações e ETF (swing) se compensam: prejuízo de ETF abate lucro de ações no mesmo mês e nos seguintes
    const C = [
      v('2026-08-10', 'Ações', 'swing', 30000, 4000),   // ago: ações 4000 tributável
      v('2026-08-11', 'ETF', 'swing', 5000, -1000),     // ago: ETF −1000 → base 3000 → 450
      v('2026-09-10', 'ETF', 'swing', 5000, -2000),     // set: prejuízo 2000 (ações e ETF)
      v('2026-10-10', 'Ações', 'swing', 25000, 3000),   // out: 3000 − 2000 = 1000 → 150
      v('2026-11-10', 'Ações', 'swing', 25000, 1000),   // nov: 150 → vence 30/12 (31/12 sem banco)
    ];
    const g = (m) => { const x = window.__impostoVendas(C, 2026, m); return { pagar: Math.round(x.pagar * 100) / 100, vence: x.vence }; };
    return { jan: f(0), fev: f(1), mar: f(2), abr: f(3), mai: f(4), jun: f(5), ago: g(7), set: g(8), out: g(9), nov: g(10) };
  });
  const ok = (c, m) => { if (!c) falhas.push(m); };
  ok(r.jan.isento && r.jan.pagar === 0, 'janeiro deveria ser isento ' + JSON.stringify(r.jan));
  ok(!r.fev.isento && r.fev.pagar === 750, 'fevereiro 750 ' + JSON.stringify(r.fev));
  ok(r.fev.vence === '2026-03-31', 'vencimento do DARF de fevereiro ' + r.fev.vence);
  ok(r.mar.pagar === 0, 'março sem imposto ' + JSON.stringify(r.mar));
  ok(r.abr.pagar === 290, 'abril 150 + 100 + 40 = 290 ' + JSON.stringify(r.abr));
  ok(r.mai.pagar === 0 && r.mai.guardado === 6, 'maio fica para depois ' + JSON.stringify(r.mai));
  ok(r.jun.pagar === 12, 'junho 6 + 6 = 12 ' + JSON.stringify(r.jun));
  ok(r.ago.pagar === 450, 'agosto: ETF compensa ações no mês, 450 ' + JSON.stringify(r.ago));
  ok(r.set.pagar === 0, 'setembro sem imposto ' + JSON.stringify(r.set));
  ok(r.out.pagar === 150, 'outubro: prejuízo de ETF abate ações, 150 ' + JSON.stringify(r.out));
  ok(r.nov.vence === '2026-12-30', 'DARF de novembro vence 30/12 ' + r.nov.vence);
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
