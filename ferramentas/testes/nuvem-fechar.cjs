// Nuvem: aparelho fechado logo depois de baixar não pode desfazer o que outro aparelho fez (venda, conta paga, salário).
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
  // celular: sobe tudo
  const A = await novoCtx(dados); const pA = await A.newPage(); await pA.goto(s.url); await pA.waitForTimeout(3500);
  // computador: baixa tudo e fecha
  const B = await novoCtx(null); let pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(3500); await pB.close();
  // no celular: uma venda, uma conta fixa paga e o salário recebido
  const r0 = dados.recurringExpenses[0], v0 = dados.vinculos.find((v) => v.tipo === 'mensal'), mk = '2030-01';
  await pA.evaluate(() => {});
  const venda = { id: 'venda-1', description: 'ITSA4', category: 'Ações', date: new Date().toISOString().slice(0, 10), tipo: 'venda', qty: -10, price: 12, amount: -120 };
  DB.set('investments|venda-1', { user_id: 'u1', collection: 'investments', id: 'venda-1', data: venda, deleted: false, updated_at: agora() });
  DB.set('recurringExpenses|' + r0.id, { ...DB.get('recurringExpenses|' + r0.id), data: { ...r0, paidMonths: { ...(r0.paidMonths || {}), [mk]: { paid: true, paidDate: mk + '-05' } } }, updated_at: agora() });
  DB.set('vinculos|' + v0.id, { ...DB.get('vinculos|' + v0.id), data: { ...v0, recebidoMonths: { ...(v0.recebidoMonths || {}), [mk]: true } }, updated_at: agora() });
  // computador abre, baixa, e é fechado antes de gravar os dados no aparelho (gravação atrasada de 400 ms)
  pB = await B.newPage();
  await pB.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mediplan-data-v2' && sessionStorage.getItem('trava')) throw new Error('fechado antes de gravar'); return o.call(this, k, v); }; sessionStorage.setItem('trava', '1'); });
  await pB.goto(s.url); await pB.waitForTimeout(1500); await pB.close();
  // abre de novo, normal
  pB = await B.newPage(); await pB.goto(s.url); await pB.waitForTimeout(3500);
  const venda2 = DB.get('investments|venda-1'), r2 = DB.get('recurringExpenses|' + r0.id).data, v2 = DB.get('vinculos|' + v0.id).data;
  ok(venda2 && !venda2.deleted, 'a venda continua na nuvem');
  ok(r2.paidMonths && r2.paidMonths[mk] && r2.paidMonths[mk].paid, 'a conta paga continua paga');
  ok(v2.recebidoMonths && v2.recebidoMonths[mk], 'o salário continua recebido');
  const dB = await pB.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  ok(dB.investments.some((i) => i.id === 'venda-1'), 'o computador ficou com a venda');
  relogio = Math.max(Date.now(), Date.parse('2026-12-06T19:31:00Z'));
  // recuperação antiga (Recuperar tudo): a venda e 2 contas apagadas de propósito voltaram juntas, no mesmo instante
  const e0 = dados.expenses[0], e1 = dados.expenses[1];
  ['investments|venda-1', 'expenses|' + e0.id, 'expenses|' + e1.id].forEach((k) => DB.set(k, { ...DB.get(k), deleted: true, updated_at: agora() }));
  await pB.reload(); await pB.waitForTimeout(3500);
  const tRec = agora(); ['investments|venda-1', 'expenses|' + e0.id, 'expenses|' + e1.id].forEach((k) => DB.set(k, { ...DB.get(k), deleted: false, updated_at: tRec }));
  await pB.reload(); await pB.waitForTimeout(3500);
  ok(await pB.evaluate(([a]) => JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.some((e) => String(e.id) === String(a)), [e0.id]), 'a conta recuperada está no aparelho');
  await pB.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /engrenagem|Configura/i.test(x.getAttribute('aria-label') || '')); b && b.click(); });
  await pB.waitForTimeout(800);
  await pB.evaluate(() => { const r = [...document.querySelectorAll('button, [role=button]')].find((x) => /Nuvem e conta/.test(x.textContent)); r && r.click(); });
  await pB.waitForTimeout(800);
  await pB.click('#cc-desf-abrir'); await pB.waitForTimeout(800);
  const t1 = await pB.evaluate(() => document.querySelector('#cc-desf').innerText);
  ok(/\(3\)/.test(t1), 'achou os 3 itens da recuperação: ' + t1.replace(/\n/g, ' | ').slice(0, 200));
  await pB.screenshot({ path: 'ferramentas/saida/desfazer-rec.png' });
  await pB.click('#cc-desf-tirar'); await pB.waitForTimeout(2500);
  ok(['investments|venda-1', 'expenses|' + e0.id, 'expenses|' + e1.id].every((k) => DB.get(k).deleted === true), 'os 3 saíram de novo da nuvem');
  ok(DB.get('expenses|' + dados.expenses[2].id).deleted === false, 'o resto ficou');
  await pB.click('#cc-rec-abrir'); await pB.waitForTimeout(800);
  const t2 = await pB.evaluate(() => document.querySelector('#cc-rec').innerText);
  ok(/Venda de ITSA4/.test(t2) && !/Conta|Aluguel/.test(t2.replace('Vendas apagadas', '')), 'lista só a venda: ' + t2.replace(/\n/g, ' | ').slice(0, 160));
  await pB.screenshot({ path: 'ferramentas/saida/recuperar.png' });
  await pB.evaluate(() => [...document.querySelectorAll('#cc-rec button')].find((b) => /^Recuperar$/.test(b.textContent.trim())).click());
  await pB.waitForTimeout(2500);
  ok(DB.get('investments|venda-1').deleted === false, 'a venda voltou para a nuvem');
  ok(DB.get('expenses|' + e0.id).deleted === true, 'as contas continuam fora');
  const larg = await pB.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  ok(larg, 'nada sai da tela');
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); s.fechar();
})();
