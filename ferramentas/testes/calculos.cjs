// Testes de cálculo: lê o app.jsx (sem mudar nada) e confere as contas com exemplos feitos à mão.
// Uso: node ferramentas/testes/calculos.cjs
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../app.jsx"), "utf8");

function trecho(ini, fim) {
  const a = src.indexOf(ini), b = src.indexOf(fim, a);
  if (a < 0 || b < 0) throw new Error("trecho não achado: " + ini);
  return src.slice(a, b);
}
const codigo = [
  src.split("\n").find((l) => l.startsWith("const numOf = ")),
  "let RF_IDX = null; const RF_MEMO = new Map(); const rfIdx = (x) => { RF_IDX = x; RF_MEMO.clear(); };",
  trecho("const rendeOk = ", "// baixa o CDI e o IPCA"),
  trecho("function pascoa(", "function ultimoDiaUtil("),
  trecho("const SIMPLES_III", "const fmtHoras"),
  trecho("const IRPF_ANUAL_2026", "// guias do mês mk"),
  trecho("const valorNoMes = ", "const FORMAS = ["),
  trecho("const FORMAS = [", "const FORMA_CURTA"),
  trecho("function irMensal(", "// tipos de receita"),
].join("\n");
const api = new Function(codigo + "\nreturn { irMensal, numOf, rfIdx, rfFator, rfEstimar, rfDiasUteis, rendeTxt, simplesFaixa, irrfMensal2026, socioRetencoes, calcSimples, calcPresumido, proLaboreParaFatorR, irAnual, liquidoDeVinc, r2, valorNoMes, comValorDesde };")();

let falhas = 0, total = 0;
const perto = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;
function ok(nome, cond, detalhe) { total++; if (cond) console.log("OK   " + nome); else { falhas++; console.log("FALHA " + nome + (detalhe ? "  -> " + detalhe : "")); } }

// aluguel (carnê-leão): desconto simplificado de R$ 607,20 e redução da Lei 15.270 pelo valor recebido
ok("Aluguel de R$ 4.000: sem imposto", api.irMensal(4000) === 0, String(api.irMensal(4000)));
ok("Aluguel de R$ 5.000: sem imposto", api.irMensal(5000) === 0, String(api.irMensal(5000)));
ok("Aluguel de R$ 6.000: R$ 394,54 (base 5.392,80; 27,5% − 908,73 = 574,29; redução 179,75)", perto(api.irMensal(6000), 394.54), String(api.irMensal(6000)));
ok("Aluguel de R$ 8.000: R$ 1.124,29 (base 7.392,80; sem redução acima de 7.350)", perto(api.irMensal(8000), 1124.29), String(api.irMensal(8000)));

// pró-labore e retenções
ok("INSS do sócio: 11% até o teto", api.socioRetencoes(3000).inss === 330);
ok("INSS do sócio: limitado ao teto (11% de 8475,55 = 932,31)", api.socioRetencoes(20000).inss === 932.31);
ok("IRRF zero com pró-labore de R$ 5.000 (redução da Lei 15.270)", api.socioRetencoes(5000).irrf === 0, String(api.socioRetencoes(5000).irrf));
ok("IRRF zero com pró-labore de R$ 3.000", api.socioRetencoes(3000).irrf === 0);
// R$ 10.000: INSS 932,31 (teto não, 11% de 8475,55); base 10000-932,31 = 9067,69; 27,5% - 908,73 = 1585,27
ok("IRRF de R$ 10.000 = 1.584,88", perto(api.socioRetencoes(10000).irrf, 1584.88), String(api.socioRetencoes(10000).irrf));

// Simples Nacional
const f1 = api.simplesFaixa(120000, [[180000, 6, 0], [360000, 11.2, 9360]]);
ok("Simples: 1ª faixa, alíquota efetiva = nominal", f1.faixa === 1 && f1.efetiva === 6);
const f2 = api.simplesFaixa(300000, [[180000, 6, 0], [360000, 11.2, 9360]]);
ok("Simples: 300 mil, efetiva = (300000*11,2% - 9360)/300000 = 8,08%", perto(f2.efetiva, 8.08, 1e-6), String(f2.efetiva));
// receita 20.000/mês (rbt12 240.000), pró-labore 5.600 (fator R = 67200/240000 = 28% => Anexo III)
const s = api.calcSimples({ receitaMes: 20000, rbt12: 240000, proLabore: 5600, folha: 0 });
ok("Simples: Fator R de 28% cai no Anexo III", s.anexo === "III", s.anexo);
ok("Simples: DAS = 20000 * 8,08%... (anexo III, 2ª faixa) = 1.616,00", perto(s.itens.find((i) => i.id === "das").valor, 20000 * ((240000 * 0.112 - 9360) / 240000), 0.01), String(s.itens.find((i) => i.id === "das").valor));
const s5 = api.calcSimples({ receitaMes: 20000, rbt12: 240000, proLabore: 3000, folha: 0 });
ok("Simples: Fator R abaixo de 28% cai no Anexo V", s5.anexo === "V", s5.anexo);
ok("Pró-labore que leva o Fator R a 28% (240 mil, sem folha) = 5.600,00", api.proLaboreParaFatorR({ receitaMes: 20000, rbt12: 240000, folha: 0 }) === 5600);

