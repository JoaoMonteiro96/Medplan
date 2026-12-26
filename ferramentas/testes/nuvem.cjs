// Teste da nuvem com um Supabase de mentira: envio, download só do que mudou, mudanças sem internet, sair da conta e excluir conta.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const DB = new Map(); let relogio = Date.parse('2026-11-22T10:00:00Z'); const consultas = [];
let rpcFalha = false;
const agora = () => new Date(relogio += 1000).toISOString();
const MOCK = `(() => {
  const ses = { user: { id: 'u1', email: 'teste@exemplo.com' }, access_token: 'x' };
  const call = (q) => fetch('https://mock.supabase.co/q', { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
  const builder = (table) => { const q = { table, op: 'select', filtros: [] }; const b = {
    select(c) { q.op = q.op === 'delete' ? 'delete' : 'select'; return b; }, gt(c, v) { q.filtros.push(['gt', c, v]); return b; }, eq(c, v) { q.filtros.push(['eq', c, v]); return b; },
    order() { return b; }, range(a, z) { q.range = [a, z]; return b; }, in() { return b; },
    upsert(rows) { q.op = 'upsert'; q.rows = rows; return b; }, delete() { q.op = 'delete'; return b; },
    then(ok, no) { return call(q).then(ok, no); } }; return b; };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: builder, rpc: (n) => call({ rpc: n }),
    storage: { from: () => ({ list: async (pasta, o) => ({ data: (window.__notas || []).slice(0, (o && o.limit) || 100).map((name) => ({ name })), error: null }),
      remove: async (l) => { window.__notas = (window.__notas || []).filter((n) => !l.includes('u1/' + n)); return { data: null, error: null }; } }) },
  }) };
})();`;
async function rota(r) {
  const q = JSON.parse(r.request().postData() || '{}'); consultas.push(q);
  let resp = { data: null, error: null };
  if (q.rpc) { if (rpcFalha) resp.error = { message: 'função não encontrada' }; else DB.clear(); }
  else if (q.table === 'records') {
    if (q.op === 'upsert') q.rows.forEach((x) => DB.set(x.collection + '|' + x.id, { ...x, updated_at: agora() }));
    else if (q.op === 'delete') DB.clear();
    else { let l = [...DB.values()]; q.filtros.forEach(([f, c, v]) => { if (f === 'gt') l = l.filter((x) => x[c] > v); if (f === 'eq') l = l.filter((x) => String(x[c]) === String(v)); }); l.sort((a, b) => (a.collection + a.id).localeCompare(b.collection + b.id)); resp.data = q.range ? l.slice(q.range[0], q.range[1] + 1) : l; }
  } else resp.data = [];
  r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(resp) });
}
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const aparelho = async (dados) => {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block', locale: 'pt-BR' });
    await ctx.addInitScript(([d]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste1234567890' })); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados]);
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route('https://mock.supabase.co/**', rota);
    await ctx.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => r.abort());
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForTimeout(3500); return { ctx, p, erros };
  };
  const ler = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}'));
  const dados = dadosDeTeste('completo');
  // 1) aparelho A tem dados e entra pela primeira vez: tudo sobe
  const A = await aparelho(dados);
  const nItens = ['vinculos', 'shifts', 'expenses', 'recurringExpenses', 'investments', 'goals', 'oneOffIncomes', 'presencas', 'extraRecurringIncomes'].reduce((t, c) => t + new Set((dados[c] || []).map((x) => String(x.id))).size, 0);
  ok(DB.size === nItens + 1, `A enviou tudo (${DB.size} de ${nItens + 1})`);
  // 2) aparelho B (vazio) baixa tudo
  const B = await aparelho(null); const dB = await ler(B.p);
  ok((dB.shifts || []).length === new Set(dados.shifts.map((x) => String(x.id))).size && (dB.expenses || []).length === dados.expenses.length, 'B baixou tudo');
  const cur = await B.p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-sync-cursor') || 'null'));
  ok(cur && cur.u === 'u1' && cur.t, 'B guardou até quando baixou: ' + (cur && cur.t));
  // 3) outro aparelho muda a nuvem: edita uma conta, apaga um plantão, cria uma conta nova
  const e0 = dados.expenses[0], s0 = dados.shifts[0];
  DB.set('expenses|' + e0.id, { ...DB.get('expenses|' + e0.id), data: { ...e0, amount: 4321 }, updated_at: agora() });
  DB.set('shifts|' + s0.id, { ...DB.get('shifts|' + s0.id), deleted: true, updated_at: agora() });
  const nova = { ...e0, id: 'nova-1', description: 'Conta criada no outro aparelho', amount: 77 };
  DB.set('expenses|nova-1', { user_id: 'u1', collection: 'expenses', id: 'nova-1', data: nova, deleted: false, updated_at: agora() });
  // e B muda uma conta sem internet (direto no aparelho)
  const e1 = dados.expenses[1];
  // (com o app fechado: ao fechar, o app grava o que tem na tela)
  await B.p.goto(s.url + 'manifest.json');
  await B.p.evaluate(([id]) => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.expenses.find((x) => String(x.id) === String(id)).amount = 999; d.__sujos = [...(d.__sujos || []), 'expenses|' + id]; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [e1.id]);
  const antes = consultas.length;
  await B.p.goto(s.url); await B.p.waitForTimeout(3500);
  const sel = consultas.slice(antes).filter((q) => q.table === 'records' && q.op === 'select' && !q.filtros.some((f) => f[1] === 'collection')); // (a conferência antes de enviar pede só os itens enviados)
  ok(sel.length && sel.every((q) => q.filtros.some((f) => f[0] === 'gt')), `B pediu só o que mudou (${sel.length} consulta(s), com filtro de data)`);
  const d2 = await ler(B.p);
  ok(d2.expenses.find((x) => String(x.id) === String(e0.id)).amount === 4321, 'B recebeu a conta editada');
  ok(!d2.shifts.some((x) => String(x.id) === String(s0.id)), 'B tirou o plantão apagado');
  ok(d2.expenses.some((x) => x.id === 'nova-1'), 'B recebeu a conta nova');
  ok(d2.expenses.find((x) => String(x.id) === String(e1.id)).amount === 999, 'A mudança feita em B sem internet continua');
  ok(DB.get('expenses|' + e1.id).data.amount === 999, 'e foi enviada para a nuvem');
  // 4) A volta para o app (troca de aba) e recebe tudo
  const antesA = consultas.length;
  await A.p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.p.waitForTimeout(2500);
  const dA = await ler(A.p);
  ok(dA.expenses.find((x) => String(x.id) === String(e1.id)).amount === 999 && dA.expenses.some((x) => x.id === 'nova-1') && !dA.shifts.some((x) => String(x.id) === String(s0.id)), 'A recebeu as mudanças ao voltar para o app');
  ok(consultas.slice(antesA).filter((q) => q.table === 'records' && q.op === 'select' && !q.filtros.some((f) => f[1] === 'collection')).every((q) => q.filtros.some((f) => f[0] === 'gt')), 'A também pediu só o que mudou');
  // 4b) configurações nos dois aparelhos abertos: B salva férias, A (aberto, sem baixar) salva um evento; nada se perde
  await B.p.evaluate(() => window.__setContab((c) => ({ ...c, ferias: [{ id: 'f1', ini: '2026-12-20', fim: '2026-12-30' }] })));
  await B.p.waitForTimeout(2500);
  ok(((DB.get('settings|main').data.contab || {}).ferias || []).length === 1, 'B enviou as férias');
  await A.p.evaluate(() => window.__setContab((c) => ({ ...c, eventos: [{ id: 'e1', data: '2026-12-10', titulo: 'Congresso', hora: '', nota: '' }] })));
  await A.p.waitForTimeout(2500);
  const cfg = DB.get('settings|main').data.contab || {};
  ok((cfg.ferias || []).length === 1 && (cfg.eventos || []).length === 1, 'nuvem ficou com as férias de B e o evento de A: ' + JSON.stringify({ f: cfg.ferias, e: cfg.eventos }).slice(0, 160));
  const cA = await A.p.evaluate(() => (JSON.parse(localStorage.getItem('mediplan-data-v2')).contab || {}));
  ok((cA.ferias || []).length === 1, 'A também ficou com as férias de B');
  // 4b) sair da conta (13/12/2026): o aparelho fica limpo de verdade (notas guardadas, cópia de proteção, papéis, conta do "menos plantões") e a nuvem continua inteira
  const C = await aparelho(null); const antesSair = DB.size;
  C.p.on('dialog', (d) => d.accept());
  await C.p.evaluate(() => new Promise((res) => {
    ['mediplan-prov', 'mediplan-intradia', 'mediplan-menos-plantoes', 'mediplan-data-estragado', 'mediplan-avisos-fora'].forEach((k) => localStorage.setItem(k, JSON.stringify({ t: 'resto' })));
    const r = indexedDB.open('mediplan-anexos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => { const t = r.result.transaction('f', 'readwrite'); t.objectStore('f').put(new Blob(['nota']), 'n1'); t.oncomplete = () => res(); };
  }));
  await C.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /engrenagem|Configura/i.test(x.getAttribute('aria-label') || '')); b && b.click(); });
  await C.p.waitForTimeout(800);
  await C.p.evaluate(() => { const r = [...document.querySelectorAll('button, [role=button]')].find((x) => /Nuvem e conta/.test(x.textContent)); r && r.click(); });
  await C.p.waitForTimeout(800);
  await C.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Sair da conta$/.test(x.textContent.trim())); b && b.click(); });
  await C.p.waitForTimeout(1500);
  const restoC = await C.p.evaluate(() => new Promise((res) => {
    const ls = ['mediplan-prov', 'mediplan-intradia', 'mediplan-menos-plantoes', 'mediplan-data-estragado', 'mediplan-avisos-fora', 'mediplan-owner', 'mediplan-sync-cursor', 'mediplan-synced'].filter((k) => localStorage.getItem(k));
    const d = JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}'); const itens = (d.shifts || []).length + (d.expenses || []).length + (d.investments || []).length;
    const r = indexedDB.open('mediplan-anexos'); r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => { try { const q = r.result.transaction('f').objectStore('f').count(); q.onsuccess = () => res({ ls, itens, notas: q.result }); } catch (e) { res({ ls, itens, notas: 0 }); } };
    r.onerror = () => res({ ls, itens, notas: 0 });
  }));
  ok(restoC.ls.length === 0 && restoC.itens === 0, 'sair da conta: nenhum dado nem resto no aparelho ' + JSON.stringify(restoC.ls));
  ok(await C.p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}').taxRateGeral ?? 15) === 15, 'sair da conta: imposto padrão volta para 15% (26/12/2026)');
  ok(restoC.notas === 0, 'sair da conta: notas fiscais guardadas no aparelho foram apagadas (' + restoC.notas + ')');
  ok(DB.size === antesSair && antesSair > 0, 'sair da conta não mexe na nuvem (' + DB.size + ' itens)');
  ok(await C.p.evaluate(() => !!document.querySelector('#auth-senha, .auth-card, input[type=password]')), 'depois de sair aparece a tela de entrar');
  ok(!C.erros.length, 'sair da conta sem erros ' + C.erros.join(' | ')); await C.ctx.close();
  // 5) excluir conta
  // conta antiga sem especialidade: a janela "Complete seu cadastro" fica na frente; fecha com "Agora não"
  const semPerfil = async (p) => { await p.evaluate(() => { const b = document.querySelector('#perfil-depois'); b && b.click(); }); await p.waitForTimeout(500); };
  await semPerfil(B.p);
  B.p.on('dialog', (d) => d.type() === 'prompt' ? d.accept('EXCLUIR') : d.accept());
  await B.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /engrenagem|Configura/i.test(x.getAttribute('aria-label') || '')); b && b.click(); });
  await B.p.waitForTimeout(800);
  await B.p.evaluate(() => { const r = [...document.querySelectorAll('button, [role=button]')].find((x) => /Nuvem e conta/.test(x.textContent)); r && r.click(); });
  await B.p.waitForTimeout(800);
  const temBotao = await B.p.$('#cc-excluir'); ok(!!temBotao, 'botão Excluir minha conta aparece');
  await B.p.evaluate(() => { window.__notas = Array.from({ length: 250 }, (_, i) => 'nota-' + i + '.pdf'); });
  if (temBotao) { await temBotao.click(); await B.p.waitForTimeout(1500); }
  ok(DB.size === 0, 'nuvem vazia depois de excluir');
  ok(await B.p.evaluate(() => (window.__notas || []).length === 0), 'apagou as 250 notas fiscais (mais de 100)');
  ok(await B.p.evaluate(() => /conta e seus dados foram excluídos/.test(document.body.innerText)), 'aviso de conta excluída');
  const resto = await B.p.evaluate(() => [localStorage.getItem('mediplan-data-v2'), localStorage.getItem('mediplan-sync-cursor'), localStorage.getItem('mediplan-owner')]);
  ok(resto.every((x) => !x || x === 'null' || !JSON.parse(x) || (JSON.parse(x).shifts || []).length === 0), 'aparelho limpo: ' + JSON.stringify(resto).slice(0, 120));
  // 6) excluir quando a parte do login falha: apaga os dados e avisa que o login ficou
  rpcFalha = true;
  await semPerfil(A.p);
  A.p.on('dialog', (d) => d.type() === 'prompt' ? d.accept('EXCLUIR') : d.accept());
  await A.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /engrenagem|Configura/i.test(x.getAttribute('aria-label') || '')); b && b.click(); });
  await A.p.waitForTimeout(800);
  await A.p.evaluate(() => { const r = [...document.querySelectorAll('button, [role=button]')].find((x) => /Nuvem e conta/.test(x.textContent)); r && r.click(); });
  await A.p.waitForTimeout(800);
  const botaoA = await A.p.$('#cc-excluir');
  if (botaoA) { await botaoA.click(); await A.p.waitForTimeout(1200); }
  ok(await A.p.evaluate(() => /login não/.test(document.body.innerText)), 'avisa que o login não foi apagado quando a função falha');
  ok(DB.size === 0, 'mesmo assim apagou os dados da nuvem');
  ok(!A.erros.length && !B.erros.length, 'sem erros na página ' + A.erros.concat(B.erros).join(' | '));
  
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); s.fechar();
})();
