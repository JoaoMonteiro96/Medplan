// Exploratório (c), 12/12/2026: localStorage corrompido ou cheio. O app abre? Perde dado? Avisa?
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const achados = [];
  const abrir = async (init) => {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(init);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2800);
    return { ctx, p, erros };
  };
  const base = (extra) => `if (sessionStorage.getItem('t')) { } else { sessionStorage.setItem('t','1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip','1'); localStorage.setItem('mediplan-uso-off','1'); localStorage.setItem('mediplan-guia','antigo'); ${extra} }`;
  const vivo = (p) => p.evaluate(() => ({ dock: !!document.querySelector('.dock, .dsb'), corpo: document.body.innerText.length, tela: document.body.innerText.slice(0, 120).replace(/\s+/g, ' ') }));

  // 1) JSON quebrado
  const quebrado = '{"vinculos":[{"id":"v1","nome":"Hospital X","tipo":"plantao"}],"shifts":[{"id":"s1","vin';
  { const { ctx, p, erros } = await abrir(base(`localStorage.setItem('mediplan-data-v2', ${JSON.stringify(quebrado)});`));
    const v = await vivo(p); await p.waitForTimeout(1500);
    const depois = await p.evaluate(() => localStorage.getItem('mediplan-data-v2'));
    const bkp = await p.evaluate(() => Object.keys(localStorage).filter((k) => /data|backup|corromp/i.test(k)));
    achados.push({ caso: 'JSON quebrado', abre: v.dock, erros, textoOriginalPreservado: depois === quebrado, chaves: bkp, depoisInicio: (depois || '').slice(0, 60), aviso: /corromp|n[ãa]o foi poss|recuper|dados.*(danific|ileg)/i.test(await p.evaluate(() => document.body.innerText)) });
    await ctx.close(); }

  // 2) JSON válido, mas com tipo errado dentro
  for (const [nome, txt] of [['null', 'null'], ['lista na raiz', '[]'], ['shifts como texto', '{"shifts":"abc","vinculos":[]}'], ['vinculos como objeto', '{"vinculos":{"a":1},"shifts":[]}'], ['item nulo na lista', '{"vinculos":[null],"shifts":[null],"expenses":[null],"investments":[null]}'], ['contab como texto', '{"contab":"x"}']]) {
    const { ctx, p, erros } = await abrir(base(`localStorage.setItem('mediplan-data-v2', ${JSON.stringify(txt)});`));
    const v = await vivo(p); const depois = await p.evaluate(() => localStorage.getItem('mediplan-data-v2'));
    achados.push({ caso: 'tipo errado: ' + nome, abre: v.dock && v.corpo > 50, erros: erros.slice(0, 2), tela: v.tela.slice(0, 70), gravouDepois: depois === txt ? 'intacto' : 'sobrescrito' });
    await ctx.close(); }

  // 3) armazenamento cheio depois de abrir: setItem passa a lançar QuotaExceededError
  { const dados = JSON.stringify(dadosDeTeste());
    const { ctx, p, erros } = await abrir(base(`localStorage.setItem('mediplan-data-v2', ${JSON.stringify(dados)});`));
    await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('mediplan-') && !/gavetas|tema|uso/.test(k)) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return o.call(this, k, v); }; window.__cheio = true; });
    const antes = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.length);
    // lança uma despesa
    await p.evaluate(() => { const b = document.querySelector('.dock .dk-btn[data-tab="despesas"]'); b && b.click(); }); await p.waitForTimeout(700);
    await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Despesa.*Conta fixa/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(500);
    await p.click('text=Só este mês'); await p.fill('input[placeholder^="Ex: Aluguel"]', 'Despesa com disco cheio'); await p.fill('input[placeholder="0,00"]', '9900'); await p.click('text=Salvar despesa'); await p.waitForTimeout(1500);
    const aviso = await p.evaluate(() => /n[ãa]o foi poss[ií]vel salvar/i.test(document.body.innerText));
    const noDisco = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.length);
    // o aviso aparece em outra tela? (só em Configurações)
    achados.push({ caso: 'disco cheio ao lançar despesa', erros, avisoNaTelaDeContas: aviso, despesasNoDiscoAntesDepois: [antes, noDisco], observacao: 'se não avisou na tela, a pessoa acha que salvou' });
    // abrir Configurações e procurar o aviso
    await p.evaluate(() => { const b = document.querySelector('button[aria-label="Configurações"]'); b && b.click(); }); await p.waitForTimeout(900);
    achados.push({ caso: 'aviso em Configurações', aparece: await p.evaluate(() => /n[ãa]o foi poss[ií]vel salvar/i.test(document.body.innerText)) });
    await ctx.close(); }

  await nav.close(); s.fechar();
  achados.forEach((a) => console.log(JSON.stringify(a)));
})().catch((e) => { console.error(e); process.exit(1); });
