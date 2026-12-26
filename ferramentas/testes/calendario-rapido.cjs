// Calendário: tocar num dia, lançar um plantão com um toque (atalho do hospital) e apagar pela lixeira, com Desfazer.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => { ok = false; console.log('ERRO', e.message); });
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="calendario"]'); if (b) b.click(); }); await p.waitForTimeout(700);
  const qtd = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length);
  // um dia sem plantão (o dia 3 dos dados de teste)
  await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === '3'); if (c) c.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250);
  const temAtalho = await p.evaluate(() => document.querySelectorAll('#dia-rapido .dia-rap-b[data-rapido]').length);
  if (!temAtalho) { ok = false; console.log('sem atalhos no dia'); }
  await p.screenshot({ path: path.join(OUT, 'calendario-rapido-1.png') });
  const antes = await qtd();
  // toque com o dedo (25/12/2026): com o clique do mouse, o ponteiro ficava parado em cima do aviso, que por isso não sumia
  // (o aviso espera enquanto o mouse está em cima) e tapava a linha do plantão. No celular não existe ponteiro parado.
  await p.tap('#dia-rapido .dia-rap-b[data-rapido]'); await p.waitForTimeout(1200);
  const depois = await qtd();
  if (depois !== antes + 1) { ok = false; console.log('não lançou', antes, depois); }
  await p.screenshot({ path: path.join(OUT, 'calendario-rapido-2.png') });
  // apaga pela lixeira e desfaz
  await p.click('.dia-it.pl .dia-row'); await p.waitForTimeout(400);
  await p.click('[data-lixo-plantao]'); await p.click('#apagar-dia [data-apagar="um"]'); await p.waitForTimeout(1200);
  const apagou = await qtd();
  if (apagou !== antes) { ok = false; console.log('não apagou', apagou); }
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(1200);
  const voltou = await qtd();
  if (voltou !== antes + 1) { ok = false; console.log('Desfazer não devolveu', voltou); }
  await p.waitForTimeout(6000); await p.evaluate(() => { const sh = document.querySelector('.sheet.tall'); if (sh) sh.scrollTop = 9999; }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'calendario-rapido-3.png') });
  // formulário enxuto: abre pelo "Outro plantão" com o hospital mais usado já escolhido
  await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b && !document.querySelector('.dia-rap-b.outro')) b.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = document.querySelector('.dia-rap-b.outro'); if (b) b.click(); }); await p.waitForTimeout(600);
  const form = await p.evaluate(() => ({ hosp: (document.querySelector('.lz-lug .on') || {}).textContent || '', valor: (document.querySelector('#lz-pag') || {}).textContent || '', dia: document.querySelectorAll('.lz-dias .on').length }));
  if (!form.hosp || !/R\$/.test(form.valor) || form.dia !== 1) { ok = false; console.log('formulário sem hospital ou valor', JSON.stringify(form)); }
  await p.screenshot({ path: path.join(OUT, 'calendario-form.png') });
  console.log('atalhos', temAtalho, 'plantões', antes, '→', depois, '→', apagou, '→', voltou);
  console.log(ok ? 'Tudo certo' : 'FALHOU');
  await nav.close(); s.fechar(); process.exit(ok ? 0 : 1);
})();