// Lucro presumido, serviço hospitalar: 8% IR e 12% CSLL
const p = api.calcPresumido({ receitaMes: 50000, rbt12: 600000, proLabore: 0, folha: 0, issPct: 3, hospitalar: true });
const v = (id) => (p.itens.find((i) => i.id === id) || { valor: 0 }).valor;
ok("Presumido hospitalar: IRPJ = 50000*8%*15% = 600", v("irpj") === 600);
ok("Presumido hospitalar: CSLL = 50000*12%*9% = 540", v("csll") === 540);
ok("Presumido: PIS 0,65% = 325 e Cofins 3% = 1.500", v("pis") === 325 && v("cofins") === 1500);
ok("Presumido: ISS 3% = 1.500", v("iss") === 1500);
const p2 = api.calcPresumido({ receitaMes: 100000, rbt12: 1200000, proLabore: 0, folha: 0, issPct: 0, hospitalar: false });
// base 32% = 32000; adicional = (32000-20000)*10% = 1200
ok("Presumido comum: adicional de IRPJ = 1.200", p2.itens.find((i) => i.id === "adicional").valor === 1200);

// IRPF anual
const a = api.irAnual(120000, 0);
ok("IRPF anual: 120 mil, desconto simplificado limitado a 17.640 (ano-calendário 2026)", perto(a.simp, 17640));
// 120.000 - 17.640 = 102.360 de base; 27,5% - 10.904,76 (tabela mensal de 2026 x 12) = 17.244,24
ok("IRPF anual: tabela de 2026 (mensal x 12), 120 mil devem 17.244,24", perto(a.devido, 17244.24), String(a.devido));
ok("IRPF anual: faixa isenta até 29.145,60 (2.428,80 x 12)", api.irAnual(36432, 0).bruto === 0, String(api.irAnual(36432, 0).bruto));
ok("IRPF anual: renda de 50 mil (isenta pela redução) paga 0", api.irAnual(50000, 0).devido === 0, String(api.irAnual(50000, 0).devido));

// Valor de todo mês que muda a partir de um mês (salário que aumenta em dezembro)
const cargo = { id: "c1", startMonth: "2026-01", valorMensal: 10000 };
const aumento = api.comValorDesde(cargo, "valorMensal", 12000, "2026-12");
ok("Salário: novembro continua com o valor antigo", api.valorNoMes(aumento, "valorMensal", "2026-11") === 10000);
ok("Salário: dezembro em diante com o valor novo", api.valorNoMes(aumento, "valorMensal", "2026-12") === 12000 && api.valorNoMes(aumento, "valorMensal", "2027-05") === 12000);
ok("Salário: o valor de agora fica no campo (telas que não olham o mês)", aumento.valorMensal === 12000);
const doisAumentos = api.comValorDesde(aumento, "valorMensal", 15000, "2027-06");
ok("Salário: dois aumentos guardados em ordem", api.valorNoMes(doisAumentos, "valorMensal", "2027-03") === 12000 && api.valorNoMes(doisAumentos, "valorMensal", "2027-06") === 15000 && api.valorNoMes(doisAumentos, "valorMensal", "2026-02") === 10000);
const corrigido = api.comValorDesde(doisAumentos, "valorMensal", 11000, "");
ok("Salário: 'todos os meses' corrige tudo e apaga o histórico", api.valorNoMes(corrigido, "valorMensal", "2026-03") === 11000 && !corrigido.valores);
ok("Salário: sem histórico, vale o valor de sempre", api.valorNoMes(cargo, "valorMensal", "2026-12") === 10000);

// Líquido por forma de recebimento
const netOf = (g, o) => g * (1 - (o == null || o === "" ? 27.5 : Number(o)) / 100);
ok("Nota da empresa: 1.000 bruto com 27,5% fica 725", api.liquidoDeVinc({ forma: "pj" }, 1000, netOf) === 725);
ok("Nota da empresa com taxa própria de 10%: 900", api.liquidoDeVinc({ forma: "pj", taxOverride: 10 }, 1000, netOf) === 900);
ok("Carteira assinada: líquido = bruto", api.liquidoDeVinc({ forma: "clt" }, 1000, netOf) === 1000);
ok("Sócio com 15% já pago: 850", api.liquidoDeVinc({ forma: "socio", taxSocio: 15 }, 1000, netOf) === 850);
ok("Forma antiga 'pf' vira sócio", api.liquidoDeVinc({ forma: "pf", taxSocio: 15 }, 1000, netOf) === 850);

