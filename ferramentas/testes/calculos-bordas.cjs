// Casos de borda das contas de data e de dinheiro (13/12/2026): virada de ano, ano bissexto, dia fixo em mês curto,
// último dia útil, imposto das vendas (limite de 20 mil, prejuízo, abaixo de R$ 10), centavos e valores negativos.
// Lê o app.jsx sem mudar nada. Uso: node ferramentas/testes/calculos-bordas.cjs
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../app.jsx"), "utf8");
const linha = (ini) => { const l = src.split("\n").find((x) => x.startsWith(ini)); if (!l) throw new Error("linha não achada: " + ini); return l; };
function trecho(ini, fim) { const a = src.indexOf(ini), b = src.indexOf(fim, a); if (a < 0 || b < 0) throw new Error("trecho não achado: " + ini); return src.slice(a, b); }
const codigo = [
  linha("const pad = "), linha("const dateStr = "), linha("const clampDay = "),
  trecho("const addDaysIso = ", "const payDateOf"),
  linha("const shiftMonthKey = "), linha("const PRAZO_FIM = "), linha("const prazoFim = "), linha("const prazoFixo = "), trecho("const pagEm = ", "const fixoTxt"),
  linha("const r2 = "),
  trecho("const LIMITE_ISENCAO_ACOES", "// tipo e segmento dos FIIs"),
].join("\n");
const api = new Function(codigo + "\nreturn { addDaysIso, shiftMonthKey, pagEm, clampDay, r2, pascoa, feriadosBR, ultimoDiaUtil, impostoVendas };")();

let falhas = 0, total = 0;
const perto = (a, b, tol = 0.005) => Math.abs(a - b) <= tol;
function ok(nome, cond, det) { total++; if (cond) console.log("OK   " + nome); else { falhas++; console.log("FALHA " + nome + (det !== undefined ? "  -> " + det : "")); } }

// ---- datas ----
ok("Virada de ano: 30/12 + 3 dias = 02/01 do ano seguinte", api.addDaysIso("2026-12-30", 3) === "2027-01-02", api.addDaysIso("2026-12-30", 3));
ok("Ano bissexto: 28/02/2028 + 1 dia = 29/02", api.addDaysIso("2028-02-28", 1) === "2028-02-29");
ok("Ano comum: 28/02/2027 + 1 dia = 01/03", api.addDaysIso("2027-02-28", 1) === "2027-03-01");
ok("Mês seguinte a 2026-12 é 2027-01", api.shiftMonthKey("2026-12", 1) === "2027-01");
ok("Mês anterior a 2027-01 é 2026-12", api.shiftMonthKey("2027-01", -1) === "2026-12");
ok("13 meses para trás de 2026-03 = 2025-02", api.shiftMonthKey("2026-03", -13) === "2025-02", api.shiftMonthKey("2026-03", -13));
ok("Dia fixo 15 (prazo -15): plantão de 20/12 paga em 15/01 do ano seguinte", api.pagEm("2026-12-20", -15) === "2027-01-15", api.pagEm("2026-12-20", -15));
ok("Dia fixo 15: plantão de 31/01 paga em 15/02", api.pagEm("2027-01-31", -15) === "2027-02-15");
ok("Dia fixo 30 em fevereiro cai no último dia (28 em ano comum)", api.pagEm("2027-01-10", -30) === "2027-02-28", api.pagEm("2027-01-10", -30));
ok("Dia fixo 30 em fevereiro bissexto = 29", api.pagEm("2028-01-10", -30) === "2028-02-29", api.pagEm("2028-01-10", -30));
ok("Prazo 0 = no dia; 30 dias de 31/01 = 02/03 (ano comum)", api.pagEm("2027-01-31", 0) === "2027-01-31" && api.pagEm("2027-01-31", 30) === "2027-03-02", api.pagEm("2027-01-31", 30));
ok("Prazo vazio ou texto lixo vira 'no dia'", api.pagEm("2026-05-10", "") === "2026-05-10" && api.pagEm("2026-05-10", "abc") === "2026-05-10");
ok("clampDay: 31 em abril = 30; 31 em fevereiro de 2028 = 29", api.clampDay(2026, 3, 31) === 30 && api.clampDay(2028, 1, 31) === 29);
ok("clampDay: dia 0 ou vazio vira 1", api.clampDay(2026, 5, 0) === 1 && api.clampDay(2026, 5, "") === 1);

