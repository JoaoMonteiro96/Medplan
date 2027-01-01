// Janela "Escolher o mês" (30/12/2026, pedido do João): o ano inteiro cabe numa tela só, sem rolar, em qualquer celular; com os valores ocultos, nada aparece.
// Uso: node ferramentas/testes/meses-uma-tela.cjs [fotos]   (fotos em ferramentas/saida/meses)
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { RAIZ, servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas/saida/meses');
const T = [[344, 748, 'Fold fechado, navegador'], [344, 860, 'Fold fechado, instalado'], [360, 640, 'Android pequeno'], [360, 780, 'Galaxy S'], [412, 800, 'Galaxy S Ultra'], [375, 553, 'iPhone SE, Safari'], [375, 667, 'iPhone SE, instalado'], [390, 664, 'iPhone comum, Safari'], [393, 852, 'iPhone comum, instalado'], [430, 740, 'iPhone Pro Max, Safari'], [690, 760, 'Fold aberto'], [768, 954, 'iPad'], [1440, 900, 'computador']];
let ruins = 0; const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) ruins++; };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch(), fila = T.slice();
  const um = async ([W, H, nome]) => {
    const L = `${W}×${H} ${nome}`, cel = W < 1000, ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await ctx.addInitScript(([d, t]) => { if (localStorage.getItem('mediplan-data-v2')) return; for (const [k, v] of [['cloud-skip', '1'], ['uso-off', '1'], ['guia', 'antigo'], ['ja-entrou', '1'], ['tema', t], ['resumo-visto', new Date().toISOString().slice(0, 7)]]) localStorage.setItem('mediplan-' + k, v); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dadosDeTeste('completo'), nome.includes('instalado') && W === 344 ? 'escuro' : 'claro']);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); await p.goto(s.url); await p.waitForTimeout(4200); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}' });
    await p.evaluate(() => [...document.querySelectorAll('.mp-open')].find((x) => x.offsetParent).click()); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const e = document.querySelector('.mp-sheet'), cs = [...e.querySelectorAll('.mp-cell')]; return { sobra: e.scrollHeight - e.clientHeight, n: cs.length, menor: Math.min(...cs.map((c) => c.getBoundingClientRect().height)), dentro: cs[11].getBoundingClientRect().bottom <= innerHeight, cort: [...e.querySelectorAll('b,span,small')].filter((x) => x.offsetParent && x.children.length === 0 && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent), vaza: cs.filter((c) => c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1).length }; });
    ok(r.n === 12 && r.sobra <= 1 && r.dentro, `${L}: os 12 meses sem rolar (passa ${r.sobra} px)`); ok(!r.cort.length && !r.vaza && r.menor >= 40, `${L}: nada cortado, quadro de ${Math.round(r.menor)} px ${r.cort.join(' | ')} ${r.vaza || ''}`);
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `${W}x${H}.png`) });
    await p.evaluate(() => document.querySelectorAll('.mp-cell')[0].click()); await p.waitForTimeout(500); ok(!(await p.locator('.mp-sheet').count()) && !erros.length, `${L}: tocar no mês abre ele ${erros.join(' ')}`);
    if (W === 412) { await p.evaluate(() => localStorage.setItem('mediplan-discreto', '1')); await p.reload(); await p.waitForTimeout(4000); await p.evaluate(() => [...document.querySelectorAll('.mp-open')].find((x) => x.offsetParent).click()); await p.waitForTimeout(500); const t = await p.evaluate(() => document.querySelector('.mp-grid').innerText); ok(!/\d+(,\d)? mil/.test(t) && /••/.test(t), `${L}: com "Ocultar valores", sem números`); }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await um(fila.shift()); }));
  await nav.close(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})();
