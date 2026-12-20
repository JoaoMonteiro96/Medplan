process.env.TZ = "America/Bahia"; // mesmo relógio do navegador (depois das 21h de Brasília a máquina já está no dia seguinte)
// Foto da janela "Variação de hoje" (o dia de cada papel) para a página de apresentação: conheca/img/n-dia.jpg.
// Dados fictícios. Uso: node ferramentas/paginas/capturar-dia.cjs
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const P = [['PETR4', 'Ações', 300, 32, 37.9, 37.12], ['ITSA4', 'Ações', 800, 9.5, 11.02, 11.10], ['VALE3', 'Ações', 100, 58, 61.4, 62.9], ['MXRF11', 'FII', 900, 9.8, 9.71, 9.68], ['HGLG11', 'FII', 40, 155, 161.2, 159.9], ['KNRI11', 'FII', 30, 140, 148.3, 147.6], ['BOVA11', 'ETF', 50, 120, 128.4, 127.1]];
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  const d = dadosDeTeste('completo');
  d.investments = P.map(([t, c, q, pm], i) => ({ id: 'vd' + i, description: t, category: c, date: '2026-06-02', tipo: 'compra', qty: q, price: pm, amount: q * pm }));
  d.cotacoes = Object.assign({}, d.cotacoes || {}, Object.fromEntries(P.map((x) => [x[0], x[4]])), { __ANT: Object.fromEntries(P.map((x) => [x[0], { a: x[5], d: hoje }])), __centralEm: hoje + 'T17:35:00Z' });
  let sem = 7; const rnd = () => { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; };
  const INTRA = { d: hoje, t: Object.fromEntries(P.map(([t, , , , p, a]) => { const l = []; const n = 95; let v = a; for (let k = 0; k <= n; k++) { const alvo = a + (p - a) * (k / n); v = alvo + ((v - alvo) * 0.7) + (rnd() - 0.5) * Math.abs(p - a || a * 0.004) * 0.35; l.push([600 + k * 5, +(k === n ? p : v).toFixed(2)]); } return [t, l]; })) };
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', 'claro'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d.d)); localStorage.setItem('mediplan-intradia', JSON.stringify(d.i)); }, { d, i: INTRA });
  const p = await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2400); await p.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} *{scrollbar-width:none!important}' });
  await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Ativos'); b && b.click(); }); await p.waitForTimeout(800);
  await p.click('#cl-tot-dia'); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(__dirname, '..', '..', 'conheca', 'img', 'n-dia.jpg'), type: 'jpeg', quality: 88 });
  console.log('ok n-dia'); await nav.close(); s.close && s.close(); process.exit(0);
})();
