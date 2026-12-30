// Cargo fixo: mudar o valor só de um mês (ex.: recebeu 32 mil em vez de 30 mil); os outros meses continuam iguais.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(600);
  if (await p.$('#gaveta-todo-mes .fg-h')) { await p.click('#gaveta-todo-mes .fg-h'); await p.waitForTimeout(300); }
  if (await p.$('#fat-plantoes .pl-mais')) { await p.click('#fat-plantoes .pl-mais'); await p.waitForTimeout(300); } // recebidos ficam depois dos que faltam
  await p.evaluate(() => { const g = [...document.querySelectorAll('#gaveta-todo-mes .fg-h')].find((b) => /Diarismo Hospital Norte/.test(b.textContent) && !b.closest('#gaveta-todo-mes > .fg-h')); if (g) g.click(); }); await p.waitForTimeout(300);
  const ok = await p.evaluate(() => { const b = document.querySelector('[aria-label="Editar Diarismo Hospital Norte"]'); if (b) b.click(); return !!b; }); await p.waitForTimeout(400); await p.evaluate(() => { const b = document.querySelector('#cargo-form [data-ve="valor"]'); b && b.click(); }); await p.waitForTimeout(300);
  if (!ok) { falhas.push('não achou o botão de editar o cargo'); }
  else {
    const campo = await p.evaluateHandle(() => { const f = document.querySelector('#cargo-form, .fz-ed form, .fz-ed'); return [...f.querySelectorAll('input')].find((i) => i.inputMode === 'numeric' && /22\.000/.test(i.value)); });
    await campo.asElement().fill('2420000'); await p.waitForTimeout(300);
    await p.click('[data-so-mes]'); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('[data-so-mes]').scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, 'salario-mes.png') });
    await p.evaluate(() => { const f = document.querySelector('[data-so-mes]').closest('form, .fz-ed'); [...f.querySelectorAll('button')].find((b) => /Salvar/.test(b.textContent)).click(); }); await p.waitForTimeout(700);
    const v = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2'))).vinculos.find((x) => x.nome === 'Diarismo Hospital Norte');
    const mk = new Date().toISOString().slice(0, 7);
    if (!v.valorMes || v.valorMes[mk] !== 24200 || Number(v.valorMensal) !== 22000) falhas.push('não gravou só este mês: ' + JSON.stringify({ vm: v.valorMes, base: v.valorMensal, valores: v.valores }));
    // depois, mudar para "Todos os meses" apaga o mês mudado antes
    await p.evaluate(() => { const b = document.querySelector('[aria-label="Editar Diarismo Hospital Norte"]'); if (b) b.click(); }); await p.waitForTimeout(400); await p.click('#cargo-form [data-ve="valor"]'); await p.waitForTimeout(300);
    const c2 = await p.evaluateHandle(() => { const f = document.querySelector('#cargo-form, .fz-ed form, .fz-ed'); return [...f.querySelectorAll('input')].find((i) => i.inputMode === 'numeric' && /\d\.\d{3},/.test(i.value)); });
    if (!c2.asElement()) falhas.push('não reabriu o cargo');
    else {
      await c2.asElement().fill('2300000'); await p.waitForTimeout(300);
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Todos os meses'); b && b.click(); }); await p.waitForTimeout(200);
      await p.evaluate(() => { const f = document.querySelector('[data-so-mes]').closest('form, .fz-ed'); [...f.querySelectorAll('button')].find((b) => /Salvar/.test(b.textContent)).click(); }); await p.waitForTimeout(700);
      const v2 = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2'))).vinculos.find((x) => x.nome === 'Diarismo Hospital Norte');
      if (v2.valorMes || Number(v2.valorMensal) !== 23000) falhas.push('"Todos os meses" não limpou o mês mudado: ' + JSON.stringify({ vm: v2.valorMes, base: v2.valorMensal }));
    }
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