// Renda fixa: estimativa do rendimento (19/12/2026)
api.rfIdx({ desde: "2026-01-01", cdi: [["2026-01-02", 0.05], ["2026-01-05", 0.05], ["2026-01-06", 0.05]], ipca: [["2026-01", 0.4], ["2026-02", 0.4]] });
ok("CDI 100%: de 02/01 a 06/01 contam os dias 02 e 05 = 1,0005^2", perto(api.rfFator({ t: "cdi", v: 100 }, "2026-01-02", "2026-01-06").f, 1.0005 * 1.0005, 1e-12));
ok("CDI 110%: um dia = 1 + 0,055%", perto(api.rfFator({ t: "cdi", v: 110 }, "2026-01-05", "2026-01-06").f, 1.00055, 1e-12));
ok("CDI: vale até o último dia publicado (06/01)", api.rfFator({ t: "cdi", v: 100 }, "2026-01-02", "2026-01-20").ate === "2026-01-06");
ok("CDI: sem índice desde a data da compra, não estima", api.rfFator({ t: "cdi", v: 100 }, "2025-12-01", "2026-01-06") === null);
ok("Dias úteis de 02/01 a 09/01/2026: 5", api.rfDiasUteis("2026-01-02", "2026-01-09") === 5);
ok("Dias úteis pulam o Carnaval (13/02 a 19/02/2026: 2)", api.rfDiasUteis("2026-02-13", "2026-02-19") === 2);
ok("Prefixado 12% ao ano em 5 dias úteis = 1,12^(5/252)", perto(api.rfFator({ t: "pre", v: 12 }, "2026-01-02", "2026-01-09").f, Math.pow(1.12, 5 / 252), 1e-12));
ok("IPCA + 6%: janeiro inteiro = 1,004 x 1,06^(21/252)", perto(api.rfFator({ t: "ipca", v: 6 }, "2026-01-01", "2026-02-01").f, 1.004 * Math.pow(1.06, api.rfDiasUteis("2026-01-01", "2026-02-01") / 252), 1e-9));
{
  const e = api.rfEstimar([{ d: "2026-01-02", dc: 10000 }], { t: "cdi", v: 100 }, "2026-01-07");
  ok("R$ 10.000 a 100% do CDI por 3 dias = 10.015,01", e && perto(e.valor, 10015.01, 0.005));
  const e2 = api.rfEstimar([{ d: "2026-01-02", dc: 10000 }, { d: "2026-01-06", v: 10100, dc: 0 }], { t: "cdi", v: 100 }, "2026-01-07");
  ok("Saldo informado em 06/01 vira o ponto de partida: 10.100 x 1,0005 = 10.105,05", e2 && perto(e2.valor, 10105.05, 0.005));
  ok("Sem dizer quanto rende, não estima", api.rfEstimar([{ d: "2026-01-02", dc: 10000 }], { t: "", v: 0 }, "2026-01-07") === null);
}
ok("Texto: 110% do CDI, 12,5% ao ano, IPCA + 6% ao ano", api.rendeTxt({ t: "cdi", v: 110 }) === "110% do CDI" && api.rendeTxt({ t: "pre", v: 12.5 }) === "12,5% ao ano" && api.rendeTxt({ t: "ipca", v: 6 }) === "IPCA + 6% ao ano");

// Digitação de número
ok("numOf aceita vírgula decimal (12,5 = 12.5)", api.numOf("12,5") === 12.5);
// Só informativo: os campos de dinheiro usam MoneyInput (entrega número), então isto só importa se um campo de texto livre passar a usar numOf.
const info = (nome, cond, d) => console.log((cond ? "INFO ok   " : "INFO limite conhecido ") + nome + (cond ? "" : "  -> " + d));
info("numOf('1.234,56') = 1234,56", api.numOf("1.234,56") === 1234.56, "dá " + api.numOf("1.234,56"));
info("numOf('1.000') = 1000", api.numOf("1.000") === 1000, "dá " + api.numOf("1.000"));
info("r2(1.005) = 1,01", api.r2(1.005) === 1.01, "dá " + api.r2(1.005) + " (erro de ponto flutuante, no máximo 1 centavo)");
ok("r2(0.1+0.2) = 0,3", api.r2(0.1 + 0.2) === 0.3);

console.log(falhas ? `\n${falhas} de ${total} verificações falharam` : `\nTudo certo (${total} verificações)`);
process.exit(falhas ? 1 : 0);
