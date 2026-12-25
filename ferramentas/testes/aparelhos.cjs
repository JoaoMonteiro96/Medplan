// Aparelhos de 2020 para cá (iPhone e Android): o Sallos tem que sair igual em todos, com qualquer letra e zoom do aparelho.
// Para cada aparelho da lista, abre Hoje, Plantões, Contas, Investimentos e o cadastro de plantão e confere:
//  1) nada sai da tela e nenhum erro;  2) nenhum botão ou aba com texto cortado;
//  3) as letras de referência têm o MESMO tamanho em todos os aparelhos (padrão único);
//  4) as travas contra a letra grande e o zoom estão na página (text-size-adjust, altura máxima, zoom travado);
//  5) "pior caso": se o aparelho mesmo assim aumentar a letra (115% e 130%) ou a tela ficar em "zoom de tela" grande
//     (largura menor), nada pode sair da tela.
// É simulação: não imita a letra do Android nem o Safari de verdade. O que só o aparelho mostra vai para o roteiro.
// Uso: node ferramentas/testes/aparelhos.cjs [fotos] [rapido]     (fotos em ferramentas/saida/aparelhos)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), RAPIDO = process.argv.includes('rapido');
const SAIDA = path.join(__dirname, '..', 'saida', 'aparelhos'); if (FOTOS) fs.mkdirSync(SAIDA, { recursive: true });
const UA_IOS = (v) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v}_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v}.0 Mobile/15E148 Safari/604.1`;
const UA_AND = (v, m) => `Mozilla/5.0 (Linux; Android ${v}; ${m}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`;
// largura × altura da área do navegador (em pontos de CSS), ano e sistema. "zoom" = larguras que o mesmo aparelho
// passa a ter quando a pessoa muda o "Zoom da tela" (Android) ou "Zoom de exibição" (iPhone) para maior.
const APARELHOS = [
  // iPhone
  { n: 'iPhone SE 2 e 3 (2020, 2022)', w: 375, h: 667, ua: UA_IOS(15), ios: true, zoom: [320] },
  { n: 'iPhone 12 mini e 13 mini', w: 375, h: 812, ua: UA_IOS(15), ios: true, zoom: [320] },
  { n: 'iPhone 12, 13 e 14', w: 390, h: 844, ua: UA_IOS(16), ios: true, zoom: [320] },
  { n: 'iPhone 14 Pro, 15 e 16', w: 393, h: 852, ua: UA_IOS(17), ios: true, zoom: [320] },
  { n: 'iPhone 16 Pro e 17', w: 402, h: 874, ua: UA_IOS(18), ios: true, zoom: [320] },
  { n: 'iPhone 12 a 14 Pro Max e Plus', w: 428, h: 926, ua: UA_IOS(16), ios: true, zoom: [375] },
  { n: 'iPhone 15 e 16 Plus, 15 Pro Max', w: 430, h: 932, ua: UA_IOS(17), ios: true, zoom: [375] },
  { n: 'iPhone 16 e 17 Pro Max', w: 440, h: 956, ua: UA_IOS(18), ios: true, zoom: [375] },
  // Samsung
  { n: 'Galaxy S20, S21, S22 e S23', w: 360, h: 800, ua: UA_AND(13, 'SM-G991B'), zoom: [320] },
  { n: 'Galaxy S24 e S25', w: 360, h: 780, ua: UA_AND(14, 'SM-S921B'), zoom: [320] },
  { n: 'Galaxy S Plus e Ultra', w: 384, h: 824, ua: UA_AND(14, 'SM-S928B'), zoom: [320, 360] },
  { n: 'Galaxy S Ultra (tela em alta)', w: 412, h: 883, ua: UA_AND(14, 'SM-S928B'), zoom: [360] },
  { n: 'Galaxy A (A14 a A55), M e Moto G', w: 412, h: 915, ua: UA_AND(13, 'SM-A546E'), zoom: [360] },
  { n: 'Galaxy A de entrada (A03, A04)', w: 360, h: 760, ua: UA_AND(12, 'SM-A035M'), zoom: [320] },
  { n: 'Galaxy Z Flip', w: 360, h: 880, ua: UA_AND(14, 'SM-F731B'), zoom: [320] },
  { n: 'Galaxy Z Fold fechado', w: 344, h: 882, ua: UA_AND(14, 'SM-F956B'), zoom: [] },
  { n: 'Galaxy Z Fold aberto', w: 690, h: 829, ua: UA_AND(14, 'SM-F956B'), zoom: [] },
  // Outros Android
  { n: 'Motorola Moto G e Edge', w: 360, h: 800, ua: UA_AND(13, 'moto g54 5G'), zoom: [320] },
  { n: 'Xiaomi Redmi Note e Poco', w: 393, h: 873, ua: UA_AND(13, '23021RAAEG'), zoom: [360] },
  { n: 'Google Pixel 5 a 9', w: 412, h: 915, ua: UA_AND(14, 'Pixel 8'), zoom: [360] },
  { n: 'Android pequeno e antigo', w: 320, h: 640, ua: UA_AND(11, 'SM-J260M'), zoom: [] },
];
// letras de referência: têm que ter o mesmo tamanho em todo aparelho (até 720 px de largura)
const REFS = { titulo: '.pg-tit h2', dock: '.dock .dk-btn span, .dock .dk-btn small', rotulo: '.hj-saldo small', botao: '.btn' };
const aumentar = (p, k) => p.evaluate((k) => { document.querySelectorAll('body *').forEach((e) => { if (e.dataset.fz) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f) e.dataset.fz = f; }); document.querySelectorAll('[data-fz]').forEach((e) => e.style.setProperty('font-size', (e.dataset.fz * k).toFixed(2) + 'px', 'important')); dispatchEvent(new Event('resize')); }, k);
const olhar = (p, refs) => p.evaluate((refs) => {
  const out = [], W = innerWidth, vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.offsetParent !== null; };
  const sobra = document.documentElement.scrollWidth - W; if (sobra > 1) out.push('passa ' + sobra + ' px da tela');
  document.querySelectorAll('.subtab, .seg-btn, .inv-tab, [role="tab"], .btn, .dk-btn, .cx-box b, .chip').forEach((e) => { if (!vis(e) || e.closest('.rola, .inv-tabs, .pl-chips, .pat-xl, .chip-row')) return; const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'auto' && s.overflowX !== 'scroll') out.push('texto cortado: "' + e.textContent.trim().slice(0, 28) + '"'); });
  // barra de baixo inteira e dentro da tela
  const dock = document.querySelector('.dock'); if (dock && vis(dock)) { const r = dock.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.left < -1 || r.right > W + 1) out.push('barra de baixo fora da tela'); }
  const tam = {}; Object.entries(refs).forEach(([k, sel]) => { const e = [...document.querySelectorAll(sel)].find(vis); if (e) tam[k] = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10; });
  return { out: [...new Set(out)].slice(0, 6), tam };
}, refs);
const irPara = async (p, a) => {
  const ok = await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) { b.click(); return true; } return false; }, a);
  if (!ok) { const m = await p.$('button[aria-label="Mais seções"]'); if (m) { await m.click(); await p.waitForTimeout(350); await p.evaluate((a) => { const b = document.querySelector(`.dk-item[data-tab="${a}"], .dk-sheet [data-tab="${a}"]`); if (b) b.click(); }, a); } }
  await p.waitForTimeout(700);
};
(async () => {
  const srv = await servidor(); const nav = await chromium.launch(); const falhas = [], avisos = []; const tamanhos = {};
  const abrir = async (a, w, h) => {
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, userAgent: a.ua, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([d]) => { if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', 'claro'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dadosDeTeste('completo')]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(srv.url); await p.waitForTimeout(2400); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros };
  };
  const TELAS = [['Hoje', null], ['Plantões', 'calendario'], ['Contas', 'despesas'], ['Investimentos', 'investimentos']];
  const passar = async (a, w, h, k, rot, grave) => {
    const { ctx, p, erros } = await abrir(a, w, h); const onde = (t) => `${a.n} [${rot}] ${t}`;
    const anota = (t, lista) => lista.forEach((x) => (grave ? falhas : avisos).push(onde(t) + ': ' + x));
    for (const [nome, aba] of TELAS) {
      if (aba) await irPara(p, aba);
      if (k !== 1) { await aumentar(p, k); await p.waitForTimeout(120); }
      const r = await olhar(p, REFS); anota(nome, r.out);
      if (k === 1 && w === a.w && w <= 720 && nome === 'Hoje') tamanhos[a.n] = r.tam;
      if (FOTOS && nome !== 'Investimentos') await p.screenshot({ path: path.join(SAIDA, `${a.n.replace(/[^\w]+/g, '-')}-${rot.replace(/[^\w]+/g, '-')}-${nome}.jpg`), quality: 70 });
    }
    // cadastro de plantão (janela com campos): tem que caber e o Salvar aparecer
    if (k === 1) {
      await irPara(p, 'hoje'); await p.evaluate(() => scrollTo(0, 0)); const mais = await p.$('.dock .dk-novo');
      if (mais) { await mais.click(); await p.waitForTimeout(450); const r = await olhar(p, REFS); anota('janela do +', r.out);
        const fora = await p.evaluate(() => { const s = document.querySelector('.sheet'); if (!s) return 'não abriu'; const r = s.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ? 'janela fora da tela' : ''; }); if (fora) anota('janela do +', [fora]); }
    }
    if (k === 1 && w === a.w) {
      // travas da página: letra do sistema e zoom
      const t = await p.evaluate(() => { const vp = (document.querySelector('meta[name=viewport]') || {}).content || ''; const cs = getComputedStyle(document.documentElement); const mh = getComputedStyle(document.querySelector('.app') || document.body).maxHeight;
        return { vp, tsa: cs.textSizeAdjust || cs.webkitTextSizeAdjust || '', toque: cs.touchAction, mh, letra: window.__sallosLetra || '', ios: document.documentElement.classList.contains('ios'), over: cs.overscrollBehaviorY }; });
      if (!/maximum-scale=1/.test(t.vp) || !/user-scalable=no/.test(t.vp)) falhas.push(onde('travas') + ': zoom da página não está travado (' + t.vp + ')');
      if (!/pan-x/.test(t.toque) || !/pan-y/.test(t.toque)) falhas.push(onde('travas') + ': zoom de pinça não está travado (' + t.toque + ')');
      if (t.tsa && t.tsa !== '100%' && !/^\d/.test(t.tsa)) falhas.push(onde('travas') + ': letra do sistema não está fixada (' + t.tsa + ')');
      if (!(parseFloat(t.mh) >= 9e6)) falhas.push(onde('travas') + ': falta a trava da letra grande do Android (altura máxima: ' + t.mh + ')');
      if (!!a.ios !== t.ios) falhas.push(onde('travas') + ': a página ' + (a.ios ? 'não reconheceu o iPhone' : 'tratou Android como iPhone'));
      if (a.ios && t.over !== 'none') falhas.push(onde('travas') + ': tela que estica no iPhone não está travada');
      // campos: no iPhone, letra menor que 16 px dá zoom ao tocar
      if (a.ios) { const peq = await p.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea')].filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.id || e.name || e.type).slice(0, 4)); if (peq.length) falhas.push(onde('campos') + ': campo com letra menor que 16 px (' + peq.join(', ') + ')'); }
    }
    erros.forEach((e) => falhas.push(onde('erro') + ': ' + e));
    await ctx.close();
  };
  const lista = RAPIDO ? APARELHOS.filter((a, i) => [0, 2, 7, 8, 12, 15].includes(i)) : APARELHOS;
  const fila = []; // quatro celulares por vez
  const passo = (...x) => fila.push(x);
  for (const a of lista) {
    passo(a, a.w, a.h, 1, 'padrão', a.w >= 344);                     // como deve aparecer
    if (a.w < 344) continue;
    passo(a, a.w, a.h, 1.15, 'letra 115%', true);                    // pior caso: a letra do aparelho escapou
    passo(a, a.w, a.h, 1.3, 'letra 130%', a.w >= 390);
    for (const z of a.zoom) passo(a, z, Math.round(a.h * z / a.w), 1, 'zoom de tela ' + z, z >= 344);
  }
  await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await passar(...fila.shift()); }));
  // 3) padrão único: mesma letra em todos os celulares
  const nomes = Object.keys(tamanhos); const base = tamanhos[nomes.find((n) => /S20/.test(n)) || nomes[0]] || {};
  nomes.forEach((n) => Object.keys(base).forEach((k) => { if (tamanhos[n][k] !== undefined && Math.abs(tamanhos[n][k] - base[k]) > 0.6) falhas.push(`${n}: letra de "${k}" com ${tamanhos[n][k]} px (o padrão é ${base[k]} px)`); }));
  await nav.close(); srv.fechar();
  const un = (l) => [...new Set(l)];
  if (avisos.length) console.log('AVISOS (fora do padrão garantido: tela menor que 344 px ou letra a 130% em celular estreito):\n- ' + un(avisos).join('\n- '));
  console.log('Letras de referência (px): ' + JSON.stringify(base));
  if (falhas.length) { console.log('FALHAS:\n- ' + un(falhas).join('\n- ')); process.exit(1); }
  console.log(`Tudo certo: ${lista.length} aparelhos (iPhone e Android de 2020 para cá), com letra e zoom, na simulação`);
})().catch((e) => { console.error(e); process.exit(1); });
