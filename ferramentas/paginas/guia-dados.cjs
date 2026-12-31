// O médico inventado das telas da /conheca (uns R$ 32 mil no mês; "hoje" é sempre 16/12/2026): usado por capturar-guia.cjs e capturar-pilares.cjs.
// D = a manhã do dia 16, antes de marcar qualquer coisa (R$ 10.810 no caixa). D2 = depois da etapa Marcar (R$ 13.350).
const fs = require('fs'), path = require('path');
const HOJE = '2026-12-16', D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dados', 'teste.json'), 'utf8'));
let n = 0; const S = (v, date, payDate, gross, recebido, o = {}) => ({ id: 'g' + n++, vinculoId: v, date, payDate, prazoDias: 30, gross, hours: 12, periodo: 'SD', recebido: !!recebido, ...(recebido ? { recebidoEm: payDate } : {}), ...o });
const jan = (v, dia, gross, o) => S(v, '2026-12-' + dia, '2027-01-' + dia, gross, false, o), SN = { periodo: 'SN' }, H24 = { periodo: undefined, hours: 24 };
D.vinculos = D.vinculos.filter((v) => v.id !== 'v2').map((v) => (v.id === 'v1' ? { ...v, valorMensal: 16000, startMonth: '2026-12', recebidoMonths: { '2026-12': true }, escala: [{ id: 'e1', dias: [1, 4], turno: 'manha', horas: 6 }] } : { ...v, prazoPadrao: 30, ...(v.id === 'v4' ? { nome: 'UPA Girassol', taxOverride: 0 } : {}) })); // UPA Girassol: o hospital que não pagou nas conversas da página é o mesmo que a tela cobra
D.shifts = [S('v3', '2026-11-03', '2026-12-03', 2000, 1), S('v3', '2026-11-08', '2026-12-08', 2400, 1), S('v4', '2026-11-02', '2026-12-02', 2000, 1), S('v4', '2026-11-12', '2026-12-12', 2000, 1), S('v5', '2026-11-05', '2026-12-05', 1800, 1, SN), S('v5', '2026-11-10', '2026-12-10', 1800, 1, SN),
  S('v3', '2026-11-16', HOJE, 4000, 0, H24), S('v5', '2026-11-16', HOJE, 2400, 0, SN), S('v4', '2026-11-20', '2026-12-20', 2000, 0), S('v5', '2026-11-25', '2026-12-25', 1800, 0, SN),
  jan('v3', '01', 2000), jan('v5', '04', 1800, SN), jan('v3', '09', 2000), jan('v4', '05', 2000), jan('v4', '12', 4000, H24), jan('v5', '11', 1800, SN), jan('v3', '18', 2000), jan('v4', '19', 2000), jan('v5', '22', 1800, SN)];
D.shifts.forEach((x) => { if (x.vinculoId === 'v4') x.gross = Math.round(x.gross * 0.85); }); // sem imposto na UPA Girassol: a lista e a mensagem de cobrança mostram o mesmo valor (R$ 1.700)
D.oneOffIncomes = []; D.presencas = []; D.contab = { modoApp: 'completo', hojeBlocos: ['hora', 'feitos'] }; D.investments.forEach((x) => { x.posicaoInicial = true; }); D.goals = []; D.limits = {};
const conta = (id, description, amount, category, dia, pago) => ({ id, description, amount, category, dueDate: '2026-12-' + dia, date: '2026-12-' + dia, paid: !!pago, paidDate: pago ? '2026-12-' + dia : null });
D.recurringExpenses = [];
D.expenses = [conta('c1', 'Plano de saúde', 1340, 'saude', '05', 1), conta('c2', 'Mercado', 1650, 'mercado', '08', 1), conta('c3', 'Aluguel', 4800, 'moradia', '10', 1), conta('c4', 'Cartão de crédito', 5200, 'cartao', '12', 1), conta('c5', 'Escola', 2900, 'educacao', '16'), conta('c6', 'Condomínio', 980, 'moradia', '17'), conta('c7', 'Internet', 149.9, 'moradia', '18')];
// Um plantão da UPA Girassol passou do dia 10 e não caiu: é o atraso que a página mostra na folha "Com o Sallos" e que a etapa Cobrar do teste cobra.
// Vale desde a primeira tela do teste (31/12/2026), para a folha e o celular mostrarem a mesma coisa.
const datas = { '2026-11-20': ['2026-11-10', '2026-12-10'], '2026-11-12': ['2026-11-06', '2026-12-06'] };
D.shifts = D.shifts.map((s) => (s.vinculoId === 'v4' && datas[s.date] ? { ...s, date: datas[s.date][0], payDate: datas[s.date][1] } : s));
// Depois da etapa Marcar (Hospital Central e UPA Norte pagaram, a Escola saiu: R$ 13.350 no caixa).
const D2 = JSON.parse(JSON.stringify(D));
D2.shifts = D2.shifts.map((s) => (s.payDate === HOJE ? { ...s, recebido: true, recebidoEm: HOJE } : s));
D2.expenses = D2.expenses.map((c) => (c.id === 'c5' ? { ...c, paid: true, paidDate: HOJE } : c));
module.exports = { HOJE, D, D2, S, SN, H24 };
