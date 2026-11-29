// saldo em caixa = "ainda livre" para quem começou a usar o app neste mês (29/11/2026)
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const h = new Date(), mk = h.toISOString().slice(0, 7), dia = (d) => mk + '-' + String(d).padStart(2, '0');
  const ant = new Date(h.getFullYear(), h.getMonth() - 1, 10).toISOString().slice(0, 10);
  const d = {
    vinculos: [{ id: 'v1', nome: 'Hospital Central', tipo: 'plantao', cor: '#16A34A', forma: 'pj', taxRate: 0 }],
    shifts: [{ id: 's1', vinculoId: 'v1', date: dia(2), gross: 5000, hours: 12, recebido: true }, { id: 's2', vinculoId: 'v1', date: dia(3), gross: 3000, hours: 12, recebido: true }],
    presencas: [], extraRecurringIncomes: [], oneOffIncomes: [{ id: 'o1', description: 'Extra', amount: 1000, date: dia(4), recebido: true, taxOverride: 10 }],
    expenses: [{ id: 'e1', description: 'Aluguel', amount: 2500, dueDate: dia(5), paid: true }],
    recurringExpenses: [{ id: 'r1', description: 'Internet', amount: 100, startMonth: mk, diaVencimento: 6, ajustes: { [mk]: { amount: 150 } }, paidMonths: { [mk]: { paid: true } } }],
    investments: [{ id: 'i1', description: 'PETR4', category: 'Ações', tipo: 'compra', qty: 10, price: 30, amount: 300, date: dia(7) },
                  { id: 'i0', description: 'ITSA4', category: 'Ações', tipo: 'compra', qty: 100, price: 10, amount: 1000, date: ant }],
    goals: [], cotacoes: {}, contab: { modoApp: 'completo' }, limits: {},
  };
  const ctx = await nav.newContext({ viewport: { width: 412, height: 900 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
    ['mediplan-cloud-skip', 'mediplan-uso-off'].forEach((k) => localStorage.setItem(k, '1')); localStorage.setItem('mediplan-guia', 'antigo');
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  p.on('pageerror', (e) => { ok = false; console.log('ERRO', e.message); });
  await p.goto(s.url); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => ({ saldo: (document.querySelector('#hoje-saldo b') || {}).textContent, livre: 'R$ 3.750' }));
  const n = (t) => Number(String(t || '').replace(/[^\d,−-]/g, '').replace(',', '.').replace('−', '-'));
  console.log('saldo', r.saldo, '· livre', r.livre);
  // receita líquida 6.700 (com o imposto padrão), pagou 2.650, investiu 300: livre 3.750 (o mesmo do Início no computador). Os dois têm que bater (o ITSA4 do mês passado já era carteira e não sai do caixa)
  const sv = Math.round(n(r.saldo)), lv = Number(String(r.livre || '').replace(/[^\d]/g, ''));
  if (!r.livre || sv !== lv) { ok = false; console.log('saldo e livre diferentes'); }
  console.log(ok ? 'Tudo certo' : 'FALHOU');
  await nav.close(); s.fechar(); process.exit(ok ? 0 : 1);
})();
