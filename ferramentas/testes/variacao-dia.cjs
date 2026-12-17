// Variação do dia de cada papel (10/12/2026): tocar no valor total da Carteira (Investimentos › Ativos) abre a lista de
// ações, FIIs e ETFs com quanto cada um subiu ou caiu no dia (R$ e %), filtro por tipo e ordem; acompanha as cotações.
// Uso: node ferramentas/testes/variacao-dia.cjs [fotos]
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const P0 = [['PETR4', 'Ações', 300, 32, 37.9, 37.12], ['ITSA4', 'Ações', 800, 9.5, 11.02, 11.10], ['VALE3', 'Ações', 100, 58, 61.4, 62.9], ['MXRF11', 'FII', 900, 9.8, 9.71, 9.68], ['HGLG11', 'FII', 40, 155, 161.2, 159.9], ['KNRI11', 'FII', 30, 140, 148.3, 148.3], ['BOVA11', 'ETF', 50, 120, 128.4, 127.1], ['BTC', 'Cripto', 0.05, 300000, 520000, 505000]];
const P = process.env.NEG ? P0.map(([t, c, q, pm, p, a]) => [t, c, q, pm, p, +(a + (p - a) * 0 + (t === 'PETR4' ? 2.2 : t === 'HGLG11' ? 4.1 : t === 'BOVA11' ? 3.9 : 0.3)).toFixed(2)]) : P0;
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  d.investments = P.map(([t, c, q, pm], i) => ({ id: 'vd' + i, description: t, category: c, date: '2026-06-02', tipo: 'compra', qty: q, price: pm, amount: q * pm }));
  d.cotacoes = Object.assign({}, d.cotacoes || {}, Object.fromEntries(P.map((x) => [x[0], x[4]])), { __ANT: Object.fromEntries(P.map((x) => [x[0], { a: x[5], d: hoje }])), __centralEm: new Date().toISOString() });
  // preços do dia guardados no aparelho (gráfico do dia de cada papel)
  const agoraM = (() => { const x = new Date(Date.now() - 3 * 3600e3); return x.getUTCHours() * 60 + x.getUTCMinutes(); })();
  const fimM = agoraM >= 610 && agoraM <= 1075 ? agoraM : 1075;
  let sem = 7; const rnd = () => { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; };
  const INTRA = { d: hoje, t: Object.fromEntries(P.map(([t, , , , p, a]) => { const l = []; const n = Math.floor((fimM - 600) / 5); let v = a; for (let k = 0; k <= n; k++) { const alvo = a + (p - a) * (k / n); v = alvo + ((v - alvo) * 0.7) + (rnd() - 0.5) * Math.abs(p - a || a * 0.004) * 0.35; l.push([600 + k * 5, +(k === n ? p : v).toFixed(2)]); } return [t, t === 'VALE3' ? l.slice(-2) : l]; })) };
  const esperado = P.reduce((a, x) => a + x[2] * (x[4] - x[5]), 0);
  for (const [w, k, nome] of [[412, 1, 'celular'], [412, 1.3, 'letra'], [344, 1.15, 'fold'], [1440, 1, 'computador']]) {
    const ctx = await nav.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 860 }, isMobile: w < 1000, hasTouch: w < 1000, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d.d)); localStorage.setItem('mediplan-intradia', JSON.stringify(d.i)); }, { d, i: INTRA });
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    if (w < 1000) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); }
    else await p.evaluate(() => [...document.querySelectorAll('.dsb-i[data-tab="investimentos"]')].find((x) => x.offsetParent).click());
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Ativos'); b && b.click(); }); await p.waitForTimeout(800);
    if (k !== 1) await p.evaluate((k) => { document.querySelectorAll('body *').forEach((e) => { const f = parseFloat(getComputedStyle(e).fontSize); if (f) e.style.setProperty('font-size', (f * k).toFixed(2) + 'px', 'important'); }); }, k);
    if (!(await p.$('#cl-tot-dia'))) { falhas.push(nome + ': valor total não é tocável'); await ctx.close(); continue; }
    await p.evaluate(() => { document.querySelector('#quotes-card').scrollIntoView(); scrollBy(0, -100); }); await p.waitForTimeout(200);
    if (FOTOS) await p.screenshot({ path: `ferramentas/saida/vd-${nome}-carteira.png` });
    if (FOTOS) await (await p.$('#quotes-card')).screenshot({ path: `ferramentas/saida/vd-${nome}-cartao.png` });
    // 17/12/2026: o "Hoje" do cartão e o total da janela têm que ser o mesmo número (antes a janela deixava a cripto de fora)
    const cartaoHoje = await p.evaluate(() => { const e = document.querySelector('#quotes-card [data-var="dia"] em'); return e ? e.innerText.split('(')[0] : ''; });
    const lerNum = (t) => (t.trim().startsWith('−') || t.trim().startsWith('-') ? -1 : 1) * Number(t.replace(/[^\d,]/g, '').replace(',', '.'));
    if (Math.abs(lerNum(cartaoHoje) - esperado) > 0.02) falhas.push(nome + ': Hoje do cartão ' + cartaoHoje + ' (esperado ' + esperado.toFixed(2) + ')');
    await p.click('#cl-tot-dia'); await p.waitForTimeout(600);
    if (k !== 1) await p.evaluate((k) => { document.querySelectorAll('#var-dia, #var-dia *').forEach((e) => { const f = parseFloat(getComputedStyle(e).fontSize); if (f && !e.style.fontSize) e.style.setProperty('font-size', (f * k).toFixed(2) + 'px', 'important'); }); }, k);
    const r = await p.evaluate(() => ({ n: document.querySelectorAll('#var-dia .vdia-it').length, tot: document.querySelector('#var-dia .vdia-tot') && document.querySelector('#var-dia .vdia-tot').innerText, larg: document.documentElement.scrollWidth > innerWidth + 1, ordAlto: (() => { const n0 = document.querySelectorAll("#var-dia .vdia-it").length; const l = document.querySelector("#var-dia .vdia-it"); for (let k = 0; k < 40; k++) l.parentNode.appendChild(l.cloneNode(true)); const o = document.querySelector('#var-dia .vdia-ord'), b = o.querySelector('button'); const r = o.clientHeight >= b.offsetHeight; document.querySelectorAll('#var-dia .vdia-it').forEach((x, i) => { if (i >= n0) x.remove(); }); return r; })(), ordLinha: new Set([...document.querySelectorAll('#var-dia .vdia-ord button')].map((b) => Math.round(b.getBoundingClientRect().top))).size, vale: (() => { const e = document.querySelector('#var-dia [data-vdia="VALE3"] .vdia-sp path:last-of-type'); const d = e && e.getAttribute('d'); return d ? parseFloat(d.slice(1)) : -1; })(), semGraf: [...document.querySelectorAll('#var-dia .vdia-it')].filter((e) => e.querySelectorAll('.vdia-sp path').length < 2).length, corte: [...document.querySelectorAll('#var-dia .vdia-v b, #var-dia .vdia-n b')].some((e) => e.scrollWidth > e.clientWidth + 1) }));
    if (r.n !== P.length) falhas.push(nome + ': papéis na lista ' + r.n);
    const num = r.tot ? (r.tot.trim().startsWith('−') ? -1 : 1) * Number(r.tot.replace(/[^\d,]/g, '').replace(',', '.')) : NaN;
    if (Math.abs(num - esperado) > 0.02) falhas.push(nome + ': total do dia ' + r.tot + ' (esperado ' + esperado.toFixed(2) + ')');
    if (!(r.vale >= 0 && r.vale < 2)) falhas.push(nome + ': com poucos preços o gráfico não começa às 10h (' + r.vale + ')'); if (!r.ordAlto) falhas.push(nome + ': botões de ordenar espremidos com lista grande'); if (r.ordLinha !== 1) falhas.push(nome + ': botões de ordenar em ' + r.ordLinha + ' linhas'); if (r.semGraf) falhas.push(nome + ': papéis sem gráfico do dia ' + r.semGraf); if (r.larg) falhas.push(nome + ': passa da tela'); if (r.corte) falhas.push(nome + ': valor cortado');
    if (FOTOS) await p.screenshot({ path: `ferramentas/saida/vd-${nome}.png` });
    await p.click('#var-dia .dv-orig-f button:nth-child(3)'); await p.waitForTimeout(300);
    const fiis = await p.$$eval('#var-dia .vdia-it', (x) => x.map((e) => e.dataset.vdia));
    if (fiis.some((t) => !/11$/.test(t) || t === 'BOVA11') || fiis.length !== 3) falhas.push(nome + ': filtro FIIs ' + fiis.join(','));
    // cotação nova (a cada 5 min) muda a lista aberta
    if (erros.length) falhas.push(nome + ': ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: variação do dia de cada papel');
})();
