// Leitor de foto que não abria no iPhone (vídeo de 29/12/2026): pedido que falha, cópia guardada estragada e aviso certo. Aceita "fotos".
const B = require('./importar-casos/base.cjs'), { chromium } = require('playwright'), { servidor } = require('../comum.cjs'), path = require('path'), fs = require('fs');
let erros = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) erros++; };
const HTML = '<h2>Carteira</h2><p>ITSA4 &nbsp; R$ 14.521,00</p><p>1.300 ações</p>';
(async () => {
  const s = await servidor(), nav = await chromium.launch(), im = { n: 'IMG_0560.png', m: 'image/png', b: await B.tela(nav, HTML) };
  // quantos pedidos de cada peça falham antes de dar certo
  const caso = async (nome, re, vezes, espera) => {
    const p = await B.abre(nav, s.url, 'nota'); let n = 0;
    await p.addInitScript(() => { window.__leitorLimite = 6000; }); await p.context().route(re, (r) => (n++ < vezes ? r.abort() : r.continue()));
    await p.evaluate(() => { window.__leitorLimite = 6000; delete window.Tesseract; [...document.querySelectorAll('.choice')].find((x) => /Minha carteira/.test(x.textContent)).click(); }); await p.waitForTimeout(300);
    await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^Print do app/.test(x.textContent.trim())).click()); await p.waitForTimeout(300);
    const r = await B.poe(p, im); espera(r, n);
    if (process.argv.includes('fotos') && vezes > 50) { const d = path.join(__dirname, '../saida/leitor-foto'); fs.mkdirSync(d, { recursive: true }); await p.locator('.note-bad').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(d, nome + '.png') }); }
    await p.context().close();
  };
  const leu = (t) => (r, n) => ok(n > 0 && /ITSA4/.test(r.linhas.join()), `${t} (${n} pedidos): ${JSON.stringify(r).slice(0, 160)}`);
  // com o service worker ligado: a cópia guardada do leitor está vazia
  const guardada = async () => {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'allow' }), p = await ctx.newPage(); await p.goto(s.url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { const c = await caches.open('sallos-libs-1'), u = new URL('libs/tesseract-5.1.1/tesseract.min.js', document.baseURI).href; await c.put(u, new Response('', { headers: { 'Content-Type': 'application/javascript' } })); const t = (await (await fetch(u)).text()).length; await new Promise((x) => setTimeout(x, 400)); return [!!navigator.serviceWorker.controller, t, (await (await c.match(u)).text()).length]; });
    ok(r[0] && r[1] > 60000 && r[2] > 60000, 'cópia guardada vazia é trocada pela boa: ' + r); await ctx.close();
  };
  await Promise.all([
    caso('script', /tesseract\.min\.js/, 3, leu('leitor falha 3 vezes e abre')),
    caso('peca', /tesseract-core/, 2, leu('peça do leitor falha 2 vezes e abre')),
    caso('lingua', /traineddata/, 2, leu('português falha 2 vezes e abre')),
    caso('sem-leitor', /tesseract\.min\.js/, 99, (r) => ok(/O leitor de foto não abriu neste aparelho/.test(r.avisos) && !/internet/.test(r.avisos), 'aviso certo quando não abre: ' + r.avisos)),
    guardada(),
  ]);
  await nav.close(); s.fechar(); console.log(erros ? erros + ' erro(s)' : 'Tudo certo'); process.exit(erros ? 1 : 0);
})();
