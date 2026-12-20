// Mais casos de borda de dinheiro e datas (17/12/2026): JCP líquido (15% até 2025, 17,5% desde 01/01/2026), centavos (r2),
// plantão que se repete (a cada 1-4 semanas, "mês" antigo, virada de ano, 31 em mês curto) e quantidade na data do provento.
// Lê o app.jsx sem mudar nada. Uso: node ferramentas/testes/dinheiro-bordas2.cjs
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../app.jsx"), "utf8");
const linha = (ini) => { const l = src.split("\n").find((x) => x.startsWith(ini)); if (!l) throw new Error("linha não achada: " + ini); return l; };
function trecho(ini, fim) { const a = src.indexOf(ini), b = src.indexOf(fim, a); if (a < 0 || b < 0) throw new Error("trecho não achado: " + ini); return src.slice(a, b); }
const codigo = [linha("const pad = "), linha("const dateStr = "), linha("const clampDay = "), trecho("const addDaysIso = ", "const payDateOf"),
  linha("const r2 = "), linha("const provLiquido = "), linha("const PROV_INICIAL_DIAS"), trecho("function ordemNoMes", "function plantaoDatas"),
  trecho("function plantaoDatas", "// Semanas contadas"), trecho("function qtdNaData", "// 08/12/2026: a B3 repete")].join("\n");
const api = new Function(codigo + "\nreturn { r2, provLiquido, plantaoDatas, qtdNaData, addDaysIso };")();
let falhas = 0;
const ok = (n, c, d) => { if (c) console.log("OK   " + n); else { falhas++; console.log("FALHA " + n + (d !== undefined ? "  -> " + d : "")); } };
const perto = (a, b) => Math.abs(a - b) < 1e-9;

ok("JCP pago em 31/12/2025: líquido 85%", perto(api.provLiquido("JCP", 100, "2025-12-31"), 85));
ok("JCP pago em 01/01/2026: líquido 82,5%", perto(api.provLiquido("JCP", 100, "2026-01-01"), 82.5));
ok("JCP sem data de pagamento (9999): usa 82,5%", perto(api.provLiquido("Juros Sobre Capital Próprio", 100, "9999-12-31"), 82.5));
ok("Rendimento de FII não leva desconto", api.provLiquido("RENDIMENTO", 100, "2026-05-01") === 100);
ok("Dividendo de ação não leva desconto", api.provLiquido("DIVIDENDO", 100, "2026-05-01") === 100);
ok("Tipo vazio ou nulo não quebra", api.provLiquido(null, 100, null) === 100);

ok("r2: 1,005 arredonda para 1,01 (ponto flutuante)", api.r2(1.005) === 1.01 || api.r2(1.005) === 1, api.r2(1.005));
ok("r2: 0,1 + 0,2 = 0,3", api.r2(0.1 + 0.2) === 0.3);
ok("r2: texto lixo e nulo viram 0", api.r2("abc") === 0 && api.r2(null) === 0 && api.r2(undefined) === 0);
ok("r2: negativo -2,345 não vira NaN", Number.isFinite(api.r2(-2.345)));
ok("r2: soma de 3 plantões de R$ 33,33 = 99,99", api.r2(33.33 * 3) === 99.99, api.r2(33.33 * 3));

const d1 = api.plantaoDatas("2026-12-14", 1, 2);
ok("Semanal por 2 meses a partir de 14/12: começa dia 14, passa a virada de ano, para antes de 14/02", d1[0] === "2026-12-14" && d1.includes("2027-01-04") && d1[d1.length - 1] === "2027-02-08" && d1.length === 9, d1.join(","));
const d4 = api.plantaoDatas("2026-12-03", 4, 3);
ok("A cada 4 semanas por 3 meses: 03/12, 31/12, 28/01, 25/02", d4.join(",") === "2026-12-03,2026-12-31,2027-01-28,2027-02-25", d4.join(","));
const d31 = api.plantaoDatas("2027-01-31", 1, 1);
ok("Início dia 31 por 1 mês: termina antes de 28/02 (fevereiro curto)", d31[d31.length - 1] === "2027-02-21" && d31.length === 4, d31.join(","));
ok("Sem repetição devolve só o dia", api.plantaoDatas("2026-12-10", "nao", 3).join() === "2026-12-10" && api.plantaoDatas("2026-12-10", 0, 3).join() === "2026-12-10");
ok("Sem data devolve lista vazia", api.plantaoDatas("", 1, 3).length === 0);
const dm = api.plantaoDatas("2026-12-31", "mes", 3);
ok("'Mês' antigo: 5º dia da semana que não existe volta para a semana anterior (31/12 quinta: 28/01, 25/02, 25/03)", dm.join(",") === "2026-12-31,2027-01-28,2027-02-25,2027-03-25", dm.join(","));
ok("Repetir com 'meses' lixo vira pelo menos 1 mês", api.plantaoDatas("2026-12-01", 1, "x").length >= 4);

const inv = [{ description: "XPTO11", qty: 10, tipo: "compra", date: "2026-03-10" }, { description: "XPTO11", qty: 4, tipo: "venda", date: "2026-06-01" },
  { description: "XPTO11", qty: 100, tipo: "compra", posicaoInicial: true, date: "2026-12-01" }, { description: "OUTRO3", qty: 50, tipo: "compra", date: "2026-01-01" }];
ok("Quantidade antes da primeira compra é 0", api.qtdNaData([inv[0]], "XPTO11", "2026-03-09") === 0);
ok("Data com no dia da compra conta a compra", api.qtdNaData([inv[0]], "XPTO11", "2026-03-10") === 10);
ok("Venda reduz a quantidade a partir do dia", api.qtdNaData(inv.slice(0, 2), "XPTO11", "2026-06-01") === 6 && api.qtdNaData(inv.slice(0, 2), "XPTO11", "2026-05-31") === 10);
ok("Posição inicial conta só até 180 dias antes: 180 dias sim, 181 não", api.qtdNaData([inv[2]], "XPTO11", api.addDaysIso("2026-12-01", -180)) === 100 && api.qtdNaData([inv[2]], "XPTO11", api.addDaysIso("2026-12-01", -181)) === 0);
ok("Venda maior que a compra não deixa quantidade negativa", api.qtdNaData([{ description: "A1", qty: 1, tipo: "compra", date: "2026-01-01" }, { description: "A1", qty: 5, tipo: "venda", date: "2026-02-01" }], "A1", "2026-03-01") === 0);
console.log(falhas ? `${falhas} FALHA(S)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
