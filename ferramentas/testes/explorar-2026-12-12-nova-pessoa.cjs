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
  // 13/12/2026: hospital novo não vem mais com "No dia" marcado: sem resposta, não salva
  await p.click('#day-save'); await p.waitForTimeout(400);
  if (await p.evaluate(() => (JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}').shifts || []).length)) falhas.push('salvou sem dizer quando o hospital paga');
  if (!(await p.evaluate(() => /quando esse hospital costuma pagar/i.test((document.querySelector('.note-bad') || {}).textContent || '')))) falhas.push('não pediu o prazo do hospital novo');
  await p.evaluate(() => [...document.querySelectorAll('#pl-prazo-novo .pz-b')].find((x) => /^No dia/.test(x.textContent.trim())).click()); await p.waitForTimeout(200);
  await p.click('#day-save'); await p.waitForTimeout(800);
  if (!(await p.evaluate(() => /Plantão lançado · cai dia \d\d\/\d\d/.test(document.body.textContent)))) falhas.push('aviso sem o dia em que cai');
  const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || 'null'));
  await p.waitForTimeout(700);
  let d = await dados();
  if (!d || !d.shifts || d.shifts.length !== 1) falhas.push('plantão não salvou: ' + JSON.stringify(d && d.shifts));
  if (d && d.shifts && d.shifts[0] && d.shifts[0].gross !== 1500) falhas.push('valor do plantão: ' + (d.shifts[0] || {}).gross);
  if (d && d.shifts && d.shifts[0] && d.shifts[0].prazoDias !== 0) falhas.push('prazo do plantão: ' + d.shifts[0].prazoDias);
    // convite dos avisos e passo de instalar aparecem logo depois do 1º plantão (na Hoje)
  await irPara(p, 'inicio'); await p.waitForTimeout(600);
  if (!(await p.$('#guia-instalar'))) falhas.push('passo "Ponha o Sallos na tela do celular" não apareceu');
  else { await p.click('#guia-instalar'); await p.waitForTimeout(500); if (!(await p.$('#instalar-sheet'))) falhas.push('janela de instalar não abriu'); else { await p.click('#inst-feito'); await p.waitForTimeout(500); if ((await p.evaluate(() => localStorage.getItem('mediplan-instalado'))) !== '1') falhas.push('"Já coloquei" não gravou'); } }
  if (!(await p.evaluate(() => /Plantão e contas do dia, de manhã/.test((document.querySelector('#convite-lembrete') || {}).textContent || '')))) falhas.push('convite "Avisar no celular" não apareceu depois do 1º plantão');
  if (await p.$('#convite-colega') && await p.$('#convite-lembrete')) falhas.push('dois convites ao mesmo tempo na Hoje');
  // primeira conta
  await irPara(p, 'despesas');
  await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(600);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Despesa.*Conta fixa/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(600);
  await p.click('text=Só este mês'); await p.fill('input[placeholder^="Ex: Aluguel"]', 'Luz'); await p.fill('input[placeholder="0,00"]', '20000');
  await p.click('text=Energia'); await p.click('text=Salvar despesa'); await p.waitForTimeout(900);
  d = await dados();
  const nd = (d.expenses || []).length + (d.recurringExpenses || []).length;
  if (nd !== 1) falhas.push('conta não salvou (' + nd + ')');
  else { const e = (d.expenses || [])[0] || (d.recurringExpenses || [])[0]; if (e.amount !== 200) falhas.push('valor da conta ' + e.amount); }
  // marcar o plantão como recebido: Plantões > Recebimentos
  await irPara(p, 'calendario');
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos'); b && b.click(); }); await p.waitForTimeout(700);
  const ok = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebi\b/.test(x.textContent.trim())); if (b) { b.click(); return true; } return false; });
  if (!ok) falhas.push('não achei o botão Recebi em Recebimentos');
  await p.waitForTimeout(900);
  d = await dados();
  if (ok && !(d.shifts[0] && d.shifts[0].recebido)) falhas.push('plantão não ficou recebido');
  // recarrega: continua tudo lá
  await p.reload(); await p.waitForTimeout(2000);
  const d2 = await dados(); if (!d2 || d2.shifts.length !== 1) falhas.push('dados sumiram após recarregar');
  await nav.close(); s.fechar();
  console.log('erros de página:', erros, 'console:', cons.filter((c) => !/Failed to load resource|ERR_FAILED/.test(c)));
  console.log(falhas.length ? 'FALHAS: ' + falhas.join(' | ') : 'Tudo certo');
  process.exit(falhas.length || erros.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
