// Novo lançamento de investimento: quantidade e preço médio para ação, FII, ETF e exterior (com "Já tinha antes de usar o app").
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
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('.dk-item[data-tab="investimentos"]').click()); await p.waitForTimeout(900);
  const lancar = async (cat, cod, qtd, pm, foto) => {
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Novo (lançamento|investimento)$/.test(x.textContent.trim())); b.click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => { const c = document.querySelector('#inv-inicial input'); if (c && !c.checked) c.click(); });
    await p.evaluate((cat) => { const a = document.querySelector('#inv-cat'); if (a) a.click(); }, cat); await p.waitForTimeout(200);
    await p.evaluate((cat) => document.querySelector(`[data-inv-cat="${cat}"]`).click(), cat); await p.waitForTimeout(300);
    const ativo = await p.$('.form-grid input:not([type]), .form-grid input[type="text"], .form-grid input[placeholder*="ex"]');
    await p.evaluate(() => { const i = [...document.querySelectorAll('.form-grid input')].find((x) => x.offsetParent && x.type !== 'number' && x.type !== 'date' && !x.closest('#inv-pm')); i.focus(); });
    await p.keyboard.type(cod); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    if (!(await p.$('#inv-pm'))) { falhas.push(cat + ': sem campo de preço médio'); return; }
    await p.fill('#inv-qtd', String(qtd));
    await p.fill('#inv-pm input', String(Math.round(pm * 100)));
    await p.evaluate(() => document.querySelector('#inv-pm').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    if (foto) await p.screenshot({ path: path.join(OUT, foto) });
    await p.click('#inv-salvar'); await p.waitForTimeout(600);
    const inv = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2'))).investments.filter((x) => x.description === cod);
    const ult = inv[inv.length - 1];
    if (!ult || Math.abs(ult.qty - qtd) > 1e-9 || Math.abs(ult.price - pm) > 0.001) falhas.push(`${cat} ${cod}: salvou ${JSON.stringify(ult && { q: ult.qty, p: ult.price })}`);
    else console.log(cat, cod, 'qtd', ult.qty, 'preço médio', ult.price, ult.moeda || '', ult.posicaoInicial ? '(carteira inicial)' : '');
  };
  await lancar('Ações', 'WEGE3', 100, 38.45, 'pm-acao.png');
  await lancar('FII', 'MXRF11', 250, 9.87);
  await lancar('ETF', 'BOVA11', 30, 120.10);
  await lancar('Exterior', 'AAPL', 12, 185.30, 'pm-exterior.png');
  // excluir lançamento pede confirmação; Cancelar não apaga; Excluir apaga; Desfazer devolve
  await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /Lançamentos/.test(b.textContent)).click()); await p.waitForTimeout(500);
  const conta = async () => JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2'))).investments.length;
  const n0 = await conta(); await p.waitForTimeout(5000);
  await p.evaluate(() => document.querySelector('.tbl-inv .btn-icon').click()); await p.waitForTimeout(400);
  if (!(await p.$('#apagar-lancamento'))) falhas.push('excluir não pediu confirmação');
  await p.screenshot({ path: path.join(OUT, 'pm-excluir.png') });
  await p.evaluate(() => [...document.querySelectorAll('#apagar-lancamento button')].find((b) => b.textContent === 'Cancelar').click()); await p.waitForTimeout(400);
  if ((await conta()) !== n0) falhas.push('Cancelar apagou');
  await p.evaluate(() => document.querySelector('.tbl-inv .btn-icon').click()); await p.waitForTimeout(300);
  await p.click('[data-confirmar-excluir]'); await p.waitForTimeout(500);
  if ((await conta()) !== n0 - 1) falhas.push('Excluir não apagou');
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(500);
  if ((await conta()) !== n0) falhas.push('Desfazer não devolveu');
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
