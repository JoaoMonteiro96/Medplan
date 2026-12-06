// Renda fixa com saldo de hoje: (1) digitar saldo e rendimento no título (o investido fica igual ao da corretora);
// (2) colar o texto dos cartões da corretora (formato da XP, valores inventados) no Importar e conferir saldo, rendimento e vencimento.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
const TEXTO = ['Tesouro Selic 2029', 'Tesouro Direto - Pós-Fixado', 'Risco Baixo 1', 'Saldo R$ 12.345,67', 'Rendimento ▲ R$ 1.234,56', 'Rentabilidade (12M) ▲ 14,00%', 'Vencimento 01/03/2029', 'Resgatar Investir',
  'NTN-B1', 'Tesouro Direto - Inflação', 'Saldo R$ 8.000,00', 'Rendimento ▲ R$ 500,00', 'Vencimento 15/12/2040',
  'Tesouro IPCA+ com', 'Juros Semestrais 2035', 'Tesouro Direto - Inflação', 'Saldo R$ 2.000,00', 'Rendimento ▼ R$ -50,00', 'Vencimento 15/05/2035'].join('\n');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  d.investments.push({ id: 'edu', description: 'Tesouro Educa+ 2036', category: 'Renda Fixa', tipo: 'compra', qty: 0, price: 0, amount: 7000, date: '2026-05-01', posicaoInicial: true }); // a XP mostra como NTN-B1 2040
  const ctx = await nav.newContext({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  const dados = async () => JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2')));
  // saldo mais novo de cada título (lançamentos de saldo)
  const saldoDe = (x, desc) => { const l = x.investments.filter((i) => i.description === desc && i.saldoRF !== undefined).sort((a, b) => (a.date + (a.em || 0)).localeCompare(b.date + (b.em || 0))); const u = l[l.length - 1]; return u ? { v: u.saldoRF, c: u.base, venc: u.venc } : null; };
  const mais = async (t) => { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.evaluate((t) => document.querySelector(`.dk-item[data-tab="${t}"]`).click(), t); await p.waitForTimeout(800); };
  // 1) à mão
  await mais('investimentos');
  await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /Ativos/.test(b.textContent)).click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-asset="Tesouro IPCA+"] .ac-top').click()); await p.waitForTimeout(300);
  await p.fill('[data-rf-saldo] input', '7845650'); await p.fill('[data-rf-rend] input', '900000'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-rf-bar]').scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, 'rf-manual.png') });
  await p.click('[data-rf-salvar]'); await p.waitForTimeout(700);
  let x = await dados(); const rf = saldoDe(x, 'Tesouro IPCA+');
  const inv = x.investments.filter((i) => i.description === 'Tesouro IPCA+').reduce((a, i) => a + (i.tipo === 'ajuste' ? Number(i.ajuste || 0) : Number(i.amount)), 0);
  if (!rf || rf.v !== 78456.5 || Math.abs(inv - 69456.5) > 0.01) falhas.push('à mão: ' + JSON.stringify({ rf, inv }));
  const val = await p.evaluate(() => document.querySelector('[data-asset="Tesouro IPCA+"] .tb-s b').textContent);
  if (!/78\.456,50/.test(val)) falhas.push('valor do título não virou o saldo: ' + val);
  // 2) colar o texto da corretora
  await mais('importar');
  await p.click('#src-carteira'); await p.waitForTimeout(200); await p.click('[data-fonte="colar"]'); await p.waitForTimeout(200);
  await p.fill('.cart-colar', TEXTO); await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Ler lista').click()); await p.waitForTimeout(500);
  const linhas = await p.$$eval('.ci-row', (r) => r.map((y) => y.getAttribute('data-tk')));
  const esperado = ['Tesouro Selic 2029', 'NTN-B1 2040', 'Tesouro IPCA+ com Juros Semestrais 2035'];
  const reconhece = await p.evaluate(() => document.querySelector('[data-tk="NTN-B1 2040"] .ci-tk small').textContent);
  if (!/Educa\+ 2036/.test(reconhece)) falhas.push('NTN-B1 2040 não reconheceu o Educa+ 2036: ' + reconhece);
  if (JSON.stringify(linhas) !== JSON.stringify(esperado)) falhas.push('lidos: ' + linhas.join(', '));
  await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.screenshot({ path: path.join(OUT, 'rf-colar.png') });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Adicionar \d/.test(b.textContent.trim())).click()); await p.waitForTimeout(700);
  x = await dados();
  const r1 = saldoDe(x, 'Tesouro Selic 2029'), r3 = saldoDe(x, 'Tesouro IPCA+ com Juros Semestrais 2035');
  if (!r1 || r1.v !== 12345.67 || r1.c !== 11111.11 || r1.venc !== '2029-03-01') falhas.push('Selic: ' + JSON.stringify(r1));
  if (!r3 || r3.v !== 2000 || r3.c !== 2050) falhas.push('rendimento negativo: ' + JSON.stringify(r3));
  const edu = saldoDe(x, 'Tesouro Educa+ 2036');
  if (!edu || edu.v !== 8000 || edu.c !== 7500) falhas.push('Educa+: ' + JSON.stringify(edu));
  if (x.investments.some((i) => /^NTN-B1/.test(i.description))) falhas.push('criou NTN-B1 duplicado');
  // desfazer a importação devolve o saldo anterior
  p.on('dialog', (dg) => dg.accept());
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((y) => y.offsetParent && /^Desfazer$/i.test(y.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(600);
  x = await dados();
  if (saldoDe(x, 'Tesouro Educa+ 2036') || x.investments.some((i) => i.description === 'Tesouro Selic 2029')) falhas.push('desfazer deixou o saldo do print');
  if (!saldoDe(x, 'Tesouro IPCA+')) falhas.push('desfazer apagou o saldo digitado antes');
  // outro aparelho regrava as cotações (sem saber do saldo): o saldo continua
  await p.goto(s.url + 'manifest.json'); // app fechado (ao fechar, ele grava o que tem na tela)
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.cotacoes = { ITSA4: 11 }; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); });
  await p.goto(s.url); await p.waitForTimeout(2200);
  x = await dados();
  if (!saldoDe(x, 'Tesouro IPCA+') || saldoDe(x, 'Tesouro IPCA+').v !== 78456.5) falhas.push('cotações regravadas apagaram o saldo');
  // formato antigo (cotacoes.__RF) vira lançamento de saldo
  await p.goto(s.url + 'manifest.json');
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.cotacoes.__RF = { 'Tesouro Educa+ 2036': { v: 7300, c: 7000, d: '2026-12-01', venc: '2040-12-15' } }; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); });
  await p.goto(s.url); await p.waitForTimeout(2500);
  x = await dados();
  const mig = saldoDe(x, 'Tesouro Educa+ 2036');
  if (!mig || mig.v !== 7300 || x.cotacoes.__RF) falhas.push('migração do formato antigo: ' + JSON.stringify({ mig, rf: x.cotacoes.__RF }));
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
