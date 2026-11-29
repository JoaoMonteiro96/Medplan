// Correções da análise de 29/11/2026: nuvem junta configurações campo a campo, compra e venda no mesmo dia,
// JCP com 17,5% em 2026, amortização fora dos dividendos.
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const p = await nav.newPage(); const falhas = [];
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); });
  await p.goto(s.url); await p.waitForTimeout(2000);
  const r = await p.evaluate(() => {
    const out = {};
    // 1) nuvem: o celular mudou a meta; o computador só teve cotação nova. Nada se perde.
    const base = { contab: { metaDividendos: 1000, modoApp: 'completo' }, cotacoes: { PETR4: 30 } };
    const remoto = { contab: { metaDividendos: 3000, modoApp: 'completo' }, cotacoes: { PETR4: 30 } };
    const local = { contab: { metaDividendos: 1000, modoApp: 'completo' }, cotacoes: { PETR4: 31, __CRIPTOem: 'x' } };
    const j = window.__juntarConfig(base, remoto, local);
    out.meta = j.contab.metaDividendos; out.petr = j.cotacoes.PETR4; out.cripto = j.cotacoes.__CRIPTOem;
    // 2) compra e venda no mesmo dia, com a venda gravada antes (ids invertidos)
    const inv = [{ id: 'a2', description: 'ITSA4', category: 'Ações', tipo: 'venda', qty: 50, amount: -600, date: '2026-11-10' }, { id: 'z1', description: 'ITSA4', category: 'Ações', tipo: 'compra', qty: 100, amount: 1000, date: '2026-11-10' }];
    const c = window.__carteira(inv, {}); out.qtd = c.positions[0] && c.positions[0].qty; out.custo = c.positions[0] && c.positions[0].cost;
    // 3) JCP
    out.jcp25 = window.__provLiquido('JRS CAP PROPRIO', 1000, '2025-12-20'); out.jcp26 = window.__provLiquido('JRS CAP PROPRIO', 1000, '2026-03-10'); out.div = window.__provLiquido('DIVIDENDO', 1000, '2026-03-10');
    // 4) amortização não entra
    const pr = window.__calcProventos([{ id: 'f', description: 'KNRI11', category: 'FII', tipo: 'compra', qty: 10, amount: 1500, date: '2026-01-02' }], { KNRI11: [{ data_com: '2026-02-27', pagamento: '2026-03-13', valor: 1, tipo: 'RENDIMENTO' }, { data_com: '2026-02-27', pagamento: '2026-03-13', valor: 5, tipo: 'AMORTIZACAO' }] });
    out.prov = pr.filter((x) => !x.estimado).map((x) => x.tipo + ':' + x.liquido).join(',');
    return out;
  });
  const conf = (ok, msg) => { if (!ok) falhas.push(msg); };
  conf(r.meta === 3000, 'meta de dividendos do outro aparelho se perdeu: ' + r.meta);
  conf(r.petr === 31 && r.cripto === 'x', 'cotação deste aparelho se perdeu');
  conf(r.qtd === 50 && Math.abs(r.custo - 500) < 0.01, `compra/venda no mesmo dia: qtd ${r.qtd}, custo ${r.custo}`);
  conf(r.jcp25 === 850 && Math.abs(r.jcp26 - 825) < 0.001 && r.div === 1000, `JCP: ${r.jcp25} / ${r.jcp26} / ${r.div}`);
  conf(r.prov === 'Rendimento:10', 'amortização entrou nos dividendos: ' + r.prov);
  console.log(JSON.stringify(r));
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
