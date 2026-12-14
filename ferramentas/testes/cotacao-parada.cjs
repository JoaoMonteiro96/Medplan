// Cotação parada (14/12/2026): cada papel guarda a hora do próprio preço (cotacoes.__EM). Papel que a central não
// atualiza há mais de 26 h (ou que ela nem tem) pega o preço da lista pública da brapi; papel em dia não é buscado;
// a Análise só chama de "agora" o preço de hoje.
// Uso: node ferramentas/testes/cotacao-parada.cjs
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const hora = (h) => new Date(Date.now() - h * 3600e3).toISOString();
// central: BBAS3 em dia; CXSE3 parada há 10 dias; ITSA4 há 3 dias; HGLG11 parada e a brapi não conhece; IVVB11 a central nem tem
const CENTRAL = [
  { ticker: 'BBAS3', preco: 15.0, anterior: 15.2, atualizado: hora(0.1) },
  { ticker: 'CXSE3', preco: 21.41, anterior: 21.3, atualizado: hora(240) },
  { ticker: 'ITSA4', preco: 13.41, anterior: 13.3, atualizado: hora(72) },
  { ticker: 'HGLG11', preco: 150.0, anterior: 149, atualizado: hora(240) },
];
const BRAPI = { CXSE3: [22.5, 1.0], ITSA4: [14.0, -0.5], IVVB11: [465, 1.18], BBAS3: [99, 0] };
const MOCK = `(() => {
  const ses = { user: { id: 'u1', email: 'teste@exemplo.com' }, access_token: 'x' };
  const call = (q) => fetch('https://mock.supabase.co/q', { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
  const builder = (table) => { const q = { table, op: 'select', filtros: [] }; const b = {
    select() { return b; }, gt() { return b; }, eq() { return b; }, gte() { return b; }, order() { return b; }, range() { return b; }, in() { return b; }, limit() { return b; },
    upsert(rows) { q.op = 'upsert'; q.rows = rows; return b; }, delete() { q.op = 'delete'; return b; },
    then(ok, no) { return call(q).then(ok, no); } }; return b; };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: builder, rpc: () => call({ rpc: 1 }), functions: { invoke: async () => ({ data: null }) },
    storage: { from: () => ({ list: async () => ({ data: [], error: null }), remove: async () => ({ data: null, error: null }) }) },
  }) };
})();`;
const J = (b) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const pedidos = [];
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block', locale: 'pt-BR' });
  const d = dadosDeTeste('completo'); d.cotacoes = { ...(d.cotacoes || {}), HGLG11: 150.0, __centralEm: hora(0.1) };
  await ctx.addInitScript(([d]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); localStorage.setItem('mediplan-synced', '1'); }, [d]);
  await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
  await ctx.route('https://mock.supabase.co/**', (r) => { const q = JSON.parse(r.request().postData() || '{}'); r.fulfill(J({ data: q.table === 'cotacoes' && q.op === 'select' ? CENTRAL : [], error: null })); });
  await ctx.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'brapi.dev' && u.pathname.includes('/tickers')) { const t = u.searchParams.get('search'); pedidos.push(t); const x = BRAPI[t]; return r.fulfill(J({ results: x ? [{ symbol: t, quote: { lastPrice: x[0], changePercent: x[1] } }] : [] })); }
    return r.abort();
  });
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(s.url); await p.waitForTimeout(5000);
  const c = await p.evaluate(() => (JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}').cotacoes) || {});
  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Bahia' });
  const dia = (t) => c.__EM && c.__EM[t] ? new Date(c.__EM[t]).toLocaleDateString('sv-SE', { timeZone: 'America/Bahia' }) : '';
  ok(c.BBAS3 === 15 && !pedidos.includes('BBAS3'), 'BBAS3 em dia: fica o preço da central e não é buscada de novo');
  ok(c.CXSE3 === 22.5 && dia('CXSE3') === hoje, 'CXSE3 parada 10 dias: preço novo (22,50) com data de hoje');
  ok(c.ITSA4 === 14 && dia('ITSA4') === hoje, 'ITSA4 parada 3 dias: preço novo (14,00)');
  ok(c.IVVB11 === 465 && dia('IVVB11') === hoje, 'IVVB11 sem preço na central: pega 465');
  ok(c.HGLG11 === 150 && dia('HGLG11') < hoje, 'HGLG11 que a brapi não achou: fica o preço velho com a data velha (não vira "agora")');
  ok(c.__ANT && c.__ANT.CXSE3 && Math.abs(c.__ANT.CXSE3.a - 22.28) < 0.02, '"Hoje" da CXSE3 pela variação da brapi');
  ok(pedidos.filter((t) => t === 'CXSE3').length === 1, 'cada papel parado buscado uma vez só');
  ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  await ctx.close(); await nav.close(); s.fechar();
  if (falhas) { console.log(falhas + ' falha(s)'); process.exit(1); }
  console.log('Tudo certo');
})();
