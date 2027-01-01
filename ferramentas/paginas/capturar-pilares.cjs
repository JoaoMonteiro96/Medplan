// As três telas principais da /conheca (Agenda, Recebimentos e Hoje), com o mesmo médico inventado da simulação (guia-dados.cjs).
// Salva ferramentas/saida/pilares/*.png e grava conheca/img/p-agenda.webp, p-recebimentos.webp e p-hoje.webp (precisa do Python com PIL).
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
// Recebimentos e Hoje: o estado D2 (depois de marcar o que caiu). Agenda: o estado D, a manhã do dia 16, o mesmo da folha "Com o Sallos" da página
// e do começo do teste; junto sai ferramentas/paginas/agenda.json (os números do resumo e onde fica, na foto, o dia do próximo plantão).
const { HOJE, D, D2 } = require('./guia-dados.cjs'); const PROX = 18; // sexta, 18: o próximo plantão do exemplo
const OUT = path.join(__dirname, '..', 'saida', 'pilares'), IMG = path.join(__dirname, '../../conheca/img'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  const abre = async (dados = D2) => { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-convite-trava': '1', 'mediplan-voz-segurou': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, dados);
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(HOJE + 'T09:12:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' }); return p; };
  const foto = async (p, n) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  await Promise.all([
    (async () => { const p = await abre(); await foto(p, 'hoje'); })(),
    (async () => { const p = await abre(D); await irPara(p, 'calendario'); await p.evaluate(() => scrollTo(0, 0)); await foto(p, 'agenda');
      const a = await p.evaluate((dia) => { const t = document.querySelector('#pl-resumo').innerText.replace(/\s+/g, ' '), n = (r) => +(t.match(r) || [])[1].replace(/\D/g, '');
        const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.offsetParent && x.querySelector('.cal-day-num') && x.querySelector('.cal-day-num').textContent.trim() === String(dia)), g = c.querySelector('.cal-tag'), b = c.getBoundingClientRect(), pc = (v, de) => +(100 * v / de).toFixed(2);
        return { feitos: n(/(\d+)\s*\/\s*\d+/), total: n(/\d+\s*\/\s*(\d+)/), horas: n(/(\d+)h/), dias: n(/(\d+) dias/), previsto: n(/Previsto em \S+ R\$\s*([\d.]+)/), mes: (t.match(/Previsto em (\S+)/) || [])[1],
          prox: { dia, sigla: g.textContent.trim(), hospital: g.getAttribute('title'), x: pc(b.x, innerWidth), y: pc(b.y, innerHeight), w: pc(b.width, innerWidth), h: pc(b.height, innerHeight) } }; }, PROX);
      fs.writeFileSync(path.join(__dirname, 'agenda.json'), JSON.stringify(a, null, 1) + '\n'); console.log('agenda', JSON.stringify(a)); })(),
    (async () => { const p = await abre(); await irPara(p, 'calendario'); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0)); await foto(p, 'recebimentos'); })(),
  ].map((x) => x.catch((e) => console.log('ERRO', e.message.split('\n')[0]))));
  await nav.close();
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor n in ('agenda','recebimentos','hoje'): Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB').save(f'{sys.argv[2]}/p-{n}.webp', quality=84, method=6)", OUT, IMG]); process.exit(0);
})();
