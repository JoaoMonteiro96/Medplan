// As cinco telas da roda da abertura (proposta de 31/12/2026, conheca-molde-novo.html), com o mesmo médico inventado do teste (guia-dados.cjs, estado D:
// a manhã do dia 16, igual à folha "Com o Sallos"). Grava conheca/img/r-*.webp (precisa do Python com PIL). Uso: node ferramentas/paginas/capturar-roda.cjs
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor } = require('../comum.cjs'); const { HOJE, D } = require('./guia-dados.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'roda'), IMG = path.join(__dirname, '../../conheca/img'); fs.mkdirSync(OUT, { recursive: true });
const TELAS = { agenda: 'calendario', deve: 'deve', hoje: 'inicio', contas: 'despesas', invest: 'investimentos' };
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  await Promise.all(Object.entries(TELAS).map(async ([nome, aba]) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-convite-trava': '1', 'mediplan-voz-segurou': '1', 'mediplan-dica-pagar': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(HOJE + 'T09:12:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' });
    await p.evaluate(async (t) => { const c = (x) => { const b = [...document.querySelectorAll(x)].find((y) => y.offsetParent); b && b.click(); return !!b; };
      if (t === 'inicio' || c(`.dock .dk-btn[data-tab="${t}"]`)) return; [...document.querySelectorAll('.dock button')].find((b) => /Mais/.test(b.textContent)).click(); await new Promise((r) => setTimeout(r, 700)); c(`.dk-sheet [data-tab="${t}"]`); }, aba);
    await p.waitForTimeout(1600); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, nome + '.png') });
  }));
  await nav.close();
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor n in sys.argv[3:]: Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').resize((640,1385),Image.LANCZOS).save(f'{sys.argv[2]}/r-{n}.webp', quality=82, method=6)", OUT, IMG, ...Object.keys(TELAS)]); console.log('5 telas'); process.exit(0);
})();
