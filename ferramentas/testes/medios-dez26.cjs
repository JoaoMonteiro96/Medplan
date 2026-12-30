// 26/12/2026: os 28 erros médios da revisão do código (nº 15 a 43 de docs/testes/revisao-2026-12-26.md).
// node ferramentas/testes/medios-dez26.cjs [parte] [fotos]   (partes: contas, agenda, tela, importar, voz, invest, planilha)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, isoDaqui, RAIZ } = require('../comum.cjs');
const arg = process.argv.slice(2), FOTOS = arg.includes('fotos'), SO = arg.filter((x) => x !== 'fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'medios26'); fs.mkdirSync(DIR, { recursive: true });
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

const VINC = (o) => ({ cor: '#0EA5E9', tipo: 'plantao', taxOverride: 15, prazoPadrao: 0, ...o });
const PL = (id, date, o = {}) => ({ id, vinculoId: 'v5', date, gross: 1000, hours: 12, periodo: 'SD', recebido: false, prazoDias: 0, payDate: date, ...o });
const TAM = [[412, 915, 'claro'], [344, 882, 'escuro']];

(async () => {
  const s = await servidor(), nav = await chromium.launch(), E = FOTOS ? 2 : 1;
  // ---------- contas puras ----------
  if (vai('contas')) {
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: 1 }); await p.evaluate(() => window.__carregarImportar());
    // 15: dois aparelhos
    const j = await p.evaluate(() => { const base = { contab: { eventos: [{ id: 'a', data: '2026-12-01', titulo: 'A' }, { id: 'z', data: '2026-12-02', titulo: 'Z' }], ferias: [] } };
      return window.__juntarConfig(base, { contab: { eventos: [...base.contab.eventos, { id: 'c', data: '2026-12-20', titulo: 'Congresso' }], ferias: [{ id: 'f', ini: '2027-01-01', fim: '2027-01-10' }] } }, { contab: { eventos: [base.contab.eventos[0], { id: 'b', data: '2026-12-10', titulo: 'Banca' }], ferias: [{ id: 'g', ini: '2027-03-01', fim: '2027-03-10' }] } }).contab; });
    ok(j.eventos.map((x) => x.id).join() === 'a,b,c' && j.ferias.length === 2, '15 evento e férias criados nos dois aparelhos: ficam os dois, e o apagado não volta (' + j.eventos.map((x) => x.id).join() + ')');
    // 24
    const ir = await p.evaluate(() => [['saude', 'Hospital Jorge Valente'], ['educacao', 'Colégio Aprovação'], ['saude', 'Lente de contato'], ['saude', 'Remédios'], ['saude', 'Farmácia'], ['educacao', 'Cursinho para prova'], ['saude', 'Clínica Nossa Senhora dos Remédios']].map(([c, n]) => window.__irAuto(c, n)));
    ok(ir.join() === 'true,true,false,false,false,false,true', '24 selo do IR olha a palavra inteira (' + ir.join() + ')');
    // 34
    const cods = await p.evaluate((d) => ({ e: ['B3SA3', 'B5P211', 'PETR4', '1234', '100012', 'AB123'].map(window.__ehCodigo), nota: window.__notaAtivo('B3SA3 ON NM').ticker, print: window.__printCart('B3SA3\n200 ações\nPreço médio R$ 12,50\nPETR4\n100 ações\nPreço médio R$ 30,00').map((x) => x.t || x.ticker),
      gen: window.__mp.lerNotaGenerica(['Nota de Negociação', d, '1-BOVESPA C D2S B3SA B3SA3 ON NM 200 12,10 2.420,00 D'], 'br'),
      prov: window.__calcProventos([{ id: 'x', description: 'B3SA3', category: 'Ações', tipo: 'compra', date: '2026-01-01', qty: 100, amount: 1000 }], { B3SA3: [{ data_com: '2026-06-01', pagamento: '2026-06-10', valor: 0.5, tipo: 'DIVIDENDO' }] }).length }), dia(-5).split('-').reverse().join('/'));
    ok(cods.e.join() === 'true,true,true,false,false,false' && cods.nota === 'B3SA3', '34 B3SA3 e B5P211 são códigos (' + cods.e.join() + ' · ' + cods.nota + ')'); ok(cods.print.includes('B3SA3') && cods.print.includes('PETR4'), '34 no print da carteira: ' + cods.print.join()); ok(cods.prov === 1, '34 dividendo da B3SA3 aparece');
    const lin = JSON.stringify(cods.gen); ok(/"ticker":"B3SA3"/.test(lin) && /"qty":200/.test(lin), '34 nota da Rico/XP lê a B3SA3 (' + lin.slice(0, 160) + ')');
    // 29
    const ex = await p.evaluate(() => [['BUY 12/05/2026 AAPL APPLE INC 10 185.30 1,853.00 '], ['BUY 12/05/2026 AAPL APPLE INC 10 185.30 1,853.00 ', 'SELL 11/23/2026 MSFT MICROSOFT 2 400.00 800.00 '], ['COMPRA 05/12/2026 AAPL APPLE INC 10 185.30 1,853.00 ']].map((l) => { try { return window.__mp.lerTradesExterior(l).map((x) => x.date).join(); } catch (e) { return e.message; } }));
    ok(ex.join('|') === '2026-12-05|2026-12-05,2026-11-23|2026-12-05', '29 extrato americano: 12/05 é 5 de dezembro (' + ex.join('|') + ')');
    // 35
    const c35 = await p.evaluate((l) => { const a = window.__carteira(l, {}).positions[0], v = window.__resultadoVendas(l)[0]; return [a.qty, a.avg, v.lucro, v.tipo, a.realized]; }, [L('compra', '2026-01-10', 100, 10), L('compra', '2026-10-10', 100, 20), L('venda', '2026-10-10', 100, 25)]);
    ok(c35[0] === 100 && perto(c35[1], 10) && perto(c35[2], 500) && c35[3] === 'day' && perto(c35[4], 500), '35 compra e venda no mesmo dia: preço médio continua R$ 10 nas duas telas (' + c35.join(' · ') + ')');
    const c35b = await p.evaluate((l) => { const a = window.__carteira(l, { __USD: 6 }).positions[0]; return [a.qty, a.avgUsd, a.cost, a.realized]; }, [L('compra', '2026-01-10', 10, 100, { description: 'AAPL', category: 'Exterior', fx: 5 }), L('compra', '2026-10-10', 10, 200, { description: 'AAPL', category: 'Exterior', fx: 6 }), L('venda', '2026-10-10', 10, 210, { description: 'AAPL', category: 'Exterior', fx: 6 })]);
    ok(c35b[0] === 10 && perto(c35b[1], 100) && perto(c35b[2], 5000) && perto(c35b[3], 600), '35 no exterior também, em dólar e em reais (' + c35b.join(' · ') + ')');
    // 37
    const c37 = await p.evaluate((l) => [5, 6].map((u) => { const a = window.__carteira(l, { __USD: u }).positions[0]; return [a.avgUsd, a.cost]; }), [L('compra', '2026-01-10', 100, 100, { description: 'AAPL', category: 'Exterior', fx: 5 }), { id: cod(), description: 'AAPL', category: 'Exterior', tipo: 'ajuste', date: '2026-02-01', qty: 0, price: 150, amount: 0, ajuste: 5000 }]);
    ok(c37.every((x) => perto(x[0], 150) && perto(x[1], 75000)), '37 preço médio do exterior corrigido em dólar: custo em reais certo e fixo (' + JSON.stringify(c37) + ')');
    // 38
    const pg = await p.evaluate(() => ['2026-12-19T15:00:00Z', '2026-12-21T12:30:00Z', '2026-12-21T13:30:00Z', '2026-12-25T15:00:00Z', '2026-12-22T01:00:00Z', '2026-11-20T15:00:00Z'].map(window.__diaPregao));
    ok(pg.join() === '2026-12-18,2026-12-18,2026-12-21,2026-12-23,2026-12-21,2026-11-19', '38 dia do pregão: sábado, antes das 10h, no pregão, Natal, à noite e feriado (' + pg.join() + ')');
    ok(!erros.length, 'sem erros: ' + erros.join(' | ')); await ctx.close();
  }
  // ---------- agenda ----------
  if (vai('agenda')) for (const [w, h, tema] of TAM) {
    const wd = new Date(hoje + 'T12:00').getDay(), seis = (n) => { const d = new Date(hoje + 'T12:00'); d.setDate(d.getDate() + n * 7); return d; };
    const mexer = (d) => { d.presencas = []; d.vinculos = [{ id: 'vc', nome: 'Rotina Hospital Central', cor: '#2563EB', tipo: 'mensal', valorMensal: 9000, taxOverride: 15, diaRecebimento: 5, startMonth: mk(-1), escala: [{ id: 'e1', dias: [wd], cada: 1, turno: 'manha', horas: 6, ini: dia(-14) }, { id: 'e2', dias: [wd], cada: 1, turno: 'tarde', horas: 6, ini: dia(-14) }], recebidoMonths: {} }, VINC({ id: 'v5', nome: 'UPA Norte', fixos: [{ id: 'fx', dias: [(wd + 1) % 7], cada: 1, ini: dia(-7), gross: 1000, hours: 12, periodo: 'SD', prazo: 0 }] })];
      d.shifts = [PL('n0', dia(1), { serie: 'fx' }), PL('pv', dia(8), { serie: 'fx', passado: 'vista', hours: 0, horasAntes: 12 }), PL('n1', dia(15), { serie: 'fx' })]; }; void seis;
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer });
    const abre = async (n) => { await p.evaluate((x) => { const c = [...document.querySelectorAll('.cal-cell:not(.off):not(.fora)')].find((y) => y.firstElementChild && y.firstElementChild.textContent.trim() === String(x)); c.click(); }, n); await p.waitForTimeout(600); };
    await irPara(p, 'calendario'); await p.waitForTimeout(400); await abre(Number(hoje.slice(8)));
    const linhas = await p.evaluate(() => [...document.querySelectorAll('.dia-it')].filter((x) => /Rotina/.test(x.textContent)).length); ok(linhas === 2, w + ': cargo com manhã e tarde aparece em duas linhas (' + linhas + ')');
    await p.evaluate(() => [...document.querySelectorAll('.dia-it .dia-row')].find((x) => /Rotina/.test(x.textContent)).click()); await p.waitForTimeout(500);
    const cH = p.locator('[data-horas-dia]').first(); await cH.click(); await p.waitForTimeout(200); await p.keyboard.type('4'); await foto(p, w + '-17-horas-cargo', '[data-horas-dia]'); await p.click('[data-salvar]'); await p.waitForTimeout(600);
    let d = await guardado(p); let aj = Object.values(d.vinculos.find((v) => v.id === 'vc').escalaAjuste || {}); ok(aj.length === 1 && Number(aj[0].horas) === 4, w + ': 17 horas do dia, de 6 para 4: grava 4 (' + JSON.stringify(aj) + ')');
    const reab = () => p.evaluate(() => [...document.querySelectorAll('.dia-it .dia-row')].find((x) => /Rotina/.test(x.textContent)).click()); await reab(); await p.waitForTimeout(500); await cH.click(); await p.waitForTimeout(200); await p.keyboard.type('44'); if (await p.isEnabled('[data-salvar]')) await p.click('[data-salvar]'); await p.waitForTimeout(600); aj = Object.values((await guardado(p)).vinculos.find((v) => v.id === 'vc').escalaAjuste || {}); ok(aj.every((x) => Number(x.horas) <= 24), w + ': 17 digitar 44 não grava (' + JSON.stringify(aj) + ')');
    if (!(await p.locator('[data-nao-trabalhei]').count())) { await reab(); await p.waitForTimeout(500); }
    await p.locator('[data-nao-trabalhei]').first().click(); await p.waitForTimeout(700); d = await guardado(p); const off = Object.keys(d.vinculos.find((v) => v.id === 'vc').escalaOff || {});
    ok(off.length === 1 && off[0].endsWith('|' + hoje) && /^e[12]/.test(off[0]), w + ': 19 "não trabalhei" só naquele horário (' + off.join() + ')');
    const nt = await p.evaluate(() => [...document.querySelectorAll('.dia-it')].filter((x) => /Rotina/.test(x.textContent)).map((x) => /não trabalh/i.test(x.textContent))); ok(nt.filter(Boolean).length === 1, w + ': o outro horário continua (' + nt.join() + ')'); await foto(p, w + '-19-um-horario');
    // 18 e 20: daqui em diante com 24h
    const p1 = dia(1); if (p1.slice(0, 7) === hoje.slice(0, 7)) {
      await p.keyboard.press('Escape'); await p.waitForTimeout(500); await abre(Number(p1.slice(8)));
      await p.evaluate(() => [...document.querySelectorAll('.dia-it .dia-row')].find((x) => /UPA Norte/.test(x.textContent)).click()); await p.waitForTimeout(500);
      await p.evaluate(() => [...document.querySelectorAll('.pl-ed button')].find((x) => /^24/.test(x.textContent.trim())).click()); await p.waitForTimeout(500);
      const tn = await p.evaluate(() => { const b = document.querySelector('[data-todos]'); if (!b) return ''; const t = b.textContent; b.click(); return t; }); await p.waitForTimeout(800); d = await guardado(p);
      const pv = d.shifts.find((x) => x.id === 'pv'), fx = d.vinculos.find((v) => v.id === 'v5').fixos[0]; ok(tn && pv.hours === 0 && pv.periodo === 'SD' && pv.passado === 'vista', w + ': 18 o plantão passado à vista fica como estava (' + tn + ' · ' + pv.hours + 'h)');
      ok(fx.hours === 24 && !fx.periodo && d.shifts.find((x) => x.id === 'n1').hours === 24, w + ': 20 a repetição vira 24h sem o turno antigo (' + fx.hours + ' · ' + fx.periodo + ')');
    }
    ok(await sobra(p) === 0, w + ': nada sai da tela'); ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await ctx.close();
  }
  // ---------- contas nas telas ----------
  if (vai('tela')) {
    const mexer = (d) => { d.vinculos = [VINC({ id: 'v5', nome: 'UPA Norte', prazoPadrao: 0 }), VINC({ id: 'v6', nome: 'UPA Longe', prazoPadrao: -2000020 })]; d.oneOffIncomes = []; d.extraRecurringIncomes = []; d.investments = []; d.expenses = []; d.recurringExpenses = [];
      d.shifts = [PL('a', dia(-6), { gross: 2000, recebido: true }), PL('b', dia(-4), { gross: 5000 }), PL('c', dia(-3), { vinculoId: 'v6', gross: 3000, prazoDias: -2000020, payDate: `${mk(4)}-20` })]; };
    const A = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: E, mexer });
    await A.p.evaluate(() => { const b = document.querySelector('#hoje-semanas .sb-cab button'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }); await A.p.waitForTimeout(400); // 30/12/2026: a tabela da semana fica atrás de "Abrir"
    const t = await A.p.evaluate(() => { const b = [...document.querySelectorAll('small')].find((x) => /Sobrou até hoje/.test(x.textContent)); return b ? b.parentElement.innerText.replace(/\s+/g, ' ') : ''; }); ok(/R\$ 1\.700,00/.test(t), '22 "Sobrou até hoje" só com o que caiu (' + t + ')');
    if (FOTOS) { await A.p.evaluate(() => [...document.querySelectorAll('small')].find((x) => /Sobrou até hoje/.test(x.textContent)).scrollIntoView({ block: 'end' })); await foto(A.p, '1440-22-semanas'); }
    for (let i = 0; i < 3; i++) { await A.p.click('button[aria-label="Próximo mês"]'); await A.p.waitForTimeout(350); }
    await A.p.waitForTimeout(600); const av = await A.p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')); const at = (av.match(/de meses anteriores[^.]{0,80}/i) || [''])[0]; ok(!/UPA Longe/.test(at), '23 mês à frente não acusa atraso do que ainda não venceu (' + at + ')'); ok(!A.erros.length, 'sem erros ' + A.erros.join(' | ')); await A.ctx.close();
    for (const [w, h, tema] of TAM) { const B = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer }); await mais(B.p, 'deve'); const q = await B.p.evaluate(() => (document.querySelector('#quem-deve-tela') || {}).innerText || ''); ok(/UPA Longe/.test(q), w + ': 21 Quem me deve mostra o pagamento de daqui a 4 meses'); await foto(B.p, w + '-21-quem-deve'); ok(await sobra(B.p) === 0, w + ': nada sai da tela'); await B.ctx.close(); }
  }
  // ---------- importar: fatura ----------
  if (vai('importar')) for (const [w, h, tema] of TAM) {
    const arq = (n, t) => { const f = path.join(DIR, w + n); fs.writeFileSync(f, t); return f; };
    const f1 = arq('nu.csv', `date,title,amount\n${dia(-20)},Loja Azul,500.00\n${dia(-19)},Padaria Sol,100.00\n${dia(-15)},Estorno de Loja Azul,-500.00\n${dia(-12)},Pagamento recebido,-900.00\n`);
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer: (d) => { d.expenses = []; d.recurringExpenses = []; d.investments = []; } }); p.on('dialog', (x) => x.accept()); await p.evaluate(() => window.__carregarImportar());
    const ver = () => p.evaluate(() => [...document.querySelectorAll('.imp-row')].map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 60) + ' => ' + r.querySelector('select').value));
    const envia = async () => { await tocar(p, '^Fatura do cart'); await p.waitForTimeout(300); await p.setInputFiles('input[type=file][accept*="csv"]', f1); await p.waitForTimeout(900); return ver(); };
    const imp = async () => { await p.evaluate(() => [...document.querySelectorAll('.imp-actions button')].pop().click()); await p.waitForTimeout(900); };
    await mais(p, 'importar'); let r = await envia(); const tot = await p.innerText('#fat-total-txt');
    ok(r.some((x) => /Estorno.*=> abater/.test(x)) && r.some((x) => /Pagamento.*=> ignorar/.test(x)) && /100,00/.test(tot), w + ': 26 o estorno desconta da fatura (' + tot + ')'); await foto(p, w + '-26-fatura', '#fat-box'); await foto(p, w + '-26-lista', '.imp-list'); ok(await sobra(p) === 0, w + ': nada sai da tela');
    await p.fill('#fat-total', '3.500'); await p.waitForTimeout(300); ok(/3\.500,00/.test(await p.innerText('#fat-total-txt')), w + ': 27 "3.500" é três mil e quinhentos'); await p.fill('#fat-total', '3.5'); await p.waitForTimeout(200); await p.fill('#fat-total', ''); await p.waitForTimeout(200);
    await imp(); let d = await guardado(p); ok(d.expenses.length === 1 && perto(d.expenses[0].amount, 100), w + ': a fatura entra com R$ 100 (' + d.expenses.map((x) => x.amount) + ')');
    r = await envia(); ok(r.every((x) => /=> ignorar/.test(x)), w + ': 28 o mesmo arquivo com a fatura lá: já importado'); await tocar(p, '^Cancelar$'); await p.waitForTimeout(400);
    // apaga a fatura e importa de novo
    
    const D2 = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: 1, mexer: (x) => { Object.assign(x, d); x.expenses = []; } }); const q = D2.p; await q.evaluate(() => window.__carregarImportar());
    await mais(q, 'importar'); await tocar(q, '^Fatura do cart'); await q.waitForTimeout(300); await q.setInputFiles('input[type=file][accept*="csv"]', f1); await q.waitForTimeout(900);
    r = await q.evaluate(() => [...document.querySelectorAll('.imp-row')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 40) + ' => ' + x.querySelector('select').value)); ok(r.filter((x) => /=> novo/.test(x)).length === 2, w + ': 28 apagou a fatura: entra de novo (' + r.join(' | ') + ')');
    await D2.ctx.close(); ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await ctx.close(); fs.unlinkSync(f1);
  }
  // ---------- voice ----------
  if (vai('voz')) {
    const { p, ctx } = await abrirApp(nav, s.url, { escala: 1 }); await p.waitForFunction(() => window.__voz, null, { timeout: 15000 });
    const m = await p.evaluate(() => { const f = (t) => { const r = window.__voz.interpretarFala(t, { hoje: '2026-12-13', hospitais: [], shifts: [], cargos: [] }); return r.mesD; }; return [f('Quanto gastei em maio?'), f('Quanto recebi em janeiro?'), f('Quanto vou receber em maio?'), f('Quanto gastei em dezembro?')]; });
    ok(m[0] === -7 && m[1] === -11 && m[2] === 5 && !m[3], '32 "gastei em maio" é maio que passou, "vou receber em maio" é o próximo (' + m.join() + ')'); await ctx.close();
    for (const [w, h, tema] of TAM) {
      const X = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer: (d) => { d.vinculos = [VINC({ id: 'v5', nome: 'UPA Norte' })]; d.oneOffIncomes = []; d.extraRecurringIncomes = []; d.shifts = [PL('velho', dia(-20), { gross: 1800 }), PL('velho2', dia(-12), { gross: 1800, periodo: 'SN' }), PL('hoje', hoje, { gross: 1800, prazoDias: -10, payDate: `${mk(1)}-10` })]; } }), q = X.p;
      const dizer = async (t) => { await q.click('button[aria-label="Novo lançamento"]'); await q.waitForTimeout(500); await q.click('#add-falar'); await q.waitForSelector('#voz-sheet', { timeout: 8000 }); await q.waitForTimeout(300); await q.fill('#voz-txt', t); await q.click('#voz-entender'); await q.waitForTimeout(700); };
      await dizer('A UPA me pagou 1.500'); let t = await q.evaluate(() => (document.querySelector('#voz-valor-nao-bate') || {}).innerText || ''); let sel = await q.evaluate(() => document.querySelector('#voz-sheet').innerText.replace(/\s+/g, ' '));
      ok(/1\.500,00/.test(t) && /1\.530,00/.test(t), w + ': 30 "me pagou 1.500" avisa que o marcado não bate (' + t + ')'); await foto(q, w + '-30-valor'); ok(await sobra(q) === 0, w + ': nada sai da tela'); void sel;
      await q.keyboard.press('Escape'); await q.waitForTimeout(700); await dizer('Caiu o pagamento da UPA hoje'); await foto(q, w + '-31-caiu-hoje'); await q.click('#voz-ok'); await q.waitForTimeout(1200); let d = await guardado(q);
      ok(!d.shifts.find((x) => x.id === 'hoje').recebido && d.shifts.filter((x) => /velho/.test(x.id) && x.recebido).length >= 1, w + ': 31 "caiu hoje" marca o atrasado, não o plantão de hoje (' + d.shifts.map((x) => x.id + ':' + !!x.recebido) + ')');
      const a5 = dia(5).split('-').reverse().slice(0, 2).join('/'); await q.waitForTimeout(500); await dizer(`Plantão na UPA dia ${a5} de dia e plantão na UPA dia ${a5} de dia`); await foto(q, w + '-33-repetido'); if (await q.$('#voz-ok')) await q.click('#voz-ok'); await q.waitForTimeout(1200); d = await guardado(q);
      ok(d.shifts.filter((x) => x.date === dia(5)).length === 1, w + ': 33 plantão dito duas vezes entra uma vez (' + d.shifts.filter((x) => x.date === dia(5)).length + ')'); ok(!X.erros.length, w + ': sem erros ' + X.erros.join(' | ')); await X.ctx.close();
    }
  }
  // ---------- investimentos na tela ----------
  if (vai('invest')) for (const [w, h, tema] of [...TAM, [1440, 900, 'claro']]) {
    const mexer = (d) => { d.investments = [L('compra', dia(-40), 100, 30), L('compra', dia(-40), 10, 100, { description: 'AAPL', category: 'Exterior', moeda: 'USD', fx: 5 }), { ...RF('compra', dia(-90), 5000), description: 'Tesouro Selic' }, { ...RF('compra', dia(-90), 8000), description: 'Tesouro Selic', category: 'Reserva de oportunidade' }]; d.investments.forEach((i, n) => { i.id = (T0 - 40 * 864e5 + n * 1000).toString(36) + 'aaaaaa'; }); d.cotacoes = { PETR4: 40, AAPL: 110, __USD: 6, __hist: [-3, -2, -1].map((n) => ({ d: dia(n), v: 23600, b: 21000, s: 0 })) }; };
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer });
    if (w > 1000) await irPara(p, 'investimentos'); else await mais(p, 'investimentos'); await p.waitForTimeout(800);
    const novo = async (cat, desc, tipo, q, pr) => { await p.evaluate(() => { if (!document.querySelector('.inv-form')) document.querySelector('#inv-novo').click(); }); await p.waitForTimeout(500); await p.click(`[data-inv-tipo="${tipo}"]`); await p.click('#inv-cat'); await p.waitForTimeout(200); await p.click(`[data-inv-cat="${cat}"]`); await p.waitForTimeout(300); await p.locator('.inv-campos input').first().fill(desc); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(200); await p.fill('#inv-qtd', q); await p.locator('#inv-pm input').fill(pr); await p.waitForTimeout(400); };
    // 41
    await novo('Exterior', 'MSFT', 'compra', '2.125', '10000'); const tl = (await p.innerText('.total-line')).replace(/\s+/g, ' '); ok(/212,50/.test(tl), w + ': 41 2.125 ações a US$ 100 = US$ 212,50 (' + tl + ')'); await foto(p, w + '-41-exterior', '#inv-qtd'); await p.click('#inv-salvar'); await p.waitForTimeout(800);
    let d = await guardado(p); ok(perto((d.investments.find((x) => x.description === 'MSFT') || {}).qty, 2.125), w + ': 41 grava 2,125');
    // 36
    await novo('Ações', 'PETR4', 'venda', '150', '4000'); await foto(p, w + '-36-venda', '.pos-preview'); const tv = (await p.innerText('.inv-form')).replace(/\s+/g, ' '); await p.click('#inv-salvar'); await p.waitForTimeout(800); d = await guardado(p); const vd = d.investments.find((x) => x.tipo === 'venda');
    ok(/limitada/.test(tv) && /Total: R\$ 4\.000,00/.test(tv) && vd && vd.qty === 100 && perto(vd.amount, -4000), w + ': 36 vendeu 150 tendo 100: grava 100 (' + (vd && vd.qty + ' · ' + vd.amount) + ')');
    // 39: dois títulos com o mesmo nome, um na Renda Fixa e outro na Reserva: informar o saldo de um não apaga o do outro
    await p.evaluate(() => document.querySelector('[data-aba="ativos"]').click()); await p.waitForTimeout(600);
    ok(await sobra(p) === 0, w + ': nada sai da tela'); await foto(p, w + '-ativos');
    const saldo = async (cat, v) => { const g = p.locator(`[data-classe="${cat}"]`); await g.waitFor(); if (!(await g.locator('.ac-top').count())) await g.locator('button').first().click(); await p.waitForTimeout(400); if (!(await g.locator('[data-rf-saldo] input').count())) await g.locator('.ac-top').first().click(); await p.waitForTimeout(400); await g.locator('[data-rf-saldo] input').first().fill(v); await p.waitForTimeout(200); await g.locator('[data-rf-salvar]').first().click(); await p.waitForTimeout(800); };
    await saldo('Renda Fixa', '560000'); await saldo('Reserva de oportunidade', '910000'); d = await guardado(p);
    const tes = await p.evaluate((x) => window.__carteira(x.investments, x.cotacoes).positions.filter((y) => y.description === 'Tesouro Selic').map((y) => y.category + ' ' + y.value).sort().join(' · '), d); ok(tes === 'Renda Fixa 5600 · Reserva de oportunidade 9100', w + ': 39 cada Tesouro Selic com o seu saldo (' + tes + ')'); await foto(p, w + '-39-reserva', '[data-classe="Reserva de oportunidade"]');
    // 40: papel que já tinha, lançado hoje com ganho, não vira rendimento do mês
    await novo('Ações', 'VALE3', 'compra', '100', '2000'); await p.evaluate(() => { const c = document.querySelector('#inv-inicial input'); if (c && !c.checked) c.click(); }); await p.waitForTimeout(200); await p.click('#inv-salvar'); await p.waitForTimeout(700);
    if (w > 1000) {
      const X = await guardado(p); const rm = async (cot) => { const Y = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer: (x) => { Object.assign(x, X); x.investments = x.investments.filter((i) => i.tipo !== 'venda' && i.saldoRF === undefined && i.description !== 'MSFT'); x.cotacoes = { ...x.cotacoes, VALE3: cot, __hist: [-3, -2, -1].map((n) => ({ d: dia(n), v: 23600, b: 21000, s: 0 })) }; } });
        await irPara(Y.p, 'investimentos'); await Y.p.waitForTimeout(600); await Y.p.click('[data-aba="evolucao"]'); await Y.p.waitForTimeout(900); const t = await Y.p.evaluate(() => { const c = document.querySelector('#rent-mensal'); return c ? c.querySelector('tr.forte .an-tot').innerText : ''; }); const g = (await guardado(Y.p)).cotacoes.__hist.slice(-1)[0]; await foto(Y.p, w + '-40-rentabilidade', '#rent-mensal'); await Y.ctx.close(); return [t, g]; };
      const [t, g] = await rm(60); ok(Math.abs(Number(t.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'))) < 0.05 && perto(g.g, 4000), '40 VALE3 que já valia mais: o mês não vira +17% (' + t + ' · ' + JSON.stringify(g) + ')');
    }
    ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await ctx.close();
  }
  // ---------- planilha de posição da B3 ----------
  if (vai('planilha')) for (const [w, h, tema] of [...TAM, [1440, 900, 'claro']]) {
    const f = path.join(DIR, w + 'pos.csv'); const arq = 'Produto;Instituição;Código de Negociação;Quantidade;Preço de Fechamento;Valor Atualizado;Valor Aplicado\nITSA4 - ITAUSA;XP;ITSA4;100;10,00;1000,00;\nB3SA3 - B3 SA;XP;B3SA3;200;12,00;2400,00;\nCDB Banco Teste;XP;;1;-;5600,00;5000,00\nCDB Banco Novo;XP;;1;-;2300,00;2000,00\n'; fs.writeFileSync(f, arq);
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: E, mexer: (d) => { d.investments = [RF('compra', dia(-90), 5000), { ...RF('compra', dia(-90), 5000), category: 'Reserva de oportunidade' }]; d.cotacoes = {}; } });
    await p.evaluate(() => window.__carregarImportar()); if (w > 1000) await irPara(p, 'importar'); else await mais(p, 'importar'); await tocar(p, '^Minha carteira'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-fonte="b3"]').click()); await p.waitForTimeout(300); await p.setInputFiles('input[type=file]', f); await p.waitForTimeout(900);
    const r = await p.evaluate(() => [...document.querySelectorAll('.imp-row')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 30) + ' => ' + x.querySelector('select').value)); ok(r.length === 4 && /=> criar/.test(r[1]) && /=> valor/.test(r[2]), w + ': planilha lida (' + r.join(' | ') + ')');
    ok(await p.evaluate(() => document.querySelector('#b3-ja-tinha [data-ja="sim"]').getAttribute('aria-pressed') === 'true'), w + ': 43 pergunta se já tinha'); await foto(p, w + '-43-ja-tinha', '#b3-ja-tinha'); ok(await sobra(p) === 0, w + ': nada sai da tela');
    await p.evaluate(() => [...document.querySelectorAll('.imp-actions button')].pop().click()); await p.waitForTimeout(1000); const d = await guardado(p); const n = d.investments.filter((i) => i.batch);
    ok(n.filter((i) => i.tipo === 'compra').length === 3 && n.filter((i) => i.tipo === 'compra').every((i) => i.posicaoInicial), w + ': 43 a carteira antiga entra como "já tinha" (não sai do caixa)');
    const c = await p.evaluate((x) => window.__carteira(x.investments, x.cotacoes).positions.map((y) => y.category + '|' + y.description + '|' + y.cost + '|' + y.value), d);
    ok(c.includes('Renda Fixa|CDB Banco Teste|5000|5600') && c.includes('Renda Fixa|CDB Banco Novo|2000|2300') && c.includes('Reserva de oportunidade|CDB Banco Teste|5000|5000'), w + ': 42 e 39 o saldo vai para o título certo (' + c.join(' · ') + ')');
    if (w > 1000) await irPara(p, 'investimentos'); else await mais(p, 'investimentos'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-aba="ativos"]').click()); await p.waitForTimeout(700); await foto(p, w + '-42-carteira');
    ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await ctx.close(); fs.unlinkSync(f);
  }
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('ERRO', e.message.split('\n').slice(0, 3).join(' | ')); process.exit(1); });
