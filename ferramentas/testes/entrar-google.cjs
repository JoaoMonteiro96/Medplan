// "Continuar com o Google" na tela de entrar (20/12/2026, pedido do João).
// O botão só aparece quando a nuvem diz que o Google está ligado (/auth/v1/settings); sem isso a tela fica como era.
// Tocar chama o login do Google e anota o aceite dos Termos. Volta com erro mostra aviso. Nuvem de mentira: nada sai para a internet.
// Uso: node ferramentas/testes/entrar-google.cjs [fotos]   (fotos em ferramentas/saida/google)
const fs = require('fs');
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const FOTOS = process.argv[2] === 'fotos', out = 'ferramentas/saida/google';
const MOCK = `(() => {
  window.__chamadas = [];
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}),
      signUp: async () => ({ data: { session: null, user: { id: 'u1' } }, error: null }),
      signInWithPassword: async () => ({ data: {}, error: { message: 'Invalid login credentials' } }),
      signInWithOAuth: async (a) => { window.__chamadas.push(['google', a.provider, (a.options || {}).redirectTo || '']); return { data: {}, error: null }; },
      resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }) },
    from: () => ({ select: () => ({ then: (ok) => ok({ data: [], error: null }) }) }), rpc: async () => ({ data: null, error: null }),
  }) };
})();`;
(async () => {
  if (FOTOS) fs.mkdirSync(out, { recursive: true });
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const abrir = async (largura, { ligado, caminho = '', ua } = {}) => {
    const ctx = await nav.newContext({ viewport: { width: largura, height: largura > 1000 ? 900 : 800 }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: largura < 721, hasTouch: largura < 721, locale: 'pt-BR', serviceWorkers: 'block', ...(ua ? { userAgent: ua } : {}) });
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    if (ligado !== undefined) await ctx.route('**/auth/v1/settings', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ external: { google: !!ligado, email: true } }) }));
    await ctx.addInitScript(() => { if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); });
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url + caminho); await p.waitForTimeout(3400); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros };
  };
  const sobra = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  for (const largura of [344, 412, 1440]) {
    const L = ' (' + largura + ')';
    // 1) Google ligado: botão em Entrar e em Criar conta, antes dos campos
    const { ctx, p, erros } = await abrir(largura, { ligado: true });
    ok(await p.$('.auth-card'), 'tela de entrar não apareceu' + L);
    if (!(await p.$('.auth-card'))) { await ctx.close(); continue; }
    ok(await p.$('#auth-google'), 'Entrar sem o botão do Google' + L);
    if (await p.$('#auth-google')) {
      ok(/Continuar com o Google/.test(await p.innerText('#auth-google')), 'texto do botão' + L);
      const pos = await p.evaluate(() => { const g = document.querySelector('#auth-google').getBoundingClientRect(), e = document.querySelector('#auth-senha').getBoundingClientRect(); return { antes: g.bottom <= e.top, alt: g.height, esq: g.left, dir: window.innerWidth - g.right }; });
      ok(pos.antes, 'o botão do Google devia vir antes dos campos' + L);
      ok(pos.alt >= 44, 'botão do Google baixo demais para o dedo: ' + pos.alt + L);
      ok(pos.esq >= 0 && pos.dir >= 0, 'botão do Google sai da tela' + L);
      ok((await sobra(p)) <= 0, 'Entrar sai da tela' + L);
      if (FOTOS) await p.screenshot({ path: `${out}/entrar-${largura}.png` });
      await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /Criar conta/.test(b.innerText)).click()); await p.waitForTimeout(250);
      ok(await p.$('#auth-google'), 'Criar conta sem o botão do Google' + L);
      ok(/Termos/.test(await p.innerText('.auth-google-nota')), 'sem a frase dos Termos junto do botão' + L);
      ok((await sobra(p)) <= 0, 'Criar conta sai da tela' + L);
      if (FOTOS) await p.screenshot({ path: `${out}/criar-${largura}.png` });
      // tocar: chama o Google, anota o aceite e pede a volta para o próprio app
      await p.click('#auth-google'); await p.waitForTimeout(400);
      const ch = await p.evaluate(() => window.__chamadas);
      ok(ch.length === 1 && ch[0][0] === 'google' && ch[0][1] === 'google', 'tocar devia chamar o login do Google: ' + JSON.stringify(ch) + L);
      ok(ch[0] && /^http:\/\/localhost:\d+\/$/.test(ch[0][2]), 'a volta devia ser o endereço do app: ' + (ch[0] || [])[2] + L);
      const ac = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('mediplan-google-aceite')); } catch (e) { return null; } });
      ok(ac && ac.em && /^\d{4}-\d{2}-\d{2}$/.test(ac.versao), 'aceite dos Termos não foi anotado' + L);
      // Esqueci a senha: sem o botão
      await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /^Entrar/.test(b.innerText)).click()); await p.waitForTimeout(200);
      await p.evaluate(() => { const b = [...document.querySelectorAll('.auth-card button, .auth-card a')].find((x) => /Esqueci/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(250);
      ok(!(await p.$('#auth-google')), 'Esqueci minha senha não devia ter o botão do Google' + L);
    }
    ok(erros.length === 0, 'erros na página' + L + ': ' + erros.join(' | '));
    await ctx.close();
    // 2) Google desligado na nuvem: a tela fica como era
    const b = await abrir(largura, { ligado: false });
    ok(await b.p.$('.auth-card') && !(await b.p.$('#auth-google')), 'com o Google desligado o botão não pode aparecer' + L);
    ok(b.erros.length === 0, 'erros (desligado)' + L + ': ' + b.erros.join(' | '));
    await b.ctx.close();
  }
  // 3) sem resposta da nuvem (sem internet): sem botão e sem erro
  { const c = await abrir(412, {}); ok(await c.p.$('.auth-card') && !(await c.p.$('#auth-google')), 'sem resposta da nuvem o botão não pode aparecer'); ok(c.erros.length === 0, 'erros (sem internet): ' + c.erros.join(' | ')); await c.ctx.close(); }
  // 4) navegador de dentro do Instagram: o Google recusa o login ali, então o botão não aparece
  { const c = await abrir(412, { ligado: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 Instagram 330.0' }); ok(await c.p.$('.auth-card') && !(await c.p.$('#auth-google')), 'no navegador do Instagram o botão não pode aparecer'); await c.ctx.close(); }
  // 5) volta do Google com erro: aviso na tela e endereço limpo
  { const c = await abrir(412, { ligado: true, caminho: '#error=access_denied&error_description=x' });
    const t = await c.p.evaluate(() => (document.querySelector('.auth-card') || { innerText: '' }).innerText);
    ok(/Não deu para entrar/.test(t), 'volta com erro devia avisar: ' + t.slice(0, 160).replace(/\s+/g, ' '));
    ok(!/error/.test(await c.p.evaluate(() => location.href)), 'o endereço devia ficar limpo depois do erro');
    ok(c.erros.length === 0, 'erros (volta com erro): ' + c.erros.join(' | ')); await c.ctx.close(); }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: Continuar com o Google.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
