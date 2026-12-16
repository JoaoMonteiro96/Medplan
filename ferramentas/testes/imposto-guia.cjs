// 16/12/2026: guia paga não tira o imposto duas vezes do saldo; "Usar X% em todos" faz os hospitais seguirem a porcentagem da empresa.
// Uso: node ferramentas/testes/imposto-guia.cjs [fotos]
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'); const SAIDA = path.join(__dirname, '..', 'saida', 'imposto');
const mexer = (d) => {
  d.taxRateGeral = 15; d.contab = { ...d.contab, modo: 'fixa', pagamento: 'guias', contador: '' };
  d.vinculos.forEach((v) => { v.taxOverride = v.nome === 'UPA Norte' ? 13 : v.nome === 'Hospital Central' ? 15 : null; });
  // uma guia paga antes do conserto (virou despesa): não pode contar
  const h = new Date(); const ds = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-05`;
  d.expenses.push({ id: 'guia-velha', description: 'Impostos do mês anterior', amount: 3210, category: 'impostos', dueDate: ds, date: ds, paid: true, fromContab: true });
};
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  for (const larg of [412, 1440]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: larg, altura: larg > 1000 ? 900 : 915, mexer });
    const saldo = () => p.evaluate(() => { const e = document.querySelector('.hj-saldo, .dhero-s'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; });
    const contas = () => p.evaluate(() => document.body.innerText.includes('Impostos do mês anterior'));
    await irPara(p, 'despesas'); await p.waitForTimeout(600);
    if (await contas()) falhas.push(larg + ': guia antiga ainda aparece em Contas');
    await irPara(p, 'inicio'); await p.waitForTimeout(600); const s0 = await saldo();
    const irImp = async () => { if (larg < 1000) { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await p.evaluate(() => { const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && /^(Impostos|Contabilidade)/.test(x.textContent.trim())); if (b) b.click(); }); } else await irPara(p, 'contabilidade'); await p.waitForTimeout(900); };
    await irImp();
    const bt = p.locator('#ct-agenda [data-guia] button:has-text("Paguei")').first();
    if (!(await bt.count())) falhas.push(larg + ': sem guia para pagar');
    else {
      const nExp = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.length);
      await bt.click(); await p.waitForTimeout(800);
      const nExp2 = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.length);
      if (nExp2 !== nExp) falhas.push(larg + ': pagar a guia criou despesa');
      if (!(await p.locator('#ct-agenda [data-guia].pago').count())) falhas.push(larg + ': guia não ficou paga');
      await irPara(p, 'inicio'); await p.waitForTimeout(600);
      if ((await saldo()) !== s0) falhas.push(larg + ': saldo mudou ao pagar a guia');
      await irImp();
    }
    // porcentagem da empresa
    await p.locator('[data-dgv="ct-calc"] .dgv-h').click().catch(() => {}); await p.waitForTimeout(600);
    if (!(await p.locator('#ct-hosp-dif').count())) falhas.push(larg + ': não mostrou o hospital com outra porcentagem');
    else {
      const t = await p.locator('#ct-hosp-dif').innerText();
      if (!/UPA Norte/.test(t) || /Hospital Central/.test(t)) falhas.push(larg + ': lista errada: ' + t.replace(/\n/g, ' | '));
      if (FOTOS) { require('fs').mkdirSync(SAIDA, { recursive: true }); await p.evaluate(() => { const e = document.querySelector('#contab-modo'); const sc = document.scrollingElement; sc.scrollTop += e.getBoundingClientRect().top - 120; }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SAIDA, `ajustar-${larg}.png`) }); }
      await p.click('#ct-usar-todos'); await p.waitForTimeout(700);
      if (await p.locator('#ct-hosp-dif').count()) falhas.push(larg + ': depois de "Trocar" ainda há hospital diferente');
      const tx = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).vinculos.find((v) => v.nome === 'UPA Norte').taxOverride);
      if (tx !== null) falhas.push(larg + ': UPA Norte continuou com ' + tx);
    }
    // regime: Simples e Presumido mostram cada imposto
    const foto = async (nome) => { if (!FOTOS) return; await p.evaluate(() => { const e = document.querySelector('#contab-modo'); const sc = document.scrollingElement; sc.scrollTop += e.getBoundingClientRect().top - 120; }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SAIDA, `${nome}-${larg}.png`) }); };
    if (FOTOS) await p.waitForTimeout(6000);
    await p.click('[data-reg="simples"]'); await p.waitForTimeout(700);
    { const t = await p.locator('#contab-lista').innerText().catch(() => '');
      if (!/DAS/.test(t)) falhas.push(larg + ': Simples sem o DAS: ' + t.slice(0, 120).replace(/\n/g, ' | '));
      if (/Anexo|Fator R|alíquota/i.test(t)) falhas.push(larg + ': a lista voltou a ter termo de contador'); }
    await p.fill('#ct-proLabore', '').catch(() => {}); await p.locator('#ct-proLabore').pressSequentially('500000').catch(() => {}); await p.waitForTimeout(500);
    { const t = await p.locator('#contab-lista').innerText().catch(() => '');
      if (!/INSS/.test(t)) falhas.push(larg + ': Simples sem o INSS do pró-labore'); }
    await foto('simples');
    await p.click('[data-reg="presumido"]'); await p.waitForTimeout(700);
    { const t = await p.locator('#contab-lista').innerText().catch(() => '');
      for (const n of ['PIS e Cofins', 'ISS', 'IRPJ e CSLL', 'INSS']) if (!t.includes(n)) falhas.push(larg + ': Presumido sem ' + n); }
    { const lucro = async () => (await p.locator('#contab-lista [data-tax="lucro"]').innerText()).replace(/\s+/g, ' ');
      const antes = await lucro(); await p.locator('#ct-hospitalar').check(); await p.waitForTimeout(500); const depois = await lucro();
      if (antes === depois) falhas.push(larg + ': equiparação hospitalar não mudou o IRPJ e CSLL');
      await p.fill('#ct-issPct', '2'); await p.waitForTimeout(500);
      const pc = await p.locator('#ct-total-pct').innerText();
      if (!/^7,9% das notas/.test(pc)) falhas.push(larg + ': equiparação com ISS de 2% deveria dar 7,9% das notas, deu ' + pc);
      await foto('equiparacao'); await p.locator('#ct-hospitalar').uncheck(); await p.fill('#ct-issPct', '5'); await p.waitForTimeout(300); }
    await foto('presumido');
    await p.click('[data-reg="fixa"]'); await p.waitForTimeout(500);
    if (!(await p.locator('#ct-fixa').count())) falhas.push(larg + ': "Só uma porcentagem" sem o campo');
    if (FOTOS) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SAIDA, `impostos-${larg}.png`) }); }
    if (erros.length) falhas.push(larg + ': erro ' + erros[0]);
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: guia paga não mexe no saldo e "Usar em todos" funciona.');
})();
