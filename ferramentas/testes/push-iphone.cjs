// Resumo da manhã no iPhone (06/12/2026): no Safari o cartão explica a Tela de Início; instalado (com push e sem periodicSync),
// Ativar inscreve no aviso com a chave da função push-manha e chama registrar_push; Desativar cancela e chama remover_push.
const path = require('path'); const R = require('path').join(__dirname, '..') + '/';
const { chromium } = require('playwright'); const { servidor, dadosDeTeste } = require(R + 'comum.cjs');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let f = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) f++; };
  for (const modo of ['safari', 'instalado', 'android']) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', userAgent: modo === 'android' ? 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36' : UA });
    await ctx.addInitScript(([d, modo]) => {
      if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }
      if (modo === 'safari') { delete window.Notification; return; }
      // iPhone instalado: tem push, não tem periodicSync
      // Android sem o app instalado: o aviso periódico existe, mas o navegador recusa
      if (modo === 'android') Object.defineProperty(ServiceWorkerRegistration.prototype, 'periodicSync', { configurable: true, get: () => ({ register: async () => { throw new Error('NotAllowedError'); }, unregister: async () => {} }) });
      else try { delete ServiceWorkerRegistration.prototype.periodicSync; } catch (e) {}
      Object.defineProperty(Notification, 'permission', { configurable: true, get: () => window.__perm || 'default' });
      Notification.requestPermission = async () => { window.__perm = 'granted'; return 'granted'; };
      window.__subs = [];
      const fake = { endpoint: 'https://web.push.apple.com/QAbc123', toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } }; }, unsubscribe: async () => { window.__unsub = 1; return true; } };
      PushManager.prototype.getSubscription = async function () { return window.__sub || null; };
      PushManager.prototype.subscribe = async function (o) { window.__subs.push(o.applicationServerKey.length); window.__sub = fake; return fake; };
      ServiceWorkerRegistration.prototype.showNotification = async function () {};
    }, [dadosDeTeste('completo'), modo]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message)); const reqs = [];
    await p.route(/supabase\.co/, (r) => { const u = r.request().url(); reqs.push(u.replace(/^.*supabase\.co/, '') + ' ' + (r.request().postData() || '').slice(0, 60)); if (/chave=1/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ publica: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U' }) }); return r.fulfill({ status: 204, body: '' }); });
    await p.route(/^https?:\/\/(?!localhost|.*supabase\.co)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Configura/.test(x.getAttribute('aria-label') || x.title || '')); if (b) b.click(); }); await p.waitForTimeout(800);
    await p.click('.cfg-row[data-cfg="lembretes"]'); await p.waitForTimeout(600);
    if (modo === 'safari') {
      ok(/Adicionar à Tela de Início/.test(await p.innerText('#lembretes-card')), 'Safari: explica como pôr na Tela de Início');
    } else {
      await p.click('#lb-ativar'); await p.waitForTimeout(2500);
      console.log('     ' + reqs.join('\n     '));
      ok(await p.evaluate(() => window.__subs.length === 1 && window.__subs[0] === 65), modo + ': inscreve no aviso com a chave do servidor');
      ok(reqs.some((r) => /rpc\/registrar_push .*web\.push\.apple\.com/.test(r)), 'avisa o servidor (registrar_push)');
      ok(!!(await p.evaluate(() => localStorage.getItem('mediplan-push-em'))), 'guarda quando avisou');
      await p.evaluate(() => { const b = [...document.querySelectorAll('#lembretes-card button')].find((x) => /Desativar/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(1500);
      ok(await p.evaluate(() => window.__unsub === 1), 'desligar cancela a inscrição'); ok(reqs.some((r) => /rpc\/remover_push/.test(r)), 'e avisa o servidor (remover_push)');
    }
    await p.evaluate(() => document.querySelector('#lembretes-card').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
    await p.screenshot({ path: R + 'saida/iphone-lembretes-' + modo + '.png' });
    ok(!erros.length, 'sem erros ' + erros.join('|')); await ctx.close();
  }
  console.log(f ? f + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(f ? 1 : 0);
})();
