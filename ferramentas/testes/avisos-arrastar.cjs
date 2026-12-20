// Arrastar um aviso da Hoje para o lado tira ele (06/12/2026, AvisoArrasta): some da lista e do contador, aparece "Desfazer",
// continua fora depois de reabrir o app (mediplan-avisos-fora). Arrasto curto não tira; rolar a tela para cima/baixo não tira.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  for (const w of [412, 1440]) {
    const A = await abrirApp(nav, s.url, { largura: w, cenario: 'completo' }); const p = A.p;
    const abrir = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('.avisos-h')].find((x) => x.offsetParent && !x.closest('.ins-caixa')); if (b && b.getAttribute('aria-expanded') !== 'true') { b.scrollIntoView({ block: 'center' }); b.click(); } }); await p.waitForTimeout(400); };
    const conta = () => p.evaluate(() => [...document.querySelectorAll('.av-arr[data-aviso]')].filter((x) => x.offsetParent).length);
    await abrir(); const n0 = await conta();
    ok(n0 > 0, w + ': há avisos (' + n0 + ')');
    if (!n0) { await A.ctx.close(); continue; }
    const caixa = async () => { const el = (await p.$$('.av-arr[data-aviso]')).find(Boolean); await el.scrollIntoViewIfNeeded(); return [el, await el.boundingBox(), await el.getAttribute('data-aviso')]; };
    let [, b] = await caixa(); const y = b.y + b.height / 2;
    // arrasto curto: volta
    await p.mouse.move(b.x + 40, y); await p.mouse.down(); await p.mouse.move(b.x + 80, y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
    ok(await conta() === n0, w + ': arrasto curto não tira');
    // arrasto vertical: não tira
    await p.mouse.move(b.x + 40, y); await p.mouse.down(); await p.mouse.move(b.x + 50, y + 150, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
    ok(await conta() === n0, w + ': arrastar para baixo não tira');
    let id; [, b, id] = await caixa();
    await p.mouse.move(b.x + 30, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + 30 + Math.min(260, b.width * 0.6), b.y + b.height / 2 + 4, { steps: 10 });
    if (w === 412) await p.screenshot({ path: path.join(OUT, 'avisos-arrastando.png') });
    await p.mouse.up(); await p.waitForTimeout(600);
    ok(await conta() === n0 - 1 && !(await p.$(`.av-arr[data-aviso="${id}"]`)), w + ': arrastar para o lado tira o aviso');
    const txt = await p.evaluate(() => document.body.innerText);
    ok(/Aviso tirado/.test(txt) && /Desfazer/.test(txt), w + ': aparece "Aviso tirado" com Desfazer');
    if (w === 412) { await p.waitForTimeout(100); await p.screenshot({ path: path.join(OUT, 'avisos-tirado.png') }); }
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(500);
    ok(await conta() === n0, w + ': Desfazer devolve o aviso');
    // tira para a esquerda e reabre o app
    [, b, id] = await caixa();
    await p.mouse.move(b.x + b.width - 30, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width - 30 - Math.min(260, b.width * 0.6), b.y + b.height / 2, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(600);
    ok(await conta() === n0 - 1, w + ': para a esquerda também tira');
    await p.reload(); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' }); await abrir();
    ok(await conta() === n0 - 1 && !(await p.$(`.av-arr[data-aviso="${id}"]`)), w + ': continua fora depois de reabrir o app');
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ': nada sai da tela');
    ok(!A.erros.length, w + ': sem erros ' + A.erros.join(' | '));
    await A.ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
