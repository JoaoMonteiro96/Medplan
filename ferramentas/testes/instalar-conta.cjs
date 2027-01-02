// 25/12/2026 (pedido do João): como instalar fica na tela de criar usuário e senha (ver funil-dez19.cjs) e na Ajuda. Depois da conta vem direto
// o guia curto com o modo, o 1º plantão e o convite dos avisos. Uso: node ferramentas/testes/instalar-conta.cjs [fotos]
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
    ok((await p.$('#boas-vindas')) && !(await p.$('#instalar-sheet')), nome + ': depois da conta devia vir direto o guia curto');
    for (let i = 0; i < 12 && (await p.$('.bv-pular')); i++) { await p.click('.bv-seguir'); await p.waitForTimeout(220); } await p.click('[data-modo="simples"]'); if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/modo-${nome}.png` }); await p.click('.gb-comecar'); await p.waitForTimeout(250); await p.click('#gbp-outro'); await p.waitForTimeout(900);
    ok((await p.$('#lancar-sheet')) && !(await p.$('#instalar-sheet')), nome + ': conta nova devia cair em lançar, sem pedir para instalar');
    ok(/Lance seu 1º plantão/.test(await p.innerText('#lancar-sheet')), nome + ': título do começo');
    if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/comeco-${nome}.png` });
    await p.fill('#lz-nome', 'UPA Norte'); await p.click('.lz-dias .hj'); await p.click('#lz-ir'); await p.waitForTimeout(400); await p.fill('#lz-valor', '150000'); await p.fill('#lz-prazo [data-prazo-dia]', '10'); await p.click('#lz-ir'); await p.waitForTimeout(1500);
    ok(!(await p.$('#instalar-sheet')), nome + ': instalar não devia voltar depois do plantão');
    ok((await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).contab.modoApp)) === 'simples', nome + ': devia começar no Simples');
    if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/lancado-${nome}.png` });
    // depois do 1º plantão, o convite dos avisos fala do hospital e do dia; e a Ajuda mostra como instalar
    // (27/12/2026: antes dele vem uma pergunta só, "Tem plantão já feito que ainda não caiu?"; respondida, o convite entra no lugar)
    ok(!!(await p.$('#hoje-comeco #hoje-feitos')), nome + ': pergunta dos plantões já feitos logo depois do 1º plantão');
    if (await p.$('#hoje-feitos-nao')) { await p.click('#hoje-feitos-nao'); await p.waitForTimeout(500); }
    ok(/Avisar quando UPA Norte deve pagar\?\s*Dia \d\d\/\d\d, de manhã/.test(await p.$eval('#convite-lembrete', (e) => e.innerText).catch(() => '')), nome + ': convite dos avisos com o hospital e o dia');
    if (fotos) { await p.waitForTimeout(6500); await p.evaluate(() => { const e = document.querySelector('#convite-lembrete'); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await p.screenshot({ path: `ferramentas/saida/instalar/avisos-${nome}.png` }); }
    await p.evaluate(() => { window.scrollTo(0, 0); [...document.querySelectorAll('[aria-label="Ajuda"], #dsb-ajuda')].find((x) => x.offsetParent).click(); }); await p.waitForSelector('#ajuda'); await p.click('.aj-q:has-text("Como instalo")'); await p.waitForTimeout(400);
    const aj = await p.innerText('.aj-inst'); ok((await p.$$('.aj-inst .inst-3 li')).length === 3 && (nome === 'iphone' ? /Tela de Início/ : /Instalar e criar atalho/).test(aj), nome + ': Ajuda sem os 3 passos do aparelho');
    ok(await p.$eval('.aj-inst', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), nome + ': passos da Ajuda fora da tela');
    if (fotos) await p.screenshot({ path: `ferramentas/saida/instalar/ajuda-${nome}.png` });
    await p.reload(); await p.waitForTimeout(5000); ok(!(await p.$('#instalar-sheet')) && !(await p.$('#boas-vindas')), nome + ': instalar ou guia voltou ao reabrir');
    ok(!erros.length, nome + ': erro ' + erros.join(' | ')); await ctx.close();
  }
  // conta antiga (sem a marca) e computador: não aparece
  { const { ctx, p } = await abrir(390, UA.iphone); ok(!(await p.$('#instalar-sheet')), 'quem não acabou de criar conta não devia ver'); await ctx.close(); }
  { const { ctx, p } = await abrir(1440, null, { 'mediplan-instalar-conta': '1' }); ok(!(await p.$('#instalar-sheet')), 'no computador não devia aparecer'); await ctx.close(); }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: conta, guia curto, 1º plantão, avisos, e como instalar na Ajuda.'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
