// Tela de entrar: olho ao lado da senha (mostra e esconde) e Criar conta só com nome, e-mail e senha (26/12/2026). Usa uma nuvem de mentira (nada sai para a internet).
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const MOCK = `(() => {
  window.__chamadas = [];
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}),
      signUp: async (a) => { window.__chamadas.push(['criar', a.email, a.password, (a.options || {}).data || null]); return { data: { session: null, user: { id: 'u1' } }, error: null }; },
      signInWithPassword: async (a) => { window.__chamadas.push(['entrar', a.email, a.password]); return { data: {}, error: { message: 'Invalid login credentials' } }; },
      resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }) },
    from: () => ({ select: () => ({ then: (ok) => ok({ data: [], error: null }) }) }), rpc: async () => ({ data: null, error: null }),
  }) };
})();`;
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  for (const largura of [344, 412, 1440]) {
    const ctx = await nav.newContext({ viewport: { width: largura, height: largura > 1000 ? 900 : 780 }, isMobile: largura < 721, hasTouch: largura < 721, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await ctx.addInitScript(() => { if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); });
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    const L = ' (' + largura + ')';
    ok(await p.$('.auth-card'), 'tela de entrar não apareceu' + L);
    if (!(await p.$('.auth-card'))) { await ctx.close(); continue; }
    // Entrar: tem o olho, não tem "Repita a senha"
    ok(await p.$('#auth-senha') && (await p.$$('.auth-olho')).length === 1, 'Entrar devia ter um olho ao lado da senha' + L);
    ok(!(await p.$('#auth-senha2')), 'Entrar não devia pedir para repetir a senha' + L);
    await p.fill('#auth-senha', 'segredo123');
    ok((await p.getAttribute('#auth-senha', 'type')) === 'password', 'a senha devia começar escondida' + L);
    await p.click('.auth-olho'); ok((await p.getAttribute('#auth-senha', 'type')) === 'text', 'o olho não mostrou a senha' + L);
    await p.click('.auth-olho'); ok((await p.getAttribute('#auth-senha', 'type')) === 'password', 'o olho não escondeu a senha de novo' + L);
    // Criar conta (26/12/2026, pedido do João): só nome, e-mail e senha, com o aceite dos Termos
    await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /Criar conta/.test(b.innerText)).click()); await p.waitForTimeout(200);
    const campos = await p.evaluate(() => [...document.querySelectorAll('.auth-card input, .auth-card select')].map((e) => e.id).join());
    ok(campos === 'auth-nome,auth-email,auth-senha,auth-aceite', 'Criar conta devia pedir só nome, e-mail e senha' + L + ': ' + campos);
    const avisa = async (re, m) => { await p.click('.auth-btn:not(#auth-inst-ja)'); await p.waitForTimeout(200); ok(re.test(await p.innerText('.auth-card .auth-msg').catch(() => '')), m + L); };
    await p.fill('#auth-senha', ''); await avisa(/Digite seu nome/, 'sem nome devia avisar');
    await p.fill('#auth-nome', '  Ana   Souza '); await avisa(/Digite seu e-mail/, 'sem e-mail devia avisar');
    await p.fill('#auth-email', 'medica@exemplo.com'); await avisa(/Digite sua senha/, 'sem senha devia avisar');
    await p.fill('#auth-senha', 'curta'); await avisa(/pelo menos 8/, 'senha curta devia avisar');
    await p.fill('#auth-senha', 'segredo123'); await avisa(/leu e concorda/, 'sem o aceite devia avisar');
    ok((await p.evaluate(() => window.__chamadas.length)) === 0, 'cadastro incompleto não pode criar a conta' + L);
    await p.click('.auth-olho'); ok((await p.getAttribute('#auth-senha', 'type')) === 'text', 'o olho devia mostrar a senha ao criar a conta' + L);
    const g = await p.evaluate(() => { const c = document.querySelector('#auth-senha'), i = c.getBoundingClientRect(), o = document.querySelector('.auth-olho').getBoundingClientRect(); return { dentro: o.left >= i.left && o.right <= i.right + 1 && o.top >= i.top - 1 && o.bottom <= i.bottom + 1, toque: Math.min(o.width, o.height), sobra: document.documentElement.scrollWidth - innerWidth, pr: parseFloat(getComputedStyle(c).paddingRight), letra: parseFloat(getComputedStyle(document.querySelector('#auth-nome')).fontSize) }; });
    ok(g.dentro && g.toque >= 44 && g.pr >= 48 && g.letra >= 16, 'olho fora do campo, pequeno, ou letra menor que 16 px' + L + ': ' + JSON.stringify(g));
    ok(g.sobra <= 0, 'tela de criar conta saiu da largura' + L);
    await p.check('#auth-aceite');
    if (process.argv[2] === 'fotos') { await p.click('.auth-olho'); await p.screenshot({ path: `ferramentas/saida/entrar-senha-${largura}.png`, fullPage: true }); }
    await p.click('.auth-btn:not(#auth-inst-ja)'); await p.waitForTimeout(500);
    const ch = await p.evaluate(() => window.__chamadas), d = (ch[0] || [])[3] || {};
    ok(ch.length === 1 && ch[0][0] === 'criar' && ch[0][2] === 'segredo123', 'devia criar a conta' + L + ': ' + JSON.stringify(ch));
    ok(Object.keys(d).sort().join() === 'aceite_em,aceite_versao,nome' && d.nome === 'Ana Souza', 'o cadastro devia levar só o nome e o aceite' + L + ': ' + JSON.stringify(d));
    ok(await p.$("#auth-confirme"), "sem a tela de confirmar o e-mail" + L); await p.click("#auth-outro-email"); await p.waitForTimeout(150);
    // voltar para Entrar esconde a senha
    await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /^Entrar$/.test(b.innerText.trim())).click()); await p.waitForTimeout(200);
    ok(!(await p.$('#auth-senha2')) && (await p.getAttribute('#auth-senha', 'type')) === 'password', 'voltar para Entrar devia esconder a senha' + L);
    ok(erros.length === 0, 'erros na página' + L + ': ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: olho na senha e criar conta só com nome, e-mail e senha.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
