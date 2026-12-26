// Casos de borda do "fechamento do mês" do hospital (17/12/2026): prazoFixo, prazoFixoNum e pagEm.
// Hospital que conta o mês de 16 a 15, paga dia 31 em fevereiro, fecha dia 28 em ano bissexto, paga no mesmo mês, virada de ano.
// Lê o app.jsx sem mudar nada. Uso: node ferramentas/testes/fechamento-mes.cjs
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../app.jsx"), "utf8");
const linha = (ini) => { const l = src.split("\n").find((x) => x.startsWith(ini)); if (!l) throw new Error("linha não achada: " + ini); return l; };
function trecho(ini, fim) { const a = src.indexOf(ini), b = src.indexOf(fim, a); if (a < 0 || b < 0) throw new Error("trecho não achado: " + ini); return src.slice(a, b); }
const codigo = [linha("const pad = "), linha("const dateStr = "), linha("const clampDay = "), trecho("const addDaysIso = ", "const payDateOf"),
  linha("const PRAZO_FIM = "), linha("const prazoFim = "), linha("const prazoFimNum = "), linha("const prazoFixo = "), linha("const prazoFixoNum = "), trecho("const pagEm = ", "const fixoTxt")].join("\n");
const { pagEm, prazoFixo, prazoFixoNum, prazoFimNum } = new Function(codigo + "\nreturn { pagEm, prazoFixo, prazoFixoNum, prazoFimNum };")();
let falhas = 0;
const ok = (n, c, d) => { if (c) console.log("OK   " + n); else { falhas++; console.log("FALHA " + n + (d !== undefined ? "  -> " + d : "")); } };
const P = prazoFixoNum;
const eq = (n, iso, prazo, esp) => { const r = pagEm(iso, prazo); ok(`${n}: ${iso} => ${esp}`, r === esp, r); };
// 26/12/2026: N dias depois do fim do mês do plantão
eq("30 dias após o fim do mês, dia 1", "2026-12-01", prazoFimNum(30), "2027-01-30"); eq("30 dias após o fim do mês, dia 31", "2026-12-31", prazoFimNum(30), "2027-01-30");
eq("60 dias após o fim do mês", "2026-12-10", prazoFimNum(60), "2027-03-01"); eq("30 dias após o fim de janeiro", "2027-01-15", prazoFimNum(30), "2027-03-02");
eq("30 dias após o fim de fevereiro bissexto", "2028-02-10", prazoFimNum(30), "2028-03-30"); eq("Prazo antigo de 30 dias continua contando do plantão", "2026-12-10", 30, "2027-01-09");

// ida e volta do número guardado
let rt = true, quem = "";
for (let dia = 1; dia <= 31; dia++) for (let c = 0; c <= 28; c++) for (const m of [false, true]) {
  const f = prazoFixo(P(dia, c, m)); if (f.dia !== dia || f.corte !== c || f.mesmo !== (c ? m : false)) { rt = false; quem = [dia, c, m, JSON.stringify(f)].join(","); }
}
ok("Número guardado volta igual para dia 1-31, fechamento 0-28, mesmo mês ou não", rt, quem);
ok("Prazo antigo -15 = dia 15, sem fechamento, mês seguinte", JSON.stringify(prazoFixo(-15)) === JSON.stringify({ dia: 15, corte: 0, mesmo: false, extra: 0 }));
// 26/12/2026: hospital que paga vários meses depois (mês seguinte + N)
let rt2 = true; for (let dia = 1; dia <= 31; dia++) for (let c = 0; c <= 28; c++) for (let e = 1; e <= 11; e++) { const f = prazoFixo(P(dia, c, false, e)); if (f.dia !== dia || f.corte !== c || f.extra !== e || f.mesmo) rt2 = false; }
ok("Meses a mais voltam iguais", rt2);
eq("15/01, mês inteiro, dia 20, 3 meses depois", "2027-01-15", P(20, 0, false, 2), "2027-04-20"); eq("25/12, mês de 20 a 20, dia 15", "2026-12-25", P(15, 20, false), "2027-02-15");
eq("20/12, mês de 20 a 20, dia 15", "2026-12-20", P(15, 20, false), "2027-01-15"); eq("dia 31 num mês curto", "2026-12-10", P(31, 0, false, 1), "2027-02-28");
ok("'Do mesmo mês' sem fechamento é ignorado (volta a ser mês seguinte)", P(10, 0, true) === -10);

