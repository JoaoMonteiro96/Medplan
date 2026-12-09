// Editar a quantidade de uma ação à mão (igualar à corretora): mantém o preço médio, muda o total investido,
// vira "Ajuste de quantidade" nos lançamentos, não conta como venda e tem Desfazer. Celular (412) e computador (1440).
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas.push(m); };
  for (const w of [412, 1440]) {
    const d = dadosDeTeste('completo');
    const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w < 900) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); }
    else await p.evaluate(() => { const b = [...document.querySelectorAll('[data-tab="investimentos"]')].find((x) => x.offsetParent); b.click(); });
    await p.waitForTimeout(900);
    await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /^Ativos$/.test(b.textContent.trim())).click()); await p.waitForTimeout(500);
    await p.evaluate(() => { const h = document.querySelector('[data-classe="Ações"] .cl-head'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); }); await p.waitForTimeout(400);
    const achou = await p.evaluate(() => { const b = [...document.querySelectorAll('.ac-top')].find((b) => b.offsetParent && /ITSA4/.test(b.textContent)); if (b) b.click(); return b ? 'ok' : [...document.querySelectorAll('.ac-top')].map((x) => x.textContent.slice(0, 20)).join('|') + ' / ' + document.body.innerText.slice(0, 600); }); if (achou !== 'ok') console.log(achou); await p.waitForTimeout(400);
    const campo = p.locator('input[aria-label="Quantidade de ITSA4"]');
    ok(await campo.count() === 1, w + ': campo de quantidade aparece');
    const pos = () => p.evaluate(() => { const inv = JSON.parse(localStorage.getItem('mediplan-data-v2')).investments.filter((i) => i.description === 'ITSA4'); return inv; });
    const antes = await pos();
    await campo.fill('1350'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-qtd-bar]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `qtd-${w}.png`) });
    ok(/passa de 1\.300 para/.test(await p.textContent('[data-qtd-bar]')), w + ': mostra de 1.300 para 1.350');
    await p.click('[data-qtd-salvar]'); await p.waitForTimeout(500);
    const depois = await pos(); const aj = depois.find((i) => i.qtyAj);
    ok(aj && aj.qtyAj === 50 && aj.tipo === 'ajuste' && aj.amount === 0, w + ': gravou ajuste de +50 sem mexer no caixa');
    ok(await p.inputValue('input[aria-label="Quantidade de ITSA4"]') === '1350', w + ': quantidade agora 1350');
    const pm = await p.inputValue('input[aria-label="Preço médio de ITSA4"]');
    console.log('     preço médio depois:', pm);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(500);
    ok((await pos()).length === antes.length, w + ': Desfazer tira o ajuste');
    // 08/12/2026: "1.500" é mil e quinhentos (antes virava 1,5)
    await p.locator('input[aria-label="Quantidade de ITSA4"]').fill('1.500'); await p.waitForTimeout(300);
    ok(/passa de 1\.300 para 1\.500/.test(await p.textContent('[data-qtd-bar]')), w + ': "1.500" vira mil e quinhentos');
    await p.locator('input[aria-label="Quantidade de ITSA4"]').fill('1300'); await p.waitForTimeout(200);
    // diminuir
    await p.locator('input[aria-label="Quantidade de ITSA4"]').fill('1000'); await p.click('[data-qtd-salvar]'); await p.waitForTimeout(500);
    ok(await p.inputValue('input[aria-label="Quantidade de ITSA4"]') === '1000', w + ': diminuir para 1000');
    await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /^Vendas$/.test(b.textContent.trim())).click()); await p.waitForTimeout(500);
    const tv = await p.evaluate(() => [...document.querySelectorAll('[class*="vd-"]')].filter((x) => x.offsetParent).map((x) => x.innerText).join(' ')); ok(!/ITSA4/.test(tv), w + ': não aparece como venda'); if (/ITSA4/.test(tv)) console.log(tv.slice(0, 400));
    await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /^Lançamentos$/.test(b.textContent.trim())).click()); await p.waitForTimeout(500);
    ok(/Ajuste de quantidade/.test(await p.evaluate(() => document.body.innerText)), w + ': Lançamentos mostra "Ajuste de quantidade"');
    const sw = await p.evaluate(() => document.documentElement.scrollWidth); ok(sw <= w, w + ': nada sai da tela (' + sw + ')');
    await ctx.close();
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
