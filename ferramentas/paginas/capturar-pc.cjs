process.env.TZ = "America/Bahia"; // mesmo relógio do navegador (depois das 21h de Brasília a máquina já está no dia seguinte)
// Fotos do computador para a página de apresentação (dados fictícios):
//   conheca/img/pc-entra-sai.jpg  "O dinheiro do mês, semana a semana" + "Próximos lançamentos" (Início)
//   conheca/img/cel-entra-sai.jpg e cel-cartao.jpg: as mesmas duas, tiradas numa tela estreita, para quem abre a página no celular
//   conheca/img/pc-cartao.jpg     Despesas com a fatura do cartão aberta, gastos separados por categoria
// Uso: node ferramentas/paginas/capturar-pc.cjs
const path = require('path'); const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const IMG = path.join(__dirname, '..', '..', 'conheca', 'img');
const ITENS = [['PAO DE ACUCAR', 612.4, 'mercado'], ['CARREFOUR', 488.9, 'mercado'], ['IFD*RESTAURANTE SABOR', 186.5, 'restaurante'], ['OUTBACK', 342, 'restaurante'], ['POSTO SHELL', 310, 'transporte'], ['UBER* TRIP', 96.8, 'transporte'], ['DROGASIL', 154.3, 'saude'], ['NETFLIX', 55.9, 'assinaturas'], ['SPOTIFY', 21.9, 'assinaturas'], ['AMAZON BR', 389.9, 'compras'], ['SMART FIT', 129.9, 'academia'], ['PETZ', 210, 'pets'], ['LATAM AIR', 1480, 'viagem'], ['RENNER', 402.5, 'compras']];
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  const d = dadosDeTeste('completo');
  d.expenses.forEach((e) => { if (e.category === 'cartao') { const dt = e.dueDate || e.date; e.itens = ITENS.map(([n, v, c]) => ({ d: n, v, dt, c })); e.amount = Math.round(ITENS.reduce((a, x) => a + x[1], 0) * 100) / 100; } });
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); const mk = new Date().toISOString().slice(0, 7);
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-retro-visto': '2026' }).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} *{animation:none!important;transition:none!important}' });
  const caixa = (re) => p.evaluate((r) => { const h = [...document.querySelectorAll('.card, .day-panel')].filter((c) => c.offsetParent && new RegExp(r).test((c.querySelector('h3, .card-title, .day-panel-title') || {}).textContent || '')); const c = h[0]; if (!c) return null; const b = c.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; }, re);
  const foto = async (nome, a, b = a) => { const x = Math.min(a.x, b.x) - 12, y = Math.min(a.y, b.y) - 6; const r = Math.max(a.x + a.w, b.x + b.w) + 12, f = Math.max(a.y + a.h, b.y + b.h) + 14; await p.screenshot({ path: path.join(IMG, nome), type: 'jpeg', quality: 88, fullPage: true, clip: { x, y, width: r - x, height: f - y } }); console.log('ok', nome); };
  const a = await caixa('semana a semana'), b = await caixa('Próximos lançamentos');
  if (a && b) await foto('pc-entra-sai.jpg', a, b); else console.log('faltou Início', a, b);
  await p.evaluate(() => [...document.querySelectorAll('.dsb-i[data-tab="despesas"]')].find((x) => x.offsetParent).click()); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = document.querySelector('[data-fat-open]'); b && b.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('[data-fat-open]').length);
  const c = await caixa('Todas as contas');
  if (c) await foto('pc-cartao.jpg', c); else console.log('faltou Despesas');
  // semana a semana sozinho, numa janela menor (a letra fica maior na foto do celular)
  await p.evaluate(() => [...document.querySelectorAll('.dsb-i')].find((x) => x.offsetParent && /Hoje|Início/.test(x.textContent)).click()); await p.setViewportSize({ width: 1200, height: 1000 }); await p.waitForTimeout(1200);
  const a3 = await caixa('semana a semana'); console.log('largura do quadro', a3 && Math.round(a3.w)); if (a3) await foto('cel-entra-sai.jpg', a3);
  // versões para o celular: tela estreita, letra legível
  const ctx2 = await nav.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx2.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); const mk = new Date().toISOString().slice(0, 7);
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-retro-visto': '2026' }).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const q = await ctx2.newPage(); await q.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await q.goto(s.url); await q.waitForTimeout(2600); await q.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} .dock{display:none!important} *{animation:none!important;transition:none!important}' });
  const caixa2 = (re) => q.evaluate((r) => { const c = [...document.querySelectorAll('.card, .day-panel')].filter((c) => c.offsetParent && new RegExp(r).test((c.querySelector('h3, .card-title, .day-panel-title') || {}).textContent || ''))[0]; if (!c) return null; const b = c.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; }, re);
  const foto2 = async (nome, a) => { await q.screenshot({ path: path.join(IMG, nome), type: 'jpeg', quality: 88, fullPage: true, clip: { x: Math.max(0, a.x - 8), y: a.y - 6, width: Math.min(430, a.w + 16), height: a.h + 14 } }); console.log('ok', nome); };
  await q.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Contas/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(1500);
  await q.evaluate(() => { const b = document.querySelector('[data-fat-open]'); b && b.click(); }); await q.waitForTimeout(600);
  const c2 = await caixa2('Todas as contas'); if (c2) await foto2('cel-cartao.jpg', c2); else console.log('celular: sem Todas as contas');
  await nav.close(); process.exit(0);
})();
