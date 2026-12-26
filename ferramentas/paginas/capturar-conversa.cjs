// Telas da conversa entre médicos da /conheca (#conversa), com os mesmos plantões dos grupos do começo da página:
// UPA Central, sexta e domingo (paga dia 5; só a sexta caiu) e UPA Girassol, terça à noite (paga dia 10; não caiu). "Hoje" é 20/12/2026.
// Grava conheca/img/c-*.webp e ferramentas/paginas/conversa.json (o que fica aceso em cada tela, em %). Precisa do Python com PIL.
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor } = require('../comum.cjs');
const { D } = require('./guia-dados.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'conversa'), IMG = path.join(__dirname, '../../conheca/img'); fs.mkdirSync(OUT, { recursive: true });
let n = 0; const S = (v, date, payDate, recebido, o = {}) => ({ id: 'z' + n++, vinculoId: v, date, payDate, prazoDias: v === 'uc' ? -5 : -10, gross: 1200, hours: 12, periodo: 'SD', recebido: !!recebido, ...(recebido ? { recebidoEm: payDate } : {}), ...o }), SN = { periodo: 'SN' };
const V = (id, nome, cor, prazoPadrao) => ({ id, nome, cor, tipo: 'plantao', taxOverride: 0, prazoPadrao });
D.vinculos = [V('uc', 'UPA Central', '#0EA5E9', -5), V('ug', 'UPA Girassol', '#F59E0B', -10)];
D.shifts = [S('uc', '2026-11-13', '2026-12-05', 1), S('uc', '2026-11-15', '2026-12-05', 0), S('ug', '2026-11-17', '2026-12-10', 0, SN),
  S('uc', '2026-12-04', '2027-01-05', 0), S('uc', '2026-12-06', '2027-01-05', 0), S('ug', '2026-12-08', '2027-01-10', 0, SN), S('uc', '2026-12-18', '2027-01-05', 0), S('ug', '2026-12-29', '2027-01-10', 0, SN)];
D.expenses = D.expenses.filter((x) => ['c2', 'c7'].includes(x.id)).map((x) => ({ ...x, amount: x.id === 'c2' ? 640 : x.amount })); D.recurringExpenses = [];
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } }), aceso = {};
  const abre = async () => { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-convite-trava': '1', 'mediplan-voz-segurou': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date('2026-12-20T09:12:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' }); return p; };
  // guarda a foto e o retângulo aceso (o elemento que responde à pergunta)
  const foto = async (p, nome, acha, folga = 6) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, nome + '.png') });
    const r = acha && await p.evaluate(acha); if (r) aceso[nome] = [(r[0] - folga) / 3.9, (r[1] - folga) / 8.44, (r[2] + 2 * folga) / 3.9, (r[3] + 2 * folga) / 8.44].map((x) => +x.toFixed(2)); };
  await Promise.all([
(async () => { const p = await abre(); await foto(p, 'hoje'); await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-sheet [data-tab="deve"]'); await p.waitForTimeout(900); await p.click('[data-grupo="UPA Central"] .qdt-cab'); await p.click('[data-grupo="UPA Central"] .qdt-cobrar'); await p.waitForTimeout(600);
      await foto(p, 'cobrar', `(() => { const v = [...document.querySelectorAll('textarea')].find((x) => x.offsetParent).getBoundingClientRect(), b = document.querySelector('#cob-enviar').getBoundingClientRect(); return [v.left, v.top, 390 - 2 * v.left, b.bottom - v.top]; })()`, 7); })(),
    (async () => { const p = await abre(); await p.locator('button[aria-label="Novo lançamento"]:visible').first().click(); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet'); await p.fill('#voz-txt', 'peguei terça à noite na UPA Girassol'); await p.click('#voz-entender'); await p.waitForTimeout(1300);
      await foto(p, 'voz', `(() => { const a = document.querySelector('#voz-txt').getBoundingClientRect(); return [a.left, a.top, 390 - 2 * a.left, a.height]; })()`, 5); })(),
  ].map((x) => x.catch((e) => console.log('ERRO', e.message.split('\n')[0]))));
  await nav.close(); fs.writeFileSync(path.join(__dirname, 'conversa.json'), JSON.stringify(aceso) + '\n'); console.log(JSON.stringify(aceso));
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor n in ('cobrar','voz','hoje'): Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').save(f'{sys.argv[2]}/c-{n}.webp', quality=84, method=6)", OUT, IMG]); process.exit(0);
})();
