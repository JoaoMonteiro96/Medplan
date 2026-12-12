// Exploratório (a), 12/12/2026: pessoa nova do zero. Guia, primeiro plantão, primeira conta, marcar recebido; sem erro no console.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const { ctx, p, erros } = await abrirApp(nav, s.url, { cenario: 'novo' });
  const cons = []; p.on('console', (m) => { if (m.type() === 'error') cons.push(m.text()); });
  if (!(await p.$('.bv-seguir'))) falhas.push('guia não apareceu');
  for (let i = 0; i < 14 && (await p.$('.bv-seguir')); i++) { await p.click('.bv-seguir'); await p.waitForTimeout(200); }
  await p.waitForTimeout(600);
  // primeiro plantão
  await p.click('text=Lançar plantão'); await p.waitForTimeout(600); await p.click('#day-add-abrir'); await p.waitForTimeout(500);
  await p.fill('#pl-local', 'Hospital Teste'); await p.click('[data-periodo="SD"]'); await p.fill('#pl-valor', '150000');
  await p.click('text=Nota da minha empresa'); await p.fill('#pl-taxa', '6');
  await p.click('#day-save'); await p.waitForTimeout(800);
  const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || 'null'));
  await p.waitForTimeout(700);
  let d = await dados();
  if (!d || !d.shifts || d.shifts.length !== 1) falhas.push('plantão não salvou: ' + JSON.stringify(d && d.shifts));
  if (d && d.shifts && d.shifts[0] && d.shifts[0].gross !== 1500) falhas.push('valor do plantão: ' + (d.shifts[0] || {}).gross);
  // primeira conta
  await irPara(p, 'despesas');
  await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(600);
  await p.click('text=Despesa'); await p.waitForTimeout(500);
  const campos = await p.evaluate(() => [...document.querySelectorAll('input,button,select')].filter((b) => b.offsetParent).map((b) => b.tagName[0] + '#' + (b.id || '') + '|' + (b.placeholder || b.textContent.trim().slice(0, 25))));
  console.log('campos:', JSON.stringify(campos.slice(-16)));
  await nav.close(); s.fechar();
  console.log('erros de página:', erros, 'console:', cons.filter((c) => !/Failed to load resource|ERR_FAILED/.test(c)));
  console.log(falhas.length ? 'FALHAS: ' + falhas.join(' | ') : 'Tudo certo');
  process.exit(falhas.length || erros.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
