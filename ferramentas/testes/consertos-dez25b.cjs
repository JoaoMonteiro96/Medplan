// Fechar o mês ("Conferir"), "Sua semana" com o que há e nada de retrospectiva/dicas antes de um mês de uso. `fotos` salva em ferramentas/saida/consertos25b.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/consertos25b');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };
const H = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoDias: 30, prazoPadrao: 30 };
const pl = (id, date, payDate, extra) => ({ id, vinculoId: 'h1', date, payDate, hours: 12, gross: 1500, prazoDias: 30, periodo: 'SD', ...extra });
const antigo = { vinculos: [H], shifts: [pl('a', '2026-11-10', '2026-12-10', { recebido: true }), pl('b', '2026-11-20', '2026-12-20'), pl('c', '2026-12-05', '2027-01-04'), pl('d', '2027-01-05', '2027-02-04'), pl('e', '2027-01-07', '2027-02-06')],
  expenses: [{ id: 'x1', description: 'Condomínio', amount: 650, category: 'moradia', dueDate: '2026-12-10', date: '2026-12-10' }, { id: 'x2', description: 'Internet', amount: 120, category: 'moradia', dueDate: '2027-01-06', date: '2027-01-06' }], contab: { modoApp: 'simples' } };
const novo = { vinculos: [H], shifts: [pl('n', '2026-12-25', '2027-01-24')], expenses: [], contab: { modoApp: 'simples' } };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), n = await chromium.launch();
  const abrir = async (dados, quando, w, h) => {
    const c = await n.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', locale: 'pt-BR', deviceScaleFactor: 2 });
    await c.addInitScript((d) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, dados);
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url); await p.waitForTimeout(3500);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(500);
    return { c, p, erros };
  };
  const foto = async (p, nome) => { if (FOTOS) await p.screenshot({ path: path.join(DIR, nome + '.png') }); };
  for (const [w, h] of [[412, 915], [344, 800], [1440, 900]]) {
    let A = await abrir(antigo, '2027-01-03T09:00:00', w, h);
    ok(await A.p.locator('#resumo-falta [data-conferir]').count() === 1 && await A.p.locator('#resumo-contas').count() === 1, w + ': resumo tem os dois "Conferir"');
    if (w < 800) { const t = await A.p.locator('#hoje-semana small').innerText(); ok(/plant|conta|recebimento/.test(t), w + ': Sua semana diz o que há: ' + t); }
    if (await A.p.locator('#resumo-mes').count()) { await A.p.locator('#resumo-mes').evaluate((e) => e.scrollIntoView({ block: 'center' })); await A.p.waitForTimeout(400); await foto(A.p, 'resumo-' + w); }
    await A.p.locator('#resumo-falta [data-conferir]').click(); await A.p.waitForTimeout(1200);
    ok(/dez/i.test(await A.p.locator('body').innerText()), w + ': Conferir abre os recebimentos de dezembro'); await foto(A.p, 'conferir-' + w);
    ok(!A.erros.length, w + ': sem erros ' + A.erros.join(' | ')); await A.c.close();
    A = await abrir(novo, '2026-12-28T09:00:00', w, h);
    const corpo = await A.p.locator('body').innerText();
    ok(!/Seu 2026 no Sallos/.test(corpo) && !/dicas? do mês/.test(corpo), w + ': pessoa nova sem retrospectiva e sem dicas'); await foto(A.p, 'nova-' + w);
    await A.c.close();
  }
  await n.close(); s.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})();
