// Só iPhone (14/12/2026). Simula o iPhone no Chromium (nome do navegador, tela, toque e "aberto pelo ícone") em três
// aparelhos: SE (375), comum (390) e Pro Max (430), no Safari e no app da Tela de Início.
// Confere: marcas do iPhone na página (classe ios, sem zoom nos campos), nada saindo da tela, barra de baixo inteira,
// e o Sallos Voice: no app da Tela de Início o microfone NÃO usa a escuta do navegador (lá ela não devolve palavra)
// e sim o ditado do teclado, que envia sozinho 2,5 s depois da última palavra; no Safari, escuta que não ouve nada
// cai no ditado do teclado. "fotos" salva em ferramentas/saida.
// LIMITE: isto não é um iPhone de verdade. Permissão do microfone, teclado, elástico da tela e avisos só o aparelho mostra.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, sobra, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const APARELHOS = [['se', 375, 667], ['comum', 390, 844], ['promax', 430, 932]];
async function abrir(nav, url, larg, alt, instalado, mic) {
  const ctx = await nav.newContext({ viewport: { width: larg, height: alt }, userAgent: UA, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript(([d, inst, m]) => {
    Object.defineProperty(navigator, 'standalone', { get: () => inst, configurable: true });
    // a escuta do navegador no iPhone: liga, não devolve nenhuma palavra (o que o vídeo do João mostrou)
    window.__mic = 0;
    if (m) { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__mic++; } stop() { this.onend && this.onend(); } abort() {} }; } else { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; }
    if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear();
    localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-instalado', '1');
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
  }, [dadosDeTeste('completo'), instalado, mic]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}' });
  return { ctx, p, erros };
}
const abrirVoz = async (p) => { await p.click('button[aria-label="Novo lançamento"]'); await p.waitForSelector('#add-falar', { timeout: 8000 }); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 10000 }); await p.waitForTimeout(400); };
// o ditado do iPhone escreve no campo de palavra em palavra (não letra a letra)
const ditar = (p, pedacos) => p.evaluate(async (ps) => { const c = document.querySelector('#voz-txt'), set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; let t = ''; for (const x of ps) { t += x; set.call(c, t); c.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); } }, pedacos);
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const falha = (m) => { ok = false; console.log('FALHA:', m); };

  // ---- 1) página e telas, nos três tamanhos, Safari e Tela de Início ----
  for (const [nome, larg, alt] of APARELHOS) for (const inst of [false, true]) {
    const onde = `${nome} ${inst ? 'Tela de Início' : 'Safari'}`;
    const { ctx, p, erros } = await abrir(nav, s.url, larg, alt, inst, true);
    const m = await p.evaluate(() => ({ ios: document.documentElement.classList.contains('ios'), vp: document.querySelector('meta[name="viewport"]').content, puxa: getComputedStyle(document.documentElement).overscrollBehaviorY }));
    if (!m.ios) falha(`${onde}: a página não se reconheceu como iPhone`);
    if (!/maximum-scale=1/.test(m.vp)) falha(`${onde}: campo pequeno vai dar zoom (sem maximum-scale): ${m.vp}`);
    if (m.puxa !== 'none') falha(`${onde}: a tela estica ao puxar (overscroll ${m.puxa})`);
    for (const aba of ['dashboard', 'calendario', 'organizacao']) {
      await irPara(p, aba);
      const r = await p.evaluate(() => { const d = document.querySelector('.dock.v2'); const b = d && d.getBoundingClientRect(); return { fundo: b ? b.bottom : -1, topo: b ? b.top : -1, alto: innerHeight }; });
      if (await sobra(p) > 1) falha(`${onde} ${aba}: algo sai da tela para o lado`);
      if (r.fundo < 0 || r.fundo > r.alto + 1 || r.alto - r.fundo > 40 || r.topo < r.alto * 0.7) falha(`${onde} ${aba}: barra de baixo fora do lugar ${JSON.stringify(r)}`);
    }
    await abrirVoz(p);
    const v = await p.evaluate(() => { const sh = document.querySelector('#voz-sheet').getBoundingClientRect(), mic = document.querySelector('#voz-mic'), c = document.querySelector('#voz-txt'); return { mic: !!(mic && mic.offsetParent), letra: parseFloat(getComputedStyle(c).fontSize), fora: sh.right - innerWidth, baixo: sh.bottom - innerHeight }; });
    if (!v.mic) falha(`${onde}: sem o botão do microfone no Voice`);
    if (v.letra < 16) falha(`${onde}: campo do Voice com letra de ${v.letra}px (abaixo de 16 o iPhone dá zoom)`);
    if (v.fora > 1 || v.baixo > 1) falha(`${onde}: janela do Voice sai da tela ${JSON.stringify(v)}`);
    if (FOTOS && nome !== 'promax') await p.screenshot({ path: path.join(OUT, `iphone-${nome}-${inst ? 'inicio' : 'safari'}-voz.png`) });
    if (erros.length) falha(`${onde}: erros na página: ${erros.join(' | ')}`);
    await ctx.close();
  }

  // ---- 2) Voice no app da Tela de Início: microfone = ditado do teclado ----
  {
    const { ctx, p, erros } = await abrir(nav, s.url, 390, 844, true, true);
    await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(300);
    const a = await p.evaluate(() => ({ mic: window.__mic, foco: document.activeElement && document.activeElement.id, dica: (document.querySelector('#voz-ditar') || {}).textContent || '', ouvindo: /Ouvindo/.test(document.querySelector('#voz-sheet').textContent) }));
    if (a.mic !== 0) falha('Tela de Início: o microfone ligou a escuta do navegador (lá ela não devolve nada)');
    if (a.foco !== 'voz-txt') falha('Tela de Início: tocar no microfone não pôs o cursor no campo (o teclado não abre)');
    if (!/microfone do teclado/.test(a.dica) || a.ouvindo) falha('Tela de Início: faltou a dica do microfone do teclado: ' + JSON.stringify(a));
    if (FOTOS) await p.screenshot({ path: path.join(OUT, 'iphone-voz-ditar.png') });
    await ditar(p, ['Gastei ', '50 reais ', 'no mercado ', 'e 100 ', 'numa bicicleta']);
    if (await p.$('#voz-ok')) falha('Tela de Início: entendeu antes de a pessoa parar de falar');
    await p.waitForSelector('#voz-ok', { timeout: 6000 }).catch(() => falha('Tela de Início: ditou, parou e o app não entendeu sozinho'));
    const t = await p.evaluate(() => document.querySelector('#voz-sheet').textContent);
    if (!/Mercado/i.test(t) || !/Bicicleta/i.test(t)) falha('Tela de Início: não leu os dois gastos ditados');
    if (FOTOS) await p.screenshot({ path: path.join(OUT, 'iphone-voz-ditou.png') });
    // digitando com o dedo (letra a letra) depois de tocar no microfone: não envia sozinho
    await p.click('#voz-outra'); await p.waitForTimeout(300); await p.click('#voz-mic'); await p.waitForTimeout(200);
    await p.keyboard.type('Gastei 30 no almoco', { delay: 40 }); await p.waitForTimeout(3300);
    if (await p.$('#voz-ok')) falha('Tela de Início: digitando com o dedo, o app enviou sozinho');
    if (erros.length) falha('Tela de Início: erros na página: ' + erros.join(' | '));
    await ctx.close();
  }

  // ---- 3) Voice no Safari: a escuta não ouve nada e cai no ditado do teclado ----
  {
    const { ctx, p } = await abrir(nav, s.url, 390, 844, false, true);
    await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(400);
    if (await p.evaluate(() => window.__mic) !== 1) falha('Safari: o microfone não começou a escuta');
    await p.waitForFunction(() => /teclado/.test(document.querySelector('#voz-sheet').textContent), null, { timeout: 12000 }).catch(() => falha('Safari: escuta sem palavra não mandou para o microfone do teclado'));
    await p.click('#voz-mic'); await p.waitForTimeout(300);
    const b = await p.evaluate(() => ({ mic: window.__mic, dica: !!document.querySelector('#voz-ditar') }));
    if (b.mic !== 1 || !b.dica) falha('Safari: no segundo toque deveria usar o ditado do teclado: ' + JSON.stringify(b));
    await ctx.close();
  }

  // ---- 4) iPhone sem a escuta do navegador (iOS antigo): o botão existe e usa o teclado ----
  {
    const { ctx, p } = await abrir(nav, s.url, 375, 667, false, false);
    await abrirVoz(p);
    if (!(await p.$('#voz-mic'))) falha('iPhone sem escuta: sumiu o botão do microfone');
    else { await p.click('#voz-mic'); await p.waitForTimeout(300); if (!(await p.$('#voz-ditar'))) falha('iPhone sem escuta: faltou a dica do teclado'); }
    await ctx.close();
  }
  await nav.close(); s.fechar();
  console.log(ok ? 'Tudo certo' : 'COM FALHAS'); process.exit(ok ? 0 : 1);
})();
