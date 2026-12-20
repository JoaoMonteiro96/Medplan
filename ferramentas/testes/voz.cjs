// Sallos Voice: leitura das frases por regras (sem internet), a janela "Fale ou escreva", passar, passar à vista
// (saída pelo valor líquido, com Desfazer), despesa do mês, não duplicar, ficha da IA (de mentira) e o histórico.
// "fotos" salva as telas em ferramentas/saida.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra, isoDaqui } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos');
const mexer = (d) => {
  d.vinculos.forEach((v) => { if (v.id === 'v1') v.escala = [{ id: 's1', dias: [1, 2, 3, 4, 5], turno: 'manha', horas: 8 }]; if (v.id === 'v2') v.escala = [{ id: 's2', dias: [6], turno: 'manha', horas: 6 }]; });
  d.shifts = [
    { id: 'a', vinculoId: 'v3', date: isoDaqui(3), gross: 1600, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: isoDaqui(33) },
    { id: 'b', vinculoId: 'v4', date: isoDaqui(3), gross: 1500, hours: 12, periodo: 'SN', recebido: false, prazoDias: 30, payDate: isoDaqui(33) },
    { id: 'c', vinculoId: 'v5', date: isoDaqui(5), gross: 1400, hours: 12, periodo: 'SN', recebido: false, prazoDias: 0, payDate: isoDaqui(5) },
    { id: 'e', vinculoId: 'v3', date: isoDaqui(10), gross: 1600, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: isoDaqui(40) },
    { id: 'rc1', vinculoId: 'v3', date: isoDaqui(-32), gross: 1600, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: isoDaqui(-2) },
  ];
  d.expenses.push({ id: 'cx', description: 'Condomínio', category: 'moradia', amount: 620, dueDate: isoDaqui(1), paid: false, paidDate: null });
};
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const falha = (m) => { ok = false; console.log('FALHA:', m); };
  const { p, erros } = await abrirApp(nav, s.url, { largura: 412, mexer });
  await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
  await p.waitForFunction(() => window.__voz, null, { timeout: 15000 }).catch(() => falha('a tela do Voice não baixou por trás'));

  // ---- 1) regras, com um "hoje" fixo: domingo, 13/12/2026 ----
  const casos = await p.evaluate(() => {
    const ctx = { hoje: '2026-12-13', hospitais: [{ id: 'v3', nome: 'Hospital Central', apelidos: ['centralzão'] }, { id: 'v4', nome: 'Hospital São Lucas' }, { id: 'v5', nome: 'UPA Norte' }],
      shifts: [{ id: 'a', vinculoId: 'v3', date: '2026-12-16', periodo: 'SD', hours: 12, gross: 1600 }, { id: 'b', vinculoId: 'v4', date: '2026-12-16', periodo: 'SN', hours: 12, gross: 1500 }, { id: 'c', vinculoId: 'v5', date: '2026-12-18', periodo: 'SN', hours: 12, gross: 1400 }, { id: 'e', vinculoId: 'v3', date: '2026-12-23', periodo: 'SD', hours: 12, gross: 1600 }] };
    const f = (t) => window.__voz.interpretarFala(t, ctx);
    const cg = [{ id: 'v1', nome: 'Diarismo Hospital Norte' }, { id: 'v2', nome: 'Diarismo Clínica Sul' }], esc = { v1: [1, 2, 3, 4, 5], v2: [6] };
    const ctxC = { ...ctx, cargos: cg, escalaEm: (id, dia) => (esc[id].includes(new Date(dia + 'T12:00:00').getDay()) ? 8 : 0) };
    const g = (t) => window.__voz.interpretarFala(t, ctxC), g1 = (t) => window.__voz.interpretarFala(t, { ...ctxC, shifts: [], hospitais: [], cargos: [cg[0]] });
    return {
      L1: f('vou dar um plantão semana que vem no sábado Hospital Aliança 24 horas a cada 12 horas vou ganhar R$ 1.800'),
      L2: f('eu vou dar plantão no Hospital Santa Rita 24 horas e vou ganhar R$ 1.800 a cada 12 horas no dia 20'),
      L3: f('Gastei R$ 500 no mercado'), L4: window.__voz.deFicha({ acao: 'despesa', descricao: 'no mercado', valor: 500, pago: true }, 'x', ctx),
      L6: f('Gastei R$30 num jogo americano preto'), L7: f('paguei 45 reais pelo almoço'),
      L5: f('Peguei um plantão SN na UPA Norte sexta por 1400'),
      k1: g('segunda que vem troquei o diarismo do norte com um colega para sexta-feira dia 12'),
      k2: g('Troquei o diarismo da clínica sul de sábado para o dia 20/12'),
      k3: g('não vou trabalhar no diarismo do norte na quarta'),
      k4: g('faltei no diarismo ontem'), k5: g('trabalhei 6 horas no diarismo do norte hoje'),
      k6: g('troquei o diarismo de terça para quinta'), k7: g1('troquei meu plantão de segunda para sexta'), k8: g1('passei o plantão de quarta'),
      k9: window.__voz.deFicha({ acao: 'cargo_troca', dia: '2026-12-14', novoDia: '2026-12-18', hospital: 'Diarismo Hospital Norte', horas: 0 }, 'x', ctxC),
      k10: g('gastei 50 reais no almoço do diarismo'),
      cg1: f('segunda que vem troquei o diarismo do aliança com um colega para sexta-feira dia 12'), cg2: f('troquei meu dia com um colega para o dia 12'), dz1: f('mercado dia 12'), dz2: f('gastei 12 no mercado'),
      n1: f('Vou fazer um plantão SD de 12 horas no Hospital Central dia 20 de dezembro'),
      n2: f('Peguei mais um plantão na UPA Norte para sábado'),
      n3: f('peguei plantao no hc amanha a noite'),
      n4: f('Vou fazer plantão no São Lucas dia 22 por mil e quinhentos reais'),
      n5: f('Plantão 24h no centralzão 27/12'),
      dup: f('Peguei plantão SD no Hospital Central dia 16'),
      novoH: f('Vou fazer um plantão no Hospital Santa Rita dia 22'),
      semDia: f('Peguei um plantão no Hospital Central'),
      p1: f('Passei o plantão do Central do dia 16'),
      p2: f('Passei o plantão'),
      p3: f('Passei o plantão do dia 16'),
      v1: f('Passei à vista o plantão de sexta da UPA Norte'),
      m1: f('Muda o plantão do Central do dia 16 para o dia 17'),
      m2: f('Troca o plantão de sexta para SD'),
      d1: f('Gastei 250 reais de gasolina hoje'),
      d2: f('Paguei 80 de estacionamento ontem'),
      d3: f('Comprei um estetoscópio por 600 reais'),
      d4: f('Tenho que pagar o boleto do congresso de 1.200,50 dia 20'),
      q1: f('Qual meu próximo plantão?'),
      ...(() => {
        const A = { ...ctx, abertos: { rec: [{ key: 'shift-r1', nome: 'Hospital Central', vinculoId: 'v3', tipo: 'plantao', dateIso: '2026-12-10', trab: '2026-11-10', net: 1280, gross: 1600 }, { key: 'shift-r2', nome: 'Hospital Central', vinculoId: 'v3', tipo: 'plantao', dateIso: '2026-12-28', trab: '2026-11-28', net: 1280, gross: 1600 }, { key: 'shift-u1', nome: 'UPA Norte', vinculoId: 'v5', tipo: 'plantao', dateIso: '2026-12-12', trab: '2026-12-12', net: 1100, gross: 1400 }],
          contas: [{ key: 'exp-e9', nome: 'Internet', cat: 'internet', valor: 149.9, dateIso: '2026-12-14', paga: false }, { key: 'rec-r2', nome: 'Escola', cat: 'educacao', valor: 2900, dateIso: '2026-12-25', paga: false }, { key: 'rec-r1', nome: 'Aluguel', cat: 'moradia', valor: 3200, dateIso: '2026-12-05', paga: true }, { key: 'exp-en', nome: 'Energia', cat: 'energia', valor: 300, dateIso: '2026-12-20', paga: false }, { key: 'exp-ft', nome: 'Fatura do cartão', cat: 'cartao', valor: 6480, dateIso: '2026-12-18', paga: false }] } };
        const a = (t) => window.__voz.interpretarFala(t, A), v = (t, c) => window.__voz.lerVarias(t, c || ctx);
        return {
          b1: a('Caiu o pagamento do Hospital Central'), b2: a('Recebi tudo do Central'), b3: a('A UPA me pagou'), b4: a('Paguei a internet'), b5: a('Paguei a luz'),
          b6: a('Paguei 80 de estacionamento ontem'), b7: a('Paguei o aluguel'), b8: a('Paguei 30 de internet'), b9: a('Paguei 150 de internet'), b10: a('Paguei a fatura do cartão'),
          b11: a('Recebi 1100 da UPA'), b12: a('Peguei um plantão no Hospital Central dia 20 vou receber 1800'), b13: a('Tenho que pagar a escola dia 25'), b14: a('Gastei 50 na internet'),
          w1: v('Gastei 50 no mercado e 30 na farmácia'), w2: v('Peguei plantão sexta e sábado na UPA Norte'), w3: v('Peguei plantão dia 20 e 21 no Hospital Central'),
          w4: v('eu vou dar plantão no Hospital Santa Rita 24 horas e vou ganhar R$ 1.800 a cada 12 horas no dia 20'), w5: v('Paguei a internet e a escola', A),
          w6: v('Gastei cento e cinquenta no mercado'), w7: v('Recebi o plantão do Central e gastei 40 de gasolina', A), w8: v('Plantão SD no Central e SN na UPA amanhã'),
          w9: v('Gastei 200 com pão e leite'), w10: v('Gastei 50 no mercado, 30 na farmácia e 20 de estacionamento ontem'),
          q3: f('Quanto tenho em caixa?'), q4: f('Quanto gastei esse mês?'), q5: f('Quanto gastei com mercado mês passado?'), q6: f('Quanto o Hospital Central me deve?'), q7: f('Quanto falta pagar?'), q8: f('Quanto já recebi esse mês?'), q9: f('Quem me deve?'), q10: f('Quanto falta receber?'),
          f1: window.__voz.deFicha({ acao: 'receber', dia: '', hospital: 'Hospital Central', valor: 0, descricao: '' }, 'x', A), f2: window.__voz.deFicha({ acao: 'pagar', dia: '', hospital: '', valor: 0, descricao: 'internet' }, 'x', A),
          f3: window.__voz.deFicha({ acao: 'pagar', dia: '', hospital: '', valor: 90, descricao: 'almoço', pago: true }, 'x', A), f4: window.__voz.deFicha({ acao: 'pergunta', pergunta: 'caixa', hospital: '', descricao: '' }, 'x', A),
          c1: window.__voz.catVoz('Jogo americano', { 'jogo americano preto': 'compras' }), c2: window.__voz.catVoz('Jogo', { 'jogo americano preto': 'compras' }), c3: window.__voz.catVoz('Gasolina', {}),
        };
      })(),
      q2: f('Quantas horas trabalhei esse mês'),
      nada: f('asdf qwer zxcv'),
    };
  });
  const c = casos, eq = (nome, got, exp) => { if (JSON.stringify(got) !== JSON.stringify(exp)) falha(`${nome}: veio ${JSON.stringify(got)}, esperado ${JSON.stringify(exp)}`); };
  eq('L1 frase comprida', [c.L1.acao, c.L1.nomeNovo, c.L1.data, c.L1.horas, c.L1.valor], ['novo', 'Hospital Aliança', '2026-12-19', 24, 3600]);
  eq('L2 frase comprida', [c.L2.nomeNovo, c.L2.data, c.L2.horas, c.L2.valor], ['Hospital Santa Rita', '2026-12-20', 24, 3600]);
  eq('L3 gasto sem "no"', [c.L3.desc, c.L3.valor, c.L4.desc], ['Mercado', 500, 'Mercado']);
  eq('L6 gasto sem "num"/"pelo"', [c.L6.desc, c.L6.valor, c.L7.desc], ['Jogo americano preto', 30, 'Almoço']);
  eq('L5 valor normal não dobra', [c.L5.vid, c.L5.valor, c.L5.horas], ['v5', 1400, 12]);
  eq('k1 troca', [c.k1.acao, c.k1.modo, c.k1.cvid, c.k1.data, c.k1.para, c.k1.seguro], ['cargo', 'troca', 'v1', '2026-12-14', '2026-12-18', true]);
  eq('k2 troca com data', [c.k2.modo, c.k2.cvid, c.k2.data, c.k2.para, c.k2.seguro], ['troca', 'v2', '2026-12-19', '2026-12-20', true]);
  eq('k3 não trabalhei', [c.k3.acao, c.k3.modo, c.k3.cvid, c.k3.data, c.k3.seguro], ['cargo', 'falta', 'v1', '2026-12-16', true]);
  eq('k4 faltei ontem (sábado: só a Clínica Sul tem escala)', [c.k4.modo, c.k4.cvid, c.k4.data], ['falta', 'v2', '2026-12-12']);
  eq('k5 horas', [c.k5.modo, c.k5.cvid, c.k5.data, c.k5.horas, c.k5.seguro], ['horas', 'v1', '2026-12-13', 6, true]);
  eq('k6 troca sem nome (terça: só o Norte)', [c.k6.modo, c.k6.cvid, c.k6.data, c.k6.para], ['troca', 'v1', '2026-12-15', '2026-12-17']);
  eq('k7 "plantão" de quem só tem cargo', [c.k7.acao, c.k7.modo, c.k7.cvid, c.k7.data, c.k7.para], ['cargo', 'troca', 'v1', '2026-12-14', '2026-12-18']);
  eq('k8 passei o plantão de quem só tem cargo', [c.k8.acao, c.k8.modo, c.k8.data], ['cargo', 'falta', '2026-12-16']);
  eq('k9 ficha da IA de cargo', [c.k9.acao, c.k9.modo, c.k9.cvid, c.k9.data, c.k9.para], ['cargo', 'troca', 'v1', '2026-12-14', '2026-12-18']);
  eq('k10 gasto continua despesa', [c.k10.acao, c.k10.valor], ['despesa', 50]);
  eq('cargo fixo não vira despesa', [c.cg1.acao, c.cg2.acao], ['cargo', null]); eq('número solto sem gasto não é despesa', [c.dz1.acao, c.dz2.acao, c.dz2.valor], [null, 'despesa', 12]);
  eq('n1', [c.n1.acao, c.n1.vid, c.n1.data, c.n1.periodo, c.n1.horas, c.n1.seguro], ['novo', 'v3', '2026-12-20', 'SD', 12, true]);
  eq('n2', [c.n2.acao, c.n2.vid, c.n2.data, c.n2.seguro], ['novo', 'v5', '2026-12-19', true]);
  eq('n3', [c.n3.acao, c.n3.vid, c.n3.data, c.n3.periodo], ['novo', 'v3', '2026-12-14', 'SN']);
  eq('n4', [c.n4.acao, c.n4.vid, c.n4.data, c.n4.valor, c.n4.seguro], ['novo', 'v4', '2026-12-22', 1500, true]);
  eq('n5', [c.n5.acao, c.n5.vid, c.n5.data, c.n5.horas, c.n5.periodo], ['novo', 'v3', '2026-12-27', 24, '']);
  eq('dup', [c.dup.acao, c.dup.dup, c.dup.seguro], ['novo', true, false]);
  eq('novoH', [c.novoH.acao, c.novoH.vid, c.novoH.nomeNovo, c.novoH.data, c.novoH.seguro], ['novo', null, 'Hospital Santa Rita', '2026-12-22', false]);
  eq('semDia', [c.semDia.acao, c.semDia.vid, c.semDia.data, c.semDia.seguro], ['novo', 'v3', '', false]);
  eq('p1', [c.p1.acao, c.p1.alvo, c.p1.seguro], ['passar', 'a', true]);
  eq('p2', [c.p2.acao, c.p2.alvo, c.p2.cands.length, c.p2.seguro], ['passar', null, 4, false]);
  eq('p3', [c.p3.acao, c.p3.alvo, c.p3.cands, c.p3.seguro], ['passar', null, ['a', 'b'], false]);
  eq('v1', [c.v1.acao, c.v1.alvo, c.v1.seguro], ['vista', 'c', true]);
  eq('m1', [c.m1.acao, c.m1.alvo, c.m1.muda, c.m1.seguro], ['mudar', 'a', { date: '2026-12-17' }, true]);
  eq('m2', [c.m2.acao, c.m2.alvo, c.m2.muda], ['mudar', 'c', { periodo: 'SD', hours: 12 }]);
  eq('d1', [c.d1.acao, c.d1.valor, c.d1.desc, c.d1.data, c.d1.pago, c.d1.seguro], ['despesa', 250, 'Gasolina', '2026-12-13', true, true]);
  eq('d2', [c.d2.acao, c.d2.valor, c.d2.desc, c.d2.data], ['despesa', 80, 'Estacionamento', '2026-12-12']);
  eq('d3', [c.d3.acao, c.d3.valor, c.d3.desc], ['despesa', 600, 'Estetoscópio']);
  eq('d4', [c.d4.acao, c.d4.valor, c.d4.data, c.d4.pago], ['despesa', 1200.5, '2026-12-20', false]);
  eq('q1', [c.q1.acao, c.q1.perg], ['pergunta', 'proximo']);
  eq('q2', [c.q2.acao, c.q2.perg], ['pergunta', 'horas']);
  eq('nada', [c.nada.acao], [null]);
  // recebi e paguei falando
  eq('b1 caiu o pagamento', [c.b1.acao, c.b1.marc, c.b1.cands.length, c.b1.seguro], ['receber', ['shift-r1'], 2, true]);
  eq('b2 recebi tudo', [c.b2.acao, c.b2.marc], ['receber', ['shift-r1', 'shift-r2']]);
  eq('b3 a UPA me pagou', [c.b3.acao, c.b3.marc, c.b3.seguro], ['receber', ['shift-u1'], true]);
  eq('b4 paguei a internet', [c.b4.acao, c.b4.marc, c.b4.seguro], ['pagar', ['exp-e9'], true]);
  eq('b5 paguei a luz (pela categoria)', [c.b5.acao, c.b5.marc], ['pagar', ['exp-en']]);
  eq('b6 gasto novo continua despesa', [c.b6.acao, c.b6.valor, c.b6.desc], ['despesa', 80, 'Estacionamento']);
  eq('b7 conta já paga', [c.b7.acao, c.b7.ja, c.b7.marc], ['pagar', 'Aluguel', []]);
  eq('b8 valor muito diferente é gasto novo', [c.b8.acao, c.b8.valor], ['despesa', 30]);
  eq('b9 valor pago', [c.b9.acao, c.b9.marc, c.b9.valor], ['pagar', ['exp-e9'], 150]);
  eq('b10 fatura do cartão', [c.b10.acao, c.b10.marc], ['pagar', ['exp-ft']]);
  eq('b11 recebi com valor', [c.b11.acao, c.b11.marc], ['receber', ['shift-u1']]);
  eq('b12 "vou receber" é plantão novo', [c.b12.acao, c.b12.valor], ['novo', 1800]);
  eq('b13 "tenho que pagar" não dá baixa', [c.b13.acao, c.b13.pago], ['despesa', false]);
  eq('b14 "gastei" nunca dá baixa', [c.b14.acao, c.b14.valor], ['despesa', 50]);
  // várias coisas numa frase
  const L = (l) => l.map((x) => [x.acao, x.valor || 0, x.desc || x.vid || x.nomeNovo || '', x.data]);
  eq('w1 dois gastos', L(c.w1), [['despesa', 50, 'Mercado', '2026-12-13'], ['despesa', 30, 'Farmácia', '2026-12-13']]);
  eq('w2 sexta e sábado', L(c.w2), [['novo', 0, 'v5', '2026-12-18'], ['novo', 0, 'v5', '2026-12-19']]);
  eq('w3 dia 20 e 21', L(c.w3), [['novo', 0, 'v3', '2026-12-20'], ['novo', 0, 'v3', '2026-12-21']]);
  eq('w4 um plantão só (frase comprida)', [c.w4.length, c.w4[0].valor, c.w4[0].horas], [1, 3600, 24]);
  eq('w5 duas contas', c.w5.map((x) => [x.acao, x.marc]), [['pagar', ['exp-e9']], ['pagar', ['rec-r2']]]);
  eq('w6 "cento e cinquenta" é um número', [c.w6.length, c.w6[0].valor], [1, 150]);
  eq('w7 recebi e gastei', c.w7.map((x) => x.acao), ['receber', 'despesa']);
  eq('w8 dois hospitais no mesmo dia', L(c.w8).map((x) => [x[2], x[3]]).concat([c.w8.map((x) => x.periodo)]), [['v3', '2026-12-14'], ['v5', '2026-12-14'], ['SD', 'SN']]);
  eq('w9 "pão e leite" é um gasto só', [c.w9.length, c.w9[0].valor], [1, 200]);
  eq('w10 três gastos, dia dito uma vez', L(c.w10).map((x) => [x[1], x[3]]), [[50, '2026-12-12'], [30, '2026-12-12'], [20, '2026-12-12']]);
  eq('perguntas novas', [c.q3.perg, c.q4.perg, [c.q5.perg, c.q5.cat, c.q5.per], [c.q6.perg, c.q6.vid], c.q7.perg, c.q8.perg, c.q9.perg, c.q10.perg], ['caixa', 'gasto', ['gasto', 'mercado', 'passado'], ['deve', 'v3'], 'contas', 'recebido', 'deve', 'receber']);
  eq('fichas novas da IA', [[c.f1.acao, c.f1.marc], [c.f2.acao, c.f2.marc], [c.f3.acao, c.f3.valor, c.f3.desc], [c.f4.acao, c.f4.perg]], [['receber', ['shift-r1']], ['pagar', ['exp-e9']], ['despesa', 90, 'Almoço'], ['pergunta', 'caixa']]);
  eq('categoria aprendida', [c.c1, c.c2, c.c3], ['compras', 'lazer', 'transporte']);
  if (!/congresso/i.test(c.d4.desc)) falha('d4: nome da despesa veio ' + c.d4.desc);

  // ---- 2) a janela ----
  const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  const abrir = async () => { await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(300); };
  const dizer = async (t) => { await p.fill('#voz-txt', t); await p.click('#voz-entender'); await p.waitForTimeout(500); };
  const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(900); };
  const foto = async (n) => { if (FOTOS) await p.screenshot({ path: path.join(OUT, 'voz-' + n + '.png') }); };
  const DM = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
  const dia8 = isoDaqui(8);
  const hojeApp = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });

  await abrir(); await foto('1-vazio');
  if (await sobra(p) > 1) falha('janela vazia sai da tela');
  // novo plantão em hospital conhecido: valor e turno do último vêm sozinhos
  await dizer(`Peguei um plantão no Hospital Central dia ${DM(dia8)}`);
  const conf = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, valor: (document.querySelector('#voz-valor') || {}).value, dia: (document.querySelector('#voz-dia') || {}).value, falta: (document.querySelector('#voz-falta') || {}).textContent || '', sd: !!document.querySelector('#voz-conf .preset-btn.on') }));
  if (conf.acao !== 'novo' || conf.dia !== dia8 || !/1\.600/.test(conf.valor || '') || conf.falta) falha('confirmação do plantão novo: ' + JSON.stringify(conf));
  await foto('2-novo');
  let antes = (await dados()).shifts.length;
  await p.click('#voz-ok'); await p.waitForTimeout(1200);
  let d = await dados(); const novo = d.shifts.find((x) => x.date === dia8 && x.vinculoId === 'v3');
  if (d.shifts.length !== antes + 1 || !novo || novo.gross !== 1600 || novo.periodo !== 'SD' || novo.prazoDias !== 30) falha('plantão novo não gravou certo: ' + JSON.stringify(novo));
  if (!(d.contab.vozHist || []).length) falha('histórico "Feito por voz" vazio');
  await p.waitForTimeout(5500);
  // a mesma frase de novo não duplica
  await abrir(); await dizer(`Peguei um plantão no Hospital Central dia ${DM(dia8)}`);
  const dup = await p.evaluate(() => ({ falta: (document.querySelector('#voz-falta') || {}).textContent || '', off: document.querySelector('#voz-ok').disabled }));
  if (!/já está na agenda/.test(dup.falta) || !dup.off) falha('deixou duplicar: ' + JSON.stringify(dup));
  // frase sem dia: pede o dia e não deixa confirmar
  await p.click('#voz-outra'); await dizer('Peguei um plantão na UPA Norte');
  const semDia = await p.evaluate(() => ({ falta: (document.querySelector('#voz-falta') || {}).textContent || '', off: document.querySelector('#voz-ok').disabled }));
  if (!/dia/.test(semDia.falta) || !semDia.off) falha('lançaria sem dia: ' + JSON.stringify(semDia));
  // hospital novo: pede quando paga
  await p.click('#voz-outra'); await dizer(`Vou fazer um plantão no Hospital Santa Rita dia ${DM(dia8)}`);
  const hn = await p.evaluate(() => ({ nome: (document.querySelector('#voz-hosp') || {}).value, prazo: !!document.querySelector('#voz-prazo'), off: document.querySelector('#voz-ok').disabled }));
  if (hn.nome !== 'Hospital Santa Rita' || !hn.prazo || !hn.off) falha('hospital novo: ' + JSON.stringify(hn));
  await foto('3-hospital-novo');
  // dois plantões no mesmo dia: mostra os dois e não apaga sem escolher
  await p.click('#voz-outra'); await dizer(`Passei o plantão do dia ${DM(isoDaqui(3))}`);
  const esc = await p.evaluate(() => ({ n: document.querySelectorAll('#voz-escolha button').length, off: document.querySelector('#voz-ok').disabled }));
  if (esc.n !== 2 || !esc.off) falha('dois plantões no dia: ' + JSON.stringify(esc));
  await foto('4-escolher');
  // passei o plantão: apaga, com Desfazer
  await p.click('#voz-outra'); await dizer(`Passei o plantão da UPA Norte do dia ${DM(isoDaqui(5))}`);
  await foto('5-passar');
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); if (d.shifts.some((x) => x.id === 'c')) falha('"passei o plantão" não tirou da agenda');
  await desfazer(); d = await dados(); if (!d.shifts.some((x) => x.id === 'c')) falha('Desfazer não devolveu o plantão passado');
  await p.waitForTimeout(5500);
  // passei à vista: fica na agenda, marcado, e sai o valor líquido
  const despAntes = (await dados()).expenses.length;
  await abrir(); await dizer(`Passei à vista o plantão do Hospital Central do dia ${DM(isoDaqui(3))}`);
  const liqTela = await p.evaluate(() => (document.querySelector('#voz-saida') || {}).value || '');
  await foto('6-vista');
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); const pa = d.shifts.find((x) => x.id === 'a'), saida = d.expenses.find((e) => e.passadoDe === 'a');
  if (!pa || pa.passado !== 'vista' || pa.hours !== 0 || pa.horasAntes !== 12) falha('plantão à vista não ficou marcado: ' + JSON.stringify(pa));
  if (!saida || !saida.paid || !(saida.amount > 0 && saida.amount < 1600) || !/passado à vista · Hospital Central/.test(saida.description)) falha('saída do plantão à vista (tem que ser o líquido): ' + JSON.stringify(saida) + ' tela ' + liqTela);
  else console.log('  à vista: bruto 1600, saída (líquido) ' + saida.amount);
  // aparece marcado no dia da agenda
  await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="calendario"]'); if (b) b.click(); }); await p.waitForTimeout(700);
  const alvoDia = String(Number(isoDaqui(3).slice(8)));
  const mesmoMes = isoDaqui(3).slice(0, 7) === isoDaqui(0).slice(0, 7);
  if (mesmoMes) {
    await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === n); if (c) c.click(); }, alvoDia); await p.waitForTimeout(600);
    if (!(await p.evaluate(() => !!document.querySelector('.dia-it.pl .pl-vista')))) falha('o dia da agenda não mostra "Passado à vista"');
    await foto('7-agenda-vista');
    await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.querySelector('.sheet-backdrop'); if (b) b.click(); }); await p.waitForTimeout(400);
  }
  await desfazer(); d = await dados(); const pa2 = d.shifts.find((x) => x.id === 'a');
  if (pa2.passado || pa2.hours !== 12 || d.expenses.length !== despAntes) falha('Desfazer do "à vista" não voltou tudo: ' + JSON.stringify(pa2) + ' despesas ' + d.expenses.length + '/' + despAntes);
  await p.waitForTimeout(5500);
  // despesa do mês
  await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="despesas"], .dk-btn[data-tab="contas"]'); if (b) b.click(); }); await p.waitForTimeout(700);
  if (await p.$('#contas-falar')) { await p.click('#contas-falar'); await p.waitForSelector('#voz-sheet'); } else { falha('sem o botão Falar em Contas'); await abrir(); }
  await dizer('Gastei 250 reais de gasolina hoje'); await foto('8-despesa');
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); const g = d.expenses.find((e) => e.description === 'Gasolina');
  if (!g || g.amount !== 250 || !g.paid || g.dueDate !== hojeApp) falha('despesa por voz: ' + JSON.stringify(g));
  await desfazer(); d = await dados(); if (d.expenses.some((e) => e.description === 'Gasolina')) falha('Desfazer não tirou a despesa');
  await p.waitForTimeout(5500);
  // cargo fixo: trocar o dia, não trabalhei e lançar horas, com Desfazer
  const util = (n0) => { for (let k = n0; k < n0 + 7; k++) { const g2 = new Date(isoDaqui(k) + 'T12:00:00').getDay(); if (g2 >= 1 && g2 <= 5) return isoDaqui(k); } };
  const deC = util(1), sabC = (() => { for (let k = 1; k < 9; k++) if (new Date(isoDaqui(k) + 'T12:00:00').getDay() === 6 && isoDaqui(k) !== deC) return isoDaqui(k); })();
  await abrir(); await dizer(`Troquei o diarismo do norte do dia ${DM(deC)} para o dia ${DM(sabC)}`); await foto('10-cargo-troca');
  const ct = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, modo: (document.querySelector('#voz-modos .on') || {}).dataset?.modo, cargo: (document.querySelector('#voz-cargos .on') || {}).textContent, de: (document.querySelector('#voz-dia') || {}).value, para: (document.querySelector('#voz-para') || {}).value, h: (document.querySelector('#voz-ch') || {}).value, off: document.querySelector('#voz-ok').disabled }));
  if (ct.acao !== 'cargo' || ct.modo !== 'troca' || ct.cargo !== 'Diarismo Hospital Norte' || ct.de !== deC || ct.para !== sabC || ct.h !== '8' || ct.off) falha('troca de dia do cargo: ' + JSON.stringify(ct));
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); let vc = d.vinculos.find((v) => v.id === 'v1'), pr = (d.presencas || []).filter((x) => x.vinculoId === 'v1');
  if (!(vc.escalaOff || {})[deC] || pr.length !== 1 || pr[0].date !== sabC || pr[0].hours !== 8) falha('troca gravada errada: ' + JSON.stringify([vc.escalaOff, pr]));
  await desfazer(); d = await dados(); vc = d.vinculos.find((v) => v.id === 'v1');
  if ((vc.escalaOff || {})[deC] || (d.presencas || []).some((x) => x.vinculoId === 'v1')) falha('Desfazer não voltou a troca do cargo');
  await p.waitForTimeout(5500);
  await abrir(); await dizer(`Não vou trabalhar no diarismo do norte dia ${DM(deC)}`); await foto('11-cargo-falta');
  if (await p.evaluate(() => (document.querySelector('#voz-modos .on') || {}).dataset?.modo !== 'falta' || document.querySelector('#voz-ok').disabled)) falha('não trabalhei no cargo: confirmação errada');
  await p.click('#voz-ok'); await p.waitForTimeout(1000); d = await dados();
  if (!((d.vinculos.find((v) => v.id === 'v1').escalaOff || {})[deC])) falha('não trabalhei não marcou o dia');
  await p.waitForTimeout(5500);
  // dia sem trabalho marcado: não deixa confirmar
  await abrir(); await dizer(`Não vou trabalhar no diarismo do norte dia ${DM(deC)}`);
  const semT = await p.evaluate(() => ({ off: document.querySelector('#voz-ok').disabled, falta: (document.querySelector('#voz-falta') || {}).textContent || '' }));
  if (!semT.off || !/não tem trabalho/.test(semT.falta)) falha('dia já sem trabalho deveria travar: ' + JSON.stringify(semT));
  await p.click('#voz-outra'); await dizer(`Trabalhei 6 horas no diarismo da clínica sul dia ${DM(deC)}`);
  await p.click('#voz-ok'); await p.waitForTimeout(1000); d = await dados();
  if (!(d.presencas || []).some((x) => x.vinculoId === 'v2' && x.date === deC && x.hours === 6)) falha('horas no cargo não lançadas: ' + JSON.stringify(d.presencas));
  await p.waitForTimeout(5500);
  // frase que as regras não entendem: sem conta, mostra o que deu e não grava; com a IA (de mentira), vem a ficha
  await abrir(); await dizer('asdf qwer zxcv');
  if (!(await p.$('#voz-erro'))) falha('frase sem sentido deveria dizer "Não entendi"');
  await p.evaluate((dia) => { window.__sallosVozIA = async () => ({ acao: 'passar', dia, hospital: 'UPA Norte', turno: '', horas: 0, valor: 0, descricao: '', pago: false, novoDia: '', novoTurno: '', novoValor: 0, pergunta: '' }); }, isoDaqui(5));
  await dizer('o colega vai ficar no meu lugar na upa');
  const ia = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, alvo: (document.querySelector('#voz-alvo') || {}).textContent || '' }));
  if (ia.acao !== 'passar' || !/UPA Norte/.test(ia.alvo)) falha('ficha da IA não virou confirmação: ' + JSON.stringify(ia));
  // ficha inventada pela IA (plantão que não existe) não apaga nada
  await p.evaluate(() => { window.__sallosVozIA = async () => ({ acao: 'passar', dia: '2031-01-01', hospital: 'UPA Norte', turno: '', horas: 0, valor: 0, descricao: '', pago: false, novoDia: '', novoTurno: '', novoValor: 0, pergunta: '' }); });
  await p.click('#voz-outra'); await dizer('o colega vai ficar no meu lugar na upa');
  const inv = await p.evaluate(() => ({ off: document.querySelector('#voz-ok').disabled, falta: (document.querySelector('#voz-falta') || {}).textContent || '' }));
  if (!inv.off || !/Não achei/.test(inv.falta)) falha('ficha com plantão que não existe: ' + JSON.stringify(inv));
  await p.evaluate(() => { delete window.__sallosVozIA; });
  // pergunta
  await p.click('#voz-outra'); await dizer('Qual meu próximo plantão?');
  const rsp = await p.evaluate(() => (document.querySelector('#voz-resposta') || {}).textContent || '');
  if (!/próximo plantão/.test(rsp) || !/Hospital/.test(rsp)) falha('pergunta do próximo plantão: ' + rsp);
  await foto('9-pergunta');
  for (const [frase, re] of [['Quanto tenho em caixa?', /em caixa hoje/], ['Quanto gastei esse mês?', /pagos neste mês/], ['Quanto o Hospital Central me deve?', /Hospital Central deve/], ['Quanto falta pagar?', /contas para pagar/], ['Quanto já recebi esse mês?', /já caíram neste mês/]]) {
    await p.click('#voz-outra'); await dizer(frase);
    const t = await p.evaluate(() => (document.querySelector('#voz-resposta') || {}).textContent || ''); if (!re.test(t)) falha(`pergunta "${frase}": ${t}`);
    if (/deve/.test(frase)) await foto('12-pergunta-deve');
  }
  // várias coisas numa frase: lista, um Confirmar e um Desfazer para tudo
  let nDesp = (await dados()).expenses.length;
  await p.click('#voz-outra'); await dizer('Gastei 50 no mercado e 30 na farmácia'); await foto('13-varios');
  const vz = await p.evaluate(() => ({ n: document.querySelectorAll('#voz-lista .fala-it').length, bt: (document.querySelector('#voz-ok') || {}).textContent || '', off: document.querySelector('#voz-ok').disabled }));
  if (vz.n !== 2 || !/Confirmar os 2/.test(vz.bt) || vz.off) falha('duas coisas na frase: ' + JSON.stringify(vz));
  if (await sobra(p) > 1) falha('lista de várias coisas sai da tela');
  await p.click('#voz-lista .fala-it-t'); await p.waitForTimeout(200); await foto('14-varios-aberto');
  if (!(await p.$('#voz-lista #voz-desc'))) falha('abrir uma coisa da lista não mostra os campos');
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); if (d.expenses.length !== nDesp + 2 || !d.expenses.some((e) => e.description === 'Farmácia' && e.amount === 30)) falha('os dois gastos não foram lançados');
  if ((d.contab.vozHist || [])[0].feito.split(' + ').length !== 2) falha('histórico das duas coisas: ' + JSON.stringify(d.contab.vozHist[0]));
  await desfazer(); d = await dados(); if (d.expenses.length !== nDesp) falha('Desfazer não tirou os dois gastos');
  await p.waitForTimeout(5500);
  // dois plantões num hospital novo: o hospital é criado uma vez só
  let nV = (await dados()).vinculos.length, nS = (await dados()).shifts.length;
  await abrir(); await dizer(`Peguei plantão dia ${DM(isoDaqui(12))} e dia ${DM(isoDaqui(13))} no Hospital Boa Vista`);
  await p.click('#voz-lista .fala-it-t'); await p.waitForTimeout(200);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#voz-prazo button')].find((x) => /30/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(200);
  if (await p.evaluate(() => document.querySelector('#voz-ok').disabled)) falha('prazo do hospital novo deveria valer para os dois plantões: ' + (await p.evaluate(() => document.querySelector('#voz-lista').textContent)));
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); if (d.vinculos.length !== nV + 1 || d.shifts.length !== nS + 2 || new Set(d.shifts.slice(-2).map((x) => x.vinculoId)).size !== 1) falha(`hospital novo com dois plantões: hospitais ${d.vinculos.length - nV}, plantões ${d.shifts.length - nS}`);
  await desfazer(); d = await dados(); if (d.vinculos.length !== nV || d.shifts.length !== nS) falha('Desfazer dos dois plantões no hospital novo');
  await p.waitForTimeout(5500);
  // caiu o pagamento: marca recebido, com Desfazer
  await abrir(); await dizer('Caiu o pagamento do Hospital Central'); await foto('15-recebi');
  const rc = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, on: document.querySelectorAll('#voz-rec .fala-ck.on').length, n: document.querySelectorAll('#voz-rec .fala-ck').length, off: document.querySelector('#voz-ok').disabled }));
  if (rc.acao !== 'receber' || rc.on !== 1 || rc.n < 2 || rc.off) falha('caiu o pagamento: ' + JSON.stringify(rc));
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); if (!d.shifts.find((x) => x.id === 'rc1').recebido || d.shifts.find((x) => x.id === 'e').recebido) falha('recebido marcado errado');
  await desfazer(); d = await dados(); if (d.shifts.find((x) => x.id === 'rc1').recebido) falha('Desfazer do recebido');
  await p.waitForTimeout(5500);
  // paguei a conta: dá baixa, com o valor pago, e Desfazer devolve o valor
  await abrir(); await dizer('Paguei 640 de condomínio'); await foto('16-paguei');
  const pg = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, on: document.querySelectorAll('#voz-contas .fala-ck.on').length, v: (document.querySelector('#voz-pago') || {}).value }));
  if (pg.acao !== 'pagar' || pg.on !== 1 || !/640/.test(pg.v || '')) falha('paguei a conta: ' + JSON.stringify(pg));
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); let cx = d.expenses.find((e) => e.id === 'cx'); if (!cx.paid || cx.amount !== 640 || cx.paidDate !== hojeApp) falha('baixa da conta: ' + JSON.stringify(cx));
  await desfazer(); d = await dados(); cx = d.expenses.find((e) => e.id === 'cx'); if (cx.paid || cx.amount !== 620) falha('Desfazer da baixa: ' + JSON.stringify(cx));
  await p.waitForTimeout(5500);
  // conta fixa (Escola): baixa no mês certo. E "é um gasto novo" troca para despesa
  await abrir(); await dizer('Paguei a escola');
  const escK = await p.evaluate(() => document.querySelectorAll('#voz-contas .fala-ck.on').length);
  await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); const esc2 = d.recurringExpenses.find((x) => x.description === 'Escola'), pagos = Object.entries(esc2.paidMonths || {}).filter(([, v]) => v && v.paid && v.paidDate === hojeApp);
  if (escK !== 1 || pagos.length !== 1) falha('baixa da conta fixa: ' + JSON.stringify([escK, esc2.paidMonths]));
  await desfazer(); d = await dados(); if (Object.values(d.recurringExpenses.find((x) => x.description === 'Escola').paidMonths || {}).some((v) => v && v.paidDate === hojeApp)) falha('Desfazer da conta fixa');
  await p.waitForTimeout(5500);
  await abrir(); await dizer('Paguei o condomínio'); await p.click('#voz-gasto-novo'); await p.waitForTimeout(200);
  if (await p.evaluate(() => (document.querySelector('#voz-conf') || {}).dataset?.acao !== 'despesa' || !/Condom/.test((document.querySelector('#voz-desc') || {}).value || ''))) falha('"É um gasto novo" não virou despesa');
  // categoria corrigida fica aprendida
  await p.click('#voz-outra'); await dizer('Gastei 30 num jogo americano preto');
  await p.selectOption('#voz-cat', 'compras'); await p.click('#voz-ok'); await p.waitForTimeout(1000);
  d = await dados(); if ((d.contab.catAprendida || {})['jogo americano preto'] !== 'compras') falha('categoria não foi aprendida: ' + JSON.stringify(d.contab.catAprendida));
  await p.waitForTimeout(5500);
  await abrir(); await dizer('Gastei 20 num jogo americano');
  if (await p.evaluate(() => document.querySelector('#voz-cat').value) !== 'compras') falha('categoria aprendida não voltou');
  // a inteligência (nova) manda várias fichas: vale o que ela mandou, mesmo quando as regras leram outra coisa
  await p.evaluate(() => { window.__sallosVozIA = async () => ({ v: 2, fichas: [{ acao: 'despesa', dia: '', hospital: '', turno: '', horas: 0, valor: 70, descricao: 'pedágio', pago: true }, { acao: 'pagar', dia: '', hospital: '', turno: '', horas: 0, valor: 0, descricao: 'condomínio', pago: true }] }); });
  await p.click('#voz-outra'); await dizer('acertei o condomínio e ainda deixei setenta no pedágio');
  const ia2 = await p.evaluate(() => [...document.querySelectorAll('#voz-lista .fala-it')].map((x) => x.dataset.acao));
  if (JSON.stringify(ia2) !== JSON.stringify(['despesa', 'pagar'])) falha('fichas da IA nova: ' + JSON.stringify(ia2));
  // a inteligência antiga (uma ficha, sem versão) não derruba um "caiu o pagamento" lido pelas regras
  await p.evaluate(() => { window.__sallosVozIA = async () => ({ acao: 'despesa', dia: '', hospital: '', turno: '', horas: 0, valor: 0, descricao: 'pagamento', pago: true }); });
  await p.click('#voz-outra'); await dizer('Caiu o pagamento do Hospital Central');
  if (await p.evaluate(() => (document.querySelector('#voz-conf') || {}).dataset?.acao) !== 'receber') falha('função antiga derrubou o "caiu o pagamento"');
  await p.evaluate(() => { delete window.__sallosVozIA; });
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  // segurar o + abre o Voice já ouvindo; o toque curto continua abrindo o menu
  await p.evaluate(() => { window.__ouviu = 0; window.SpeechRecognition = class { start() { window.__ouviu++; } stop() { this.onend && this.onend(); } abort() {} }; localStorage.removeItem('mediplan-voz-segurou'); });
  const mais = await p.$('button[aria-label="Novo lançamento"]'), cx0 = await mais.boundingBox();
  await p.mouse.move(cx0.x + cx0.width / 2, cx0.y + cx0.height / 2); await p.mouse.down(); await p.waitForTimeout(650);
  const abriu = !!(await p.$('#voz-sheet')); await p.mouse.up(); await p.waitForTimeout(500);
  const seg = await p.evaluate(() => ({ voz: !!document.querySelector('#voz-sheet'), ouviu: window.__ouviu, ouvindo: /Ouvindo/.test(document.querySelector('#voz-sheet')?.textContent || ''), menu: !!document.querySelector('#add-falar'), guardou: localStorage.getItem('mediplan-voz-segurou') }));
  if (!abriu || !seg.voz || seg.ouviu !== 1 || !seg.ouvindo || seg.menu || seg.guardou !== '1') falha('segurar o +: ' + JSON.stringify({ abriu, ...seg }));
  await foto('17-segurou');
  await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500);
  if (!(await p.$('#add-falar')) || (await p.$('#voz-sheet'))) falha('toque curto no + deveria abrir o menu de lançar');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  if (erros.length) falha('erros na página: ' + erros.join(' | '));
  await p.context().close();

  // ---- 3) larguras e temas: nada saindo da tela ----
  for (const [larg, tema] of [[344, 'claro'], [344, 'escuro'], [412, 'escuro'], [1440, 'claro'], [1440, 'escuro']]) {
    const r = await abrirApp(nav, s.url, { largura: larg, altura: larg > 1000 ? 900 : 800, tema, mexer });
    const q = r.p; await q.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    await q.evaluate(() => { const b = [...document.querySelectorAll('.dk-btn[data-tab="calendario"], .dsb-i[data-tab="calendario"]')].find((x) => x.offsetParent); if (b) b.click(); }); await q.waitForTimeout(800);
    if (!(await q.$('#cal-falar'))) { falha(`${larg}: sem o botão Falar na Agenda`); await r.ctx.close(); continue; }
    if (FOTOS) await q.screenshot({ path: path.join(OUT, `voz-agenda-${larg}-${tema}.png`) });
    await q.click('#cal-falar'); await q.waitForSelector('#voz-sheet', { timeout: 8000 }); await q.waitForTimeout(300);
    for (const [n, frase] of [['novo', `Peguei um plantão SN na UPA Norte dia ${DM(dia8)}`], ['vista', `Passei à vista o plantão do Hospital Central do dia ${DM(isoDaqui(3))}`], ['despesa', 'Gastei 250 reais de gasolina hoje'], ['cargo', 'Trabalhei 6 horas no diarismo do norte hoje'], ['varios', 'Gastei 50 no mercado e 30 na farmácia'], ['recebi', 'Caiu o pagamento do Hospital Central'], ['paguei', 'Paguei o condomínio']]) {
      await q.fill('#voz-txt', frase); await q.click('#voz-entender'); await q.waitForTimeout(500);
      const m = await q.evaluate(() => { const sh = document.querySelector('#voz-sheet'), fora = [...sh.querySelectorAll('*')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > sh.getBoundingClientRect().right + 1).length; return { fora, ok: !!document.querySelector('#voz-ok') && !document.querySelector('#voz-ok').disabled, larg: sh.getBoundingClientRect().right - innerWidth }; });
      if (m.fora || !m.ok || m.larg > 1 || await sobra(q) > 1) falha(`${larg} ${tema} ${n}: ${JSON.stringify(m)}`);
      if (FOTOS) await q.screenshot({ path: path.join(OUT, `voz-${n}-${larg}-${tema}.png`) });
      await q.click('#voz-outra'); await q.waitForTimeout(200);
    }
    if (r.erros.length) falha(`${larg} ${tema}: ` + r.erros.join(' | '));
    await r.ctx.close();
  }
  await nav.close(); s.fechar();
  console.log(ok ? 'Tudo certo' : 'COM FALHAS'); process.exit(ok ? 0 : 1);
})();
