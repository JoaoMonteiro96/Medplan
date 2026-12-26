// Nuvem: proteções. Aparelho com cópia velha não apaga nem desfaz nada na nuvem; dois aparelhos mexendo no mesmo item juntam as mudanças.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const DB = new Map(); let relogio = Date.parse('2026-12-06T17:00:00Z'); const consultas = [];
let rpcFalha = false;
const agora = () => new Date(relogio += 1000).toISOString();
const MOCK = `(() => {
  const ses = { user: { id: 'u1', email: 'teste@exemplo.com' }, access_token: 'x' };
  const call = (q) => fetch('https://mock.supabase.co/q', { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
  const builder = (table) => { const q = { table, op: 'select', filtros: [] }; const b = {
    select(c) { q.op = q.op === 'delete' ? 'delete' : 'select'; return b; }, gt(c, v) { q.filtros.push(['gt', c, v]); return b; }, eq(c, v) { q.filtros.push(['eq', c, v]); return b; },
    order() { return b; }, range(a, z) { q.range = [a, z]; return b; }, in() { return b; },
    upsert(rows) { q.op = 'upsert'; q.rows = rows; return b; }, delete() { q.op = 'delete'; return b; },
    then(ok, no) { return call(q).then(ok, no); } }; return b; };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: builder, rpc: (n) => call({ rpc: n }),
    storage: { from: () => ({ list: async (pasta, o) => ({ data: (window.__notas || []).slice(0, (o && o.limit) || 100).map((name) => ({ name })), error: null }),
      remove: async (l) => { window.__notas = (window.__notas || []).filter((n) => !l.includes('u1/' + n)); return { data: null, error: null }; } }) },
  }) };
})();`;
async function rota(r) {
  const q = JSON.parse(r.request().postData() || '{}'); consultas.push(q);
  let resp = { data: null, error: null };
  if (q.rpc) { if (rpcFalha) resp.error = { message: 'função não encontrada' }; else DB.clear(); }
  else if (q.table === 'records') {
    if (q.op === 'upsert') { const t = agora(); q.rows.forEach((x) => DB.set(x.collection + '|' + x.id, { ...x, updated_at: t })); }
    else if (q.op === 'delete') DB.clear();
    else { let l = [...DB.values()]; q.filtros.forEach(([f, c, v]) => { if (f === 'gt') l = l.filter((x) => x[c] > v); if (f === 'eq') l = l.filter((x) => String(x[c]) === String(v)); }); l.sort((a, b) => (a.collection + a.id).localeCompare(b.collection + b.id)); resp.data = q.range ? l.slice(q.range[0], q.range[1] + 1) : l; }
  } else resp.data = [];
  r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(resp) });
}
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const novoCtx = async (dados) => {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block', locale: 'pt-BR' });
    await ctx.addInitScript(([d]) => { if (localStorage.getItem('__ini')) return; localStorage.clear(); localStorage.setItem('__ini', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste1234567890' })); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados]);
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route('https://mock.supabase.co/**', rota);
    await ctx.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => r.abort());
    return ctx;
  };
  const dados = dadosDeTeste('completo');
  const A = await novoCtx(dados); const pA = await A.newPage(); await pA.goto(s.url); await pA.waitForTimeout(3500); await pA.close();
  const B = await novoCtx(null); let pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(3500);
  await pB.goto(s.url + 'manifest.json');
  const mexe = (fn, arg) => pB.evaluate(fn, arg);
  // 1) cópia velha: o aparelho diz que já viu a venda e a conta paga na nuvem, mas os dados dele não têm (e ninguém mexeu nele)
  const r0 = dados.recurringExpenses[0], venda = { id: 'venda-1', description: 'ITSA4', category: 'Ações', date: '2026-12-01', tipo: 'venda', qty: -10, price: 12, amount: -120 };
  const r0pago = { ...r0, paidMonths: { ...(r0.paidMonths || {}), '2030-01': { paid: true, paidDate: '2030-01-05' } } };
  DB.set('investments|venda-1', { user_id: 'u1', collection: 'investments', id: 'venda-1', data: venda, deleted: false, updated_at: agora() });
  DB.set('recurringExpenses|' + r0.id, { ...DB.get('recurringExpenses|' + r0.id), data: r0pago, updated_at: agora() });
  await mexe(([v, rp]) => { const sy = JSON.parse(localStorage.getItem('mediplan-synced')); sy.investments['venda-1'] = JSON.stringify(v); const st = (x) => JSON.stringify(x, (k, val) => (val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((o, kk) => { o[kk] = val[kk]; return o; }, {}) : val)); sy.investments['venda-1'] = st(v); sy.recurringExpenses[String(rp.id)] = st(rp); localStorage.setItem('mediplan-synced', JSON.stringify(sy)); const c = JSON.parse(localStorage.getItem('mediplan-sync-cursor')); c.t = new Date(Date.now() + 864e5).toISOString(); localStorage.setItem('mediplan-sync-cursor', JSON.stringify(c)); }, [venda, r0pago]);
  pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(4000);
  ok(DB.get('investments|venda-1').deleted === false, 'cópia velha não apagou a venda da nuvem');
  ok(!!(DB.get('recurringExpenses|' + r0.id).data.paidMonths || {})['2030-01'], 'cópia velha não desfez a conta paga');
  let dB = await pB.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  ok(dB.investments.some((i) => i.id === 'venda-1') && !!(dB.recurringExpenses.find((r) => String(r.id) === String(r0.id)).paidMonths || {})['2030-01'], 'o aparelho velho foi corrigido pela nuvem');
  // 2) os dois mexem no mesmo item: lá pagou fev/2030, aqui pagou mar/2030 (sem internet); ficam os dois
  await pB.goto(s.url + 'manifest.json');
  const r0lá = { ...DB.get('recurringExpenses|' + r0.id).data }; r0lá.paidMonths = { ...r0lá.paidMonths, '2030-02': { paid: true, paidDate: '2030-02-05' } };
  DB.set('recurringExpenses|' + r0.id, { ...DB.get('recurringExpenses|' + r0.id), data: r0lá, updated_at: agora() });
  await mexe(([id]) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); const r = d.recurringExpenses.find((x) => String(x.id) === String(id)); r.paidMonths = { ...r.paidMonths, '2030-03': { paid: true, paidDate: '2030-03-05' } }; d.__sujos = [...(d.__sujos || []), 'recurringExpenses|' + id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); const c = JSON.parse(localStorage.getItem('mediplan-sync-cursor')); c.t = new Date(Date.now() + 864e5).toISOString(); localStorage.setItem('mediplan-sync-cursor', JSON.stringify(c)); }, [r0.id]);
  pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(4000);
  const pm = DB.get('recurringExpenses|' + r0.id).data.paidMonths || {};
  ok(pm['2030-01'] && pm['2030-02'] && pm['2030-03'], 'nuvem ficou com os 3 meses pagos: ' + Object.keys(pm).join(','));
  dB = await pB.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  const pmB = dB.recurringExpenses.find((r) => String(r.id) === String(r0.id)).paidMonths || {};
  ok(pmB['2030-02'] && pmB['2030-03'], 'o aparelho também');
  // 2b) 26/12/2026: igual ao 2, mas baixando antes de enviar (o app fechado e aberto de novo) e com o aparelho parado há mais de 30 dias
  for (const [nome, dias, lá, aqui] of [['ao reabrir', 0, '2030-04', '2030-05'], ['parado há 40 dias', 40, '2030-06', '2030-07']]) {
    await pB.goto(s.url + 'manifest.json');
    const x = { ...DB.get('recurringExpenses|' + r0.id).data }; x.paidMonths = { ...x.paidMonths, [lá]: { paid: true, paidDate: lá + '-05' } };
    DB.set('recurringExpenses|' + r0.id, { ...DB.get('recurringExpenses|' + r0.id), data: x, updated_at: agora() });
    const cf = DB.get('settings|main').data; DB.set('settings|main', { ...DB.get('settings|main'), data: { ...cf, limits: { ...(cf.limits || {}), ['la' + dias]: 1 } }, updated_at: agora() });
    await mexe(([id, mes, d0]) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); const r = d.recurringExpenses.find((y) => String(y.id) === String(id)); r.paidMonths = { ...r.paidMonths, [mes]: { paid: true, paidDate: mes + '-05' } }; d.limits = { ...(d.limits || {}), ['aqui' + d0]: 2 }; d.__sujos = [...(d.__sujos || []), 'recurringExpenses|' + id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); if (d0) { const c = JSON.parse(localStorage.getItem('mediplan-sync-cursor')); c.t = new Date(Date.now() - d0 * 864e5).toISOString(); localStorage.setItem('mediplan-sync-cursor', JSON.stringify(c)); } }, [r0.id, aqui, dias]);
    pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(4500);
    const m = DB.get('recurringExpenses|' + r0.id).data.paidMonths || {}, lim = DB.get('settings|main').data.limits || {};
    ok(m[lá] && m[aqui], nome + ': as contas pagas nos dois aparelhos ficam (' + Object.keys(m).filter((k) => k > '2030').join(',') + ')');
    ok(lim['la' + dias] === 1 && lim['aqui' + dias] === 2, nome + ': os ajustes dos dois aparelhos ficam');
  }
  // 3) apagar aqui algo que mudou lá: não apaga
  await pB.goto(s.url + 'manifest.json');
  const e0 = dados.expenses[0];
  DB.set('expenses|' + e0.id, { ...DB.get('expenses|' + e0.id), data: { ...DB.get('expenses|' + e0.id).data, amount: 5555 }, updated_at: agora() });
  await mexe(([id]) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.expenses = d.expenses.filter((x) => String(x.id) !== String(id)); d.__sujos = [...(d.__sujos || []), 'expenses|' + id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); const c = JSON.parse(localStorage.getItem('mediplan-sync-cursor')); c.t = new Date(Date.now() + 864e5).toISOString(); localStorage.setItem('mediplan-sync-cursor', JSON.stringify(c)); }, [e0.id]);
  pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(4000);
  ok(DB.get('expenses|' + e0.id).deleted === false && DB.get('expenses|' + e0.id).data.amount === 5555, 'não apagou a conta que tinha mudado no outro aparelho');
  // 4) apagar de verdade (nada mudou lá): apaga
  await pB.goto(s.url + 'manifest.json');
  const e1 = dados.expenses[1];
  await mexe(([id]) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.expenses = d.expenses.filter((x) => String(x.id) !== String(id)); d.__sujos = [...(d.__sujos || []), 'expenses|' + id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [e1.id]);
  pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(4000);
  ok(DB.get('expenses|' + e1.id).deleted === true, 'apagar de verdade continua apagando');
  const sujos = await pB.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).__sujos || []);
  ok(sujos.length === 0, 'depois de subir, nada fica marcado como mexido: ' + sujos.join(','));
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); s.fechar();
})();
