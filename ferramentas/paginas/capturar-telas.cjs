process.env.TZ = "America/Bahia"; // mesmo relógio do navegador (depois das 21h de Brasília a máquina já está no dia seguinte)
// Fotos das telas para a página de apresentação (conheca/img/n-*.jpg), com dados fictícios.
// Celular de 390 x 844 em dobro (780 x 1688), sem cortes. Uso: node ferramentas/paginas/capturar-telas.cjs
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const DEST = path.join(__dirname, '..', '..', 'conheca', 'img');
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  // 20/12/2026: para as fotos terem o que mostrar: dois hospitais com atraso (Quem me deve), UPA à noite (lua) e um plantão de 24h
  const d = dadosDeTeste('completo', (b) => {
    const pl = (data, v) => b.shifts.find((x) => x.date === data && x.vinculoId === v);
    for (const [data, v] of [['2026-11-14', 'v3'], ['2026-11-16', 'v3'], ['2026-11-17', 'v5']]) { const x = pl(data, v); if (x) { x.recebido = false; delete x.recebidoEm; } }
    b.shifts.forEach((x) => { if (x.vinculoId === 'v5' && x.date >= '2026-11-01') x.periodo = 'SN'; else if (x.date >= '2026-11-01') x.periodo = 'SD'; });
    const v24 = pl('2026-11-26', 'v4'); if (v24) { delete v24.periodo; v24.hours = 24; v24.gross = v24.gross * 2; }
  });
  await ctx.addInitScript(([d]) => {
    if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
    const mk = new Date().toISOString().slice(0, 7);
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-resumo-visto': (() => { const a = new Date(); a.setDate(1); a.setMonth(a.getMonth() - 1); return a.toISOString().slice(0, 7); })(), 'mediplan-retro-visto': String(new Date().getFullYear()), 'mediplan-menos-plantoes': JSON.stringify({ taxa: 12, patrimonio: 420000, plantao: 2000, qtd: 24, gasto: 20000, aporte: 15000 }) }).forEach(([k, v]) => localStorage.setItem(k, v));
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
  }, [d]);
  const p = await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2800);
  await p.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} *{scrollbar-width:none!important} [data-anl="sem-login"]{display:none!important}' });
  const foto = async (nome) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(DEST, nome + '.jpg'), type: 'jpeg', quality: 88 }); console.log('ok', nome); };
  const tocar = (re) => p.evaluate((r) => { const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, re);
  // Hoje
  await p.evaluate(() => window.scrollTo(0, 0)); await foto('n-hoje');
  // Plantões › Recebimentos
  await irPara(p, 'calendario'); await foto('n-agenda');
  await tocar('^Recebimentos'); await p.waitForTimeout(600); await foto('n-recebimentos');
  // Quem me deve (20/12/2026): pelo menu Mais
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.querySelector('.dk-sheet [data-tab="deve"]'); if (b) b.click(); }); await p.waitForTimeout(900);
  await p.evaluate(() => { const h = document.querySelector('#qdt-lista .qdt-h'); if (h) h.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => window.scrollTo(0, 0)); await foto('n-deve');
  await irPara(p, 'calendario'); await p.waitForTimeout(400);
  // Férias (no calendário)
  await tocar('^Agenda'); await p.waitForTimeout(500);
  await p.click('#cal-ferias').catch(() => {}); await p.waitForTimeout(900); await foto('n-ferias');
  await p.keyboard.press('Escape').catch(() => {}); await p.evaluate(() => { const b = document.querySelector('.sheet-backdrop'); if (b) b.click(); }); await p.waitForTimeout(400);
  // Contas
  await irPara(p, 'despesas'); await p.evaluate(() => window.scrollTo(0, 0)); await foto('n-contas');
  // Impostos
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  await tocar('^(Impostos|Contabilidade)'); await p.waitForTimeout(800); await p.evaluate(() => window.scrollTo(0, 0)); await foto('n-impostos');
  // Investimentos
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  await tocar('^Investimentos'); await p.waitForTimeout(900); await p.evaluate(() => window.scrollTo(0, 0)); await foto('n-investimentos');
  // Análise completa de um FII (indicadores e preços de exemplo, sem chamar a internet)
  await p.route('**/functions/v1/fundamentos**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ticker: 'HGLG11', tipo: 'fii', data: '2026-10-01', pvp: 0.89, vpCota: 165.02, dy12: 0.092, dy1: 0.008, cotistas: 633787, patrimonio: 7.66e9, tipoFii: 'tijolo', gestao: 'Ativa' }) }));
  await p.route('**/rest/v1/precos_hist**', (r) => { const q = new URL(r.request().url()).searchParams; if (Number(q.get('offset') || 0) > 0) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const out = []; let v = 150, sd = 7; const rnd = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }; const dt = new Date(Date.now() - 1830 * 864e5);
    while (dt < new Date(Date.now() - 864e5)) { dt.setDate(dt.getDate() + 1); if (dt.getDay() === 0 || dt.getDay() === 6) continue; v = Math.max(130, Math.min(180, v + (rnd() - 0.48) * 1.4)); out.push({ data: dt.toISOString().slice(0, 10), fechamento: +v.toFixed(2), maxima: +(v + 1).toFixed(2), minima: +(v - 1).toFixed(2) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(out) }); });
  await p.route('**/functions/v1/proventos**', (r) => { const out = []; const h = new Date(); for (let k = 0; k < 12; k++) { const dc = new Date(h.getFullYear(), h.getMonth() - k, 10); out.push({ data_com: dc.toISOString().slice(0, 10), pagamento: new Date(dc.getTime() + 9 * 864e5).toISOString().slice(0, 10), valor: 1.1, tipo: 'RENDIMENTO', ref: '' }); }
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ nome: 'FII HGLG PAX', proventos: out }) }); });
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Ativos'); if (b) b.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('.cl-tab .cl-head[aria-expanded="false"]').forEach((b) => b.click())); await p.waitForTimeout(300);
  await p.evaluate(() => { const a = document.querySelector('[data-asset="HGLG11"] .ac-top') || document.querySelector('[data-asset="HGLG11"]'); if (a) a.click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => { const b = document.querySelector('[data-analise="HGLG11"]'); if (b) b.click(); }); await p.waitForTimeout(1800);
  await p.evaluate(() => { const el = document.querySelector('.anl'); const s = el && el.querySelector('.anl-ind'); if (s) el.scrollTo(0, Math.max(0, s.offsetTop - 330)); }); await foto('n-analise');
  // Metas: Quando posso dar menos plantões
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  await tocar('^Metas'); await p.waitForTimeout(900);
  await p.evaluate(() => { const c = document.querySelector('[data-menos-plantoes]'); if (c) scrollTo(0, c.getBoundingClientRect().top + scrollY - 70); }); await foto('n-menos');
  // Computador: Início (1440 x 900)
  const pc = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await pc.addInitScript(([d]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); const mk = new Date().toISOString().slice(0, 7);
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-resumo-visto': (() => { const a = new Date(); a.setDate(1); a.setMonth(a.getMonth() - 1); return a.toISOString().slice(0, 7); })() }).forEach(([k, v]) => localStorage.setItem(k, v));
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d]);
  const q = await pc.newPage(); await q.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await q.goto(s.url); await q.waitForTimeout(2800);
  await q.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} *{scrollbar-width:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  await q.waitForTimeout(500); await q.screenshot({ path: path.join(DEST, 'pc-inicio.jpg'), type: 'jpeg', quality: 86 }); console.log('ok pc-inicio');
  await nav.close(); s.fechar();
})();
