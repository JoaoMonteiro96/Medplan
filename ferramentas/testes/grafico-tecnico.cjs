// Gráfico técnico da Análise completa: contas (média, IFR, MACD...), velas, indicadores, linhas da pessoa, tela cheia
// e o banco antigo (sem abertura e volume), em 412, 344 escuro e 1440.
// Uso: node ferramentas/testes/grafico-tecnico.cjs [fotos]   (fotos em ferramentas/saida/grafico)
process.env.TZ = 'America/Bahia';
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'grafico'); const FOTOS = process.argv.includes('fotos');
if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
const falhas = []; const ok = (c, m) => { if (!c) falhas.push(m); };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) <= t;

// preços inventados: 520 pregões com tendência, recuos e volume
function hist(comVelas = true) {
  const out = []; let c = 30, k = 0;
  for (let i = 760; i >= 1; i--) {
    const d = new Date(Date.now() - i * 864e5); if (d.getDay() % 6 === 0) continue; k++;
    const o = c + Math.sin(k * 1.7) * 0.25;
    c = Math.max(8, o + Math.sin(k / 23) * 0.55 + Math.sin(k / 5) * 0.4 + 0.02);
    const mx = Math.max(o, c) + 0.2 + Math.abs(Math.sin(k)) * 0.3, mn = Math.min(o, c) - 0.2 - Math.abs(Math.cos(k)) * 0.3;
    const r = { data: d.toISOString().slice(0, 10), fechamento: +c.toFixed(2), maxima: +mx.toFixed(2), minima: +mn.toFixed(2) };
    if (comVelas) { r.abertura = +o.toFixed(2); r.volume = Math.round(2e6 + Math.abs(Math.sin(k / 3)) * 9e6); }
    out.push(r);
  }
  return out;
}
const J = (b) => ({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });

