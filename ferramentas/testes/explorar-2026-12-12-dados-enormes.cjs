// Exploratório (b), 12/12/2026: dados enormes (3.000 plantões, 2.000 despesas, 500 lançamentos de investimento).
// Mede tempo de abrir, troca de telas, salvar e o tamanho no localStorage (limite do navegador: cerca de 5 MB).
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const base = dadosDeTeste();
  const pad = (n) => String(n).padStart(2, '0');
  const hoje = new Date();
  const dia = (k) => { const d = new Date(hoje); d.setDate(d.getDate() - k); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const vs = base.vinculos.filter((v) => v.tipo === 'plantao').map((v) => v.id);
  const cats = ['mercado', 'moradia', 'lazer', 'saude', 'transporte'];
  const tick = ['ITSA4', 'PETR4', 'MXRF11', 'HGLG11', 'BOVA11', 'VALE3', 'BBAS3', 'KNRI11'];
  const N = { s: +(process.env.PLANT || 3000), e: +(process.env.DESP || 2000), i: +(process.env.INV || 500) };
  base.shifts = Array.from({ length: N.s }, (_, k) => ({ id: 'bs' + k, vinculoId: vs[k % vs.length], date: dia(Math.floor(k * 1800 / N.s)), gross: 1200 + (k % 7) * 100, hours: 12, periodo: k % 2 ? 'SN' : 'SD', recebido: k > 40, prazoDias: 30, obs: 'plantão de teste número ' + k }));
  base.expenses = Array.from({ length: N.e }, (_, k) => { const d = dia(Math.floor(k * 1800 / N.e)); return { id: 'be' + k, description: 'Despesa de teste ' + k, amount: 20 + (k % 90) * 3.37, category: cats[k % 5], date: d, dueDate: d, paid: k > 20 }; });
  base.investments = Array.from({ length: N.i }, (_, k) => { const t = tick[k % tick.length]; const q = 10 + (k % 20); const pr = 8 + (k % 40) * 0.77; return { id: t + k, description: t, category: t.endsWith('11') ? 'FII' : 'Ações', tipo: 'compra', qty: q, price: pr, amount: +(q * pr).toFixed(2), date: dia(Math.floor(k * 1800 / N.i)) }; });
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  const json = JSON.stringify(base);
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); try { localStorage.setItem('mediplan-data-v2', d); } catch (e) { localStorage.setItem('__erro_inicial', String(e)); } }, json);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  const t0 = Date.now(); await p.goto(s.url);
  await p.waitForSelector('.dock', { timeout: 60000 }); const tAbrir = Date.now() - t0;
  await p.addStyleTag({ content: '#splash{display:none!important}' });
  const tempos = {};
  for (const aba of ['calendario', 'faturamento', 'despesas', 'investimentos', 'contab']) { const t = Date.now(); await irPara(p, aba); await p.waitForTimeout(300); tempos[aba] = Date.now() - t - 1100; }
  // salvar: lança uma despesa pelo app e vê se grava
  const antes = await p.evaluate(() => (JSON.parse(localStorage.getItem('mediplan-data-v2')) || {}).expenses.length);
  await irPara(p, 'despesas'); await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Despesa.*Conta fixa/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(500);
  await p.click('text=Só este mês'); await p.fill('input[placeholder^="Ex: Aluguel"]', 'Despesa nova'); await p.fill('input[placeholder="0,00"]', '12345'); await p.click('text=Salvar despesa');
  const t1 = Date.now(); await p.waitForTimeout(1200);
  const info = await p.evaluate(() => { const r = localStorage.getItem('mediplan-data-v2'); let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + localStorage.getItem(k).length; } return { bytes: r.length, totalChars: n, exp: JSON.parse(r).expenses.length, erroIni: localStorage.getItem('__erro_inicial') }; });
  if (info.exp !== antes + 1) falhas.push(`despesa nova não salvou (${antes} -> ${info.exp})`);
  // com a nuvem ligada o app guarda também 'mediplan-synced' (cada item como texto dentro de texto): estimativa do tamanho
  const sinc = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); const sort = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, kk) => { o[kk] = v[kk]; return o; }, {}) : v); const s = {}; ['vinculos', 'shifts', 'presencas', 'extraRecurringIncomes', 'expenses', 'recurringExpenses', 'investments', 'goals', 'oneOffIncomes'].forEach((c) => { s[c] = {}; (d[c] || []).forEach((x) => { s[c][String(x.id)] = JSON.stringify(x, sort); }); }); return JSON.stringify(s).length; });
  console.log('estimativa mediplan-synced (caracteres):', sinc, '| total com nuvem (MB de caracteres):', +((info.totalChars + sinc) / 1048576).toFixed(2), '| limite Chrome ~5 MB');
  console.log(JSON.stringify({ N, abrirMs: tAbrir, trocaTelaMs: tempos, dadosKB: Math.round(info.bytes / 1024), localStorageTotalMB: +(info.totalChars * 2 / 1048576).toFixed(2), caracteresMB: +(info.totalChars / 1048576).toFixed(2), erroIni: info.erroIni }));
  console.log('erros de página:', erros);
  await nav.close(); s.fechar();
  console.log(falhas.length ? 'FALHAS: ' + falhas.join(' | ') : 'Tudo certo');
  process.exit(falhas.length || erros.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
