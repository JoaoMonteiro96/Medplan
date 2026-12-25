// Conta nova no celular (ainda pelo navegador): entra direto em lançar o 1º plantão e, depois dele, aparece uma vez
// "Pronto. Agora instale o Sallos", com os 3 passos do aparelho (iPhone ou Android). "Agora não" fecha e não volta.
// No computador e para conta antiga não aparece. Uso: node ferramentas/testes/instalar-conta.cjs [fotos]
const { chromium } = require('playwright'); const fs = require('fs');
const { servidor } = require('../comum.cjs');
const MOCK = `(() => { const ses = { user: { id: 'u1', email: 'teste@exemplo.com', user_metadata: { nome: 'Ana Souza', nascimento: '1990-01-01', especialidade: 'Pediatria' } }, access_token: 'x' };
  const b = () => { const o = { select: () => o, gt: () => o, eq: () => o, order: () => o, range: () => o, in: () => o, upsert: () => o, delete: () => o, then: (ok) => ok({ data: [], error: null }) }; return o; };
  const pasta = { list: async () => ({ data: [], error: null }) }; pasta['re' + 'move'] = async () => ({ data: null, error: null });
  window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}), updateUser: async () => ({ data: { user: ses.user }, error: null }) },
    from: b, rpc: async () => ({ data: null, error: null }), storage: { from: () => pasta } }) }; })();`;
const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' };
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = []; const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv[2] === 'fotos'; if (fotos) fs.mkdirSync('ferramentas/saida/instalar', { recursive: true });
  const abrir = async (largura, ua, extra = {}) => {
    const ctx = await nav.newContext({ viewport: { width: largura, height: largura > 1000 ? 900 : 800 }, isMobile: largura < 721, hasTouch: largura < 721, userAgent: ua || undefined, deviceScaleFactor: fotos ? 2 : 1, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([ex]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1');
      localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste1234567890' })); Object.entries(ex).forEach(([k, v]) => localStorage.setItem(k, v)); }, [extra]);
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForTimeout(6000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros };
  };
  for (const [nome, largura, ua] of [['iphone', 390, UA.iphone], ['android', 360, UA.android], ['fold', 344, UA.android]]) {
    const { ctx, p, erros } = await abrir(largura, ua, { 'mediplan-instalar-conta': '1' });
    ok((await p.$('#lancar-sheet')) && !(await p.$('#instalar-sheet')), nome + ': conta nova devia cair em lançar, sem pedir para instalar');
    ok(/Lance seu 1º plantão/.test(await p.innerText('#lancar-sheet')), nome + ': título do começo');
    if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/comeco-${nome}.png` });
    await p.fill('#lz-nome', 'UPA Norte'); await p.click('.lz-dias .hj'); await p.click('#lz-ir'); await p.waitForTimeout(400); await p.fill('#lz-valor', '150000'); await p.click('#lz-prazo .pz-b:nth-child(2)'); await p.click('#lz-ir'); await p.waitForTimeout(1500);
    ok(!(await p.$('#instalar-sheet')), nome + ': devia ver o plantão lançado antes');
    ok((await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).contab.modoApp)) === 'simples', nome + ': devia começar no Simples');
    if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/lancado-${nome}.png` });
    await p.waitForTimeout(6200);
    ok(!/Desfazer/.test(await p.innerText('body')), nome + ': o aviso ainda cobria a janela');
    ok(await p.$('#instalar-sheet'), nome + ': depois do 1º plantão devia ver como instalar');
    if (await p.$('#instalar-sheet')) {
      const t = await p.innerText('#instalar-sheet');
      ok(/Agora instale o Sallos/.test(t) && (await p.$$('#instalar-sheet .inst-3 li')).length === 3, nome + ': faltou o título ou os 3 passos');
      ok(nome === 'iphone' ? /Tela de Início/.test(t) : /Instalar e criar atalho/.test(t), nome + ': passos do aparelho errado: ' + t.slice(0, 200).replace(/\n/g, ' | '));
      ok(nome !== 'iphone' || /entre na conta/.test(t), 'iphone: faltou dizer para entrar na conta pelo ícone');
      const g = await p.evaluate(() => { const e = document.querySelector('#instalar-sheet').getBoundingClientRect(); return { fora: e.left < -1 || e.right > innerWidth + 1 || e.bottom > innerHeight + 1 || e.top < -1, sobra: document.documentElement.scrollWidth - innerWidth }; });
      ok(!g.fora && g.sobra <= 0, nome + ': janela fora da tela ' + JSON.stringify(g));
      if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/conta-${nome}.png` });
      // Safari e Google sempre à vista; tocar troca os passos
      const nv = (k) => `#instalar-sheet [data-inst-nav="${k}"]`, on = nome === 'iphone' ? 'safari' : 'google', outro = on === 'safari' ? 'google' : 'safari';
      ok((await p.isVisible(nv('safari'))) && (await p.isVisible(nv('google'))) && (await p.getAttribute(nv(on), 'aria-pressed')) === 'true', nome + ': as duas opções de navegador, com a do aparelho marcada');
      ok((await p.$$eval('#instalar-sheet .inst-3 span', (l) => l.every((e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.closest('li').getBoundingClientRect(); return a.left >= b.left + 2 && a.right <= b.right - 2; }))), nome + ': texto saindo do quadrinho');
      await p.click(nv(outro)); await p.waitForTimeout(200); const t2 = await p.innerText('#instalar-sheet');
      ok(/Tela de Início/.test(t2) && (await p.$$('#instalar-sheet .inst-3 li')).length === 3 && t2.includes(outro === 'google' ? 'no Google Chrome' : 'no Safari'), nome + ': passos do outro navegador: ' + t2.replace(/\n/g, ' | '));
      ok(await p.evaluate(() => { const e = document.querySelector('#instalar-sheet').getBoundingClientRect(); return e.top >= -1 && e.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth; }), nome + ': janela fora da tela no outro navegador');
      if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/conta-${nome}-outro.png` });
      await p.click('#inst-depois'); await p.waitForTimeout(900);
      ok(!(await p.$('#instalar-sheet')) && (await p.evaluate(() => localStorage.getItem('mediplan-instalar-conta'))) === null, nome + ': "Agora não" devia fechar e não voltar');
      ok(!(await p.$('#boas-vindas')), nome + ': o guia não abre sozinho');
      await p.reload(); await p.waitForTimeout(5000); ok(!(await p.$('#instalar-sheet')), nome + ': não devia voltar ao reabrir');
    }
    ok(!erros.length, nome + ': erro ' + erros.join(' | ')); await ctx.close();
  }
  // conta antiga (sem a marca) e computador: não aparece
  { const { ctx, p } = await abrir(390, UA.iphone); ok(!(await p.$('#instalar-sheet')), 'quem não acabou de criar conta não devia ver'); await ctx.close(); }
  { const { ctx, p } = await abrir(1440, null, { 'mediplan-instalar-conta': '1' }); ok(!(await p.$('#instalar-sheet')), 'no computador não devia aparecer'); await ctx.close(); }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: conta nova vê como instalar o Sallos no celular.'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
