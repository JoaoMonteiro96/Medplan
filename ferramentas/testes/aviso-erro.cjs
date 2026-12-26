// Aviso "Não deu para abrir o Sallos" (index.html): só aparece quando o app não está na tela.
// 26/12/2026: um erro no começo, ou a internet lenta (mais de 20 s), deixava o aviso preso por cima do app já aberto
// (num iPhone, cobriu a data de nascimento e o botão de "Complete seu cadastro").
// Uso: node ferramentas/testes/aviso-erro.cjs [fotos]   (fotos em ferramentas/saida/aviso-erro)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const fotos = process.argv.includes('fotos'), saida = path.join(__dirname, '..', 'saida', 'aviso-erro');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = []; const ok = (c, m) => { if (!c) falhas.push(m); };
  if (fotos) fs.mkdirSync(saida, { recursive: true });
  const abrir = async (antes) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: fotos ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, dadosDeTeste('completo'));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    if (antes) await antes(ctx);
    const p = await ctx.newPage(); await p.goto(s.url, { waitUntil: 'commit' }); return { ctx, p };
  };
  const ver = (p) => p.evaluate(() => ({ aviso: getComputedStyle(document.getElementById('error-banner')).display !== 'none', det: document.getElementById('error-detalhe').textContent, app: !!document.querySelector('#root > :not(#boot)') }));
  await Promise.all([
    (async () => { // 1) erro logo no começo e o app abre: o aviso não fica
      const { ctx, p } = await abrir((c) => c.addInitScript(() => { setTimeout(() => { throw new Error('erro de teste no começo'); }, 0); setTimeout(() => { throw new Error('erro de teste 2'); }, 400); }));
      await p.waitForTimeout(5000); let r = await ver(p);
      ok(r.app && !r.aviso, '1) erro no começo com o app aberto: o aviso não devia ficar na tela ' + JSON.stringify(r));
      // 5) erro de fora com o app na tela (extensão do navegador): nada aparece
      await p.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'erro de fora', lineno: 1 }))); await p.waitForTimeout(1900); r = await ver(p);
      ok(r.app && !r.aviso, '5) erro com o app na tela não devia mostrar o aviso ' + JSON.stringify(r));
      // 4) o app saiu da tela por um erro: o aviso aparece, com o detalhe
      await p.evaluate(() => { document.getElementById('root').innerHTML = ''; window.dispatchEvent(new ErrorEvent('error', { message: 'quebrou', lineno: 7 })); }); await p.waitForTimeout(1900); r = await ver(p);
      ok(r.aviso && /quebrou \(linha 7\)/.test(r.det), '4) app fora da tela por erro devia mostrar o aviso ' + JSON.stringify(r));
      if (fotos) await p.screenshot({ path: path.join(saida, 'app-quebrou.png') });
      await ctx.close();
    })(),
    (async () => { // 2) internet lenta: o aviso aparece aos 20 s e some quando o app chega
      const { ctx, p } = await abrir((c) => c.route('**/app.js*', async (r) => { await new Promise((f) => setTimeout(f, 22500)); r.continue(); }));
      await p.waitForTimeout(21000); let r = await ver(p);
      ok(!r.app && r.aviso && /não terminou de carregar/.test(r.det), '2) app demorando mais de 20 s devia mostrar o aviso ' + JSON.stringify(r));
      if (fotos) await p.screenshot({ path: path.join(saida, 'demorando.png') });
      await p.waitForFunction(() => !!document.querySelector('#root > :not(#boot)'), null, { timeout: 20000 }); await p.waitForTimeout(600); r = await ver(p);
      ok(r.app && !r.aviso, '2) quando o app chega, o aviso devia sumir sozinho ' + JSON.stringify(r));
      if (fotos) { await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.screenshot({ path: path.join(saida, 'chegou.png') }); }
      await ctx.close();
    })(),
    (async () => { // 3) o app não chega: o aviso aparece com o botão Recarregar
      const { ctx, p } = await abrir((c) => c.route('**/app.js*', (r) => r.abort()));
      await p.waitForTimeout(21000); const r = await ver(p);
      ok(!r.app && r.aviso && (await p.isVisible('#error-recarregar')), '3) app que não chega devia mostrar o aviso com Recarregar ' + JSON.stringify(r));
      await ctx.close();
    })(),
  ]);
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n' + falhas.join('\n')); process.exit(1); }
  console.log('Tudo certo');
})();
