// 26/12/2026 (pedido do João): o aviso que aparece embaixo some na hora quando a pessoa joga para o lado; o que foi feito não se desfaz.
// node ferramentas/testes/aviso-jogar.cjs [fotos]
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, sobra, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'aviso-jogar'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
(async () => {
  const s = await servidor(), nav = await chromium.launch();
  await Promise.all([[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']].map(async ([w, alt, tema]) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: w, altura: alt, tema, escala: FOTOS ? 2 : 1 }), cdp = await ctx.newCDPSession(p), pc = w > 1100;
    const avisa = async (msg, outro) => { await p.evaluate(([m, o]) => { window.__desf = window.__desf || 0; window.dispatchEvent(new CustomEvent('sallos-aviso', { detail: { msg: m, desfazer: () => { window.__desf++; }, ...(o ? { outro: () => {} } : {}) } })); }, [msg, outro]); await p.waitForTimeout(500); };
    const tem = () => p.locator('.aviso').count();
    // anda = quanto o dedo vai para o lado; passos lentos ou de uma vez; começa em cima de "sel"
    const joga = async (anda, { sel = '.aviso', passos = 6, espera = 25, meio = null, desce = 0 } = {}) => { const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      const T = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
      if (pc) { await p.mouse.move(x, y); await p.mouse.down(); } else await T('touchStart', x, y);
      for (let i = 1; i <= passos; i++) { const px = x + anda * i / passos, py = y + desce * i / passos; if (pc) await p.mouse.move(px, py); else await T('touchMove', px, py); await p.waitForTimeout(espera); if (meio && i === Math.ceil(passos / 2)) await meio(); }
      if (pc) await p.mouse.up(); else await T('touchEnd'); };
    await avisa('Plantão salvo: R$ 2.000,00'); await joga(170, { meio: async () => { if (FOTOS) await p.screenshot({ path: path.join(DIR, w + '-jogando.png') }); } }); await p.waitForTimeout(300); ok(await tem() === 0, w + ': jogou para a direita, sumiu na hora');
    await avisa('Conta paga'); await joga(-170); await p.waitForTimeout(300); ok(await tem() === 0, w + ': para a esquerda também');
    await avisa('Conta paga'); await joga(-60, { passos: 2, espera: 10 }); await p.waitForTimeout(300); ok(await tem() === 0, w + ': um peteleco curto e rápido basta');
    await avisa('Conta paga'); await joga(30, { passos: 6, espera: 60 }); await p.waitForTimeout(350); ok(await tem() === 1 && await p.evaluate(() => { const b = document.querySelector('.aviso').getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - document.documentElement.clientWidth / 2) < 2; }), w + ': arrastou só um pouquinho, volta para o lugar');
    await p.locator('.aviso button').click(); await p.waitForTimeout(400); ok(await p.evaluate(() => window.__desf) === 1 && await tem() === 0, w + ': Desfazer continua funcionando depois');
    await avisa('Recebido: UPA Norte', true); await joga(170, { sel: '.aviso button:last-child' }); await p.waitForTimeout(300); ok(await tem() === 0 && await p.evaluate(() => window.__desf) === 1, w + ': jogar começando em cima do Desfazer não desfaz');
    await avisa('Aviso seguinte'); ok(await tem() === 1 && await p.evaluate(() => { const e = document.querySelector('.aviso'), b = e.getBoundingClientRect(); return getComputedStyle(e).opacity === '1' && b.left >= 0 && b.right <= innerWidth; }), w + ': o aviso seguinte aparece no lugar certo');
    await p.mouse.move(5, 5); await p.waitForTimeout(6800); ok(await tem() === 0, w + ': sem mexer, some sozinho como antes'); ok(await sobra(p) === 0 && !erros.length, w + ': nada sai da tela, sem erros ' + erros.slice(0, 2)); await ctx.close();
  }));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