async function contas() {
  const T = await import('../../telas/tecnica.mjs');
  const v = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const m = T.media(v, 3); ok(m[0] === null && m[1] === null && perto(m[2], 2) && perto(m[9], 9), 'média simples errada');
  const e = T.mediaExp(v, 3); ok(perto(e[2], 2) && perto(e[3], 3) && perto(e[9], 9), 'média exponencial errada'); // em reta, a exponencial anda junto
  const b = T.bollinger([2, 4, 4, 4, 5, 5, 7, 9], 8, 2); ok(perto(b.meio[7], 5) && perto(b.sup[7], 9) && perto(b.inf[7], 1), 'Bollinger errado (desvio 2 esperado)');
  ok(perto(T.ifr(v, 5)[9], 100), 'IFR de uma série que só sobe devia ser 100');
  ok(perto(T.ifr([...v].reverse(), 5)[9], 0), 'IFR de uma série que só cai devia ser 0');
  // exemplo clássico do IFR de 14 (Wilder): primeiros 15 fechamentos dão 70,46
  const w = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.00];
  const r = T.ifr(w, 14); ok(Math.abs(r[14] - 70.46) < 0.1, 'IFR 14 do exemplo de Wilder: ' + r[14]); ok(Math.abs(r[15] - 66.25) < 0.1, 'IFR 14, 2º valor: ' + r[15]);
  const mc = T.macd(v.concat(v.map((x) => x + 10), v.map((x) => x + 20), v.map((x) => x + 30)), 3, 6, 2); ok(mc.linha[4] === null && mc.linha[5] !== null && mc.sinal[6] !== null && perto(mc.hist[20], mc.linha[20] - mc.sinal[20]), 'MACD errado');
  const bs = v.map((x, i) => ({ d: '2026-01-' + String(i + 1).padStart(2, '0'), o: x, h: x + 1, l: x - 1, c: x + 0.5, v: 100 }));
  const es = T.estocastico(bs, 5, 1, 1); ok(perto(es.k[9], ((10.5 - 5) / (11 - 5)) * 100), 'estocástico errado: ' + es.k[9]);
  const at = T.atr(bs, 3); ok(perto(at[3], 2) && perto(at[9], 2), 'ATR errado: ' + at[9]);
  const ad = T.adx(bs, 3); ok(ad.adx[9] > 99 && ad.mais[9] > ad.menos[9] && perto(ad.menos[9], 0), 'ADX de alta constante devia ser 100: ' + ad.adx[9]);
  ok(T.obv(bs)[9] === 900, 'OBV errado');
  const hl = T.hilo(bs, 3); ok(hl[5] && hl[5].alta === true && perto(hl[5].v, (3 + 2 + 1 + 3) / 3 + 0), 'HiLo errado: ' + JSON.stringify(hl[5]));
  // semana: 05/01/2026 é segunda
  const dias = ['2026-01-05', '2026-01-06', '2026-01-09', '2026-01-12', '2026-02-02'].map((d, i) => ({ d, o: 10 + i, h: 12 + i, l: 9 + i, c: 11 + i, v: 10 }));
  const s = T.agrupar(dias, 'S'); ok(s.length === 3 && s[0].o === 10 && s[0].c === 13 && s[0].h === 14 && s[0].l === 9 && s[0].v === 30 && s[0].d === '2026-01-09', 'semana errada: ' + JSON.stringify(s[0]));
  ok(T.agrupar(dias, 'M').length === 2, 'mês errado');
  const hk = T.heikin(dias); ok(perto(hk[0].c, (10 + 12 + 9 + 11) / 4) && perto(hk[1].o, (hk[0].o + hk[0].c) / 2), 'Heikin-Ashi errado');
  const fb = T.fibonacci(dias); ok(fb && fb.topo === 16 && fb.fundo === 9 && fb.sobe && perto(fb.niveis[3].v, 12.5), 'Fibonacci errado');
  const cn = T.canal([1, 2, 3, 4, 5]); ok(perto(cn.a, 1) && perto(cn.b, 1) && perto(cn.dp, 0), 'canal (regressão) errado');
  // suporte e resistência: fundos repetidos em 10 e topos em 20; preço em 15
  const zig = []; for (let i = 0; i < 60; i++) { const f = i % 20, p = f < 10 ? 10 + f : 20 - (f - 10); zig.push({ d: String(i), o: p, h: p + 0.05, l: p - 0.05, c: p }); }
  zig.push({ d: 'x', o: 15, h: 15, l: 15, c: 15 });
  const nv = T.niveis(zig, { janela: 3, q: 1 }); ok(nv.length === 2 && nv[0].tipo === 'res' && Math.abs(nv[0].v - 20) < 0.2 && nv[1].tipo === 'sup' && Math.abs(nv[1].v - 10) < 0.2 && nv[0].toques >= 2, 'suporte e resistência errados: ' + JSON.stringify(nv));
  const mk = T.marcas(31.2, 44.7, 4); ok(mk.passo === 5 && mk.vals.join() === '35,40', 'valores do eixo: ' + JSON.stringify(mk));
}

