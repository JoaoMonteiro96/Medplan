// Proventos de duas fontes (B3 e brapi) sem repetir nem perder nada. Dados inventados. Função: supabase/functions/proventos (trecho JUNTAR).
const fs = require("fs"), path = require("path"), esbuild = require("esbuild");
const src = fs.readFileSync(path.join(__dirname, "../../supabase/functions/proventos/index.ts"), "utf8");
const trecho = src.slice(src.indexOf("// === JUNTAR-INI"), src.indexOf("// === JUNTAR-FIM"));
const isin = /const ISIN[^\n]+/.exec(src)[0];
const js = esbuild.transformSync("type Prov = any;\n" + isin + "\n" + trecho + "\nexport { juntar, listaBrapi, semRevisados };", { loader: "ts", format: "cjs" }).code;
const m = { exports: {} }; new Function("module", "exports", js)(m, m.exports); const { juntar, listaBrapi, semRevisados } = m.exports;
module.exports = { juntar, listaBrapi };
if (require.main === module) {
  let erros = 0; const ok = (c, t) => { console.log((c ? "ok   " : "ERRO ") + t); if (!c) erros++; };
  const b = (data_com, pagamento, valor, tipo = "JRS CAP PROPRIO", ref = "") => ({ data_com, pagamento, valor, tipo, ref });
  const r = (c, p, rate, label = "JCP", isinCode = "BRTESTACNOR1") => ({ lastDatePrior: c + "T03:00:00.000Z", paymentDate: p && p + "T03:00:00.000Z", rate, label, isinCode, relatedTo: "" });
  const H = "2026-12-30", L = (cd, t = "TEST3") => listaBrapi(cd, t, H);
  ok(juntar([b("2025-12-18", "2026-04-02", 0.1407)], L([r("2026-12-28", "2027-04-01", 0.19642717547)])).length === 2, "JCP que a B3 não devolveu entra pela brapi");
  ok(juntar([b("2026-12-28", "2027-04-01", 0.19642717547)], L([r("2026-12-28", "2027-04-01", 0.1964272)])).length === 1, "o mesmo JCP nas duas fontes aparece uma vez só");
  const duas = [r("2026-06-01", "2026-09-21", 0.35), r("2026-06-01", "2026-08-20", 0.35)];
  ok(juntar([b("2026-06-01", "2026-08-20", 0.35), b("2026-06-01", "2026-09-21", 0.35)], L(duas)).length === 2, "duas parcelas iguais com pagamentos diferentes continuam duas");
  ok(juntar([b("2026-06-01", "2026-08-20", 0.35)], L(duas)).length === 2, "se a B3 trouxe só uma das parcelas, a outra entra");
  const s = juntar([b("2026-12-20", "9999-12-31", 0.5)], L([r("2026-12-20", "2027-03-10", 0.5)]));
  ok(s.length === 1 && s[0].pagamento === "2027-03-10", "sem data de pagamento na B3: completa a data, não repete");
  ok(juntar([b("2026-12-15", "2027-03-10", 0.5)], L([r("2026-12-20", "2027-03-10", 0.5)])).length === 1, "mesma parcela com outra data com não repete");
  ok(juntar([b("2026-11-30", "2027-01-04", 0.018)], L([r("2026-12-30", "2027-02-01", 0.018)])).length === 2, "JCP mensal de mesmo valor: cada mês é um");
  ok(L([r("2027-11-30", "2028-01-03", 0.018), r("2020-01-10", "2020-02-10", 1)]).length === 0, "nada de 2028 nem de anos atrás");
  ok(L([r("2026-12-10", "2027-01-10", 1, "DIVIDENDO", "BRTESTACNPR1")]).length === 0, "dividendo de outra classe da mesma empresa fica de fora");
  ok(L([r("2026-12-10", "2027-01-10", 1, "RENDIMENTO", "BRTESTCTF001")], "TEST11").length === 1, "rendimento de FII entra");
  ok(juntar([b("2026-12-10", "2027-01-10", 1, "DIVIDENDO")], L([r("2026-12-10", "2027-01-10", 1)])).length === 2, "dividendo e JCP de mesmo valor são dois");
  const bon = [{ factor: 1.03, label: "BONIFICACAO", lastDatePrior: "2026-12-23T03:00:00.000Z" }], ant = [r("2026-12-09", "2027-03-06", 0.358980582524)];
  ok(juntar([b("2026-12-09", "2027-03-06", 0.36975)], listaBrapi(ant, "TEST3", H, bon)).length === 1, "depois de uma bonificação, o JCP antigo não aparece duas vezes");
  ok(listaBrapi(ant, "TEST3", H, [{ factor: 4, label: "DESDOBRAMENTO", lastDatePrior: "2026-12-23T03:00:00.000Z" }]).length === 0, "valor mexido por desdobramento fica de fora");
  // 31/12/2026: a fonte corrigiu o valor de um dia para o outro
  const v1 = b("2026-12-30", "2027-01-13", 0.10078121), l1 = b("2026-12-30", "2027-01-13", 0.08566403), v2 = b("2026-12-30", "2027-01-13", 0.10097913), l2 = b("2026-12-30", "2027-01-13", 0.08583226);
  const renova = (guardado, bb, a = []) => semRevisados(juntar(juntar(a, guardado), bb), [...a, ...bb]);
  const so = (x, v) => x.length === 1 && x[0].valor === v;
  ok(so(renova([l1, v1, l2, v2], [v2, l2]), 0.10097913), "valor corrigido pela fonte: fica só o novo, uma vez");
  ok(so(renova([v1], [b("2026-12-30", "2027-01-13", 0.1003)]), 0.1003), "corrigido para baixo: vale o que veio agora");
  ok(so(renova([v1, v2], [v1, l1, v2, l2]), 0.10097913) && so(renova([v2], [v1, v2]), 0.10097913), "a fonte lista o velho e o novo: um só");
  ok(so(renova([v1], [v2], [{ ...v2, valor: 0.10097913112, ref: "4º Trimestre/2026" }]), 0.10097913112), "com a referência da B3, vale o da B3");
  ok(renova([], [], [b("2025-12-30", "2026-01-12", 0.0745, "JRS CAP PROPRIO", "Complementar/2025"), b("2025-12-30", "2026-01-12", 0.0825, "JRS CAP PROPRIO", "4º Trimestre/2025")]).length === 2, "dois JCPs diferentes no mesmo dia continuam dois");
  ok(renova([b("2026-06-01", "2026-08-20", 0.35), b("2026-06-01", "2026-09-21", 0.35)], []).length === 2, "parcelas com pagamentos diferentes continuam");
  const tel = [b("2026-09-25", "2027-04-30", 0.15646482856, "JRS CAP PROPRIO", "3º Trimestre/2026"), b("2026-07-27", "2027-04-30", 0.15646482856, "JRS CAP PROPRIO", "3º Trimestre/2026")];
  ok(semRevisados(juntar(tel, []), []).length === 2 && semRevisados(juntar(juntar(tel, tel), []), tel).length === 2, "mesmo valor em meses diferentes com o mesmo pagamento: são dois");
  const cheio = r("2026-12-30", "2027-01-13", 0.10078121), liq = r("2026-12-30", "2027-01-13", 0.08566403);
  const sl = juntar([], L([liq, cheio])); ok(sl.length === 1 && sl[0].valor === 0.10078121, "JCP que veio cheio e sem o imposto: fica só o cheio");
  ok(juntar([b("2026-12-30", "2027-01-13", 0.08566403), b("2026-12-30", "2027-01-13", 0.10078121)], []).length === 1, "o que já ficou guardado em dobro também some");
  ok(juntar([b("2026-09-22", "2026-10-07", 0.15068791747, "JRS CAP PROPRIO", "Complementar/2026"), b("2026-09-22", "2026-10-07", 0.0759467104, "JRS CAP PROPRIO", "3º Trimestre/2026")], []).length === 2, "dois JCP de verdade no mesmo dia continuam dois");
  ok(juntar([], []).length === 0 && juntar([b("2026-12-10", "2027-01-10", 1)], []).length === 1, "fonte vazia não apaga nada");
  console.log(erros ? erros + " erro(s)" : "Tudo certo"); process.exit(erros ? 1 : 0);
}
