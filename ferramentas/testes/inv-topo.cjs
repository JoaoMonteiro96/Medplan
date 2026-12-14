// Topo de Investimentos com um número só (14/12/2026, pedido do João): valor da carteira, "Ganho desde a compra"
// e, com cotação do dia, "Hoje"/"Último pregão". A variação de 6 meses não aparece no topo (fica na aba Evolução).
// Uso: node ferramentas/testes/inv-topo.cjs [fotos] [antes]  (fotos em ferramentas/saida/inv-topo-*.png)
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos'), SUF = process.argv.includes('antes') ? '-antes' : '';
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const d = dadosDeTeste('completo');
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  d.cotacoes = Object.assign({}, d.cotacoes, { BBAS3: 27.9, HGLG11: 158.2, IVVB11: 352.1, __ANT: { ITSA4: { a: (d.cotacoes.ITSA4 || 10) * 0.99, d: hoje }, CXSE3: { a: (d.cotacoes.CXSE3 || 14) * 1.004, d: hoje }, BBAS3: { a: 27.6, d: hoje }, HGLG11: { a: 157.5, d: hoje }, IVVB11: { a: 350, d: hoje } } });
  for (const [w, tema] of [[412, 'light'], [344, 'dark'], [1440, 'light']]) {
    const cel = w < 1000;
    const ctx = await nav.newContext({ viewport: { width: w, height: cel ? 915 : 1000 }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: cel, hasTouch: cel, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, tema]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia-off', '1'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2400); await p.addStyleTag({ content: '#splash{display:none!important}' });
    if (cel) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); }
    else await p.evaluate(() => [...document.querySelectorAll('.dsb-i[data-tab="investimentos"]')].find((x) => x.offsetParent).click());
    await p.waitForSelector('.pat-card', { timeout: 10000 }); await p.waitForTimeout(900);
    const t = (await p.innerText('.pat-card .pat-top')).replace(/\s+/g, ' ');
    console.log('     ' + t);
    if (!SUF) {
      ok(!/de variação/.test(t), w + ': o topo não mostra mais a variação de 6 meses');
      ok((t.match(/Ganho desde a compra/g) || []).length === 1, w + ': "Ganho desde a compra" aparece uma vez');
      ok(/(Hoje|Último pregão)/.test(t), w + ': mostra a variação do dia');
      ok(await p.evaluate(() => [...document.querySelectorAll('.pat-top b, .pat-v')].every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth)), w + ': nenhum número cortado');
    }
    if (FOTOS) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, `inv-topo-${w}${SUF}.png`) }); }
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ': nada sai da tela');
    ok(!erros.length, w + ': sem erros ' + erros.join(' | '));
    await ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