(async () => {
  await contas();
  const s = await servidor(); const nav = await chromium.launch();
  const casos = [[412, 915, 'celular', 2, 'claro', true], [344, 760, 'fold-escuro', 2, 'escuro', true], [1440, 900, 'computador', 1, 'claro', true], [412, 915, 'banco-antigo', 1, 'claro', false]];
  for (const [w, h, nome, escala, tema, comVelas] of casos) {
    const d = dadosDeTeste('completo');
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? escala : 1, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, tema]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-grafico-modo', 'analise'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push(nome + ' erro: ' + e.message));
    const H = hist(comVelas); let pediuVelas = 0;
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url();
      if (u.includes('brapi.dev/api/v2/tickers')) return r.fulfill(J({ results: [{ symbol: 'RDOR3', name: 'REDE D OR', assetType: 'stock', subType: 'stock', quote: { lastPrice: H[H.length - 1].fechamento, changePercent: 0.4 } }] }));
      if (u.includes('precos_hist')) {
        if (u.includes('abertura')) { pediuVelas++; if (!comVelas) return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"column precos_hist.abertura does not exist"}' }); }
        return r.fulfill(J(u.includes('offset=0') ? H : []));
      }
      if (u.includes('/proventos')) return r.fulfill(J({ proventos: [] }));
      if (u.includes('fundamentos')) return r.fulfill(J([{ dados: { versao: 4, histV: 2, tipo: 'acao', nome: 'Rede D Or', pl: 17.2, pvp: 3.9 }, atualizado: new Date().toISOString(), hist_em: new Date().toISOString() }]));
      return r.abort();
    });
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w < 900) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(900); } else await irPara(p, 'investimentos');
    await p.fill('[data-busca-papel] input', 'rdor'); await p.waitForTimeout(900);
    await p.click('[data-busca="RDOR3"]'); await p.waitForTimeout(1600);
    const G = '.anl-graf.gt';
    const ver = (rot) => p.evaluate(([G, w]) => {
      const g = document.querySelector(G); if (!g) return { nada: true };
      const ruim = [...g.querySelectorAll('svg *')].filter((e) => ['d', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'cx', 'cy'].some((a) => /NaN|undefined|Infinity/.test(e.getAttribute(a) || ''))).length;
      const box = g.getBoundingClientRect();
      const fora = [...g.querySelectorAll('.anl-eixo-y span, .anl-eixo-x span, .gt-p-eixo span, .gt-leg span, .gt-ohlc span, .gt-bt, .gt-niveis div')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > box.right + 1 || b.left < box.left - 1); }).map((e) => e.className + ':' + e.innerText.slice(0, 30)).join(' | ');
      return { tipo: g.dataset.gtTipo, cada: g.dataset.gtCada, velas: g.querySelectorAll('.gt-up, .gt-dn').length, paineis: [...g.querySelectorAll('[data-gt-painel]')].map((e) => e.dataset.gtPainel), leg: (g.querySelector('.gt-leg') || {}).innerText || '', ohlc: (g.querySelector('.gt-ohlc') || {}).innerText || '', txt: g.innerText, eixoY: g.querySelectorAll('.anl-eixo-y span').length, eixoX: g.querySelectorAll('.anl-eixo-x span').length, ruim, fora, larg: document.documentElement.scrollWidth > innerWidth + 1, sr: g.querySelectorAll('.gt-sr').length, suas: g.querySelectorAll('.gt-sua').length, aviso: !!g.querySelector('[data-gt="sem-velas"]'), cheia: g.classList.contains('gt-cheia'), niveis: g.querySelectorAll('[data-gt-nivel]').length };
    }, [G, w]);
    const confere = (r, rot) => { ok(!r.nada, `${nome} ${rot}: sem gráfico`); if (r.nada) return; ok(!r.ruim, `${nome} ${rot}: ${r.ruim} desenhos com número quebrado`); ok(!r.fora, `${nome} ${rot}: textos saíram do cartão: ${r.fora}`); ok(!r.larg, `${nome} ${rot}: sai da tela`); ok(!/NaN|undefined|Infinity/.test(r.txt), `${nome} ${rot}: texto estranho`); ok(r.eixoY >= 2, `${nome} ${rot}: poucos valores ao lado (${r.eixoY})`); ok(r.eixoX >= 3, `${nome} ${rot}: poucas datas (${r.eixoX})`); };
    const foto = async (n) => { if (!FOTOS) return; await p.evaluate((G) => document.querySelector(G).scrollIntoView({ block: 'start' }), G); await p.evaluate(() => { const a = document.querySelector('.anl'); if (a) a.scrollBy(0, -12); }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, `${nome}-${n}.jpg`), type: 'jpeg', quality: 88 }); };
    const tocar = (sel) => p.click(sel);
    await p.evaluate((G) => document.querySelector(G).scrollIntoView({ block: 'center' }), G);

    // 1) abre como era: linha
    let r = await ver('linha'); confere(r, 'linha'); ok(r.tipo === 'linha' && r.velas === 0, `${nome}: devia abrir em linha`);
    ok(pediuVelas > 0, `${nome}: não pediu abertura e volume`);

    if (!comVelas) {
      // banco antigo (sem as colunas novas): a linha continua e as velas avisam
      await tocar(`${G} [data-gt-tipo="velas"]`); await p.waitForTimeout(300);
      r = await ver('banco antigo'); confere(r, 'banco antigo');
      ok(r.tipo === 'linha' && r.aviso, `${nome}: sem abertura devia ficar em linha com aviso`);
      await foto('sem-velas');
      await ctx.close(); continue;
    }

    // 2) velas: na primeira vez liga só os mais usados (médias 9 e 21, suporte e resistência, volume e IFR)
    await tocar(`${G} [data-gt-tipo="velas"]`); await p.waitForTimeout(350);
    r = await ver('velas'); confere(r, 'velas');
    ok(r.tipo === 'velas' && r.velas > 40, `${nome}: velas não apareceram (${r.velas})`);
    ok(/MM9/.test(r.leg) && /MM21/.test(r.leg), `${nome}: médias 9 e 21 não ligaram: ${r.leg}`);
    ok(r.paineis.join() === 'vol,ifr' && r.sr >= 1 && !/MM200|Bollinger/.test(r.leg), `${nome}: os mais usados não ligaram (ou ligou demais): ${r.paineis} ${r.sr} ${r.leg}`);
    // topo enxuto: sem a leitura fixa da vela e sem números na legenda (só aparecem ao tocar)
    ok(!r.ohlc && !/\d,\d\d/.test(r.leg) && !(await p.$(`${G} .gt-bt b`)), `${nome}: o topo devia estar limpo: [${r.ohlc}] [${r.leg}]`);
    await foto('1-velas');

    // 3) toque numa vela mostra o dia
    { const b = await (await p.$(`${G} [data-gt="plot"]`)).boundingBox(); if (w < 900) await p.touchscreen.tap(b.x + b.width * 0.6, b.y + b.height * 0.5); else await p.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.5); await p.waitForTimeout(250);
      r = await ver('toque'); ok(/ de \w{3}\. de \d{4}|semana até \d+ de \w{3}/.test(r.ohlc), `${nome}: toque não mostrou o dia: ${r.ohlc}`); ok(/Abert\./.test(r.ohlc) && /Máx\./.test(r.ohlc) && /Fech\./.test(r.ohlc) && /MM9\s*\d/.test(r.leg), `${nome}: leitura da vela ao tocar: ${r.ohlc} | ${r.leg}`);
      { const j = await p.evaluate((G) => { const o = document.querySelector(G + ' .gt-ohlc').getBoundingClientRect(), q = document.querySelector(G + ' .anl-plot').getBoundingClientRect(); return o.left >= q.left - 1 && o.right <= q.right + 1 && o.top >= q.top - 1; }, G); ok(j, `${nome}: a leitura da vela saiu do gráfico`); }
      await foto('1b-toque'); ok(await p.$(`${G} .gt-mira`), `${nome}: sem a linha do dia tocado`);
      if (w >= 900) await p.mouse.move(5, 5); else await p.touchscreen.tap(b.x + b.width * 0.6, b.y + b.height * 0.5); await p.waitForTimeout(200); }

    // 4) indicadores: liga tudo
    await tocar('#gt-ind'); await p.waitForTimeout(350);
    ok(await p.$('#gt-sheet'), `${nome}: janela de indicadores não abriu`);
    await foto('2-janela');
    // a janela abre enxuta: só os mais usados; o resto fica na gaveta "Mais indicadores e opções"
    { const j = await p.evaluate(() => ({ usados: [...document.querySelectorAll('#gt-usados [data-gt-op]')].map((e) => e.dataset.gtOp).join(), av: !!document.querySelector('#gt-avancado'), campos: document.querySelectorAll('#gt-sheet [data-gt-num]').length }));
      ok(/^mm0,mm1,mm3,sr,vol,ifr,macd,boll/.test(j.usados) && !j.av && j.campos === 0, `${nome}: a janela devia abrir só com os mais usados: ${JSON.stringify(j)}`); }
    ok(!(await p.$('#gt-mais')) && !(await p.$('#gt-sheet [data-gt-op="fibo"], #gt-sheet [data-gt-op="est"], #gt-sheet [data-gt-seg="cada"]')), `${nome}: a gaveta de extras devia ter saído`);
    for (const k of ['mm3', 'boll', 'macd']) { await p.click(`#gt-sheet [data-gt-op="${k}"] .gt-sw`); await p.waitForTimeout(60); }
    // período da 1ª média: 9 -> 50 (o campo não pode perder o foco ao digitar)
    await p.click('#gt-sheet [data-gt-op="mm0"] .gt-op-n'); await p.waitForTimeout(100);
    await p.click('[data-gt-num="mm0"]'); await p.keyboard.press('Control+A'); await p.keyboard.type('50', { delay: 40 }); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.gtNum === 'mm0' && document.activeElement.value === '50'), `${nome}: o campo da média perdeu o foco ou o valor`);
    await p.click('#gt-sheet [data-gt-seg="mm0"] [data-v="true"]'); await p.waitForTimeout(100);
    // tocar no nome explica
    await p.click('#gt-sheet [data-gt-op="ifr"] .gt-op-n'); await p.waitForTimeout(100);
    ok(/força relativa/i.test(await p.innerText('#gt-sheet [data-gt-op="ifr"]')), `${nome}: tocar no nome não explicou o IFR`);
    ok(!(await p.evaluate(() => /compre|venda agora|recomend/i.test(document.querySelector('#gt-sheet').innerText))), `${nome}: a janela não pode recomendar nada`);
    { const j = await p.evaluate(() => { const e = document.querySelector('#gt-sheet').getBoundingClientRect(); return { fora: e.right > innerWidth + 1 || e.left < -1 || e.bottom > innerHeight + 1 || e.top < -1, rol: document.documentElement.scrollWidth > innerWidth + 1 }; }); ok(!j.fora && !j.rol, `${nome}: janela de indicadores fora da tela`); }
    await foto('3-janela-ligados');
    await p.click('#gt-pronto'); await p.waitForTimeout(400);
    ok(!(await p.$('#gt-sheet')), `${nome}: janela não fechou`); ok(await p.$('#analise-ativo'), `${nome}: fechar a janela fechou a Análise`);
    r = await ver('tudo ligado'); confere(r, 'tudo ligado');
    ok(r.paineis.join() === 'vol,ifr,macd', `${nome}: painéis de baixo: ${r.paineis}`);
    ok(/MME50/.test(r.leg) && /Bollinger/.test(r.leg) && /MM200/.test(r.leg) && !/HiLo|52 sem|Fibonacci|Canal/.test(r.leg), `${nome}: legenda incompleta: ${r.leg}`);
    ok(r.sr >= 1 && r.niveis === r.sr, `${nome}: suporte e resistência (${r.sr} linhas, ${r.niveis} quadros)`);
    ok(JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-grafico'))).ifr.on === true, `${nome}: escolhas não ficaram guardadas`);
    await foto('4-tudo');

    // 5) períodos: 5 anos em velas junta os dias (semana ou mês) para caber
    for (const f of ['1M', '3M', '6M', '2A', '5A', '12M']) { await p.click(`${G} .pat-f button:text-is("${f}")`); await p.waitForTimeout(250); r = await ver(f); confere(r, f); if (f === '5A' && w < 900) ok(r.cada !== 'D', `${nome} 5A: devia juntar os dias (${r.cada})`); if (f === '1M') ok(r.cada === 'D' && r.velas >= 15 && r.velas <= 25, `${nome} 1M: ${r.velas} velas ${r.cada}`); }

    // 5b) zoom com dois dedos: abrir os dedos mostra menos dias, fechar mostra mais, e o botão do período acompanha
    {
      const pinca = (de, para) => p.evaluate(async ([G, de, para]) => {
        const el = document.querySelector(G + ' .anl-plot'), b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const ev = (tipo, d) => { const ts = d === null ? [] : [-1, 1].map((s, i) => new Touch({ identifier: i, target: el, clientX: cx + s * d / 2, clientY: cy })); el.dispatchEvent(new TouchEvent(tipo, { touches: ts, targetTouches: ts, changedTouches: ts, bubbles: true, cancelable: true })); };
        ev('touchstart', de); for (let i = 1; i <= 6; i++) { ev('touchmove', de + (para - de) * i / 6); await new Promise((r) => setTimeout(r, 30)); } ev('touchend', null);
      }, [G, de, para]);
      const estado = () => p.evaluate((G) => { const g = document.querySelector(G); return { on: (g.querySelector('.pat-f button.on') || {}).innerText, velas: g.querySelectorAll('.gt-up, .gt-dn').length, cada: g.dataset.gtCada, txt: (g.querySelector('.pat-d span') || {}).innerText }; }, G);
      const e0 = await estado();
      await pinca(80, 240); await p.waitForTimeout(300); const e1 = await estado(); r = await ver('zoom+'); confere(r, 'zoom+');
      ok(e0.on === '12M' && e1.on && e1.on !== '12M' && ['1M', '3M', '6M'].includes(e1.on), `${nome}: abrir os dedos devia encurtar o período (${e0.on} -> ${e1.on})`);
      ok(/^desde /.test(e1.txt || ''), `${nome}: com zoom o texto devia dizer "desde ..." (${e1.txt})`);
      await pinca(240, 20); await p.waitForTimeout(300); const e2 = await estado(); r = await ver('zoom-'); confere(r, 'zoom-');
      ok(['2A', '5A'].includes(e2.on), `${nome}: fechar os dedos devia alongar o período (${e1.on} -> ${e2.on})`);
      await p.click(`${G} .pat-f button:text-is("12M")`); await p.waitForTimeout(250); const e3 = await estado();
      ok(e3.on === '12M' && !/^desde /.test(e3.txt || ''), `${nome}: o botão 12M devia tirar o zoom (${e3.on} ${e3.txt})`);
      // suporte e resistência: cada linha diz o que é
      const sr = await p.evaluate((G) => { const g = document.querySelector(G); return { l: g.querySelectorAll('.gt-sr').length, t: [...g.querySelectorAll('.gt-sr-t')].map((e) => e.textContent), e: g.querySelectorAll('.gt-etq.sr.res, .gt-etq.sr.sup').length }; }, G);
      if (sr.l) ok(sr.t.length >= 1 && sr.t.length <= sr.l && sr.t.every((x) => x === 'Resistência' || x === 'Suporte'), `${nome}: linha de suporte/resistência sem nome (${sr.l} linhas, ${sr.t})`);
    }

    // 6) deixa só o essencial para as fotos e para desenhar
    await tocar('#gt-ind'); await p.waitForTimeout(300); await p.click('#gt-padrao'); await p.waitForTimeout(150);
    await p.click('#gt-pronto'); await p.waitForTimeout(400);
    await p.click(`${G} .pat-f button:text-is("6M")`); await p.waitForTimeout(250);
    r = await ver('essencial'); confere(r, 'essencial'); ok(r.paineis.join() === 'vol,ifr' && /MM9/.test(r.leg) && /MM21/.test(r.leg) && !/MM200|MME|Bollinger|Fibonacci/.test(r.leg) && r.sr >= 1, `${nome}: essencial: ${r.paineis} ${r.leg}`);
    await foto('5-essencial');

    // 7) desenhar: linha de preço e linha de tendência (ficam guardadas no aparelho)
    const toque = async (fx, fy) => { const b = await (await p.$(`${G} [data-gt="plot"]`)).boundingBox(); if (w < 900) await p.touchscreen.tap(b.x + b.width * fx, b.y + b.height * fy); else await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy); await p.waitForTimeout(200); };
    await tocar('#gt-des'); await p.waitForTimeout(150); await p.click('[data-gt-des="h"]'); await p.waitForTimeout(150);
    ok(/preço da linha/.test(await p.innerText(`${G} .gt-modo`)), `${nome}: sem a instrução de desenhar`);
    await toque(0.5, 0.3);
    await tocar('#gt-des'); await p.waitForTimeout(150); await p.click('[data-gt-des="t"]'); await p.waitForTimeout(150);
    await toque(0.25, 0.7); ok(/segundo ponto/.test(await p.innerText(`${G} .gt-modo`)), `${nome}: não pediu o segundo ponto`); await toque(0.7, 0.4);
    r = await ver('linhas'); confere(r, 'linhas'); ok(r.suas === 2 && !(await p.$(`${G} .gt-modo`)), `${nome}: esperava 2 linhas da pessoa (${r.suas})`);
    { const l = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-grafico-linhas')) || '{}').RDOR3; ok(l && l.h.length === 1 && l.t.length === 1 && l.t[0].d1 < l.t[0].d2, `${nome}: linhas não guardadas: ${JSON.stringify(l)}`); }
    await foto('6-linhas');

    // 8) tela cheia: abre, e Esc (ou voltar) fecha só ela
    await tocar('#gt-cheia'); await p.waitForTimeout(350);
    r = await ver('tela cheia'); confere(r, 'tela cheia'); ok(r.cheia, `${nome}: tela cheia não abriu`);
    { const b = await p.evaluate((G) => { const e = document.querySelector(G).getBoundingClientRect(); return [e.left, e.top, e.width, e.height, innerWidth, innerHeight]; }, G); ok(b[0] <= 0 && b[1] <= 0 && b[2] >= b[4] && b[3] >= b[5], `${nome}: tela cheia não cobre a tela: ${b}`); }
    { const c = await p.evaluate((G) => { const e = document.querySelector(G), f = e.querySelector('.pat-f').getBoundingClientRect(); return [e.scrollHeight, innerHeight, Math.round(f.bottom)]; }, G); ok(c[0] <= c[1] + 2 && c[2] <= c[1] + 1, `${nome}: tela cheia não coube sem rolar: ${c}`); }
    await foto('7-tela-cheia');
    if (w >= 900) await p.keyboard.press('Escape'); else await p.goBack(); await p.waitForTimeout(450);
    r = await ver('saiu da tela cheia'); ok(!r.nada && !r.cheia, `${nome}: não saiu da tela cheia`); ok(await p.$('#analise-ativo'), `${nome}: sair da tela cheia fechou a Análise`);

    // 9) apagar as linhas e voltar para a linha simples
    await tocar('#gt-ind'); await p.waitForTimeout(300);
    ok(await p.$$eval('#gt-linhas [data-gt-apaga]', (a) => a.length) === 2, `${nome}: a janela não lista as 2 linhas`);
    await p.click('#gt-apaga-todas'); await p.waitForTimeout(150); await p.click('#gt-pronto'); await p.waitForTimeout(400);
    await tocar(`${G} [data-gt-tipo="linha"]`); await p.waitForTimeout(250); await tocar('#gt-ind'); await p.waitForTimeout(300); await p.click('#gt-padrao'); await p.click('#gt-pronto'); await p.waitForTimeout(400);
    r = await ver('volta'); confere(r, 'volta'); ok(r.tipo === 'linha' && r.suas === 0 && !r.paineis.length, `${nome}: não voltou ao simples`);
    ok(!(await p.evaluate(() => (JSON.parse(localStorage.getItem('mediplan-grafico-linhas') || '{}')).RDOR3)), `${nome}: linhas apagadas continuam guardadas`);
    // gráfico simples (Configurações › Aparência): só a linha, sem ferramentas; o que estava ligado não aparece
    await p.evaluate(() => { localStorage.setItem('mediplan-grafico-modo', 'simples'); localStorage.setItem('mediplan-grafico', JSON.stringify({ tipo: 'velas', visto: true, sr: { on: true }, ifr: { on: true }, mm: [{ on: true }] })); });
    await p.click('#analise-ativo .anl-voltar'); await p.waitForTimeout(500);
    await p.fill('[data-busca-papel] input', 'rdor'); await p.waitForTimeout(900); await p.click('[data-busca="RDOR3"]'); await p.waitForTimeout(1600);
    r = await ver('simples'); confere(r, 'simples');
    ok(r.tipo === 'linha' && r.velas === 0 && !r.paineis.length && r.sr === 0 && !(await p.$(`${G} .gt-barra`)) && (await p.$(`${G} .pat-f`)), `${nome}: gráfico simples devia ser só a linha: ${r.tipo} ${r.paineis} ${r.sr}`);
    await foto('8-simples');
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: gráfico técnico da Análise');
})();
