// Gráfico do patrimônio mês a mês (Investimentos, topo): barras com valor em cima, mês atual em destaque,
// meses pequenos sem virar bolinha e a perda visível. Uso: node ferramentas/testes/patrimonio-barras.cjs [fotos]
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  // carteira pequena até setembro e grande a partir de outubro (como quem trouxe a carteira para o app), com perda no fim
  d.investments = [
    { id: 'pb1', description: 'PETR4', category: 'Ações', date: '2026-06-03', tipo: 'compra', qty: 400, price: 32, amount: 12800 },
    { id: 'pb2', description: 'HGLG11', category: 'FII', date: '2026-10-02', tipo: 'compra', qty: 3000, price: 160, amount: 480000 },
    { id: 'pb3', description: 'ITSA4', category: 'Ações', date: '2026-11-04', tipo: 'compra', qty: 2500, price: 11, amount: 27500 },
  ];
  const hist = [['2026-10-31', 495000, 492800], ['2026-11-30', 522000, 520300]].map(([dd, v, b]) => ({ d: dd, v, b, s: 0 }));
  d.cotacoes = Object.assign({}, d.cotacoes || {}, { PETR4: 30.5, HGLG11: 152.4, ITSA4: 10.6, __hist: hist });
  const VAR = process.env.VAR || '';
  for (const [w, k, nome0] of [[412, 1, 'celular'], [344, 1.15, 'fold'], [1440, 1, 'computador']]) { const nome = nome0 + (VAR ? '-' + VAR : '');
    const ctx = await nav.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 860 }, isMobile: w < 1000, hasTouch: w < 1000, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d.d)); if (d.v) localStorage.setItem('mediplan-prova-pat', d.v); }, { d, v: VAR });
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    if (w < 1000) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); }
    else await p.evaluate(() => [...document.querySelectorAll('.dsb-i[data-tab="investimentos"]')].find((x) => x.offsetParent).click());
    await p.waitForTimeout(1500);
    if (k !== 1) await p.evaluate((k) => { document.querySelectorAll('body *').forEach((e) => { const f = parseFloat(getComputedStyle(e).fontSize); if (f) e.style.setProperty('font-size', (f * k).toFixed(2) + 'px', 'important'); }); }, k);
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const c = document.querySelector('.pat-card'); if (!c) return { sem: 1 };
      const vals = [...c.querySelectorAll('.pat-vals span')].filter((x) => getComputedStyle(x).visibility !== 'hidden').map((x) => x.getBoundingClientRect());
      let enc = 0; for (let i = 1; i < vals.length; i++) if (vals[i].left < vals[i - 1].right + 1) enc++;
      const cr = c.getBoundingClientRect(); const fora = vals.some((v) => v.left < cr.left || v.right > cr.right || v.top < cr.top);
      return { barras: c.querySelectorAll('[data-barra]').length, vals: vals.length, enc, fora, perda: c.querySelectorAll('.pc-p').length, larg: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    if (r.sem) falhas.push(nome + ': sem gráfico');
    else {
      if (r.vals) falhas.push(nome + ': números em cima das barras (o João não quer)');
      if (r.enc) falhas.push(nome + ': valores encostados'); if (r.fora) falhas.push(nome + ': valor fora do cartão');
      if (!r.perda) falhas.push(nome + ': perda não aparece'); if (r.larg) falhas.push(nome + ': passa da tela');
    }
    if (FOTOS) await (await p.$('.pat-card')).screenshot({ path: `ferramentas/saida/pat-${nome}.png` });
    if (erros.length) falhas.push(nome + ': ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('Problemas:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: gráfico do patrimônio');
})();
