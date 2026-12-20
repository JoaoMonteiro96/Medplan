// Dados do aparelho protegidos (12/12/2026): dado estragado não é apagado em silêncio (fica uma cópia e aparece o aviso)
// e aparelho sem espaço avisa a pessoa em vez de perder a mudança calada.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) falhas++; };
(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  const novo = async (prep) => {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(prep.fn, prep.arg);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(srv.url); await p.waitForTimeout(3500); return { ctx, p, erros };
  };
  // 1) dado estragado
  let a = await novo({ fn: () => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', '{"shifts":[{"id":1,"gross":1000'); }, arg: null });
  let r = await a.p.evaluate(() => ({ copia: localStorage.getItem('mediplan-data-estragado'), aviso: (document.querySelector('.aviso') || {}).innerText || '' }));
  ok(!!r.copia && String((JSON.parse(r.copia) || {}).txt || '').includes('"gross":1000'), 'dado que não abre fica guardado numa cópia');
  ok(/não abriram/.test(r.aviso) && /Baixar cópia/.test(r.aviso), 'aparece o aviso com "Baixar cópia": ' + r.aviso.replace(/\s+/g, ' ').slice(0, 80));
  ok(a.erros.length === 0, 'sem erros na página ' + a.erros.join(' | ')); await a.ctx.close();
  // 2) lista que não é lista
  a = await novo({ fn: () => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify({ shifts: 'x', vinculos: [] })); }, arg: null });
  r = await a.p.evaluate(() => ({ copia: localStorage.getItem('mediplan-data-estragado'), aviso: (document.querySelector('.aviso') || {}).innerText || '' }));
  ok(!!r.copia && /não abriram/.test(r.aviso), 'lista com formato errado também guarda cópia e avisa');
  ok(a.erros.length === 0, 'sem erros na página ' + a.erros.join(' | ')); await a.ctx.close();
  // 3) aparelho sem espaço
  a = await novo({ fn: (d) => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }
    const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__cheio && k === 'mediplan-data-v2') { const e = new Error('cheio'); e.name = 'QuotaExceededError'; throw e; } return orig.call(this, k, v); }; }, arg: dadosDeTeste('completo') });
  await a.p.evaluate(() => { window.__cheio = true; });
  await a.p.evaluate(() => { const b = [...document.querySelectorAll('.hj-bt.v')].find((x) => x.offsetParent); if (b) b.click(); });
  await a.p.waitForTimeout(2500);
  r = await a.p.evaluate(() => [...document.querySelectorAll('.aviso')].map((x) => x.innerText).join(' | '));
  ok(/Sem espaço/.test(r) && /Tentar de novo/.test(r), 'sem espaço no aparelho: aparece o aviso com "Tentar de novo": ' + r.replace(/\s+/g, ' ').slice(0, 90));
  await a.p.evaluate(() => { window.__cheio = false; const b = [...document.querySelectorAll('.aviso button')].find((x) => /Tentar/.test(x.textContent)); if (b) b.click(); });
  await a.p.waitForTimeout(1500);
  const salvo = await a.p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); return (d.shifts || []).filter((s) => s.recebido).length + JSON.stringify(d).length; });
  ok(salvo > 0, 'com espaço de volta, "Tentar de novo" salva');
  ok(a.erros.length === 0, 'sem erros na página ' + a.erros.join(' | ')); await a.ctx.close();
  // 4) item vazio (null) dentro das listas: o app pula o item e abre com o resto (13/12/2026; antes não abria)
  a = await novo({ fn: (d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo');
    ['vinculos', 'shifts', 'presencas', 'expenses', 'recurringExpenses', 'investments', 'goals', 'oneOffIncomes', 'extraRecurringIncomes'].forEach((k) => { d[k] = [null].concat(d[k] || [], [null, 7, 'x']); });
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, arg: dadosDeTeste('completo') });
  r = await a.p.evaluate(() => ({ dock: !!document.querySelector('.dock, .dsb'), txt: document.body.innerText.length, copia: localStorage.getItem('mediplan-data-estragado'), aviso: [...document.querySelectorAll('.aviso')].map((x) => x.innerText).join(' | ') }));
  ok(r.dock && r.txt > 200 && !/não abriram/.test(r.aviso), 'item vazio nas listas: o app abre normalmente');
  ok(!r.copia, 'item vazio não é tratado como dado estragado');
  await a.p.evaluate(() => { const b = [...document.querySelectorAll('.dock button, .dock a')].find((x) => /Plantões/.test(x.textContent)); if (b) b.click(); }); await a.p.waitForTimeout(900);
  await a.p.evaluate(() => { const b = [...document.querySelectorAll('.dock button, .dock a')].find((x) => /Contas/.test(x.textContent)); if (b) b.click(); }); await a.p.waitForTimeout(900);
  await a.p.goto(srv.url + 'manifest.json'); await a.p.waitForTimeout(300);
  const limpo = await a.p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); return ['vinculos', 'shifts', 'expenses', 'investments'].map((k) => (d[k] || []).length + ':' + (d[k] || []).filter((x) => !x || typeof x !== 'object').length).join(' '); });
  ok(/^\d+:0 \d+:0 \d+:0 \d+:0$/.test(limpo) && !/^0:/.test(limpo), 'os itens bons continuam e os vazios saem da gravação: ' + limpo);
  ok(a.erros.length === 0, 'sem erros na página ' + a.erros.join(' | ')); await a.ctx.close();
  await nav.close(); srv.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
