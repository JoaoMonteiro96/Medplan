// Telas das abas "Investimentos" e "Férias" da /conheca, com o mesmo médico inventado da simulação (guia-dados.cjs).
// Salva ferramentas/saida/extras/*.png e já grava conheca/img/t-cotacoes.webp, t-dividendos.webp e t-ferias.webp (precisa do Python com PIL).
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
const { HOJE, D, S, SN } = require('./guia-dados.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'extras'), IMG = path.join(__dirname, '../../conheca/img'); fs.mkdirSync(OUT, { recursive: true });
// papéis de exemplo: código, classe, quantidade, preço médio, preço de agora e fechamento de ontem (números inventados)
const P = [['HGLG11', 'FII', 180, 155, 161.2, 159.9], ['ITSA4', 'Ações', 1300, 10.2, 11.14, 11.02], ['IVVB11', 'ETF', 60, 300, 402.3, 399.1], ['MXRF11', 'FII', 900, 9.8, 9.66, 9.71], ['CXSE3', 'Ações', 800, 13.5, 15.02, 15.11], ['PSSA3', 'Ações', 200, 36, 48.3, 47.7]];
const PAGA = { HGLG11: [1.1, '15'], MXRF11: [0.1, '14'], CXSE3: [0.4, '16'] };
const agora = new Date(HOJE + 'T14:35:00-03:00');
D.investments = P.map(([t, c, q, pm], i) => ({ id: 'e' + i, description: t, category: c, date: '2026-11-03', tipo: 'compra', qty: q, price: pm, amount: q * pm, posicaoInicial: true }));
D.cotacoes = { ...Object.fromEntries(P.map((x) => [x[0], x[4]])), __ANT: Object.fromEntries(P.map((x) => [x[0], { a: x[5], d: HOJE }])), __EM: Object.fromEntries(P.map((x) => [x[0], agora.toISOString()])), __centralEm: agora.toISOString() };
let sem = 7; const rnd = () => { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; };
const intra = { d: HOJE, t: Object.fromEntries(P.map(([t, , , , p, a]) => { const l = [], n = 55; let v = a; for (let k = 0; k <= n; k++) { const alvo = a + (p - a) * (k / n); v = alvo + (v - alvo) * 0.7 + (rnd() - 0.5) * Math.abs(p - a) * 0.35; l.push([600 + k * 5, +(k === n ? p : v).toFixed(2)]); } return [t, l]; })) };
// férias de 11 a 24 de janeiro: três plantões para passar; as contas de fevereiro continuam pagas
const c = (id, description, amount, category, dia) => ({ id, description, amount, category, dueDay: dia, startMonth: '2026-12' });
const F = JSON.parse(JSON.stringify(D)); F.recurringExpenses = [c('r1', 'Aluguel', 4800, 'moradia', 10), c('r2', 'Escola', 2900, 'educacao', 16), c('r3', 'Cartão de crédito', 5200, 'cartao', 12), c('r4', 'Plano de saúde', 1340, 'saude', 5)]; F.expenses = [];
F.shifts.push(S('v3', '2027-01-06', '2027-02-05', 2000, 0), S('v4', '2027-01-13', '2027-02-12', 2000, 0), S('v5', '2027-01-16', '2027-02-15', 1800, 0, SN), S('v3', '2027-01-20', '2027-02-19', 2000, 0), S('v4', '2027-01-27', '2027-02-26', 4000, 0), S('v5', '2027-01-29', '2027-02-28', 1800, 0, SN));
F.vinculos = F.vinculos.map((v) => ({ ...v, escala: undefined }));
// recebimentos de dezembro com poucos plantões, para eles e os dividendos aparecerem na mesma tela
const R = JSON.parse(JSON.stringify(D)); R.vinculos = R.vinculos.filter((v) => v.id !== 'v1'); R.shifts = [S('v3', '2026-11-16', '2026-12-16', 2400, 1), S('v4', '2026-11-12', '2026-12-12', 2000, 1), S('v5', '2026-11-20', '2026-12-20', 1800, 0, SN)];
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  const abre = async (d) => { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, i]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-convite-trava': '1', 'mediplan-intradia': JSON.stringify(i), 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, [d, intra]);
    const p = await ctx.newPage(); await p.clock.setFixedTime(agora);
    await p.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (!/functions\/v1\/proventos/.test(u)) return r.abort(); const t = new URL(u).searchParams.get('t'), x = PAGA[t];
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: x ? [{ data_com: '2026-11-30', pagamento: '2026-12-' + x[1], valor: x[0], tipo: /3$/.test(t) ? 'DIVIDENDO' : 'RENDIMENTO' }] : [] }) }); });
    await p.goto(s.url); await p.waitForTimeout(3500); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' }); return p; };
  const foto = async (p, n) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  await Promise.all([
    (async () => { const p = await abre(D); await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(1500);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Ativos').click()); await p.waitForTimeout(700); await p.click('#cl-tot-dia'); await foto(p, 'cotacoes'); })(),
    (async () => { const p = await abre(R); await p.waitForTimeout(1500); await irPara(p, 'calendario'); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(900); await p.evaluate(() => { let e = [...document.querySelectorAll('.app *')].filter((x) => x.getClientRects().length && !x.children.length && x.textContent.trim() === 'Dividendos').pop(); e.click(); }); await p.waitForTimeout(500);
      await p.evaluate(() => { const c = document.querySelector('#fat-plantoes'); scrollTo(0, c.getBoundingClientRect().top + scrollY - 72); }); await foto(p, 'dividendos'); })(),
    (async () => { const p = await abre(F); await irPara(p, 'calendario'); await p.waitForTimeout(700); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Férias').click()); await p.waitForSelector('#ferias-sheet');
      await p.fill('#fer-ini', '2027-01-11'); await p.fill('#fer-fim', '2027-01-24'); await p.evaluate(() => document.activeElement.blur()); await foto(p, 'ferias'); console.log(await p.evaluate(() => { const x = document.querySelector('#ferias-sheet'); return [x.scrollHeight, x.clientHeight, x.innerText.replace(/\n/g, ' ')]; })); })(),
  ].map((x) => x.catch((e) => console.log('ERRO', e.message.split('\n')[0]))));
  await nav.close();
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor n in ('cotacoes','dividendos','ferias'): Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').save(f'{sys.argv[2]}/t-{n}.webp', quality=84, method=6)", OUT, IMG]);
  process.exit(0);
})();
