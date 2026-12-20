// Editar um plantão e levar o valor e o prazo para todos do mesmo hospital que ainda não caíram (com Desfazer). E o olho de ocultar valores em cada tela.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const d = dadosDeTeste('completo');
  // dia do mês atual com plantão de um hospital que tem outros plantões ainda não recebidos depois (as datas do teste andam com o dia de hoje)
  const mesAtual = new Date().toISOString().slice(0, 7);
  const alvo = d.shifts.filter((s) => s.date.startsWith(mesAtual) && !s.recebido).sort((a, b) => a.date.localeCompare(b.date))
    .find((s) => d.shifts.some((o) => o !== s && o.vinculoId === s.vinculoId && !o.recebido && o.date > s.date) && !d.shifts.some((o) => o !== s && o.date === s.date));
  const DIA = alvo.date.slice(8);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => { ok = false; console.log('ERRO', e.message); });
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  // olho em cada tela do celular
  for (const t of ['calendario', 'despesas']) {
    await p.evaluate((t) => document.querySelector(`.dk-btn[data-tab="${t}"]`).click(), t); await p.waitForTimeout(500);
    const tem = await p.evaluate(() => !!document.querySelector('.olho-pag button'));
    if (!tem) { ok = false; console.log('sem olho em', t); }
  }
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="inicio"]').click()); await p.waitForTimeout(500);
  if (!(await p.evaluate(() => !!document.querySelector('.olho-pag button')))) { ok = false; console.log('sem olho na Hoje'); }
  await p.screenshot({ path: path.join(OUT, 'olho-hoje.png') });
  // editar o plantão do dia 10 (Hospital São Lucas) e aplicar a todos
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(600);
  await p.evaluate((DIA) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(+DIA)); c.click(); }, DIA); await p.waitForTimeout(500);
  const vid = await p.evaluate(() => { const b = document.querySelector('.dia-it.pl .dia-row'); b.click(); return null; }); await p.waitForTimeout(400);
  await p.fill('[data-editar-plantao] input', '175000'); await p.waitForTimeout(300);
  await p.evaluate(() => { const sh = document.querySelector('.sheet.tall'); const el = document.querySelector('[data-aplicar-todos]'); if (el) el.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, 'editar-todos.png') });
  const info = await p.evaluate(() => { const b = document.querySelector('[data-todos]'); return b ? { vid: b.getAttribute('data-todos') } : null; });
  if (!info) { ok = false; console.log('sem a escolha Só este / Todos'); }
  else {
    await p.click('[data-todos]'); await p.waitForTimeout(800);
    const r = await p.evaluate(([vid, DIA]) => { const dia = new Date().toISOString().slice(0, 8) + DIA; const x = JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.filter((s) => s.vinculoId === vid && !s.recebido); const dep = x.filter((s) => s.date >= dia), ant = x.filter((s) => s.date < dia); return { n: dep.length, todos1750: dep.every((s) => Number(s.gross) === 1750) && ant.every((s) => Number(s.gross) !== 1750) }; }, [info.vid, DIA]);
    if (!r.todos1750) { ok = false; console.log('nem todos ficaram com o valor novo', JSON.stringify(r)); }
    console.log('plantões do hospital ainda não recebidos:', r.n, 'todos com 1.750:', r.todos1750);
  }
  console.log(ok ? 'Tudo certo' : 'FALHOU');
  await nav.close(); s.fechar(); process.exit(ok ? 0 : 1);
})();
