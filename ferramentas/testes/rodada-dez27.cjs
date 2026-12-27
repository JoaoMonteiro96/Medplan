// Rodada de 27/12/2026: confirma (ou derruba) achados tirados só da leitura do código. Não é teste de aprovação:
// cada item imprime CONFIRMADO, NÃO CONFIRMADO ou NÃO TESTEI, com o que foi visto. Só dados fictícios.
// Uso: node ferramentas/testes/rodada-dez27.cjs [letras]   ex.: node ferramentas/testes/rodada-dez27.cjs abc
process.env.TZ = 'America/Bahia';
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const quais = process.argv[2] || 'abcdefghi';
const diz = (l, achou, t) => console.log(`${l}) ${achou === null ? 'NÃO TESTEI' : achou ? 'CONFIRMADO' : 'NÃO CONFIRMADO'}: ${t}`);
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const H = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoPadrao: 30 };
const pl = (id, date, extra = {}) => ({ id, vinculoId: 'h1', date, payDate: mais(date, 30), prazoDias: 30, hours: 12, gross: 1500, periodo: 'SD', recebido: false, ...extra });
const base = (o = {}) => ({ vinculos: [H], shifts: [], expenses: [], contab: { modoApp: 'completo' }, taxRateGeral: 15, ...o });

(async () => {
  const s = await servidor(), nav = await chromium.launch();
  const abrir = async ({ dados, quando = '2026-12-27T10:00:00', w = 412, h = 915, extra = {}, nuvem = null }) => {
    const cel = w < 721;
    const c = await nav.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await c.addInitScript(([d, ex, nv]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo');
      if (nv) localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste' })); else localStorage.setItem('mediplan-cloud-skip', '1');
      Object.entries(ex).forEach(([k, v]) => localStorage.setItem(k, v)); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, extra, !!nuvem]);
    if (nuvem) { await c.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: nuvem.mock })); await c.route('https://mock.supabase.co/**', nuvem.rota); }
    await c.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => r.abort());
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url); await p.waitForTimeout(3300);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(300);
    return { c, p, erros };
  };
  const ler = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}')); };
  const aba = async (p, t) => { await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, t); await p.waitForTimeout(900); };
  const toque = async (p, re) => { const r = await p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); return !!b; }, re.source); await p.waitForTimeout(800); return r; };
  const impostos = async (p) => { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await toque(p, /^(Impostos|Contabilidade)/); await p.waitForTimeout(900); };
  const item = async (l, f) => { if (!quais.includes(l)) return; try { await f(); } catch (e) { diz(l, null, 'o roteiro parou: ' + e.message.split('\n')[0]); } };

  await item('a', async () => {
    const d = base({ shifts: [pl('v', '2026-03-10', { recebido: true }), pl('n', '2026-11-10', { recebido: true })] });
    const A = await abrir({ dados: d, quando: '2026-12-15T10:00:00' }); const tinha = !!(await A.p.$('#retro-banner'));
    if (tinha) await A.p.click('#retro-banner .rm-x'); await A.p.waitForTimeout(400);
    const visto = await A.p.evaluate(() => localStorage.getItem('mediplan-retro-visto')); await A.c.close();
    const B = await abrir({ dados: d, quando: '2027-01-05T10:00:00', extra: { 'mediplan-retro-visto': visto || '' } });
    const volta = !!(await B.p.$('#retro-banner'));
    await B.p.click('[aria-label="Configurações"]'); await B.p.waitForTimeout(700); const cfg = /Retrospectiva|Seu 2026/i.test(await B.p.innerText('body'));
    diz('a', tinha && visto === '2026' && !volta && !cfg, `dezembro tinha a faixa: ${tinha}; X gravou "${visto}"; em janeiro a faixa aparece: ${volta}; outra entrada nas Configurações: ${cfg}`); await B.c.close();
  });

  await item('b', async () => {
    const d = base({ vinculos: [H, { ...H, id: 'h2', nome: 'Hospital São Lucas' }], shifts: [pl('um', '2026-12-29'), pl('g1', '2026-12-30', { vinculoId: 'h2' }), pl('g2', '2026-12-31', { vinculoId: 'h2' })] });
    for (const w of [412, 1440]) {
      const A = await abrir({ dados: d, w, h: 900 });
      if (w < 1100) { await aba(A.p, 'calendario'); await toque(A.p, /^Recebimentos/); } else await aba(A.p, 'faturamento');
      for (let k = 0; k < 1; k++) { await A.p.click('.month-pill [aria-label="Próximo mês"]'); await A.p.waitForTimeout(800); }
      const l = await A.p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it, #fat-tabela tbody tr:not(.rc-g)')].map((x) => x.innerText.replace(/\s+/g, ' ')));
      const um = l.find((x) => /UPA Norte/.test(x)) || '', g = l.find((x) => /São Lucas/.test(x)) || '';
      diz('b', /Recebi/.test(um) && /previsto/i.test(g), `${w}px, hoje 27/12, mês janeiro: plantão de 29/12 sozinho = "${um}" | dois de 30 e 31/12 = "${g}"`); await A.c.close();
    }
  });

  await item('c', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-01')] }) });
    await A.p.click('[aria-label="Configurações"]'); await A.p.waitForTimeout(700); await A.p.click('.cfg-row[data-cfg="hospitais"]'); await A.p.waitForTimeout(700);
    await A.p.click('#cfg-tax'); await A.p.keyboard.press('End'); await A.p.keyboard.type('6'); await A.p.waitForTimeout(400);
    const campo = await A.p.inputValue('#cfg-tax'); const d = await ler(A.p);
    await A.p.goto(s.url); await A.p.waitForTimeout(3000); await A.p.addStyleTag({ content: '#splash{display:none!important}' });
    await A.p.click('.dock .dk-novo'); await A.p.waitForTimeout(500); await A.p.click('.add-op[data-add="plantao"]'); await A.p.waitForTimeout(700);
    await A.p.click('#lz-novo'); await A.p.fill('#lz-nome', 'Hospital Teste'); await A.p.click('#lancar-sheet [data-dia="2026-12-29"]'); await A.p.click('#lz-ir'); await A.p.waitForTimeout(600);
    const taxa = await A.p.inputValue('#lz-taxa').catch(() => 'sem campo');
    const fica = await A.p.evaluate(() => { const e = document.querySelector('#lancar-sheet'); const m = e && e.innerText.match(/Fica com você[^\n]*\n?[^\n]*/); return m ? m[0].replace(/\s+/g, ' ') : ''; });
    await A.p.fill('#lz-valor', '150000'); await A.p.waitForTimeout(500);
    console.log('     passo do dinheiro: ' + (await A.p.innerText('#lancar-sheet')).replace(/\s+/g, ' '));
    diz('c', Number(campo) > 100, `campo ficou "${campo}", guardado impostoPadrao=${JSON.stringify(d.contab.impostoPadrao)}; hospital novo vem com imposto "${taxa}" ${fica}`); await A.c.close();
  });

  await item('d', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-03-10', { recebido: true })] }), quando: '2027-01-05T10:00:00' }); await impostos(A.p); await toque(A.p, /^IR do ano$/);
    const campos = A.p.locator('.ir-campo input:not([type=checkbox])');
    const n = await campos.count(); const rot = await A.p.evaluate(() => [...document.querySelectorAll('.ir-campo label')].map((x) => x.textContent));
    for (let i = 0; i < Math.min(n, 4); i++) { await campos.nth(i).click(); await A.p.keyboard.press('Control+A'); await A.p.keyboard.press('Backspace'); await campos.nth(i).type(String((i + 1) * 111100), { delay: 5 }); await A.p.waitForTimeout(150); }
    const v26 = []; for (let i = 0; i < Math.min(n, 4); i++) v26.push(await campos.nth(i).inputValue());
    await A.p.click('#ir-anos [data-ir-ano="2027"]'); await A.p.waitForTimeout(700);
    const v27 = []; for (let i = 0; i < Math.min(n, 4); i++) v27.push(await campos.nth(i).inputValue());
    diz('d', n >= 4 && v26.join() === v27.join(), `campos ${rot.join(' / ')}; 2026 = ${v26.join(' · ')}; ao tocar em 2027 = ${v27.join(' · ')}`); await A.c.close();
  });

  await item('e', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-03-10', { recebido: true })] }), quando: '2027-01-05T10:00:00' }); await impostos(A.p); await toque(A.p, /^Notas$/);
    const bts = await A.p.evaluate(() => [...document.querySelectorAll('[data-dgv="ct-rel"] button')].map((b) => b.textContent.trim()).filter((t) => /Ano de|Planilha/.test(t)));
    await A.p.click('.month-pill [aria-label="Mês anterior"]'); await A.p.waitForTimeout(800);
    const bts2 = await A.p.evaluate(() => [...document.querySelectorAll('[data-dgv="ct-rel"] button')].map((b) => b.textContent.trim()).filter((t) => /Ano de|Planilha/.test(t)));
    diz('e', bts.includes('Ano de 2027') && !bts.includes('Ano de 2026'), `em 05/01/2027 os botões são: ${bts.join(' | ')}; só voltando o mês do topo para dezembro: ${bts2.join(' | ')}`); await A.c.close();
  });

  await item('f', async () => {
    // hoje segunda 28/12; o pagamento tinha data de domingo 27/12
    for (const [quando, pay, nome] of [['2026-12-28T08:00:00', '2026-12-27', 'domingo'], ['2026-12-27T08:00:00', '2026-12-26', 'sábado']]) {
      const A = await abrir({ dados: base({ shifts: [pl('a', mais(pay, -30), { payDate: pay })] }), quando });
      const t = await A.p.innerText('body'); const perg = (t.match(/Já caiu na conta\?\s*\n[^\n]*(\n[^\n]*)?/) || [''])[0].replace(/\s+/g, ' ');
      const resumo = (t.match(/\d+ (urgentes?)[^\n]*/) || [''])[0];
      const tit = await A.p.$('#avisos-titulo'); if (tit) { await tit.click(); await A.p.waitForTimeout(500); }
      const av = ((await A.p.innerText('body')).match(/[^\n]*pagamento previsto para[^\n]*/) || [''])[0];
      diz('f', !!resumo && !!av, `data de pagamento no ${nome} (${pay}), visto no dia seguinte: "${resumo}" · "${av}" · ${perg}`); await A.c.close();
    }
  });

  await item('g', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-01')] }), h: 640 }); await aba(A.p, 'calendario');
    const rola = async () => { await A.p.evaluate(() => window.scrollTo(0, 150)); await A.p.waitForTimeout(400); return A.p.evaluate(() => Math.round(scrollY)); };
    const mes = () => A.p.evaluate(() => document.querySelector('.month-pill .mp-open').textContent);
    const a0 = await rola(); await A.p.evaluate(() => document.querySelector('.month-pill [aria-label="Próximo mês"]').click()); await A.p.clock.runFor(1200); await A.p.waitForTimeout(900); const a1 = await A.p.evaluate(() => Math.round(scrollY)), m1 = await mes();
    const b0 = await rola();
    await A.p.evaluate(() => { const g = document.querySelector('.calendar-grid'), r = g.getBoundingClientRect(), y = r.top + 100;
      const t = (x) => new Touch({ identifier: 1, target: g, clientX: x, clientY: y });
      g.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(300)], changedTouches: [t(300)] }));
      g.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(80)] })); });
    await A.p.clock.runFor(1200); await A.p.waitForTimeout(1500); const b1 = await A.p.evaluate(() => Math.round(scrollY)), m2 = await mes();
    diz('g', m2 !== m1 && b1 < b0 - 60 && a1 > a0 - 60, `seta: rolagem ${a0} -> ${a1} (${m1}); dedo: ${b0} -> ${b1} (${m2})`); await A.c.close();
  });

  await item('h', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-11-20')] }) });
    await A.p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'sallos-nova-versao', v: '999999999999' } }))); await A.p.waitForTimeout(600);
    const av = () => A.p.evaluate(() => (document.querySelector('.aviso') || {}).innerText || '');
    const a0 = (await av()).replace(/\s+/g, ' ');
    await toque(A.p, /^Sim$/); const a1 = (await av()).replace(/\s+/g, ' ');
    await A.p.clock.runFor(15000); await A.p.waitForTimeout(800); const a2 = (await av()).replace(/\s+/g, ' ');
    await aba(A.p, 'calendario'); await aba(A.p, 'inicio');
    await A.p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'sallos-versao', v: '999999999999' } }))); await A.p.waitForTimeout(600);
    const a3 = (await av()).replace(/\s+/g, ' ');
    await A.p.click('[aria-label="Configurações"]'); await A.p.waitForTimeout(700); const cfg = await A.p.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.offsetParent && /Atualizar/.test(b.textContent)));
    diz('h', /Nova versão/.test(a0) && !/Nova versão/.test(a2) && !/Nova versão/.test(a3) && !cfg, `antes: "${a0}" · depois do Sim: "${a1}" · 15 s depois: "${a2}" · nova resposta do service worker: "${a3}" · botão Atualizar nas Configurações: ${cfg}`); await A.c.close();
  });

  await item('i', async () => {
    const DB = new Map(); let rel = Date.parse('2026-12-01T10:00:00Z'); const agora = () => new Date(rel += 1000).toISOString();
    const mock = `(() => { const ses = { user: { id: 'u1', email: 'teste@exemplo.com' }, access_token: 'x' };
      const call = (q) => fetch('https://mock.supabase.co/q', { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
      const builder = (table) => { const q = { table, op: 'select', filtros: [] }; const b = { select() { return b; }, gt(c, v) { q.filtros.push(['gt', c, v]); return b; }, eq(c, v) { q.filtros.push(['eq', c, v]); return b; }, order() { return b; }, range(a, z) { q.range = [a, z]; return b; }, in() { return b; }, upsert(rows) { q.op = 'upsert'; q.rows = rows; return b; }, delete() { q.op = 'delete'; return b; }, then(ok, no) { return call(q).then(ok, no); } }; return b; };
      window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}), updateUser: async () => ({}) }, from: builder, rpc: async () => ({ data: null, error: null }) }) }; })();`;
    const rota = async (r) => { const q = JSON.parse(r.request().postData() || '{}'); let resp = { data: null, error: null };
      if (q.table === 'records') { if (q.op === 'upsert') q.rows.forEach((x) => DB.set(x.collection + '|' + x.id, { ...x, updated_at: agora() })); else if (q.op === 'select') { let l = [...DB.values()]; q.filtros.forEach(([f, c, v]) => { if (f === 'gt') l = l.filter((x) => x[c] > v); if (f === 'eq') l = l.filter((x) => String(x[c]) === String(v)); }); l.sort((a, b) => (a.collection + a.id).localeCompare(b.collection + b.id)); resp.data = q.range ? l.slice(q.range[0], q.range[1] + 1) : l; } } else resp.data = [];
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(resp) }); };
    const poe = (c, id, data) => DB.set(c + '|' + id, { user_id: 'u1', collection: c, id, data, deleted: false, updated_at: agora() });
    poe('settings', 'main', { taxRateGeral: 15, contab: { modoApp: 'completo' } }); poe('vinculos', 'h-conta', { ...H, id: 'h-conta' }); poe('shifts', 'c1', pl('c1', '2026-12-29', { vinculoId: 'h-conta' })); poe('shifts', 'c2', pl('c2', '2026-12-30', { vinculoId: 'h-conta' }));
    const A = await abrir({ dados: base({ shifts: [pl('l1', '2026-12-29'), pl('l2', '2026-12-30')] }), nuvem: { mock, rota } }); await A.p.waitForTimeout(3000); const d = await ler(A.p);
    const sh = d.shifts || [];
    diz('i', sh.length === 4, `conta com 2 plantões + aparelho sem conta com os mesmos 2 (mesmo hospital, dia e turno): ficaram ${sh.length} plantões (${sh.map((x) => x.date.slice(8) + ' ' + x.periodo).join(', ')}), ${d.vinculos.length} hospital(is); na nuvem: ${[...DB.keys()].filter((k) => k.startsWith('shifts|')).length}`); await A.c.close();
  });

  await nav.close(); s.fechar();
})();
