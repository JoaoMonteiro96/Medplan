// Dividendos por origem (09/12/2026): quanto veio de FIIs, de ações e de ETFs (R$ e %) e o filtro Tudo/FIIs/Ações/ETFs,
// que vale para a aba toda (média, recebido, mês a mês e listas). Confere também 344 px com letra grande (Fold fechado).
// Uso: node ferramentas/testes/dividendos-origem.cjs [fotos]
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
const iso = (d) => d.toISOString().slice(0, 10);
const aumentar = (p, k) => p.evaluate((k) => { if (k === 1) return; document.querySelectorAll('body *').forEach((e) => { if (e.dataset.fz) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f) e.dataset.fz = f; }); document.querySelectorAll('[data-fz]').forEach((e) => e.style.setProperty('font-size', (e.dataset.fz * k).toFixed(2) + 'px', 'important')); dispatchEvent(new Event('resize')); }, k);
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const hoje = new Date(); const mes = (n, d) => iso(new Date(hoje.getFullYear(), hoje.getMonth() - n, d));
  const valores = { MXRF11: 0.1, HGLG11: 1.1, PSSA3: 0.8, ITSA4: 0.15, BOVA11: 0.5 };
  const d = dadosDeTeste('completo');
  const ini = mes(10, 2);
  d.investments = [
    ['MXRF11', 'FII', 800, 10], ['HGLG11', 'FII', 60, 160], ['PSSA3', 'Ações', 200, 30], ['ITSA4', 'Ações', 500, 10], ['BOVA11', 'ETF', 20, 120],
  ].map(([t, c, q, pr], i) => ({ id: 'o' + i, description: t, category: c, date: ini, tipo: 'compra', qty: q, price: pr, amount: q * pr }));
  const casos = [{ w: 412, k: 1, nome: 'celular' }, { w: 344, k: 1.15, nome: 'fold' }, { w: 1440, k: 1, nome: 'computador' }];
  for (const c of casos) {
    const ctx = await nav.newContext({ viewport: { width: c.w, height: c.w > 1000 ? 900 : 860 }, isMobile: c.w < 1000, hasTouch: c.w < 1000, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url();
      if (/functions\/v1\/proventos/.test(u)) {
        const t = new URL(u).searchParams.get('t'); const v = valores[t] || 0; const lista = [];
        for (let n = 1; n <= 6; n++) if (t.endsWith('11') && !/BOVA/.test(t) || n % 3 === 0) lista.push({ data_com: mes(n, 1), pagamento: mes(n, 14), valor: v, tipo: /PSSA|ITSA/.test(t) && n === 6 ? 'JCP' : 'RENDIMENTO' });
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: lista }) });
      }
      return r.abort();
    });
    await ctx.addInitScript(([d]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url + '?atalho=dividendos'); await p.waitForTimeout(4000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await aumentar(p, c.k); await p.waitForTimeout(500);
    const orig = await p.evaluate(() => [...document.querySelectorAll('.dv-orig-l')].map((e) => ({ n: e.querySelector('span').innerText, v: e.querySelector('b').innerText, pct: parseInt(e.querySelector('em').innerText, 10) })));
    if (orig.length !== 3) falhas.push(c.nome + ': esperava FIIs, Ações e ETFs, veio ' + JSON.stringify(orig));
    const soma = orig.reduce((a, o) => a + o.pct, 0); if (Math.abs(soma - 100) > 1) falhas.push(c.nome + ': % não soma 100: ' + soma);
    const chips = await p.evaluate(() => [...document.querySelectorAll('.dv-orig-f button')].map((b) => b.innerText));
    if (chips.join('|') !== 'Tudo|FIIs|Ações|ETFs') falhas.push(c.nome + ': filtros ' + chips.join('|'));
    const largo = await p.evaluate(() => { const r = []; document.querySelectorAll('.dv-res *').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && e.innerText && !/dv-orig-bar/.test(e.className)) r.push(e.className + ':' + e.innerText.slice(0, 20)); }); return document.documentElement.scrollWidth > innerWidth + 1 ? ['página larga', ...r] : r; });
    if (largo.length) falhas.push(c.nome + ': texto cortado ' + largo.join(' / '));
    const recebido = () => p.evaluate(() => document.querySelector('#dv-media b').innerText);
    const total = await recebido();
    if (FOTOS) { await p.evaluate(() => { document.querySelector('#dividendos').scrollIntoView(); scrollBy(0, -120); }); await p.waitForTimeout(300); await p.screenshot({ path: `ferramentas/saida/dv-origem-${c.nome}.png` }); }
    const grudados = await p.evaluate(() => { const v = [...document.querySelectorAll('.dv-col small')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()); return v.some((r, i) => i && r.left < v[i - 1].right - 1); });
    if (grudados) falhas.push(c.nome + ': nomes dos meses encostados');
    if (FOTOS) { await p.evaluate(() => document.querySelector('.dv-ch').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: `ferramentas/saida/dv-origem-${c.nome}-meses.png` }); }
    await p.click('#dv-f-fii'); await p.waitForTimeout(400);
    const soFii = await recebido();
    const fii = orig.find((o) => o.n === 'FIIs');
    const nR = (x) => Number(String(x).replace(/[^\d,]/g, '').replace(',', '.')), somaO = orig.reduce((a, o) => a + nR(o.v), 0);
    if (!fii || Math.abs(nR(soFii) / nR(total) - nR(fii.v) / somaO) > 0.01) falhas.push(c.nome + ': filtro FIIs mostra ' + soFii + ', esperava ' + (fii && fii.v));
    const tks = await p.evaluate(() => [...document.querySelectorAll('.dv-sel [data-prov]')].map((e) => e.dataset.prov));
    if (tks.some((t) => !/^(MXRF|HGLG)/.test(t))) falhas.push(c.nome + ': lista com papel que não é FII: ' + tks.join(','));
    if (FOTOS) { await p.evaluate(() => { document.querySelector('#dividendos').scrollIntoView(); scrollBy(0, -120); }); await p.waitForTimeout(300); await p.screenshot({ path: `ferramentas/saida/dv-origem-${c.nome}-fii.png` }); }
    await p.click('#dv-f-tudo'); await p.waitForTimeout(300);
    if ((await recebido()) !== total) falhas.push(c.nome + ': Tudo não voltou ao total');
    if (erros.length) falhas.push(c.nome + ': ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: dividendos por origem e filtro funcionando');
})();
