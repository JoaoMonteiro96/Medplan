// Exploratório (a), 12/12/2026: pessoa nova do zero. Guia, primeiro plantão, primeira conta, marcar recebido; sem erro no console.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const { ctx, p, erros } = await abrirApp(nav, s.url, { cenario: 'novo' });
  const cons = []; p.on('console', (m) => { if (m.type() === 'error') cons.push(m.text()); });
  let telas = 0; while (telas < 12 && (await p.$('.bv-pular'))) { await p.click('.bv-seguir'); await p.waitForTimeout(250); telas++; }
  if (telas !== 3) falhas.push('o guia devia ter 3 telas antes da escolha do modo: ' + telas);
  if (!(await p.$('.gb-modo [data-modo="completo"]'))) falhas.push('guia sem a escolha do modo');
  await p.click('.gb-comecar'); await p.waitForTimeout(250); await p.click('.bv-seguir.gb-depois');
  await p.waitForTimeout(600);
  // primeiro plantão
  await p.click('text=Lançar plantão'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500);
  await p.fill('#lz-nome', 'Hospital Teste'); await p.click('[data-turno="SD"]'); await p.click('.lz-dias .hj'); await p.click('#lz-ir'); await p.waitForTimeout(400); await p.fill('#lz-valor', '150000');
  await p.click('text=Nota da minha empresa'); await p.fill('#lz-taxa', '6');
  // 13/12/2026: hospital novo não vem mais com "No dia" marcado: sem resposta, não salva
  if (!(await p.isDisabled('#lz-ir'))) falhas.push('salvou sem dizer quando o hospital paga');
  if (!(await p.evaluate(() => /Escreva o dia que paga/.test((document.querySelector('.lz-pe') || {}).textContent || '')))) falhas.push('não pediu o prazo do hospital novo');
  await p.click('#lz-prazo [data-prazo-outro]'); await p.fill('#lz-prazo [data-prazo-num]', '0'); await p.waitForTimeout(200);
  await p.click('#lz-ir'); await p.waitForTimeout(800);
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
  // 27/12/2026: antes do convite vem uma pergunta só ("Tem plantão já feito que ainda não caiu?"); respondida, o convite entra no lugar
  if (await p.$('#hoje-feitos')) { await p.click('#hoje-feitos-nao'); await p.waitForTimeout(500); }
  if (!(await p.evaluate(() => /Avisar quando .+ deve pagar|Plantão e contas do dia, de manhã/.test((document.querySelector('#convite-lembrete') || {}).textContent || '')))) falhas.push('convite "Avisar no celular" não apareceu depois do 1º plantão');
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
