// Versão nova chegando com o app trancado: o botão Atualizar aparece na tela do código e continua depois de entrar.
// `fotos` salva em ferramentas/saida/trava-versao.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/trava-versao');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };
const dados = fs.readFileSync(path.join(__dirname, '../dados/teste.json'), 'utf8');
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), n = await chromium.launch();
  for (const [w, h, tema] of [[412, 915, 'light'], [344, 800, 'dark'], [1440, 900, 'light']]) {
    const c = await n.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: tema, locale: 'pt-BR', deviceScaleFactor: 2 });
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url + 'manifest.json');
    const hx = await p.evaluate(async () => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mediplan:1234')))].map((b) => b.toString(16).padStart(2, '0')).join(''));
    await p.evaluate(([d, x, t]) => { localStorage.setItem('mediplan-data-v2', d); localStorage.setItem('mediplan-pin', x); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', t); }, [dados, hx, tema]);
    await p.goto(s.url); await p.waitForSelector('#trava');
    await p.addStyleTag({ content: '#splash{display:none!important}' });
    ok(!(await p.$('#trava-versao')), w + ': sem versão nova, a tela do código não muda');
    await p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'sallos-nova-versao', v: '999999999999' } })));
    await p.waitForTimeout(300);
    ok(!!(await p.$('#trava-atualizar')), w + ': "Atualizar" aparece na tela do código');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ': nada sai da tela');
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `codigo-${w}.png`) });
    await p.fill('#trava input', '1234'); await p.click('#trava-entrar'); await p.waitForTimeout(1500);
    ok(await p.getByText('Nova versão do Sallos pronta').count() === 1, w + ': o aviso continua depois de entrar');
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `dentro-${w}.png`) });
    ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await c.close();
  }
  await n.close(); s.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})();
