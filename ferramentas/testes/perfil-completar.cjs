// Conta criada antes de 18/12/2026 (sem especialidade no cadastro): janela "Complete seu cadastro" (PerfilSheet).
// "Agora não" some e volta em 3 dias; Salvar grava no cadastro (updateUser) e não pergunta mais; conta completa não vê a janela.
// Uso: node ferramentas/testes/perfil-completar.cjs [fotos]
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const MOCK = (meta) => `(() => {
  window.__upd = [];
  const ses = { user: { id: 'u1', email: 'teste@exemplo.com', user_metadata: ${JSON.stringify(meta)} }, access_token: 'x' };
  const vazio = { then: (ok) => ok({ data: [], error: null }) };
  const b = () => { const o = { select: () => o, gt: () => o, eq: () => o, order: () => o, range: () => o, in: () => o, upsert: () => o, delete: () => o, then: (ok) => ok({ data: [], error: null }) }; return o; };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}),
      updateUser: async (a) => { window.__upd.push(a); return { data: { user: { ...ses.user, user_metadata: { ...ses.user.user_metadata, ...(a.data || {}) } } }, error: null }; } },
    from: b, rpc: async () => ({ data: null, error: null }),
    storage: { from: () => ({ list: async () => ({ data: [], error: null }), remove: async () => ({ data: null, error: null }) }) },
  }) };
})();`;
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv[2] === 'fotos';
  const abrir = async (meta, largura = 412, extra = {}) => {
    const ctx = await nav.newContext({ viewport: { width: largura, height: largura > 1000 ? 900 : 860 }, isMobile: largura < 721, hasTouch: largura < 721, deviceScaleFactor: fotos ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, ex]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo');
      localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste1234567890' })); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); Object.entries(ex).forEach(([k, v]) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v))); }, [dadosDeTeste('completo'), extra]);
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK(meta) }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForTimeout(6500); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros };
  };
  for (const largura of [412, 344, 1440]) {
    const L = ' (' + largura + ')';
    // 1) conta antiga: aparece
    let { ctx, p, erros } = await abrir({ nome: 'Ana Souza' }, largura);
    ok(await p.$('#perfil-sheet'), 'conta antiga devia ver "Complete seu cadastro"' + L);
    if (!(await p.$('#perfil-sheet'))) { await ctx.close(); continue; }
    ok((await p.inputValue('#perfil-nome')) === 'Ana Souza', 'o nome que já existia devia vir preenchido' + L);
    const g = await p.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll('#perfil-sheet input, #perfil-sheet select, #perfil-sheet .btn')].some((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1; }) }));
    ok(g.sobra <= 0 && !g.fora, 'janela saiu da tela' + L + ': ' + JSON.stringify(g));
    if (fotos) await p.screenshot({ path: `ferramentas/saida/cadastro/perfil-${largura}.png` });
    // incompleto avisa
    await p.click('#perfil-ok'); await p.waitForTimeout(200);
    ok(/nascimento/.test(await p.innerText('#perfil-sheet')), 'sem nascimento devia avisar' + L);
    await p.fill('#perfil-nasc', '1988-03-10'); await p.selectOption('#perfil-espec', 'Medicina intensiva'); await p.click('#perfil-ok'); await p.waitForTimeout(600);
    const up = await p.evaluate(() => window.__upd);
    ok(up.length === 1 && up[0].data.especialidade === 'Medicina intensiva' && up[0].data.nascimento === '1988-03-10' && up[0].data.nome === 'Ana Souza', 'Salvar devia gravar no cadastro' + L + ': ' + JSON.stringify(up));
    ok(!(await p.$('#perfil-sheet')), 'a janela devia fechar ao salvar' + L);
    ok((await p.evaluate(() => localStorage.getItem('mediplan-perfil-ok'))) === 'u1', 'devia lembrar que completou' + L);
    ok(!erros.length, 'erros: ' + erros.join(' | ') + L);
    await ctx.close();
    if (largura !== 412) continue;
    // 2) "Agora não": fecha, grava a data e não volta antes de 3 dias
    ({ ctx, p, erros } = await abrir({}, largura));
    await p.click('#perfil-depois'); await p.waitForTimeout(500);
    ok(!(await p.$('#perfil-sheet')) && Number(await p.evaluate(() => localStorage.getItem('mediplan-perfil-depois'))) > 0, '"Agora não" devia fechar e guardar a data' + L);
    await p.reload(); await p.waitForTimeout(6500);
    ok(!(await p.$('#perfil-sheet')), 'depois de "Agora não" não devia voltar no mesmo dia' + L);
    await ctx.close();
    // 3) "Agora não" há 4 dias: volta
    ({ ctx, p } = await abrir({}, largura, { 'mediplan-perfil-depois': String(Date.now() - 4 * 864e5) }));
    ok(await p.$('#perfil-sheet'), 'depois de 3 dias devia perguntar de novo' + L);
    await ctx.close();
    // 4) conta já completa: nunca aparece
    ({ ctx, p } = await abrir({ nome: 'Ana Souza', nascimento: '1990-01-01', especialidade: 'Pediatria' }, largura));
    ok(!(await p.$('#perfil-sheet')), 'conta completa não devia ver a janela' + L);
    await ctx.close();
    // 5) entrou pelo Google (pessoa nova, com o guia de abertura): a janela vem na hora, por cima do guia, sem "Agora não"
    ({ ctx, p } = await abrir({ full_name: 'Bia Lima', entrou_por: 'google' }, largura, { 'mediplan-data-v2': null, 'mediplan-guia': null, 'mediplan-perfil-depois': String(Date.now()) }));
    ok(await p.$('#perfil-sheet'), 'quem entra pelo Google devia ver a janela na hora' + L);
    if (await p.$('#perfil-sheet')) {
      ok(!(await p.$('#perfil-depois')), 'pelo Google não devia ter "Agora não"' + L);
      ok((await p.inputValue('#perfil-nome')) === 'Bia Lima', 'o nome do Google devia vir preenchido' + L);
      const cima = await p.evaluate(() => { const b = document.querySelector('#perfil-ok').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(e && e.closest('#perfil-sheet')); });
      ok(cima && !(await p.$('#boas-vindas')), 'a janela devia vir antes do guia' + L);
      if (fotos) await p.screenshot({ path: `ferramentas/saida/cadastro/google-${largura}.png` });
      await p.mouse.click(5, 5); await p.waitForTimeout(300); ok(await p.$('#perfil-sheet'), 'tocar fora não devia fechar' + L);
      await p.fill('#perfil-nasc', '1991-05-20'); await p.selectOption('#perfil-espec', 'Pediatria'); await p.click('#perfil-ok'); await p.waitForTimeout(700);
      ok(!(await p.$('#perfil-sheet')), 'salvar devia fechar a janela do Google' + L);
      await p.waitForTimeout(600);
      // no celular, conta nova vê antes como instalar; fechou, vem o guia
      if (largura < 1100) { ok(await p.$('#instalar-sheet'), 'conta nova pelo Google devia ver como instalar' + L); if (await p.$('#inst-depois')) { await p.click('#inst-depois'); await p.waitForTimeout(900); } }
      ok(await p.$('#boas-vindas'), 'depois do cadastro devia vir o guia de abertura' + L);
    }
    await ctx.close();
  }
  await nav.close(); s.close && s.close();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: contas antigas são convidadas a completar o cadastro.'); process.exit(0);
})();
