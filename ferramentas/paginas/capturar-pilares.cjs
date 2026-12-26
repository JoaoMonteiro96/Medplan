// As três telas principais da /conheca (Agenda, Recebimentos e Hoje), com o mesmo médico inventado da simulação (guia-dados.cjs).
// Salva ferramentas/saida/pilares/*.png e grava conheca/img/p-agenda.webp, p-recebimentos.webp e p-hoje.webp (precisa do Python com PIL).
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
const { HOJE, D } = require('./guia-dados.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'pilares'), IMG = path.join(__dirname, '../../conheca/img'); fs.mkdirSync(OUT, { recursive: true });
// dois plantões que já passaram do dia de cair, para a tela mostrar o atraso e o botão Cobrar
D.shifts = D.shifts.map((s) => (s.payDate === HOJE && !s.recebido ? { ...s, payDate: s.vinculoId === 'v3' ? '2026-12-09' : '2026-12-12' } : s));
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  const abre = async () => { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-convite-trava': '1', 'mediplan-voz-segurou': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(HOJE + 'T09:12:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' }); return p; };
  const foto = async (p, n) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  await Promise.all([
    (async () => { const p = await abre(); await foto(p, 'hoje'); })(),
    (async () => { const p = await abre(); await irPara(p, 'calendario'); await foto(p, 'agenda'); })(),
    (async () => { const p = await abre(); await irPara(p, 'calendario'); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0)); await foto(p, 'recebimentos'); })(),
  ].map((x) => x.catch((e) => console.log('ERRO', e.message.split('\n')[0]))));
  await nav.close();
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor n in ('agenda','recebimentos','hoje'): Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').save(f'{sys.argv[2]}/p-{n}.webp', quality=84, method=6)", OUT, IMG]); process.exit(0);
})();
