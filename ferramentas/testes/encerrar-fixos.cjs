// Apagar conta fixa ou cargo fixo num mês depois do primeiro: encerra a partir daquele mês, os meses de antes (pagos/recebidos) ficam; tem Desfazer.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
  const dialogos = []; p.on('dialog', (x) => { dialogos.push(x.message()); x.accept(); });
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  const hoje = new Date(), mk = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const ant = (() => { const x = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; })();
  const dados = async () => JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2')));
  const desfazer = async () => { await p.waitForTimeout(300); return p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); return !!b; }); };

  // 1) conta fixa "Aluguel" em Contas
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="despesas"]').click()); await p.waitForTimeout(700);
  const r0 = (await dados()).recurringExpenses.find((x) => x.description === 'Escola');
  const abriu = await p.evaluate(() => { const t = [...document.querySelectorAll('.xl-title')].find((x) => x.textContent.trim().startsWith('Escola')); if (t) t.click(); return !!t; }); await p.waitForTimeout(400);
  if (!abriu) falhas.push('não achou a conta Escola');
  else {
    await p.evaluate(() => document.querySelector('.xl-edit .fz-del').click()); await p.waitForTimeout(500);
    if (!dialogos.some((m) => /a partir de .*meses anteriores continuam/.test(m))) falhas.push('pergunta errada: ' + dialogos.join(' | '));
    await p.screenshot({ path: path.join(OUT, 'encerrar-conta.png') });
    const r1 = (await dados()).recurringExpenses.find((x) => x.description === 'Escola');
    if (!r1) falhas.push('conta fixa foi apagada em vez de encerrada');
    else {
      if (r1.endMonth !== ant) falhas.push('endMonth ' + r1.endMonth + ' (esperado ' + ant + ')');
      if (JSON.stringify(r1.paidMonths) !== JSON.stringify(r0.paidMonths)) falhas.push('mexeu nos meses pagos');
    }
    if (!(await desfazer())) falhas.push('sem Desfazer na conta');
    await p.waitForTimeout(400);
    const r2 = (await dados()).recurringExpenses.find((x) => x.description === 'Escola');
    if (!r2 || r2.endMonth) falhas.push('Desfazer não voltou a conta: ' + JSON.stringify(r2 && r2.endMonth));
  }

  // 2) cargo fixo em Plantões › Recebimentos
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(600);
  if (await p.$('#gaveta-todo-mes .fg-h')) { await p.click('#gaveta-todo-mes .fg-h'); await p.waitForTimeout(300); }
  if (await p.$('#fat-plantoes .pl-mais')) { await p.click('#fat-plantoes .pl-mais'); await p.waitForTimeout(300); } // recebidos ficam depois dos que faltam
  await p.evaluate(() => { const g = [...document.querySelectorAll('#gaveta-todo-mes .fg-h')].find((b) => /Diarismo Hospital Norte/.test(b.textContent) && !b.closest('#gaveta-todo-mes > .fg-h')); if (g) g.click(); }); await p.waitForTimeout(300);
  const ed = await p.evaluate(() => { const b = document.querySelector('[aria-label="Editar Diarismo Hospital Norte"]'); if (b) b.click(); return !!b; }); await p.waitForTimeout(400);
  if (!ed) falhas.push('não achou o cargo');
  else {
    dialogos.length = 0;
    await p.evaluate(() => [...document.querySelectorAll('.fz-del')].find((b) => b.offsetParent).click()); await p.waitForTimeout(500);
    // 30/12/2026: a pergunta virou uma janela (só o mês, dali em diante ou tudo)
    if (!(await p.$('#apagar-cargo [data-apagar="diante"]'))) falhas.push('cargo: sem a pergunta "de {mês} em diante"');
    else { await p.click('#apagar-cargo [data-apagar="diante"]'); await p.waitForTimeout(600); }
    const v1 = (await dados()).vinculos.find((x) => x.nome === 'Diarismo Hospital Norte');
    if (!v1 || v1.endMonth !== ant) falhas.push('cargo não encerrado: ' + JSON.stringify(v1 && v1.endMonth));
    const some = await p.evaluate(() => !/Diarismo Hospital Norte/.test((document.querySelector('#fat-plantoes') ? document.querySelector('#fat-plantoes').innerText : '') + (document.querySelector('#gaveta-todo-mes') ? document.querySelector('#gaveta-todo-mes').innerText : '')));
    if (!some) falhas.push('cargo encerrado ainda aparece no mês');
    if (!(await desfazer())) falhas.push('sem Desfazer no cargo');
    await p.waitForTimeout(400);
    const v2 = (await dados()).vinculos.find((x) => x.nome === 'Diarismo Hospital Norte');
    if (!v2 || v2.endMonth) falhas.push('Desfazer não voltou o cargo');
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
