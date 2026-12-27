// Conta criada e e-mail sem confirmar (22/12/2026): tela "Falta confirmar seu e-mail" com Já confirmei, Reenviar o link e Corrigir;
// nada de aviso em inglês; e-mail que já tem conta avisa; link vencido explica. Nuvem de mentira. Aceita "fotos".
const { chromium } = require('playwright');
const fs = require('fs');
const { servidor } = require('../comum.cjs');
const MOCK = `(() => {
  window.__c = []; window.__criar = 'nova'; window.__confirmado = false; let ouvir = null;
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: (f) => { ouvir = f; return { data: { subscription: { unsubscribe() {} } } }; }, signOut: async () => ({}),
      signUp: async (a) => { window.__c.push('criar'); 
        if (window.__criar === 'rapido') return { data: { session: null, user: null }, error: { message: 'For security purposes, you can only request this after 23 seconds.' } };
        if (window.__criar === 'existe') return { data: { session: null, user: { id: 'x', identities: [] } }, error: null };
        return { data: { session: null, user: { id: 'u1', identities: [{ id: 'i' }] } }, error: null }; },
      signInWithPassword: async () => { window.__c.push('entrar'); if (window.__senhaErrada) return { data: {}, error: { message: 'Invalid login credentials' } }; if (!window.__confirmado) return { data: {}, error: { message: 'Email not confirmed' } };
        ouvir('SIGNED_IN', { user: { id: 'u1', email: 'medica@exemplo.com', user_metadata: { especialidade: 'Pediatria' } } }); return { data: {}, error: null }; },
      resend: async (a) => { window.__c.push('reenviar:' + a.type + ':' + a.email); return { error: null }; },
      resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }) },
    from: () => ({ select: () => { const q = { then: (ok) => ok({ data: [], error: null }) }; ['eq','gt','gte','order','range','limit','in','is','maybeSingle','single'].forEach((k) => { q[k] = () => q; }); return q; }, upsert: async () => ({ error: null }) }), rpc: async () => ({ data: null, error: null }),
  }) };
})();`;
const falhas = []; const ok = (c, m) => { if (!c) falhas.push(m); };
async function caso(nav, s, largura, fotos) {
  const L = ' (' + largura + ')';
  const abrir = async (cam) => {
    const ctx = await nav.newContext({ viewport: { width: largura, height: largura > 1000 ? 900 : 780 }, isMobile: largura < 721, hasTouch: largura < 721, deviceScaleFactor: fotos ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-instalar-inicio', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro na página' + L + ': ' + e.message));
    await p.goto(s.url + (cam || '')); await p.waitForSelector('.auth-card', { timeout: 15000 }); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p };
  };
  const foto = async (p, n) => { if (fotos) await p.screenshot({ path: `ferramentas/saida/confirmar/${n}-${largura}.png`, animations: 'disabled' }); };
  const txt = (p) => p.innerText('.auth-card');
  const preencher = async (p) => {
    await p.click('.auth-tabs button:has-text("Criar conta")');
    await p.fill('#auth-nome', 'Ana Souza'); await p.fill('#auth-email', 'medica@exemplo.com');
    await p.fill('#auth-senha', 'segredo123'); await p.check('#auth-aceite');
  };
  // 1) criar: tela própria, espera de 60 s, ainda não confirmou, voltar do e-mail entra sozinho
  let { ctx, p } = await abrir(); await preencher(p); await p.click('.auth-btn'); await p.waitForSelector('#auth-confirme');
  ok(/medica@exemplo\.com/.test(await txt(p)) && !(await p.$('#auth-nome')), 'devia trocar o formulário pela tela de confirmar' + L);
  ok((await p.evaluate(() => localStorage.getItem('mediplan-ja-entrou'))) === '1', 'conta criada neste aparelho: da próxima vez devia abrir em Entrar' + L);
  ok(await p.isDisabled('#auth-reenviar') && /em \d+ s/.test(await p.innerText('#auth-reenviar')), 'reenviar devia esperar 1 minuto' + L);
  await foto(p, '1-criou');
  await p.click('#auth-ja'); await p.waitForSelector('.auth-msg.err'); ok(/ainda não foi confirmado/.test(await txt(p)), 'sem confirmar devia avisar' + L); await foto(p, '2-ainda-nao');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.auth-card button')].every((b) => b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth + 1)), 'algo fora da tela ou botão pequeno' + L);
  await p.click('#auth-outro-email'); await p.waitForSelector('#auth-nome'); ok((await p.inputValue('#auth-nome')) === 'Ana Souza', 'corrigir o e-mail devia manter o que foi digitado' + L);
  // 2) tocou em Criar conta de novo em menos de 1 minuto (o caso da foto): nada em inglês
  await p.evaluate(() => { window.__criar = 'rapido'; }); await p.click('.auth-btn'); await p.waitForSelector('#auth-confirme');
  ok(!/security purposes|seconds/i.test(await txt(p)), 'aviso em inglês' + L); ok(/em 2\d s/.test(await p.innerText('#auth-reenviar')), 'devia usar os segundos que a nuvem pediu' + L);
  await p.evaluate(() => { window.__confirmado = true; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('.auth-card', { state: 'detached', timeout: 8000 }).catch(() => falhas.push('voltar do e-mail devia entrar sozinho' + L));
  await ctx.close();
  // 3) entrar sem ter confirmado: abre a mesma tela e reenvia
  // (27/12/2026: celular que nunca usou o app abre em Criar conta; quem já tem conta toca em Entrar)
  ({ ctx, p } = await abrir()); await p.click('.auth-tabs button:has-text("Entrar")'); await p.fill('#auth-email', 'medica@exemplo.com'); await p.fill('#auth-senha', 'segredo123'); await p.click('.auth-btn'); await p.waitForSelector('#auth-confirme');
  await p.click('#auth-reenviar'); await p.waitForSelector('.auth-msg'); ok((await p.evaluate(() => window.__c)).includes('reenviar:signup:medica@exemplo.com') && /Link reenviado/.test(await txt(p)), 'reenviar não funcionou' + L); await foto(p, '3-reenviado');
  await p.evaluate(() => { window.__confirmado = true; }); await p.click('#auth-ja'); await p.waitForSelector('.auth-card', { state: 'detached', timeout: 8000 }).catch(() => falhas.push('Já confirmei devia entrar' + L));
  await ctx.close();
  // 3b) criou duas vezes com senhas diferentes: vai para Entrar, onde tem Esqueci minha senha
  ({ ctx, p } = await abrir()); await preencher(p); await p.click('.auth-btn'); await p.waitForSelector('#auth-confirme'); await p.evaluate(() => { window.__senhaErrada = true; }); await p.click('#auth-ja'); await p.waitForSelector('.auth-msg.err');
  ok(/primeiro cadastro/.test(await txt(p)) && /Esqueci minha senha/.test(await txt(p)) && !(await p.$('#auth-confirme')), 'senha de outro cadastro devia levar para Entrar' + L); await ctx.close();
  // 4) e-mail que já tem conta
  ({ ctx, p } = await abrir()); await p.evaluate(() => { window.__criar = 'existe'; }); await preencher(p); await p.click('.auth-btn'); await p.waitForSelector('.auth-msg');
  ok(/já tem conta/.test(await txt(p)) && !(await p.$('#auth-nome')) && (await p.inputValue('#auth-email')) === 'medica@exemplo.com', 'e-mail com conta devia ir para Entrar' + L);
  ok((await p.evaluate(() => localStorage.getItem('mediplan-instalar-conta'))) === null, 'não criou conta: não devia marcar como nova' + L); await foto(p, '4-ja-tem-conta'); await ctx.close();
  // 5) link vencido
  ({ ctx, p } = await abrir('#error=access_denied&error_code=otp_expired&error_description=x')); ok(/já venceu ou já foi usado/.test(await txt(p)), 'link vencido devia explicar' + L);
  ok(/^Entrar/.test(await p.innerText('.auth-tabs .on')) && !(await p.$('#auth-nome')), 'link vencido devia abrir em Entrar, mesmo em aparelho novo' + L); await ctx.close();
}
(async () => {
  const s = await servidor(), nav = await chromium.launch(), fotos = process.argv[2] === 'fotos';
  if (fotos) fs.mkdirSync('ferramentas/saida/confirmar', { recursive: true });
  await Promise.all([344, 412, 1440].map((w) => caso(nav, s, w, fotos).catch((e) => falhas.push(w + ': ' + e.message.split('\n').slice(0, 3).join(' ')))));
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: confirmar o e-mail, reenviar o link e e-mail que já tem conta.'); process.exit(0);
})();
