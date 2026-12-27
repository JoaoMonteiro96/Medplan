// Rodada de 27/12/2026: confirma (ou derruba) achados tirados só da leitura do código. Não é teste de aprovação:
// cada item imprime CONFIRMADO, NÃO CONFIRMADO ou NÃO TESTEI, com o que foi visto. Só dados fictícios.
// Os achados a, b, c, d, e, f, g e i foram consertados em 27/12/2026 e saíram daqui (quem confere os consertos é o
// consertos-dez27.cjs). Ficou só o h: o aviso "Nova versão" some quando outro aviso aparece (sugestão 20, ainda aberta).
// Uso: node ferramentas/testes/rodada-dez27.cjs
process.env.TZ = 'America/Bahia';
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const quais = process.argv[2] || 'h';
const diz = (l, achou, t) => console.log(`${l}) ${achou === null ? 'NÃO TESTEI' : achou ? 'CONFIRMADO' : 'NÃO CONFIRMADO'}: ${t}`);
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const H = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoPadrao: 30 };
const pl = (id, date, extra = {}) => ({ id, vinculoId: 'h1', date, payDate: mais(date, 30), prazoDias: 30, hours: 12, gross: 1500, periodo: 'SD', recebido: false, ...extra });
const base = (o = {}) => ({ vinculos: [H], shifts: [], expenses: [], contab: { modoApp: 'completo' }, taxRateGeral: 15, ...o });

(async () => {
  const s = await servidor(), nav = await chromium.launch();
  const abrir = async ({ dados, quando = '2026-12-27T10:00:00', w = 412, h = 915, extra = {}, nuvem = null }) => {
    const cel = w < 721;
    const c = await nav.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await c.addInitScript(([d, ex, nv]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo');
      if (nv) localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste' })); else localStorage.setItem('mediplan-cloud-skip', '1');
      Object.entries(ex).forEach(([k, v]) => localStorage.setItem(k, v)); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, extra, !!nuvem]);
    if (nuvem) { await c.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: nuvem.mock })); await c.route('https://mock.supabase.co/**', nuvem.rota); }
    await c.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => r.abort());
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url); await p.waitForTimeout(3300);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(300);
    return { c, p, erros };
  };
  const ler = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}')); };
  const aba = async (p, t) => { await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, t); await p.waitForTimeout(900); };
  const toque = async (p, re) => { const r = await p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); return !!b; }, re.source); await p.waitForTimeout(800); return r; };
  const impostos = async (p) => { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await toque(p, /^(Impostos|Contabilidade)/); await p.waitForTimeout(900); };
  const item = async (l, f) => { if (!quais.includes(l)) return; try { await f(); } catch (e) { diz(l, null, 'o roteiro parou: ' + e.message.split('\n')[0]); } };

  await item('h', async () => {
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-11-20')] }) });
    await A.p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'sallos-nova-versao', v: '999999999999' } }))); await A.p.waitForTimeout(600);
    const av = () => A.p.evaluate(() => (document.querySelector('.aviso') || {}).innerText || '');
    const a0 = (await av()).replace(/\s+/g, ' ');
    await toque(A.p, /^Sim$/); const a1 = (await av()).replace(/\s+/g, ' ');
    await A.p.clock.runFor(15000); await A.p.waitForTimeout(800); const a2 = (await av()).replace(/\s+/g, ' ');
    await aba(A.p, 'calendario'); await aba(A.p, 'inicio');
    await A.p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'sallos-versao', v: '999999999999' } }))); await A.p.waitForTimeout(600);
    const a3 = (await av()).replace(/\s+/g, ' ');
    await A.p.click('[aria-label="Configurações"]'); await A.p.waitForTimeout(700); const cfg = await A.p.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.offsetParent && /Atualizar/.test(b.textContent)));
    diz('h', /Nova versão/.test(a0) && !/Nova versão/.test(a2) && !/Nova versão/.test(a3) && !cfg, `antes: "${a0}" · depois do Sim: "${a1}" · 15 s depois: "${a2}" · nova resposta do service worker: "${a3}" · botão Atualizar nas Configurações: ${cfg}`); await A.c.close();
  });

  await nav.close(); s.fechar();
})();
