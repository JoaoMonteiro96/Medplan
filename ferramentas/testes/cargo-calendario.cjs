// Cargo fixo pelo calendário: lançar o dia com um toque, editar o cargo (salário) no próprio dia e apagar o dia com Desfazer.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(600);
  await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === '3'); c.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250);
  const cargo = await p.evaluate(() => { const b = document.querySelector('[data-rapido-cargo]'); return b ? b.getAttribute('data-rapido-cargo') : null; });
  if (!cargo) { falhas.push('sem atalho de cargo fixo no dia'); }
  else {
    const antes = (await dados()).presencas.length;
    await p.click('[data-rapido-cargo]'); await p.waitForTimeout(900);
    const depois = (await dados()).presencas.length;
    if (depois !== antes + 1) falhas.push('não anotou o dia do cargo');
    await p.screenshot({ path: path.join(OUT, 'cargo-dia-1.png') });
    // editar o cargo no próprio dia
    await p.waitForTimeout(5000);
    await p.evaluate((n) => { const b = [...document.querySelectorAll('.dia-it .dia-row')].find((x) => x.textContent.includes(n)); b.click(); }, cargo); await p.waitForTimeout(500);
    const temForm = await p.evaluate(() => !!document.querySelector('.dia-cargo-form #cargo-form'));
    if (!temForm) falhas.push('não abriu a edição do cargo');
    else {
      await p.click('.dia-cargo-form [data-ve="valor"]'); await p.fill('.dia-cargo-form .plf-campo input[inputmode="numeric"]', '2222200'); await p.waitForTimeout(200);
      await p.evaluate(() => document.querySelector('.dia-cargo-form').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
      await p.screenshot({ path: path.join(OUT, 'cargo-dia-2.png') });
      await p.evaluate(() => { const b = [...document.querySelectorAll('.dia-cargo-form button')].find((x) => /Salvar/.test(x.textContent)); b.click(); }); await p.waitForTimeout(700);
      const v = (await dados()).vinculos.find((x) => x.nome === cargo);
      if (!v || Number(v.valorMensal) !== 22222) falhas.push('salário não mudou: ' + (v && v.valorMensal));
    }
    // apagar o dia e desfazer
    const n1 = (await dados()).presencas.length;
    await p.evaluate((n) => { const it = [...document.querySelectorAll('.dia-it')].find((x) => x.textContent.includes(n) && x.textContent.includes('Cargo fixo')); it.querySelector('.btn-icon').click(); }, cargo); await p.waitForTimeout(300); await p.click('#apagar-dia [data-apagar="um"]'); await p.waitForTimeout(700);
    if ((await dados()).presencas.length !== n1 - 1) falhas.push('não apagou o dia');
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(700);
    if ((await dados()).presencas.length !== n1) falhas.push('Desfazer não devolveu o dia');
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