// sem fechamento (de 1 a 31)
eq("Sem fechamento, dia 31 em fevereiro 2027 (mês curto)", "2027-01-20", -31, "2027-02-28");
eq("Sem fechamento, dia 31 em fevereiro 2028 (bissexto)", "2028-01-20", -31, "2028-02-29");
eq("Sem fechamento, dia 31 em abril", "2026-03-31", -31, "2026-04-30");
eq("Virada de ano sem fechamento", "2026-12-31", -10, "2027-01-10");

// de 16 a 15, paga dia 10 do mês seguinte
const a = P(10, 15, false);
eq("Fecha dia 15: plantão do dia 15 entra no mês", "2026-03-15", a, "2026-04-10");
eq("Fecha dia 15: plantão do dia 16 vai para o mês seguinte", "2026-03-16", a, "2026-05-10");
eq("Fecha dia 15: primeiro dia do mês", "2026-03-01", a, "2026-04-10");
eq("Fecha dia 15: último dia do mês (31)", "2026-03-31", a, "2026-05-10");
eq("Virada de ano: 15/12 paga 10/01", "2026-12-15", a, "2027-01-10");
eq("Virada de ano: 16/12 paga 10/02", "2026-12-16", a, "2027-02-10");
eq("Virada de ano: 31/12 paga 10/02", "2026-12-31", a, "2027-02-10");
// de 16 a 15 paga no mesmo mês, dia 30
const b = P(30, 15, true);
eq("Mesmo mês, fecha 15, paga 30: plantão dia 15 paga 30 do mesmo mês", "2026-03-15", b, "2026-03-30");
eq("Mesmo mês: plantão dia 16 paga 30 do mês seguinte", "2026-03-16", b, "2026-04-30");
eq("Mesmo mês, dia 30 em fevereiro cai no último dia (2027)", "2027-02-10", b, "2027-02-28");
eq("Mesmo mês, dia 30 em fevereiro bissexto (2028)", "2028-02-10", b, "2028-02-29");
eq("Mesmo mês, virada de ano: 20/12 paga 30/01", "2026-12-20", b, "2027-01-30");
// fechamento dia 28 e fevereiro
const c = P(5, 28, false);
eq("Fecha 28: 28/02/2027 ainda entra no mês", "2027-02-28", c, "2027-03-05");
eq("Fecha 28: 01/03/2027 entra no mês de março", "2027-03-01", c, "2027-04-05");
eq("Fecha 28: 29/02/2028 (bissexto) vai para o mês seguinte", "2028-02-29", c, "2028-04-05");
eq("Fecha 28: 31/01 vai para o mês seguinte", "2027-01-31", c, "2027-03-05");
const d31 = P(31, 28, true);
eq("Fecha 28, paga 31 no mesmo mês, em abril (30 dias)", "2026-04-10", d31, "2026-04-30");
// o dia nunca pode ser antes do plantão
const antes = [];
for (const [dia, cor, mesmo] of [[10, 15, true], [5, 20, true], [1, 28, true], [10, 15, false], [31, 28, true], [15, 0, false]])
  for (let m = 1; m <= 12; m++) for (let dd = 1; dd <= 28; dd++) { const iso = `2026-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`; if (pagEm(iso, P(dia, cor, mesmo)) < iso) antes.push(`${iso} dia${dia} fecha${cor} ${mesmo ? "mesmo" : "seguinte"}`); }
ok("Nenhum plantão tem data de pagamento ANTES do próprio dia", antes.length === 0, antes.length + " casos, ex.: " + antes.slice(0, 3).join(" | "));
// positivo e lixo
eq("Prazo em dias (30) de 31/01/2027", "2027-01-31", 30, "2027-03-02");
eq("Prazo vazio", "2026-05-10", "", "2026-05-10");
console.log(falhas ? `${falhas} FALHA(S)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
