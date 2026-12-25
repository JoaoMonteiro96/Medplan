// Cinco consertos de 25/12/2026: "A receber" na Hoje e em Recebimentos, resumo do mês só com o que caiu,
// entrar numa conta antiga sem perder o que está no aparelho e sair sem internet com aviso. Grava fotos com o argumento `fotos`.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const DB = new Map(); let relogio = Date.parse('2026-11-22T10:00:00Z'); const consultas = [];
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
    if (q.op === 'upsert') q.rows.forEach((x) => DB.set(x.collection + '|' + x.id, { ...x, updated_at: agora() }));
    else if (q.op === 'delete') DB.clear();
    else { let l = [...DB.values()]; q.filtros.forEach(([f, c, v]) => { if (f === 'gt') l = l.filter((x) => x[c] > v); if (f === 'eq') l = l.filter((x) => String(x[c]) === String(v)); }); l.sort((a, b) => (a.collection + a.id).localeCompare(b.collection + b.id)); resp.data = q.range ? l.slice(q.range[0], q.range[1] + 1) : l; }
  } else resp.data = [];
  r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(resp) });
}
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const fotos = process.argv[2] === 'fotos', pasta = require('path').join(__dirname, '..', 'saida', 'consertos25'); require('fs').mkdirSync(pasta, { recursive: true });
  const abrir = async ({ dados, quando, nuvem, w = 412, h = 915, extra = {} }) => {
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', locale: 'pt-BR', deviceScaleFactor: fotos ? 2 : 1, isMobile: w < 700, hasTouch: w < 700 });
    await ctx.addInitScript(([d, nuvem, extra]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-perfil-depois', String(Date.now()));
      if (nuvem) localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste' })); else localStorage.setItem('mediplan-cloud-skip', '1');
      Object.entries(extra).forEach(([k, v]) => localStorage.setItem(k, v));
      if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, !!nuvem, extra]);
    if (nuvem) { await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK })); await ctx.route('https://mock.supabase.co/**', (r) => (ctx.semRede ? r.abort() : rota(r))); }
    await ctx.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => r.abort());
    const p = await ctx.newPage(); if (quando) await p.clock.install({ time: new Date(quando) });
    const erros = []; p.on('pageerror', (e) => erros.push(e.message)); const perguntas = [];
    p.on('dialog', (d) => { perguntas.push(d.message()); d.dismiss(); });
    await p.goto(s.url); await p.waitForTimeout(3500); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros, perguntas };
  };
  const ler = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}'));
  const foto = async (p, n) => { if (fotos) { await p.waitForTimeout(700); await p.screenshot({ path: pasta + '/' + n + '.png' }); } };
  const H = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoDias: 30, prazoPadrao: 30 };
  const base = (o) => ({ vinculos: [H], shifts: [], expenses: [], contab: { modoApp: 'simples' }, ...o });
  const pl = (id, date) => ({ id, vinculoId: 'h1', date, hours: 12, periodo: 'SD', gross: 1500, prazoDias: 30, payDate: new Date(Date.parse(date + 'T12:00:00') + 30 * 864e5).toISOString().slice(0, 10) });

  // 1) plantão que só cai no mês seguinte
  for (const [w, h] of [[412, 915], [344, 780]]) {
    const A = await abrir({ dados: base({ shifts: [pl('s1', '2026-12-25')] }), quando: '2026-12-28T09:00:00', w, h });
    const t = await A.p.locator('#hoje-a-receber').innerText().catch(() => '');
    ok(/A receber R\$/.test(t) && /UPA Norte/.test(t) && /24\/01/.test(t), w + ': Hoje mostra "A receber" com hospital e dia: ' + t.replace(/\n/g, ' · '));
    await foto(A.p, '1-hoje-' + w);
    await A.p.click('#hoje-a-receber'); await A.p.waitForTimeout(900);
    ok(/UPA Norte/.test(await A.p.innerText('#fat-plantoes').catch(() => '')), w + ': um toque abre os recebimentos de janeiro');
    await A.p.locator('[data-tab="inicio"]:visible').first().click(); await A.p.waitForTimeout(500);
    ok(!A.erros.length, 'sem erros ' + A.erros.join('|')); await A.ctx.close();
  }
  { const A = await abrir({ dados: base({ shifts: [pl('s1', '2026-12-25')] }), quando: '2026-12-28T09:00:00' });
    await A.p.locator('[data-tab="calendario"]:visible').first().click(); await A.p.waitForTimeout(600); await A.p.getByText('Recebimentos', { exact: true }).locator('visible=true').first().click(); await A.p.waitForTimeout(900);
    const t = await A.p.locator('#pl-prox').innerText().catch(() => '');
    ok(/A receber R\$/.test(t) && /Ver janeiro/.test(t), 'Recebimentos de dezembro aponta para janeiro'); await foto(A.p, '1-recebimentos'); await A.ctx.close(); }

  // 2) resumo do mês: só o que caiu
  { const d = base({ shifts: [{ ...pl('s1', '2026-11-05'), recebido: true }, pl('s2', '2026-11-20')], expenses: [{ id: 'e1', description: 'Aluguel', amount: 900, date: '2026-12-10', category: 'Moradia', paid: true }] });
    const A = await abrir({ dados: d, quando: '2027-01-03T09:00:00' });
    const t = await A.p.locator('#resumo-mes').innerText().catch(() => '');
    ok(/Caiu/i.test(t) && /Ainda não caiu/.test(t) && /até agora/i.test(t), 'resumo separa o que caiu do que não caiu: ' + t.replace(/\n/g, ' · '));
    if (fotos) await A.p.locator('#resumo-mes').scrollIntoViewIfNeeded(); await foto(A.p, '2-resumo'); await A.ctx.close(); }

  // 4a) aparelho usado sem conta entra numa conta que já tem dados
  DB.clear();
  const nuvemCfg = { taxRateGeral: 15, cotacoes: {}, limits: {}, contab: { modoApp: 'completo', eventos: [{ id: 'ev-conta', data: '2026-12-30', titulo: 'Da conta' }] } };
  const poe = (c, id, data) => DB.set(c + '|' + id, { user_id: 'u1', collection: c, id, data, deleted: false, updated_at: agora() });
  poe('settings', 'main', nuvemCfg); poe('vinculos', 'h-conta', { ...H, id: 'h-conta' }); poe('shifts', 'sc', { ...pl('sc', '2026-12-01'), vinculoId: 'h-conta' });
  const local = base({ shifts: [pl('s9', '2026-12-25')], taxRateGeral: 11, limits: { geral: 4000 }, contab: { modoApp: 'simples', ferias: [{ id: 'f1', ini: '2027-02-01', fim: '2027-02-10' }], eventos: [{ id: 'ev-ap', data: '2026-12-31', titulo: 'Do aparelho' }] } });
  { const A = await abrir({ dados: local, nuvem: true }); await A.p.waitForTimeout(2500); const d = await ler(A.p);
    ok((d.vinculos || []).length === 1 && d.vinculos[0].id === 'h-conta', 'o mesmo hospital não fica duplicado');
    ok((d.shifts || []).length === 2 && d.shifts.every((x) => x.vinculoId === 'h-conta'), 'os dois plantões ficam, no mesmo hospital');
    ok((d.contab.ferias || []).length === 1 && (d.contab.eventos || []).length === 2, 'férias e eventos do aparelho continuam, junto com os da conta');
    ok(d.taxRateGeral === 11 && d.limits && d.limits.geral === 4000, 'imposto e teto do aparelho continuam');
    ok(d.contab.modoApp === 'completo', 'onde os dois têm escolha, vale a da conta');
    const sn = DB.get('settings|main').data; ok(sn.contab.ferias && sn.contab.ferias.length === 1 && DB.get('shifts|s9').data.vinculoId === 'h-conta', 'e a nuvem recebe o resultado');
    ok(!A.erros.length, 'sem erros ' + A.erros.join('|')); await A.ctx.close(); }

  // 4b) abre sem internet, lança e tenta sair da conta
  DB.clear(); 
  { const A = await abrir({ dados: base({ shifts: [pl('s1', '2026-12-25')] }), nuvem: true }); await A.p.waitForTimeout(2000);
    A.ctx.semRede = true;
    await A.p.goto(s.url + 'manifest.json');
    await A.p.evaluate((n) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.shifts.push(n); d.__sujos = [...(d.__sujos || []), 'shifts|' + n.id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, pl('novo', '2026-12-26'));
    await A.p.goto(s.url); await A.p.waitForTimeout(3500); await A.p.addStyleTag({ content: '#splash{display:none!important}' });
    await A.p.click('[aria-label="Configurações"], #dsb-config'); await A.p.waitForTimeout(700);
    await A.p.click('.cfg-row[data-cfg="nuvem"]').catch(() => {}); await A.p.waitForTimeout(700);
    await A.p.getByRole('button', { name: /Sair/ }).first().click(); await A.p.waitForTimeout(900);
    ok(A.perguntas.some((m) => /não foi para a nuvem/.test(m)), 'sair sem internet avisa antes de apagar: ' + (A.perguntas[0] || 'sem pergunta'));
    ok(((await ler(A.p)).shifts || []).some((x) => x.id === 'novo'), 'cancelando, o plantão continua no aparelho'); await A.ctx.close(); }

  // 5) Ajuda
  { const A = await abrir({ dados: base({}) });
    await A.p.click('[aria-label="Ajuda"]'); await A.p.waitForTimeout(700);
    await A.p.locator('input[type="search"], .aj-busca input').first().fill('codigo'); await A.p.waitForTimeout(500);
    await A.p.getByText('Esqueci o código do app.').click(); await A.p.waitForTimeout(400); await foto(A.p, '5-ajuda-codigo');
    await A.p.locator('input[type="search"], .aj-busca input').first().fill('internet'); await A.p.waitForTimeout(500);
    await A.p.getByText('Funciona sem internet?').click(); await A.p.waitForTimeout(400);
    ok(await A.p.getByText(/sem conta, fica só neste aparelho/).count() === 1, 'Ajuda diz que sem conta fica só no aparelho'); await foto(A.p, '5-ajuda-internet'); await A.ctx.close(); }

  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