// ---- feriados e último dia útil (vencimento do DARF) ----
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
ok("Páscoa de 2026 = 05/04 e de 2027 = 28/03", iso(api.pascoa(2026)) === "2026-04-05" && iso(api.pascoa(2027)) === "2027-03-28", iso(api.pascoa(2026)) + " " + iso(api.pascoa(2027)));
ok("Sexta-feira Santa de 2026 = 03/04 está nos feriados", api.feriadosBR(2026).has("2026-04-03"));
ok("Último dia útil de dez/2026 = 30/12 (31/12 não tem expediente)", api.ultimoDiaUtil(2026, 11) === "2026-12-30", api.ultimoDiaUtil(2026, 11));
ok("Último dia útil de jan/2027 = 29/01 (31 é domingo, 30 sábado)", api.ultimoDiaUtil(2027, 0) === "2027-01-29", api.ultimoDiaUtil(2027, 0));
ok("Último dia útil de abr/2026 = 30/04 (quinta)", api.ultimoDiaUtil(2026, 3) === "2026-04-30");
ok("Último dia útil de fev/2028 = 25/02 (29/02 é terça de Carnaval, 26 e 27 fim de semana e 28 segunda de Carnaval)", api.ultimoDiaUtil(2028, 1) === "2028-02-25", api.ultimoDiaUtil(2028, 1));

// ---- imposto das vendas ----
const venda = (data, cat, tipo, valor, lucro) => ({ data, cat, tipo, valor, lucro, usd: false });
const iv = (vs, a, m) => api.impostoVendas(vs, a, m);
let r = iv([venda("2026-05-10", "Ações", "swing", 20000, 5000)], 2026, 4);
ok("Ações: vendas de exatos R$ 20.000 continuam isentas", r.isento === true && r.pagar === 0, JSON.stringify({ i: r.isento, p: r.pagar }));
r = iv([venda("2026-05-10", "Ações", "swing", 20000.01, 5000)], 2026, 4);
ok("Ações: R$ 20.000,01 de vendas perde a isenção: 15% de 5.000 = 750", r.isento === false && perto(r.pagar, 750), String(r.pagar));
r = iv([venda("2026-05-10", "FII", "swing", 1000, 500)], 2026, 4);
ok("FII: 20% do lucro, sem isenção (500 -> 100)", perto(r.pagar, 100), String(r.pagar));
r = iv([venda("2026-05-10", "Ações", "day", 1000, 1000)], 2026, 4);
ok("Day trade: 20% (1.000 -> 200)", perto(r.pagar, 200), String(r.pagar));
r = iv([venda("2026-04-10", "FII", "swing", 1000, -300), venda("2026-05-10", "FII", "swing", 1000, 500)], 2026, 4);
ok("Prejuízo de abril de FII abate o lucro de maio: base 200, imposto 40", perto(r.pagar, 40), String(r.pagar));
r = iv([venda("2026-12-10", "FII", "swing", 1000, 40)], 2026, 11);
ok("Imposto de R$ 8 (abaixo de R$ 10) não é cobrado no mês: fica guardado", r.pagar === 0 && perto(r.guardado, 8), JSON.stringify({ p: r.pagar, g: r.guardado }));
r = iv([venda("2026-11-10", "FII", "swing", 1000, 40), venda("2026-12-10", "FII", "swing", 1000, 100)], 2026, 11);
ok("R$ 8 de novembro soma com R$ 20 de dezembro: paga R$ 28", perto(r.pagar, 28), String(r.pagar));
ok("DARF de vendas de dezembro/2026 vence no último dia útil de janeiro/2027 (29/01)", r.vence === "2027-01-29", r.vence);
r = iv([venda("2026-05-10", "FII", "swing", 1000, -500)], 2026, 4);
ok("Só prejuízo: imposto zero, sem valor negativo", r.pagar === 0 && r.total === 0, JSON.stringify({ p: r.pagar, t: r.total }));
r = iv([], 2026, 4);
ok("Sem vendas no mês: sem imposto e sem erro", r && r.pagar === 0 && r.temVenda === false);
r = iv([{ data: "2026-05-10", cat: "Exterior", tipo: "swing", valor: 5000, lucro: 2000, usd: true }], 2026, 4);
ok("Exterior (dólar) fica fora do imposto em reais", r.pagar === 0);
r = iv([venda("2026-05-10", "Ações", "swing", 30000, -2000), venda("2026-06-10", "ETF", "swing", 5000, 3000)], 2026, 5);
ok("Prejuízo de ações em maio abate lucro de ETF em junho: (3.000 - 2.000) x 15% = 150", perto(r.pagar, 150), String(r.pagar));

// ---- centavos e negativos ----
let soma = 0; for (let i = 0; i < 1000; i++) soma += 0.37;
ok("Soma de 1.000 x R$ 0,37 arredondada = 370,00", api.r2(soma) === 370, String(api.r2(soma)));
ok("r2 de negativo: -0,125 -> -0,12 ou -0,13 (no máximo 1 centavo de diferença)", Math.abs(api.r2(-0.125) + 0.125) <= 0.0051, String(api.r2(-0.125)));
ok("r2(null), r2(undefined) e r2('abc') dão 0", api.r2(null) === 0 && api.r2(undefined) === 0 && api.r2("abc") === 0);
ok("r2(-0.001) não vira '-0' na tela", Object.is(api.r2(-0.001), -0) === false || String(api.r2(-0.001)) === "0", String(Object.is(api.r2(-0.001), -0)));

console.log(falhas ? `\n${falhas} de ${total} verificações falharam` : `\nTudo certo (${total} verificações)`);
process.exit(falhas ? 1 : 0);
