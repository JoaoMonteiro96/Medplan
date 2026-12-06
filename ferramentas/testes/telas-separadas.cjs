// Telas separadas (pasta telas/, arquivos em js/): o celular guarda todos os pedaços e as telas abrem sem internet.
// 1) abre com o service worker ligado, 2) confere que todos os pedaços listados no index.html estão guardados,
// 3) sem internet, abre Investimentos, Metas, Impostos e Importar (no computador, pela barra lateral).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { dadosDeTeste } = require('../comum.cjs');
const RAIZ = path.resolve(__dirname, '../..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(RAIZ, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); });
});
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`;
  const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', serviceWorkers: 'allow' });
  const dados = dadosDeTeste('completo');
  await ctx.addInitScript(([d]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(2000);
  await p.reload(); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'cópia guardada ligada');
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  const pedacos = ((/name="sallos-pedacos" content="([^"]*)"/.exec(html) || [])[1] || '').split(' ').filter(Boolean);
  ok(pedacos.length >= 2, `index.html lista ${pedacos.length} pedaços`);
  const faltam = await p.evaluate(async (ps) => { const f = []; for (const x of ps) if (!(await caches.match(new URL(x, location.href).href))) f.push(x); return f; }, pedacos);
  ok(faltam.length === 0, 'todos os pedaços guardados no aparelho' + (faltam.length ? ': faltam ' + faltam.join(', ') : ''));
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(3000);
  ok(await p.evaluate(() => !!document.querySelector('.app')), 'abre sem internet');
  for (const [aba, nome, sel] of [['investimentos', 'Investimentos', '.inv-tabs'], ['metas', 'Metas', '.card'], ['contabilidade', 'Impostos', '.card'], ['importar', 'Importar', '.card']]) {
    await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, aba);
    await p.waitForTimeout(1500);
    const r = await p.evaluate((s) => ({ erro: !!document.querySelector('.tela-erro'), carregando: !!document.querySelector('.tela-carregando'), tem: !!document.querySelector('main ' + s + ', .app ' + s) }), sel);
    ok(!r.erro && !r.carregando && r.tem, `${nome} abre sem internet`);
  }
  await ctx.setOffline(false);
  ok(erros.length === 0, 'sem erros na página' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
  await nav.close(); srv.close();
  console.log(falhas ? `FALHOU (${falhas})` : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
