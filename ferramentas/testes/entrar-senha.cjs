// Tela de entrar (13/12/2026): olho ao lado da senha (mostra e esconde) e, ao criar a conta, o campo "Repita a senha".
// Senhas diferentes não criam a conta. Usa uma nuvem de mentira (nada sai para a internet).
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
    // Criar conta: aparece "Repita a senha"
    await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /Criar conta/.test(b.innerText)).click()); await p.waitForTimeout(200);
    ok(await p.$('#auth-senha2'), 'Criar conta devia pedir para repetir a senha' + L);
    ok((await p.$$('.auth-olho')).length === 2, 'os dois campos de senha deviam ter o olho' + L);
    // campos novos (18/12/2026): nome, nascimento e especialidade são obrigatórios
    ok(await p.$('#auth-nome') && await p.$('#auth-nasc') && await p.$('#auth-espec'), 'Criar conta devia pedir nome, nascimento e especialidade' + L);
    await p.fill('#auth-email', 'medica@exemplo.com'); await p.fill('#auth-senha', 'segredo123'); await p.fill('#auth-senha2', 'segredo123'); await p.check('#auth-aceite');
    await p.click('.auth-btn'); await p.waitForTimeout(200);
    ok(/nome completo/.test(await p.innerText('.auth-card')), 'sem nome devia avisar' + L);
    await p.fill('#auth-nome', 'Ana Souza'); await p.click('.auth-btn'); await p.waitForTimeout(200);
    ok(/nascimento/.test(await p.innerText('.auth-card')), 'sem nascimento devia avisar' + L);
    await p.fill('#auth-nasc', '1990-05-20'); await p.click('.auth-btn'); await p.waitForTimeout(200);
    ok(/especialidade/.test(await p.innerText('.auth-card')), 'sem especialidade devia avisar' + L);
    await p.selectOption('#auth-espec', 'Outra especialidade'); await p.waitForTimeout(150);
    ok(await p.$('#auth-espec-outra'), '"Outra especialidade" devia abrir o campo para escrever' + L);
    await p.click('.auth-btn'); await p.waitForTimeout(200);
    ok(/Escreva qual/.test(await p.innerText('.auth-card')), 'outra sem texto devia avisar' + L);
    await p.selectOption('#auth-espec', 'Pediatria'); await p.waitForTimeout(150);
    ok(!(await p.$('#auth-espec-outra')), 'o campo de escrever devia sumir com especialidade da lista' + L);
    ok((await p.evaluate(() => window.__chamadas.length)) === 0, 'cadastro incompleto não pode criar a conta' + L);
    const g2 = await p.evaluate(() => { const a = document.querySelector('#auth-nasc').getBoundingClientRect(), b = document.querySelector('#auth-espec').getBoundingClientRect(), c = document.querySelector('.auth-card').getBoundingClientRect(); return { sobrepoe: a.bottom > b.top + 1, fora: a.right > c.right + 1 || b.right > c.right + 1 }; });
    ok(!g2.sobrepoe && !g2.fora, 'nascimento e especialidade fora do lugar' + L + ': ' + JSON.stringify(g2));
    await p.fill('#auth-senha2', 'segredo124');
    await p.check('#auth-aceite'); await p.click('.auth-btn'); await p.waitForTimeout(300);
    ok(/não são iguais/.test(await p.innerText('.auth-card')), 'senhas diferentes deviam avisar' + L);
    ok((await p.evaluate(() => window.__chamadas.length)) === 0, 'senhas diferentes não podem criar a conta' + L);
    // o olho mostra as duas
    await p.click('.auth-olho >> nth=1');
    ok((await p.getAttribute('#auth-senha', 'type')) === 'text' && (await p.getAttribute('#auth-senha2', 'type')) === 'text', 'o olho devia mostrar as duas senhas' + L);
    // o olho não fica em cima do texto digitado e nada sai da tela
    const g = await p.evaluate(() => { const i = document.querySelector('#auth-senha2').getBoundingClientRect(), o = document.querySelectorAll('.auth-olho')[1].getBoundingClientRect(); return { dentro: o.left >= i.left && o.right <= i.right + 1 && o.top >= i.top - 1 && o.bottom <= i.bottom + 1, toque: Math.min(o.width, o.height), sobra: document.documentElement.scrollWidth - innerWidth, pr: parseFloat(getComputedStyle(document.querySelector('#auth-senha2')).paddingRight) }; });
    ok(g.dentro && g.toque >= 44 && g.pr >= 48, 'olho fora do campo ou pequeno' + L + ': ' + JSON.stringify(g));
    ok(g.sobra <= 0, 'tela de criar conta saiu da largura' + L);
    if (process.argv[2] === 'fotos') await p.screenshot({ path: `ferramentas/saida/entrar-senha-${largura}.png`, fullPage: true });
    // senha curta avisa antes
    await p.fill('#auth-senha', 'curta'); await p.fill('#auth-senha2', 'curta'); await p.click('.auth-btn'); await p.waitForTimeout(200);
    ok(/pelo menos 8/.test(await p.innerText('.auth-card')), 'senha curta devia avisar' + L);
    // iguais: cria
    await p.fill('#auth-senha', 'segredo123'); await p.fill('#auth-senha2', 'segredo123'); await p.click('.auth-btn'); await p.waitForTimeout(500);
    const ch = await p.evaluate(() => window.__chamadas);
    ok(ch.length === 1 && ch[0][0] === 'criar' && ch[0][2] === 'segredo123', 'senhas iguais deviam criar a conta' + L + ': ' + JSON.stringify(ch));
    const d = (ch[0] || [])[3] || {};
    ok(d.nome === 'Ana Souza' && d.nascimento === '1990-05-20' && d.especialidade === 'Pediatria' && d.aceite_versao, 'o cadastro devia levar nome, nascimento e especialidade' + L + ': ' + JSON.stringify(d));
    ok(await p.$("#auth-confirme"), "sem a tela de confirmar o e-mail" + L); await p.click("#auth-outro-email"); await p.waitForTimeout(150);
    // voltar para Entrar limpa o repetir
    await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /^Entrar$/.test(b.innerText.trim())).click()); await p.waitForTimeout(200);
    ok(!(await p.$('#auth-senha2')) && (await p.getAttribute('#auth-senha', 'type')) === 'password', 'voltar para Entrar devia esconder a senha e tirar o repetir' + L);
    ok(erros.length === 0, 'erros na página' + L + ': ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: olho na senha e repetir a senha ao criar a conta.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
