// Análise completa: proventos já vistos neste aparelho aparecem na hora, mesmo com a busca nova demorando (a B3 às vezes leva 20 s),
// e os proventos não esperam os indicadores. Uso: node ferramentas/testes/proventos-rapido.cjs
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const J = (b) => ({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
const dia = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const H = []; for (let k = 300; k >= 1; k--) H.push({ data: dia(k), fechamento: 36, maxima: 36.3, minima: 35.7 });
  for (const guardado of [true, false]) {
    const d = dadosDeTeste('completo');
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, g, velho]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); if (g) localStorage.setItem('mediplan-anl-prov', JSON.stringify({ RDOR3: { em: 1, nome: 'REDE D OR', proventos: [velho] } })); },
      [d, guardado, { data_com: dia(40), pagamento: dia(30), valor: 0.11, tipo: 'DIVIDENDO', ref: '' }]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, async (r) => {
      const u = r.request().url();
      if (u.includes('brapi.dev/api/v2/tickers')) return r.fulfill(J({ results: [{ symbol: 'RDOR3', name: 'REDE D OR', assetType: 'stock', subType: 'stock', quote: { lastPrice: 36.4, changePercent: -2.57 } }] }));
      if (u.includes('precos_hist')) return r.fulfill(J(u.includes('offset=0') ? H : []));
      if (u.includes('/proventos')) { await espera(guardado ? 8000 : 300); return r.fulfill(J({ nome: 'REDE D OR', proventos: [{ data_com: dia(5), pagamento: dia(-10), valor: 0.22, tipo: 'DIVIDENDO', ref: '' }] })).catch(() => {}); }
      if (u.includes('rest/v1/fundamentos')) return r.fulfill(J([]));
      return r.abort().catch(() => {});
    });
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(900);
    await p.fill('[data-busca-papel] input', 'rdor'); await p.waitForTimeout(900);
    await p.click('[data-busca="RDOR3"]'); await p.waitForTimeout(2000);
    const txt = () => p.evaluate(() => document.body.innerText);
    let t = await txt();
    if (guardado) {
      if (/Buscando proventos/.test(t)) falhas.push('com proventos guardados, ficou em "Buscando proventos"');
      if (!/0,11/.test(t)) falhas.push('não mostrou na hora o provento guardado (0,11)');
      await p.waitForTimeout(7500); t = await txt();
      if (!/0,22/.test(t)) falhas.push('não trocou pelo provento novo (0,22) quando a busca chegou');
      const g = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-anl-prov') || '{}'));
      if (!(g.RDOR3 && g.RDOR3.proventos[0].valor === 0.22)) falhas.push('não guardou o provento novo no aparelho');
    } else {
      if (/Buscando proventos/.test(t) || !/0,22/.test(t)) falhas.push('sem nada guardado, o provento (0,22) não apareceu depois da busca');
    }
    await ctx.close();
  }
  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: proventos aparecem na hora');
  process.exit(0);
})();
