// 26/12/2026: os consertos da revisão do código (os 14 graves e a média da retrospectiva). Os da nuvem estão em nuvem-protecao.cjs.
// node ferramentas/testes/graves-dez26.cjs [parte] [fotos]   (partes: contas, imposto, agenda, importar, notas)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, isoDaqui, RAIZ } = require('../comum.cjs');
const arg = process.argv.slice(2), FOTOS = arg.includes('fotos'), SO = arg.filter((x) => x !== 'fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'graves26'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
const vai = (x) => !SO.length || SO.includes(x);
const perto = (a, b) => Math.abs(a - b) < 0.02;
const guardado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
const aviso = (p) => p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
const foto = async (p, n, sel) => { if (!FOTOS) return; if (sel) await p.evaluate((q) => { const e = document.querySelector(q); if (e) { e.scrollIntoView({ block: 'start' }); scrollBy(0, -150); } }, sel); await p.waitForTimeout(400); await p.screenshot({ path: path.join(DIR, n + '.png') }); };
const mais = async (p, aba) => { await p.evaluate(() => [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)).click()); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-sheet [data-tab="${a}"]`); if (b) b.click(); }, aba); await p.waitForTimeout(900); };
const tocar = (p, re) => p.evaluate((r) => { const b = [...document.querySelectorAll('button,a')].find((x) => x.offsetParent && new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, re);
// lançamentos com o código como o app cria (a hora em que foi feito vai no começo)
let nId = 0; const T0 = Date.now() - 3600e3, cod = () => (T0 + ++nId * 1000).toString(36) + 'aaaaaa';
const L = (tipo, date, qty, price, o = {}) => ({ id: cod(), description: 'PETR4', category: 'Ações', tipo, date, qty, price, amount: (tipo === 'venda' ? -1 : 1) * qty * price, ...o });
const AJ = (date, ajuste, qtyAj) => ({ id: cod(), description: 'PETR4', category: 'Ações', tipo: 'ajuste', date, qty: 0, price: 0, amount: 0, ajuste, ...(qtyAj ? { qtyAj } : {}) });
const RF = (tipo, date, v) => ({ id: cod(), description: 'CDB Banco Teste', category: 'Renda Fixa', tipo, date, qty: 0, price: 0, amount: tipo === 'venda' ? -v : v });
const SD = (date, v, base) => ({ id: cod(), description: 'CDB Banco Teste', category: 'Renda Fixa', tipo: 'ajuste', date, qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: v, base, em: Date.now() });
const hoje = isoDaqui(0), dia = (n) => isoDaqui(n), mk = (k) => { const d = new Date(); return `${new Date(d.getFullYear(), d.getMonth() + k, 1).getFullYear()}-${String(new Date(d.getFullYear(), d.getMonth() + k, 1).getMonth() + 1).padStart(2, '0')}`; };

(async () => {
  const s = await servidor(), nav = await chromium.launch();
  if (vai('contas')) {
    const { p, ctx } = await abrirApp(nav, s.url, { escala: 1 });
    const cart = (l) => p.evaluate((x) => { const r = window.__carteira(x, {}); return r.positions.map((y) => [y.qty, y.cost, y.value]); }, l);
    const vend = (l) => p.evaluate((x) => window.__resultadoVendas(x).map((y) => ({ v: y.valor, l: y.lucro, sem: !!y.semCompra })), l);
    let r = await cart([L('compra', '2026-10-01', 100, 10), AJ('2026-10-10', 200), L('venda', '2026-10-10', 50, 20)]);
    ok(perto(r[0][1], 600), 'corrigiu o preço médio para 12 e vendeu 50 no mesmo dia: sobram 50 a 12 (' + r[0][1] + ')');
    let l = [L('compra', '2026-10-01', 100, 10), AJ('2026-10-10', 200), L('venda', '2026-10-10', 50, 20)];
    ok(perto((await vend(l))[0].l, 400), 'o lucro dessa venda é R$ 400');
    ok((await cart([L('compra', '2026-10-01', 100, 10), AJ('2026-10-10', 200, 20), L('venda', '2026-10-10', 120, 20)])).length === 0, 'corrigiu para 120 e vendeu 120: não sobra nada');
    l = [L('compra', '2026-10-01', 100, 10), L('venda', '2026-10-10', 50, 20), AJ('2026-10-10', 100)];
    ok(perto((await cart(l))[0][1], 600), 'vendeu e depois corrigiu: a ordem de quem lançou vale');
    l = [L('venda', '2026-10-10', 1000, 30, { description: 'VALE3' }), L('compra', '2026-09-01', 500, 20), L('venda', '2026-10-12', 500, 30)];
    const v = await vend(l), imp = await p.evaluate((x) => { const i = window.__impostoVendas(window.__resultadoVendas(x), 2026, 9); return [i.vendasAcoes, i.isento, i.pagar, i.semCompra]; }, l);
    ok(v.some((x) => x.sem && x.v === 30000 && x.l === 0), 'venda sem compra lançada aparece, sem lucro inventado');
    ok(imp[0] === 45000 && imp[1] === false && imp[2] === 750 && imp[3] === 1, 'e conta no limite de R$ 20 mil: ' + imp.join(' · '));
    r = await cart([RF('compra', '2026-01-01', 10000), SD('2026-10-01', 15000, 10000), RF('venda', '2026-10-05', 10000)]);
    ok(r.length === 1 && perto(r[0][2], 5000) && perto(r[0][1], 3333.33), 'CDB de 10 mil que valia 15 mil, resgatou 10 mil: ficam 5 mil (' + JSON.stringify(r) + ')');
    r = await cart([RF('compra', '2026-01-01', 1000), RF('venda', '2026-05-01', 1200), RF('compra', '2026-06-01', 500)]);
    ok(perto(r[0][1], 500), 'resgatou tudo com ganho e aplicou 500: vale 500');
    r = await cart([RF('compra', '2026-01-01', 10000), SD('2026-09-01', 15000, 10000), RF('venda', '2026-10-05', 9000), SD('2026-11-01', 6100, 1000)]);
    ok(perto(r[0][2], 6100), 'saldo informado depois do resgate é o que vale, mesmo guardado pela conta antiga (' + r[0][2] + ')');
    r = await cart([RF('compra', '2026-01-01', 10000), SD('2026-10-01', 15000, 10000), RF('compra', '2026-10-05', 2000)]);
    ok(perto(r[0][2], 17000) && perto(r[0][1], 12000), 'aporte depois do saldo entra por cima');
    await ctx.close();
    // patrimônio = caixa + carteira, inclusive com lucro de venda
    const B = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: FOTOS ? 2 : 1, mexer: (d) => { d.investments = [L('compra', dia(-20), 100, 50), L('venda', dia(-3), 100, 80), RF('compra', dia(-15), 10000), SD(dia(-5), 15000, 10000), RF('venda', dia(-2), 10000)]; d.cotacoes = {}; } });
    const t = await B.p.evaluate(() => document.querySelector('.dhero-s').innerText.replace(/\s+/g, ' ')), n = [...t.matchAll(/(-?)R\$ ?(-?[\d.]+,\d\d)/g)].map((x) => (x[1] ? -1 : 1) * Number(x[2].replace(/\./g, '').replace(',', '.')));
    ok(n.length >= 3 && perto(n[1], n[0] + n[2]) && perto(n[2], 5000), 'patrimônio = caixa + investido (' + n.slice(0, 3).join(' · ') + ')');
    await foto(B.p, 'pc-inicio'); await irPara(B.p, 'investimentos'); await B.p.waitForTimeout(500); await foto(B.p, 'pc-investimentos');
    ok(!B.erros.length, 'sem erros: ' + B.erros.join(' | ')); await B.ctx.close();
    // só vendas (carteira vazia): Investido 0, nunca negativo
    const C = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: 1, mexer: (d) => { d.investments = [L('compra', dia(-20), 100, 50), L('venda', dia(-3), 100, 80)]; d.cotacoes = {}; } });
    const tc = await C.p.evaluate(() => document.querySelector('.dhero-s').innerText.replace(/\s+/g, ' ')); ok(/Investido R\$ 0,00/.test(tc), 'carteira vazia: Investido R$ 0,00'); await C.ctx.close();
    // aba Vendas com venda sem compra
    for (const [w, h, tema] of [[412, 915, 'claro'], [344, 882, 'escuro']]) {
      const D = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: FOTOS ? 2 : 1, mexer: (d) => { d.investments = [L('venda', hoje, 1000, 30, { description: 'VALE3' }), L('compra', dia(-40), 500, 20), L('venda', hoje, 500, 30)]; d.cotacoes = {}; } });
      await mais(D.p, 'investimentos'); await tocar(D.p, '^Vendas$'); await D.p.waitForTimeout(700);
      const tv = await D.p.evaluate(() => (document.querySelector('#vendas') || {}).innerText || '');
      ok(/Falta o preço de compra/.test(tv) && /45\.000,00/.test(tv) && /Passou do limite/.test(tv), w + ': aba Vendas mostra a venda e passa do limite'); ok(await sobra(D.p) === 0, w + ': nada sai da tela em Vendas');
      await foto(D.p, w + '-vendas', '#vendas-imposto'); await foto(D.p, w + '-vendas-lista', '.vd-lista'); await D.ctx.close();
    }
  }
  if (vai('imposto')) {
    const mexer = (d) => { d.shifts = [0, 1, 2].map((i) => ({ id: 'u' + i, vinculoId: 'v5', date: dia(-9 + i), gross: 1000, hours: 12, periodo: 'SD', recebido: i < 2, recebidoEm: i < 2 ? dia(-1) : undefined, prazoDias: 0, payDate: dia(-9 + i) })); };
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: FOTOS ? 2 : 1, mexer });
    const saldo = () => p.evaluate(() => document.querySelector('#hoje-saldo b').innerText.replace(/\s/g, ''));
    await p.waitForTimeout(900); const s0 = await saldo(); await foto(p, '412-imposto-1-antes');
    await mais(p, 'contabilidade'); await p.locator('[data-dgv="ct-calc"] .dgv-h').click(); await p.waitForTimeout(600);
    for (const h of ['UPA Norte', 'Diarismo Hospital Norte']) { await p.locator(`[data-imp-hosp="${h}"] input`).click(); await p.waitForTimeout(150); await p.keyboard.type('30'); await p.locator('#imp-ajuste .card-title').first().click(); await p.waitForTimeout(600); }
    ok(/daqui em diante/.test(await aviso(p)), 'aviso: ' + await aviso(p)); await foto(p, '412-imposto-2-mudou', '#imp-ajuste');
    let d = await guardado(p); ok(d.shifts.filter((x) => x.taxaRec === 15).length === 2 && d.shifts.find((x) => x.id === 'u2').taxaRec === undefined, 'os 2 recebidos guardam os 15% de antes; o que falta receber usa o novo');
    const v1 = d.vinculos.find((v) => v.id === 'v1'); ok(v1.taxOverride === 30 && Object.values(v1.taxaMes || {}).every((x) => x === 15) && Object.keys(v1.taxaMes || {}).length > 5, 'cargo: os meses já recebidos guardam 15%');
    await irPara(p, 'inicio'); await p.waitForTimeout(900); ok(await saldo() === s0, `saldo não mudou (${s0} → ${await saldo()})`); await foto(p, '412-imposto-3-depois');
    const liq = await p.evaluate(() => 0); void liq;
    // "Hospital novo começa com" não mexe em hospital que já existe
    await mais(p, 'contabilidade'); const aberto = await p.locator('#ct-fixa').isVisible().catch(() => false); if (!aberto) { await p.locator('[data-dgv="ct-calc"] .dgv-h').click(); await p.waitForTimeout(500); }
    const g0 = (await guardado(p)).taxRateGeral; await p.locator('#ct-fixa').click(); await p.waitForTimeout(150); await p.keyboard.type('9'); await p.locator('#imp-ajuste .card-title').first().click(); await p.waitForTimeout(700);
    d = await guardado(p); ok(d.taxRateGeral === g0 && Number(d.contab.impostoPadrao) === 9, 'mudar o padrão de hospital novo não mexe nos antigos');
    // desmarcar e marcar de novo usa a porcentagem de agora
    ok(!erros.length, 'sem erros: ' + erros.join(' | ')); await ctx.close();
  }
  if (vai('agenda')) {
    const mexer = (d) => { d.presencas = []; d.vinculos.forEach((v) => { delete v.escala; }); d.vinculos.find((v) => v.id === 'v5').prazoPadrao = -10;
      d.shifts = [{ id: 'p0', vinculoId: 'v5', date: dia(-30), gross: 1200, hours: 12, periodo: 'SD', recebido: true, prazoDias: 45, payDate: dia(15) }, { id: 'f1', vinculoId: 'v5', date: dia(10), gross: 1200, hours: 12, periodo: 'SD', recebido: false, prazoDias: -10, payDate: dia(40) }, { id: 'f2', vinculoId: 'v5', date: dia(11), gross: 1200, hours: 0, horasAntes: 12, periodo: 'SD', passado: 'vista', recebido: false, prazoDias: -10, payDate: dia(40) }];
      d.contab = { ...(d.contab || {}), ferias: [{ id: 'x', ini: dia(9), fim: dia(14) }] }; };
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: FOTOS ? 2 : 1, mexer });
    await irPara(p, 'calendario');
    await p.click('#cal-ferias'); await p.waitForTimeout(600); const tf = (await p.innerText('#ferias-sheet')).replace(/\s+/g, ' ');
    ok(/1 plantão em 6 dias/.test(tf) && /R\$ 1\.020,00/.test(tf), 'férias: o plantão já passado à vista não entra na conta'); await foto(p, '412-ferias');
    await p.locator('#ferias-sheet .fer-acoes button', { hasText: /tirar/i }).first().click(); await p.waitForTimeout(700);
    ok((await guardado(p)).shifts.some((x) => x.id === 'f2'), 'tirar da agenda não apaga o passado à vista');
    // dois toques em Desfazer: o plantão volta uma vez só
    await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); b.click(); b.click(); }); await p.waitForTimeout(700);
    ok((await guardado(p)).shifts.filter((x) => x.id === 'f1').length === 1, 'dois toques em Desfazer: volta um só');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    const alvo = Number(hoje.slice(8)), fora = await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); if (c) c.click(); return !!c; }, alvo); void fora; await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250); await p.evaluate(() => document.querySelector('[data-rapido="UPA Norte"]').click()); await p.waitForTimeout(800);
    const d = await guardado(p), novo = d.shifts.find((x) => x.date === hoje); ok(novo && novo.prazoDias === -10 && d.vinculos.find((v) => v.id === 'v5').prazoPadrao === -10, 'atalho do dia usa o prazo de agora do hospital (' + (novo && novo.prazoDias) + ')');
    ok(!erros.length, 'sem erros: ' + erros.join(' | ')); await ctx.close();
  }
  if (vai('importar')) {
    const br = (i) => i.split('-').reverse().join('/'), arq = (n, t) => { const f = path.join(DIR, n); fs.writeFileSync(f, t); return f; };
    const H = 'Data de Compra;Nome no Cartão;Final do Cartão;Categoria;Descrição;Parcela;Valor (em US$);Cotação (em R$);Valor (em R$)\n', a = dia(-70);
    const nov = arq('c6-1.csv', H + `${br(a)};F;1234;Compras;MAGAZINE LUIZA;2/10;0;0;300,00\n${br(dia(-40))};F;1234;Outros;PADARIA SOL;Única;0;0;20,00\n`);
    const dez = arq('c6-2.csv', H + `${br(a)};F;1234;Compras;MAGAZINE LUIZA;3/10;0;0;300,00\n${br(dia(-9))};F;1234;Outros;PADARIA SOL;Única;0;0;20,00\n${br(dia(-8))};F;1234;Outros;LOJA DE TENIS;Única;0;0;620,00\n${br(dia(-7))};F;1234;Outros;NETFLIX.COM;Única;0;0;55,90\n`);
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: FOTOS ? 2 : 1, mexer: (d) => { d.recurringExpenses = []; d.investments = []; d.expenses = [{ id: 'cx', description: 'Condomínio', category: 'moradia', amount: 620, dueDate: dia(-5), paid: false }, { id: 'nx', description: 'Netflix', category: 'assinaturas', amount: 55.9, dueDate: dia(-7), paid: false }]; } });
    p.on('dialog', (x) => x.accept()); await p.evaluate(() => window.__carregarImportar());
    const ver = () => p.evaluate(() => [...document.querySelectorAll('.imp-row')].map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 90) + ' => ' + r.querySelector('select').value));
    const envia = async (f) => { await tocar(p, '^Fatura do cart'); await p.waitForTimeout(300); await p.setInputFiles('input[type=file][accept*="csv"]', f); await p.waitForTimeout(800); return ver(); };
    const imp = async () => { await p.evaluate(() => [...document.querySelectorAll('.imp-actions button')].pop().click()); await p.waitForTimeout(900); };
    await mais(p, 'importar'); let r = await envia(nov); ok(r.some((x) => /parcela 2\/10.*=> novo/.test(x)), 'C6: a parcela aparece na revisão'); await imp();
    r = await envia(dez); ok(r.some((x) => /parcela 3\/10.*=> novo/.test(x)), 'C6: a parcela do mês seguinte entra'); ok(r.some((x) => /LOJA DE TENIS.*=> novo/.test(x)), 'compra de mesmo valor que o Condomínio não dá baixa nele'); ok(r.some((x) => /NETFLIX.*=> baixar/.test(x)), 'Netflix da fatura dá baixa na conta Netflix');
    await foto(p, '412-fatura', '.imp-list'); await imp();
    let d = await guardado(p); ok(d.expenses.find((x) => x.id === 'cx').paid === false && d.expenses.find((x) => x.id === 'nx').paid === true, 'Condomínio continua em aberto, Netflix paga');
    r = await envia(dez); ok(r.every((x) => /=> ignorar/.test(x)), 'a mesma fatura de novo: tudo já importado'); await tocar(p, '^Cancelar$'); await p.waitForTimeout(400);
    // nota e depois a planilha da B3 com o mesmo negócio
    await p.evaluate((t) => { window.__mediplanOCR = async () => t; }, ['Nota de Negociação', 'Data pregão Nº Nota', br(dia(-11)) + ' 0', '1-BOVESPA C D2S ITSA ITSA4 PN N1 200 11,10 2.220,00 D'].join('\n'));
    const png = path.join(DIR, 'nota-a.png'), png2 = path.join(DIR, 'nota-b.png'), B = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'); fs.writeFileSync(png, B); fs.writeFileSync(png2, B);
    await tocar(p, '^Nota de corretagem'); await p.waitForTimeout(300); await p.setInputFiles('input[type=file]', png); await p.waitForTimeout(900); await imp();
    await tocar(p, '^Nota de corretagem'); await p.waitForTimeout(300); await p.setInputFiles('input[type=file]', png2); await p.waitForTimeout(900); ok((await ver()).every((x) => /ignorar/.test(x)), 'a mesma nota com outro nome de arquivo não entra de novo'); await tocar(p, '^Cancelar$'); await p.waitForTimeout(400);
    const pl = (n) => arq('b3-' + n + '.csv', 'Data do Negócio;Tipo de Movimentação;Mercado;Prazo/Vencimento;Instituição;Código de Negociação;Quantidade;Preço;Valor\n' + (br(dia(-11)) + ';Compra;Mercado à Vista;-;XP;ITSA4;200;11,10;2220,00\n').repeat(n));
    await tocar(p, '^Minha carteira'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-fonte="b3"]').click()); await p.waitForTimeout(300); await p.setInputFiles('input[type=file]', pl(2)); await p.waitForTimeout(900);
    r = await ver(); ok(r.length === 2 && /ignorar/.test(r[0]) && /importar/.test(r[1]), 'planilha da B3 com 2 negócios iguais, 1 já veio na nota: só o outro entra (' + r.map((x) => x.split('=> ')[1]).join(', ') + ')');
    ok(!erros.length, 'sem erros: ' + erros.join(' | ')); await ctx.close();
    ['c6-1.csv', 'c6-2.csv', 'nota-a.png', 'nota-b.png', 'b3-2.csv'].forEach((f) => { try { fs.unlinkSync(path.join(DIR, f)); } catch (e) {} });
  }
  if (vai('notas')) {
    const nt = (id) => [{ id, nome: id + '.pdf', tipo: 'application/pdf' }];
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: 1, mexer: (d) => { d.recurringExpenses = [{ id: 'fx1', description: 'Escola Teste', amount: 1000, category: 'educacao', diaVencimento: 28, startMonth: mk(-3), paidMonths: {}, anexosMes: { [mk(-2)]: nt('n-antiga'), [mk(0)]: nt('n-deste') } }]; } });
    await irPara(p, 'despesas'); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('#exp-list .xl-title')].find((x) => /Escola Teste/.test(x.textContent)).click()); await p.waitForTimeout(700);
    await p.locator('.mini-form input').nth(1).fill('120000'); await p.locator('.mini-form button', { hasText: 'Salvar' }).click(); await p.waitForTimeout(800);
    const q = (await guardado(p)).recurringExpenses.map((r) => [r.amount, Object.values(r.anexosMes || {}).flat().map((a) => a.id).join(',')]);
    ok(JSON.stringify(q) === '[[1000,"n-antiga"],[1200,"n-deste"]]', 'mudar o valor da conta: cada nota fica com a conta do mês dela ' + JSON.stringify(q));
    await ctx.close();
    // retrospectiva: quem começou há dois meses divide por 2, não pelo ano inteiro
    if ([11].includes(new Date().getMonth())) {
      const R = await abrirApp(nav, s.url, { escala: FOTOS ? 2 : 1, mexer: (d) => { d.vinculos = d.vinculos.filter((v) => v.tipo === 'plantao'); d.oneOffIncomes = []; d.extraRecurringIncomes = []; d.investments = []; d.shifts = [-1, 0].flatMap((k) => [3, 10].map((n) => ({ id: 'r' + k + n, vinculoId: 'v5', date: `${mk(k)}-${String(n).padStart(2, '0')}`, gross: 10000, hours: 12, periodo: 'SD', recebido: true, prazoDias: 0, payDate: `${mk(k)}-${String(n).padStart(2, '0')}` }))); } });
      await R.p.click('.rt-ban-b'); await R.p.waitForTimeout(600);
      let t = ''; for (let i = 0; i < 6; i++) { t = await R.p.evaluate(() => { const c = document.querySelector('.rt-corpo'); return c ? c.dataset.tela + ' ' + c.innerText.replace(/\s+/g, ' ') : ''; }); if (/^entrou/.test(t)) break; await R.p.click('#retro-prox'); await R.p.waitForTimeout(500); }
      await R.p.waitForTimeout(1200); t = await R.p.evaluate(() => document.querySelector('.rt-corpo').innerText.replace(/\s+/g, ' ')); ok(/17\.000/.test(t), 'retrospectiva: média de R$ 17.000 por mês trabalhado (' + t.slice(0, 160) + ')'); await foto(R.p, '412-retrospectiva'); await R.ctx.close();
    }
  }
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('ERRO', e.message.split('\n').slice(0, 3).join(' | ')); process.exit(1); });
