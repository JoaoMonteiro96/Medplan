// Investimentos › Vendas: lucro ou prejuízo de cada venda (preço médio), em R$ e %, e day trade x swing trade.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const mk = new Date().toISOString().slice(0, 7), dia = (n) => mk + '-' + String(n).padStart(2, '0');
  const inv = (id, desc, tipo, qty, price, date, extra = {}) => ({ id, description: desc, category: 'Ações', tipo, qty, price, amount: (tipo === 'venda' ? -1 : 1) * qty * price, date, ...extra });
  const d = dadosDeTeste('completo');
  d.investments.push(
    inv('p1', 'PETR4', 'compra', 100, 30, dia(1)), inv('p2', 'PETR4', 'compra', 100, 32, dia(2)),
    inv('p3', 'PETR4', 'venda', 50, 35, dia(3)), // swing: médio 31 → +200 (+12,90%)
    inv('w1', 'WEGE3', 'compra', 200, 40, dia(4)), inv('w2', 'WEGE3', 'venda', 200, 41, dia(4)), // day trade: +200 (+2,5%)
    inv('v1', 'VALE3', 'compra', 100, 60, dia(1), { posicaoInicial: true }), inv('v2', 'VALE3', 'venda', 100, 54, dia(4)), // swing: −600 (−10%)
  );
  for (const w of [412, 1440]) {
    const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: w < 900 ? 2 : 1, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w < 900) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.dk-item[data-tab="investimentos"]').click()); } else await irPara(p, 'investimentos');
    await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('[data-aba="vendas"]').click()); await p.waitForTimeout(500);
    const linhas = await p.$$eval('[data-venda]', (x) => x.map((r) => r.innerText.replace(/\n/g, ' ').replace(/[\u00a0\u202f]/g, ' ')));
    const tem = (re) => linhas.some((l) => re.test(l));
    if (!tem(/PETR4.*Swing.*\+ R\$ 200,00.*\+12,90%/)) falhas.push('PETR4 swing errado');
    if (!tem(/WEGE3.*Day trade.*\+ R\$ 200,00.*\+2,50%/)) falhas.push('WEGE3 day trade errado');
    if (!tem(/VALE3.*Swing.*− R\$ 600,00.*−10,00%/)) falhas.push('VALE3 prejuízo errado');
    const res = (await p.evaluate(() => document.querySelector('.vd-big').textContent)).replace(/[\u00a0\u202f]/g, ' ');
    if (!/− R\$ 200,00/.test(res)) falhas.push('total do ano errado: ' + res);
    const darf = (await p.evaluate(() => (document.querySelector('[data-darf]') || {}).innerText || '')).replace(/[\u00a0\u202f]/g, ' ');
    if (!/DARF a pagar[\s\S]*R\$ 40,00/.test(darf)) falhas.push('DARF do day trade (20% de 200) errado: ' + darf.replace(/\n/g, ' '));
    if (!(await p.$('[data-limite]'))) falhas.push('sem a barra do limite de 20 mil');
    await p.evaluate(() => document.querySelector('#vendas-imposto').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `vendas-ir-${w}.png`) });
    await p.evaluate(() => document.querySelector('#vendas').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `vendas-${w}.png`) });
    if (await p.evaluate(() => document.documentElement.scrollWidth) > w + 1) falhas.push(w + ': sai da tela');
    if (w < 900) console.log(linhas.join('\n'));
    await ctx.close();
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
