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
    // ajustar: a porcentagem de cada hospital, sem regime nem conta de contador
    await p.locator('[data-dgv="ct-calc"] .dgv-h').click().catch(() => {}); await p.waitForTimeout(600);
    const tela = await p.locator('#imp-ajuste').innerText().catch(() => '');
    if (!/UPA Norte/.test(tela) || !/Hospital Central/.test(tela)) falhas.push(larg + ': ajuste sem os hospitais: ' + tela.slice(0, 100).replace(/\n/g, ' | '));
    if (await p.locator('text=/Simples Nacional|Lucro Presumido|pró-labore|Anexo/i').filter({ visible: true }).count()) falhas.push(larg + ': a tela ainda fala de regime ou pró-labore');
    const campo = p.locator('[data-imp-hosp="UPA Norte"] input');
    if ((await campo.inputValue()) !== '13') falhas.push(larg + ': UPA Norte deveria mostrar 13, mostra ' + (await campo.inputValue()));
    await campo.fill('10'); await p.waitForTimeout(700);
    const tx = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).vinculos.find((v) => v.nome === 'UPA Norte').taxOverride);
    if (tx !== 10) falhas.push(larg + ': UPA Norte não guardou 10%, ficou ' + tx);
    await p.fill('#ct-guia-dia', '15'); await p.waitForTimeout(600);
    if (!/vence 15\//.test(await p.locator('#ct-agenda').innerText())) falhas.push(larg + ': o dia do lembrete não mudou para 15');
    if (FOTOS) { require('fs').mkdirSync(SAIDA, { recursive: true }); await p.evaluate(() => { const e = document.querySelector('[data-dgv="ct-calc"]'); const sc = document.scrollingElement; sc.scrollTop += e.getBoundingClientRect().top - 120; }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SAIDA, `ajustar-${larg}.png`) }); }
    if (FOTOS) { await p.locator('#ct-agenda [data-guia] button:has-text("Desfazer")').first().click().catch(() => {}); await p.waitForTimeout(5500); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SAIDA, `impostos-${larg}.png`) }); }
    if (erros.length) falhas.push(larg + ': erro ' + erros[0]);
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: guia paga não mexe no saldo e o ajuste é só a porcentagem de cada hospital.');
})();
