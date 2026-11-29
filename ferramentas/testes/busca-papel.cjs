// Buscador de Investimentos: procura ação/FII, abre a Análise completa de um papel que a pessoa não tem; sem internet, sugere os códigos conhecidos.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
const hist = () => { const out = []; let v = 160; for (let k = 400; k >= 1; k--) { const d = new Date(Date.now() - k * 864e5); if (d.getDay() % 6 === 0) continue; v = Math.max(100, v + Math.sin(k / 9) * 1.2); out.push({ data: d.toISOString().slice(0, 10), fechamento: +v.toFixed(2), maxima: +(v + 1).toFixed(2), minima: +(v - 1).toFixed(2) }); } return out; };
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  for (const [w, h, nome] of [[390, 844, 'cel'], [1440, 900, 'pc']]) {
    const d = dadosDeTeste('completo');
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push(nome + ' erro: ' + e.message));
    let offline = false; const H = hist();
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url();
      if (offline) return r.abort();
      if (u.includes('brapi.dev/api/v2/tickers')) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ results: /petr4/i.test(u) ? [{ symbol: 'PETR4', name: 'PETROBRAS PN', longName: 'Petroleo Brasileiro SA Pfd', assetType: 'stock', subType: 'stock', quote: { lastPrice: 42.14, changePercent: -2.43 } }] : [{ symbol: 'KNCR11', name: 'KINEA RENDIMENTOS', longName: 'Kinea Rendimentos Imobiliários FII', assetType: 'fund', subType: 'fii', quote: { lastPrice: 158.4, changePercent: 0.62 } }, { symbol: 'HGRE11', name: 'CSHG REAL ESTATE', assetType: 'fund', subType: 'fii', quote: { lastPrice: 120.1, changePercent: -0.3 } }] }) });
      if (u.includes('precos_hist')) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(u.includes('offset=0') ? H : []) });
      if (u.includes('/proventos')) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ proventos: [{ data_com: H[H.length - 20].data, pagamento: H[H.length - 10].data, valor: 1.1, tipo: 'Rendimento' }] }) });
      if (u.includes('fundamentos')) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ dados: /PETR4/.test(u) ? { versao: 2, tipo: 'acao', nome: 'Petrobras PN', pl: 3.87, pvp: 1.08, lpa: 10.89, vpa: 39.16, dy: 0.0867, roe: 0.278, roa: 0.106, margemBruta: 0.52, margemOper: 0.34, margemLiq: 0.238, margemEbitda: 0.49, dividaPl: 0.72, divida: 362505000000, caixa: 62636000000, liqCorrente: 0.9, receita: 589940000000, ebitda: 289816000000, lucro: 140421000000, fcl: 106029000000, valorMercado: 543131198548, ev: 843000198548, evEbitda: 2.91, crescReceita: 0.2, crescLucro: 0.81, beta: 0.52, trimestre: '2026-09-30', setor: 'Energia', industria: 'Petróleo e Gás Integrado', listagem: 'N2', funcionarios: 41778 } : { versao: 2, tipo: 'fii', data: '2026-10-01', pvp: 0.97, dy12: 0.084, dy1: 0.007, vpCota: 163.2, cotistas: 350000, cotas: 140000000, patrimonio: 22800000000, ativos: 23500000000, retornoMes: 0.009, tipoFii: 'papel', segmento: 'Recebíveis', gestao: 'Ativa', administrador: 'Intrag DTVM' }, atualizado: new Date().toISOString(), hist_em: new Date().toISOString() }]) });
      return r.abort();
    });
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w < 900) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(900); } else await irPara(p, 'investimentos');
    if (!(await p.$('[data-busca-papel] input'))) { falhas.push(nome + ': sem buscador'); continue; }
    await p.fill('[data-busca-papel] input', 'kncr'); await p.waitForTimeout(900);
    const n = await p.$$eval('[data-busca]', (x) => x.length);
    if (n < 1) falhas.push(nome + ': sem resultados');
    await p.screenshot({ path: path.join(OUT, `busca-${nome}-1.png`) });
    await p.click('[data-busca="KNCR11"]'); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ aberto: !!document.querySelector('#analise-ativo'), ind: !!document.querySelector('#analise-ativo .anl-ind, #analise-ativo [data-anl="indicadores"]'), preco: !!document.querySelector('.anl-hero b'), larg: document.documentElement.scrollWidth, txt: document.querySelector('#analise-ativo') ? document.querySelector('#analise-ativo').innerText : '' }));
    if (!(await p.$$eval('[data-ind]', (x) => x.length) >= 10)) falhas.push(nome + ': poucos indicadores no FII');
    if (!r.aberto) falhas.push(nome + ': não abriu a análise');
    if (!r.preco) falhas.push(nome + ': análise sem preço');
    if (/NaN|undefined/.test(r.txt)) falhas.push(nome + ': texto estranho na análise');
    if (r.larg > w + 1) falhas.push(nome + ': sai da tela');
    if (/você tem|Com suas/.test(r.txt)) falhas.push(nome + ': mostrou posição de papel que não tem');
    await p.screenshot({ path: path.join(OUT, `busca-${nome}-2.png`) });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.evaluate(() => { const a = document.querySelector('.anl'); if (a) a.scrollTop = 520; }); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `busca-${nome}-3.png`) });
    await p.click('.anl-voltar'); await p.waitForTimeout(400);
    // sem internet
    offline = true; await p.fill('[data-busca-papel] input', 'petr'); await p.waitForTimeout(900);
    const off = await p.$$eval('[data-busca]', (x) => x.map((e) => e.getAttribute('data-busca')));
    if (!off.includes('PETR4')) falhas.push(nome + ': sem sugestões sem internet ' + off.join(','));
    // ação
    offline = false; await p.fill('[data-busca-papel] input', 'petr4'); await p.waitForTimeout(900);
    await p.evaluate(() => { const b = document.querySelector('[data-busca]'); if (b) b.click(); }); await p.waitForTimeout(1200);
    const nInd = await p.$$eval('[data-ind]', (x) => x.length);
    if (nInd < 15) falhas.push(nome + ': poucos indicadores na ação (' + nInd + ')');
    await p.evaluate(() => document.querySelector('[data-anl="indicadores"]').scrollIntoView({ block: 'start' })); await p.click('[data-ind="evebitda"]'); await p.waitForTimeout(300);
    if (!(await p.$('.anl-ind-exp'))) falhas.push(nome + ': tocar não explicou o indicador');
    const lg = await p.evaluate(() => document.documentElement.scrollWidth); if (lg > w + 1) falhas.push(nome + ': ação sai da tela');
    await p.evaluate(() => document.querySelector('[data-anl="indicadores"]').scrollIntoView({ block: 'start' })); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `busca-${nome}-acao.png`), fullPage: false });
    if (w < 900) {
      await p.click('[data-ind="evebitda"]'); await p.waitForTimeout(200);
      const alt = await p.evaluate(() => document.querySelector('.anl-ind-rolo').getBoundingClientRect().height);
      if (alt > 520) falhas.push('cel: indicadores altos demais (' + Math.round(alt) + ')');
      await p.evaluate(() => document.querySelector('[data-anl="indicadores"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
      await p.screenshot({ path: path.join(OUT, 'busca-cel-ind-1.png') });
      await p.evaluate(() => { const r = document.querySelector('.anl-ind-rolo'); r.scrollTo({ left: r.clientWidth * 2 }); }); await p.waitForTimeout(600);
      const on = await p.evaluate(() => [...document.querySelectorAll('.anl-ind-pontos button')].findIndex((b) => b.classList.contains('on')));
      if (on !== 2) falhas.push('cel: bolinha não acompanhou (' + on + ')');
      await p.screenshot({ path: path.join(OUT, 'busca-cel-ind-2.png') });
    }
    await ctx.close();
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
