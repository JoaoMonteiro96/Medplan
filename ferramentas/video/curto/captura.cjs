process.env.TZ = "America/Bahia"; // mesmo relógio do navegador (depois das 21h de Brasília a máquina já está no dia seguinte)
// Fotos das telas para o vídeo curto (até 2 min). Dados fictícios. Uso: node ferramentas/video/curto/captura.cjs
// Celular 390 x 844 em dobro; computador 1440 x 900. Saída em ferramentas/video/curto/cap/ + pontos.json (onde tocar).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, dadosDeTeste } = require('../../comum.cjs');
const O = path.join(__dirname, 'cap'); fs.mkdirSync(O, { recursive: true });
// 20/12/2026: dois hospitais com atraso (Quem me deve), UPA à noite (lua) e um plantão de 24h, para o calendário com sigla
const seed = dadosDeTeste('completo', (x) => {
  const pl = (data, v) => x.shifts.find((s) => s.date === data && s.vinculoId === v);
  x.shifts.forEach((s) => { if (s.id === 'up1' || s.id === 'up2') s.recebido = false; });
  for (const [data, v] of [['2026-11-14', 'v3'], ['2026-11-16', 'v3'], ['2026-11-17', 'v5']]) { const s = pl(data, v); if (s) { s.recebido = false; delete s.recebidoEm; } }
  x.shifts.forEach((s) => { if (s.date >= '2026-11-01') s.periodo = s.vinculoId === 'v5' ? 'SN' : 'SD'; });
  const v24 = pl('2026-11-26', 'v4'); if (v24) { delete v24.periodo; v24.hours = 24; v24.gross = v24.gross * 2; }
});
const T = {};
const CSS = '#splash{display:none!important} .aviso{display:none!important} *{scrollbar-width:none!important;caret-color:transparent!important} *,*::before,*::after{animation:none!important;transition:none!important}';
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  const mk = async (opt, extra = {}) => {
    const ctx = await nav.newContext({ ...opt, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, ex]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); const mk = new Date().toISOString().slice(0, 7); const h0 = new Date(); const ant = new Date(h0.getFullYear(), h0.getMonth() - 1, 1); const mAnt = ant.getFullYear() + '-' + String(ant.getMonth() + 1).padStart(2, '0');
      Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-resumo-visto': mAnt, 'mediplan-retro-visto': String(new Date().getFullYear() - (new Date().getMonth() === 0 ? 1 : 0)), ...ex }).forEach(([k, v]) => localStorage.setItem(k, v));
      localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [seed, extra]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    // dividendos de exemplo (sem chamar a internet): FII todo mês, ações e ETF a cada 3 meses
    await p.route('**/functions/v1/proventos**', (r) => { const t = new URL(r.request().url()).searchParams.get('t') || ''; const fii = /11$/.test(t); const h = new Date(); const out = [];
      for (let k = -1; k < 12; k++) { if (!fii && k % 3) continue; const dc = new Date(h.getFullYear(), h.getMonth() - k, 8); const pg = new Date(dc.getTime() + 10 * 864e5);
        out.push({ data_com: dc.toISOString().slice(0, 10), pagamento: pg.toISOString().slice(0, 10), valor: fii ? 1.1 : 0.42, tipo: fii ? 'RENDIMENTO' : 'DIVIDENDO', ref: '' }); }
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ nome: t, proventos: out }) }); });
    await p.goto(s.url); await p.waitForTimeout(2800); await p.addStyleTag({ content: CSS }); await p.waitForTimeout(300); return p;
  };
  const shot = async (p, n, o = {}) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(O, n + '.jpg'), type: 'jpeg', quality: 90, ...o }); console.log('ok', n); };
  const caixa = async (p, sel) => { try { return await p.locator(sel).first().evaluate((el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }); } catch (e) { console.log('sem', sel); return null; } };
  const yDe = (p, sel) => p.evaluate((q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect().top + scrollY : 0; }, sel);
  const topo = (p) => p.evaluate(() => scrollTo(0, 0));
  const texto = (p, re, sel = 'button, a') => p.evaluate(([r, q]) => { const b = [...document.querySelectorAll(q)].find((x) => x.offsetParent && new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, [re, sel]);
  const fechar = async (p) => { await p.keyboard.press('Escape').catch(() => {}); await p.evaluate(() => { const b = document.querySelector('.sheet-backdrop'); if (b) b.click(); }); await p.waitForTimeout(400); };
  const mais = async (p, re) => { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await texto(p, re); await p.waitForTimeout(900); await topo(p); };
  // ===== CELULAR =====
  const m = await mk({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    { 'mediplan-menos-plantoes': JSON.stringify({ taxa: 12, patrimonio: 420000, plantao: 2000, qtd: 24, gasto: 20000, aporte: 15000 }) });
  const full = async (n) => { await topo(m); await shot(m, n); await m.locator('.topbar2').first().screenshot({ path: path.join(O, n + '-top.png') }); await m.evaluate(() => document.querySelectorAll('.dock,.topbar2').forEach((e) => (e.style.visibility = 'hidden'))); await shot(m, n + '-full', { fullPage: true });
    await m.evaluate(() => document.querySelectorAll('.dock,.topbar2').forEach((e) => (e.style.visibility = ''))); T[n + '-h'] = await m.evaluate(() => document.documentElement.scrollHeight); };
  await m.locator('.dock').first().screenshot({ path: path.join(O, 'm-dock.png'), omitBackground: true }); T.mdock = await caixa(m, '.dock');
  await m.locator('.topbar2').first().screenshot({ path: path.join(O, 'm-top.png') }); T.mtop = await caixa(m, '.topbar2');
  T.mnovo = await caixa(m, '.dk-novo'); T.mmais = await caixa(m, '.dk-btn[aria-label="Mais seções"]');
  await full('m-hoje');
  // Agenda: tocar num dia, lançar plantão com um toque
  await m.click('.dock .dk-btn[data-tab="calendario"]'); await m.waitForTimeout(900); await topo(m); await shot(m, 'm-cal');
  T['m-dock-cal'] = await caixa(m, '.dock .dk-btn[data-tab="calendario"]');
  // um dia livre daqui a pelo menos 2 dias (sem etiqueta de plantão), para a cena de lançar
  const livre = await m.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell.fut')].filter((x) => !x.querySelector('.cal-tag')); const n = c.map((x) => Number((x.querySelector('.cal-day-num') || {}).textContent)); return n[1] || n[0] || 28; });
  console.log('dia livre', livre);
  const dia = m.locator('.cal-cell.fut', { has: m.locator('.cal-day-num', { hasText: new RegExp('^' + livre + '$') }) }).last();
  T['m-cal-dia'] = await dia.evaluate((el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }).catch(() => null); await dia.click(); await m.waitForTimeout(700); if (await m.$('#dia-lancar-mais')) { await m.click('#dia-lancar-mais'); await m.waitForTimeout(500); } await shot(m, 'm-cal-sheet');
  T['m-rapido'] = await caixa(m, '.dia-rap-b[data-rapido="Hospital Central"]');
  await m.locator('.dia-rap-b[data-rapido="Hospital Central"]').first().click().catch(() => console.log('sem rapido')); await m.waitForTimeout(600);
  await m.addStyleTag({ content: '.aviso{display:flex!important}' }); await shot(m, 'm-cal-lancado'); await m.addStyleTag({ content: '.aviso{display:none!important}' });
  await fechar(m); await topo(m);
  // Sallos Voice (15/12/2026): a escala numa frase, lida pelas regras do aparelho (sem IA)
  await m.waitForFunction(() => window.__voz, null, { timeout: 15000 }).catch(() => {});
  await m.locator('button[aria-label="Novo lançamento"]:visible').first().click(); await m.waitForTimeout(500);
  await m.click('#add-falar'); await m.waitForSelector('#voz-sheet', { timeout: 8000 }); await m.waitForTimeout(400);
  await m.fill('#voz-txt', 'faço SD quinzenal na UPA Norte a partir de segunda e SN toda sexta no Hospital Central');
  await m.locator('#voz-txt').blur().catch(() => {}); await shot(m, 'm-voz-txt'); T['m-voz-entender'] = await caixa(m, '#voz-entender');
  await m.click('#voz-entender'); await m.waitForTimeout(1200); await shot(m, 'm-voz');
  await fechar(m); await fechar(m); await topo(m);
  // Recebimentos e Cobrar
  await texto(m, '^Recebimentos'); await m.waitForTimeout(800); await full('m-receb'); T['m-receb-tab'] = await caixa(m, '.grupo-seg button:nth-child(2), button:has-text("Recebimentos")');
  // Quem me deve (20/12/2026): o hospital que mais atrasou aberto, com Cobrar pelo WhatsApp
  await m.click('.dk-btn[aria-label="Mais seções"]'); await m.waitForTimeout(450); await m.evaluate(() => { const b = document.querySelector('.dk-sheet [data-tab="deve"]'); if (b) b.click(); }); await m.waitForTimeout(900);
  await m.evaluate(() => { const h = document.querySelector('#qdt-lista .qdt-cab'); if (h) h.click(); }); await m.waitForTimeout(500); await topo(m);
  await full('m-deve'); T['m-cobrar'] = await caixa(m, '.qdt-cobrar');
  await m.locator('.qdt-cobrar').first().click().catch(() => console.log('sem cobrar')); await m.waitForTimeout(600);
  await m.fill('#cob-num', '(11) 90000-0000').catch(() => {}); await m.locator('#cob-num').blur().catch(() => {}); await shot(m, 'm-cob'); T['m-cob-enviar'] = await caixa(m, '#cob-enviar');
  await fechar(m);
  // Contas
  await m.click('.dock .dk-btn[data-tab="despesas"]'); await m.waitForTimeout(900); await full('m-contas'); T['m-dock-contas'] = await caixa(m, '.dock .dk-btn[data-tab="despesas"]');
  // Impostos
  await mais(m, '^(Impostos|Contabilidade)'); await full('m-impostos');
  // Investimentos
  await mais(m, '^Investimentos'); await full('m-inv');
  await m.click('.inv-tabs [data-aba="dividendos"]'); await m.waitForTimeout(900); await full('m-div');
  await m.click('.inv-tabs [data-aba="ativos"]'); await m.waitForTimeout(700); await full('m-ativos');
  // Metas: Quando posso dar menos plantões
  await mais(m, '^Metas'); await full('m-metas'); T['m-menos-y'] = await yDe(m, '[data-menos-plantoes]');
  // Importar
  await mais(m, '^Importar'); await full('m-importar');
  // Configurações (nuvem)
  T['m-gear'] = await caixa(m, '.topbar2 .tb-gear'); await m.click('.topbar2 .tb-gear').catch(() => {}); await m.waitForTimeout(900); await full('m-config');
  // Guia de abertura (pessoa nova, 2ª versão de 15/12/2026)
  { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', 'claro'); });
    const g = await ctx.newPage(); await g.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await g.goto(s.url); await g.waitForTimeout(2800); await g.addStyleTag({ content: '#splash{display:none!important} *{scrollbar-width:none!important}' });
    T['m-guia-seguir'] = await caixa(g, '.bv-seguir');
    for (let i = 1; i <= 5; i++) { await shot(g, 'm-guia-' + i); await g.click('.bv-seguir').catch(() => {}); await g.waitForTimeout(700); }
    await ctx.close(); }
  // ===== COMPUTADOR =====
  const d = await mk({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const go = async (t) => { await d.click(`.dsb-i[data-tab="${t}"]`); await d.waitForTimeout(1000); await topo(d); };
  await shot(d, 'd-inicio'); await shot(d, 'd-inicio-full', { fullPage: true });
  await go('calendario'); await shot(d, 'd-cal');
  await go('investimentos'); await shot(d, 'd-inv'); await shot(d, 'd-inv-full', { fullPage: true });
  await d.click('.inv-tabs [data-aba="ativos"]'); await d.waitForTimeout(800); await shot(d, 'd-ativos');
  await go('contabilidade'); await shot(d, 'd-contab');
  await go('faturamento'); await shot(d, 'd-fat');
  // análise completa: a foto da página de apresentação (node ferramentas/paginas/capturar-telas.cjs simula os dados da B3)
  const anl = path.join(__dirname, '..', '..', '..', 'conheca', 'img', 'n-analise.jpg'); if (fs.existsSync(anl)) fs.copyFileSync(anl, path.join(O, 'm-analise.jpg'));
  fs.writeFileSync(path.join(__dirname, 'pontos.json'), JSON.stringify(T, null, 1));
  await nav.close(); s.fechar ? s.fechar() : s.close && s.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
