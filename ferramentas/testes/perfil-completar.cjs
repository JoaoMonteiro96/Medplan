// Desde 26/12/2026 (pedido do João) ninguém mais preenche nascimento e especialidade: a janela "Complete seu cadastro" saiu,
// tanto para conta antiga quanto para quem entra pelo Google (que vai direto para o guia de abertura).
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
  await Promise.all([412, 344, 1440].map(async (largura) => {
    const L = ' (' + largura + ')';
    let { ctx, p, erros } = await abrir({ nome: 'Ana Souza' }, largura); // conta antiga, sem nascimento nem especialidade
    ok(!(await p.$('#perfil-sheet')) && !/Complete seu cadastro/.test(await p.innerText('body')), 'conta antiga não devia mais ver "Complete seu cadastro"' + L);
    ok(erros.length === 0, 'erros' + L + ': ' + erros.join(' | ')); await ctx.close();
    ({ ctx, p, erros } = await abrir({ full_name: 'Bia Lima', entrou_por: 'google' }, largura, { 'mediplan-data-v2': null, 'mediplan-guia': null })); // pessoa nova, pelo Google
    ok(!(await p.$('#perfil-sheet')) && (await p.$('#boas-vindas')), 'quem entra pelo Google devia ir direto para o guia' + L);
    if (fotos) await p.screenshot({ path: `ferramentas/saida/cadastro/google-${largura}.png` });
    ok(erros.length === 0, 'erros no Google' + L + ': ' + erros.join(' | ')); await ctx.close();
  }));
  await nav.close(); s.close && s.close();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: ninguém vê "Complete seu cadastro"; pelo Google vai direto para o guia.'); process.exit(0);
})();
