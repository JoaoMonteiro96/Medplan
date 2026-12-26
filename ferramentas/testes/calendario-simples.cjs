// 26/12/2026 (pedido do João): no modo Simples o calendário mostra só os plantões, sem pagamentos, contas nem a legenda do dinheiro.
// node ferramentas/testes/calendario-simples.cjs [fotos]
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'calendario-simples'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
(async () => {
  const s = await servidor(), nav = await chromium.launch();
  await Promise.all([[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']].flatMap((t) => ['simples', 'completo'].map((m) => [...t, m])).map(async ([w, alt, tema, modo]) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: w, altura: alt, tema, escala: FOTOS ? 2 : 1, mexer: (d) => { d.contab = { ...(d.contab || {}), modoApp: modo, calMostra: 'tudo' }; } });
    await irPara(p, 'calendario'); await p.waitForTimeout(500); const q = `${w} ${modo}: `, S = modo === 'simples';
    const r = await p.evaluate(() => ({ dinheiro: document.querySelectorAll('.calendar-grid .cl-in, .calendar-grid .cl-out, .calendar-grid .cal-val, .calendar-grid .fx-in, .calendar-grid .fx-out, .calendar-grid [class*="fx-"]').length, plt: document.querySelectorAll('.calendar-grid .cal-tag, .calendar-grid .cl-plt').length, leg: (document.querySelector('.cal-leg') || {}).innerText || '' }));
    ok(r.plt > 0, q + 'plantões no calendário (' + r.plt + ')'); ok(S ? r.dinheiro === 0 : r.dinheiro > 0, q + 'dinheiro nos dias: ' + r.dinheiro); ok(/entrou mais|saiu mais|previsto/.test(r.leg) === !S, q + 'legenda "' + r.leg.replace(/\s+/g, ' ') + '"'); ok(await sobra(p) === 0, q + 'nada sai da tela');
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `${w}-${modo}.png`), fullPage: w > 1100 });
    if (w === 412) { await p.click('button[aria-label="Configurações"]'); await p.waitForTimeout(500); await p.evaluate(() => [...document.querySelectorAll('.cfg-row')].find((x) => /^Calendário/.test(x.innerText.trim())).click()); await p.waitForTimeout(400); ok(!!(await p.locator('#cfg-cal-mostra').count()) === !S, q + 'escolha do que aparece ' + (S ? 'some' : 'continua') + ' nas Configurações'); }
    ok(!erros.length, q + 'sem erros ' + erros.slice(0, 2)); await ctx.close();
  }));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
