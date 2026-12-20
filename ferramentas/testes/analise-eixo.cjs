// Análise completa: gráfico de preço com valores de referência ao lado e datas embaixo (como o Google), e "atualizado às" quando há preço de agora.
// Uso: node ferramentas/testes/analise-eixo.cjs [fotos]
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'); const FOTOS = process.argv.includes('fotos');
const hist = () => { const out = []; let v = 36; for (let k = 400; k >= 1; k--) { const d = new Date(Date.now() - k * 864e5); if (d.getDay() % 6 === 0) continue; v = Math.max(30, v + Math.sin(k / 9) * 0.35); out.push({ data: d.toISOString().slice(0, 10), fechamento: +v.toFixed(2), maxima: +(v + .3).toFixed(2), minima: +(v - .3).toFixed(2) }); } return out; };
const J = (b) => ({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  for (const [w, h, nome, esc] of [[412, 915, 'celular', 2], [344, 882, 'fold', 2], [1440, 900, 'computador', 1]]) {
    const d = dadosDeTeste('completo'); d.cotacoes = Object.assign({}, d.cotacoes, { __centralEm: new Date().toISOString(), RDOR3: 38.61, __EM: { RDOR3: new Date(Date.now() - 10 * 864e5).toISOString() } }); // preço parado há 10 dias: não pode aparecer como "agora"
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? esc : 1, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push(nome + ' erro: ' + e.message));
    const H = hist();
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url();
      if (u.includes('brapi.dev/api/v2/tickers')) return r.fulfill(J({ results: [{ symbol: 'RDOR3', name: 'REDE D OR', assetType: 'stock', subType: 'stock', quote: { lastPrice: 36.4, changePercent: -2.57 } }] }));
      if (u.includes('precos_hist')) return r.fulfill(J(u.includes('offset=0') ? H : []));
      if (u.includes('/proventos')) return r.fulfill(J({ proventos: [] }));
      if (u.includes('fundamentos')) return r.fulfill(J([{ dados: { versao: 3, tipo: 'acao', nome: 'Rede D Or', pl: 17.2, pvp: 3.9 }, atualizado: new Date().toISOString(), hist_em: new Date().toISOString() }]));
      return r.abort();
    });
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w < 900) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(900); } else await irPara(p, 'investimentos');
    await p.fill('[data-busca-papel] input', 'rdor'); await p.waitForTimeout(900);
    await p.click('[data-busca="RDOR3"]'); await p.waitForTimeout(1500);
    { const t = await p.evaluate(() => (document.querySelector('.anl-hero, .anl') || document.body).innerText);
      if (/38,61/.test(t)) falhas.push(`${nome}: mostrou o preço parado (38,61)`);
      if (!/36,40?/.test(t)) falhas.push(`${nome}: não mostrou o preço da busca (36,40)`); }
    for (const f of ['12M', '1M']) {
      await p.click(`.anl-graf .pat-f button:has-text("${f}")`); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('.anl-graf').scrollIntoView({ block: 'center' }));
      const r = await p.evaluate(() => { const g = document.querySelector('.anl-graf'); const box = g.getBoundingClientRect(); const fora = [...g.querySelectorAll('.anl-eixo-y span, .anl-eixo-x span')].some((e) => { const b = e.getBoundingClientRect(); return b.right > box.right + 1 || b.left < box.left - 1; }); return { y: g.querySelectorAll('.anl-eixo-y span').length, x: g.querySelectorAll('.anl-eixo-x span').length, vivo: !!g.querySelector('.anl-vivo'), txt: g.innerText, fora, larg: document.documentElement.scrollWidth > innerWidth + 1 }; });
      if (r.y < 2) falhas.push(`${nome} ${f}: poucos valores ao lado (${r.y})`);
      if (r.x < 3) falhas.push(`${nome} ${f}: poucas datas embaixo (${r.x})`);
      if (!r.vivo) falhas.push(`${nome} ${f}: sem "atualizado às"`);
      if (r.fora) falhas.push(`${nome} ${f}: texto do eixo saiu do cartão`);
      if (r.larg) falhas.push(`${nome} ${f}: sai da tela`);
      if (/NaN|undefined/.test(r.txt)) falhas.push(`${nome} ${f}: texto estranho`);
      if (FOTOS) await (await p.$('.anl-graf')).screenshot({ path: path.join(OUT, `eixo-${nome}-${f}.png`) });
    }
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: gráfico da análise com valores ao lado');
})();
