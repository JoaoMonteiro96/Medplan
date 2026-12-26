// Sallos Voice (13/12/2026): lançar por fala ou texto. Tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
// Etapa 1: regras no aparelho (interpretarFala). Etapa 2: se as regras não ficam seguras e a pessoa está logada, a função "voz"
// do Supabase devolve só uma ficha. Etapa 3: o app confere a ficha e mostra a confirmação. Nada é gravado sem "Confirmar".
import React, { useState, useEffect, useRef } from "react";
import { fimRepeticao, MONTHS_PT, faixaTurno, mesmoHorario, mesmoHorarioTxt, IconClock, diasAtivos, EXP_CATS, EXP_CAT_MAP, IconCheck, IconX, MoneyInput, chaveLoja, PrazoPicker, _sb, fmtBRL, fmtDatePt, escalaDoMes, fmtHoras, guessExpCat, pagEm, registrarUso, todayStr, useVoltar } from "../app.jsx";

const VOZ_URL = "https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/voz";
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const deIso = (s) => new Date(s + "T12:00:00");
const mais = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
const DIAS_ROT = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const DIAS_PT = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const diaRot = (s) => { if (!s) return ""; const h = todayStr(); return (s === h ? "hoje, " : s === mais(h, 1) ? "amanhã, " : "") + DIAS_PT[deIso(s).getDay()] + " " + fmtDatePt(s).slice(0, 5); };

const limpar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/r\$\s*/g, " r$ ").replace(/(\d)\s*(h|hs|hrs)\b/g, "$1 horas").replace(/[“”"!?;:()]/g, " ").replace(/[.,](?!\d)/g, " ").replace(/-feira/g, "").replace(/\s+/g, " ").trim();

// números por extenso ("mil e quinhentos" -> 1500). "um/uma" sozinho fica como está (é artigo)
const NUM = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
// "e" que junta um número só: "vinte e dois", "cento e cinquenta", "mil e quinhentos". "doze e treze" são dois números
const eJunta = (ult, prox) => ult === "mil" || (ult >= 100 && prox < 100) || (ult >= 20 && ult < 100 && ult % 10 === 0 && prox > 0 && prox < 10);
const numPal = (w) => (w === "mil" ? "mil" : w in NUM ? NUM[w] : null);
const extenso = (t) => {
  const p = t.split(" "), out = [];
  for (let i = 0; i < p.length; i++) {
    const dig = /^\d{1,3}(?:[.,]\d{1,2})?$/.test(p[i]) && p[i + 1] === "mil"; // "2 mil", "1,8 mil", "3 mil e 200" (26/12/2026)
    if (!dig && !(p[i] in NUM) && p[i] !== "mil") { out.push(p[i]); continue; }
    let total = 0, cur = 0, j = i, n = 0, ult = 0;
    if (dig) { total = Math.round(Number(p[i].replace(",", ".")) * 1000); ult = "mil"; n = 2; j = i + 2; const c = p[j] === "e" ? p[j + 1] : ""; if (/^\d{1,3}$/.test(c || "")) { out.push(String(total + Number(c))); i = j + 1; continue; } }
    while (j < p.length) {
      const w = p[j];
      if (w in NUM) { cur += NUM[w]; ult = NUM[w]; n++; j++; }
      else if (w === "mil") { total += (cur || 1) * 1000; cur = 0; ult = "mil"; n++; j++; }
      else if (w === "e" && j + 1 < p.length && n > 0 && numPal(p[j + 1]) !== null && eJunta(ult, p[j + 1] === "mil" ? 1000 : NUM[p[j + 1]])) j++;
      else break;
    }
    if (n === 1 && (p[i] === "um" || p[i] === "uma")) { out.push(p[i]); continue; }
    out.push(String(total + cur)); i = j - 1;
  }
  return out.join(" ").replace(/(\d+(?:[.,]\d+)?) mil(?: e (\d+))?\b/g, (m, a, b) => String(Math.round(Number(a.replace(",", ".")) * 1000 + (Number(b) || 0))));
};
const valorDe = (s) => { let x = String(s); if (/,\d{1,2}$/.test(x)) x = x.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ""); else x = x.replace(",", "."); const n = Number(x); return isFinite(n) ? n : 0; };

// data dita na frase. sentido: +1 = para frente (plantão), -1 = para trás (gasto já feito)
const RE_DIA_SEM = new RegExp("\\b(?:(proxim[ao]|ness[ae]|nest[ae]|ess[ae]|est[ae]) )?(" + DIAS.join("|") + ")( feira)?( que vem| da semana que vem| da proxima semana| passad[ao]| da semana passada)?\\b");
const RE_MES = new RegExp("\\b(?:dia )?(\\d{1,2})(?: do| de)? (" + MESES.join("|") + ")(?: de (\\d{4}))?\\b");
function acharData(t, hoje, sentido) {
  const h = deIso(hoje); let m;
  const fim = (iso0, m0) => ({ data: iso0, resto: (t.slice(0, m0.index) + " " + t.slice(m0.index + m0[0].length)).replace(/\s+/g, " ").trim() });
  const montar = (d, mes, ano) => { const x = new Date(ano, mes, d, 12); return x.getDate() === d ? iso(x) : null; };
  if ((m = /(?:\b(?:(?:no|do) )?dia )?\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t))) {
    let ano = m[3] ? Number(m[3].length === 2 ? "20" + m[3] : m[3]) : h.getFullYear(); const mes = Number(m[2]) - 1, d = Number(m[1]);
    if (!m[3]) { const c = montar(d, mes, ano); if (c && sentido > 0 && c < mais(hoje, -60)) ano++; if (c && sentido < 0 && c > mais(hoje, 60)) ano--; }
    const r = montar(d, mes, ano); return r ? fim(r, m) : fim("", m); // dia que não existe (31/02): fica sem data e a pessoa escolhe
  }
  if ((m = RE_MES.exec(t))) {
    let ano = m[3] ? Number(m[3]) : h.getFullYear(); const mes = MESES.indexOf(m[2]), d = Number(m[1]);
    if (!m[3]) { const c = montar(d, mes, ano); if (c && sentido > 0 && c < mais(hoje, -60)) ano++; if (c && sentido < 0 && c > mais(hoje, 60)) ano--; }
    const r = montar(d, mes, ano); return r ? fim(r, m) : fim("", m);
  }
  if ((m = /\bdepois de amanha\b/.exec(t))) return fim(mais(hoje, 2), m);
  if ((m = /\bamanha\b/.exec(t))) return fim(mais(hoje, 1), m);
  if ((m = /\bhoje\b/.exec(t))) return fim(hoje, m);
  if ((m = /\banteontem\b/.exec(t))) return fim(mais(hoje, -2), m);
  if ((m = /\bontem\b/.exec(t))) return fim(mais(hoje, -1), m);
  if ((m = RE_DIA_SEM.exec(t))) {
    const alvo = DIAS.indexOf(m[2]), agora = h.getDay(); let delta;
    if (/passad/.test(m[4] || "")) delta = -((agora - alvo + 7) % 7 || 7);
    else if (sentido < 0) delta = -((agora - alvo + 7) % 7);
    else { delta = (alvo - agora + 7) % 7; if (delta === 0 && (m[4] || /proxim/.test(m[1] || ""))) delta = 7; }
    return fim(mais(hoje, delta), m);
  }
  if ((m = /\b(?:no |do |para o |pro )?dia (\d{1,2})\b/.exec(t))) {
    const d = Number(m[1]); let mes = h.getMonth(), ano = h.getFullYear();
    if (sentido > 0 && d < h.getDate()) mes++; if (sentido < 0 && d > h.getDate()) mes--;
    const x = new Date(ano, mes, d, 12); if (d >= 1 && d <= 31 && x.getDate() === d) return fim(iso(x), m);
  }
  return { data: "", resto: t };
}
function acharTurno(t) {
  let periodo = "", horas = 0, m, r = t;
  const tira = (m0) => { r = (r.slice(0, m0.index) + " " + r.slice(m0.index + m0[0].length)).replace(/\s+/g, " ").trim(); };
  if ((m = /\b(\d{1,2}) horas?\b/.exec(r))) { horas = Number(m[1]); tira(m); }
  if ((m = /\b(sd|diurno|de dia|plantao dia)\b/.exec(r))) { periodo = "SD"; tira(m); if (m[1] === "plantao dia") r = "plantao " + r; }
  else if ((m = /\b(sn|noturno|a noite|de noite|da noite|noite)\b/.exec(r))) { periodo = "SN"; tira(m); }
  if (periodo && !horas) horas = 12;
  if (horas === 24) periodo = "";
  return { periodo, horas, resto: r };
}
function acharValor(t, solto) {
  let m, r = t;
  const tira = (m0) => { r = (r.slice(0, m0.index) + " " + r.slice(m0.index + m0[0].length)).replace(/\s+/g, " ").trim(); };
  if ((m = /r\$ ?(\d[\d.,]*)(?: reais)?/.exec(r)) || (m = /\b(\d[\d.,]*) ?(?:reais|real|contos?|pilas?)\b/.exec(r)) || (m = /\b(?:por|valor de|valor|pagando|ganhar|ganhando|ganho|receber|recebendo|recebo) (\d[\d.,]*)\b/.exec(r)) || (solto && (m = /\b(\d[\d.,]*)\b/.exec(r)))) { const v = valorDe(m[1]); tira(m); return { valor: v, resto: r }; }
  return { valor: 0, resto: r };
}

// hospital: nome inteiro, nome sem "hospital/upa...", iniciais e apelidos que a pessoa ensinou
const GENERICO = /^(hospital|hosp|upa|clinica|santa|casa|pronto|socorro|maternidade|instituto|centro|de|do|da|dos|das|e)$/;
const SIGLA_NAO = /^(se|de|da|do|em|um|no|na|os|as|eu|me|te|ja|so|ou|sn|sd|ps|pa|ai|la|ha|vi|vou|dia|que|por|com|sem|meu|mes)$/;
function variantes(v) {
  const n = limpar(v.nome), p = n.split(" ").filter(Boolean), out = new Set([n]);
  const curto = p.filter((w) => !GENERICO.test(w)).join(" "); if (curto.length >= 3) out.add(curto);
  if (p.length >= 2) { const s = p.filter((w) => !/^(de|do|da|dos|das|e)$/.test(w)).map((w) => w[0]).join(""); if (s.length >= 2 && !SIGLA_NAO.test(s)) out.add(s); }
  (v.apelidos || []).forEach((a) => { const x = limpar(a); if (x.length >= 2) out.add(x); });
  return [...out];
}
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function acharHospital(t, hospitais) {
  let melhor = [], tam = 0;
  hospitais.forEach((v) => variantes(v).forEach((x) => { const m = new RegExp("\\b" + escRe(x) + "\\b").exec(t); if (!m) return; if (x.length > tam) { tam = x.length; melhor = [{ v, m }]; } else if (x.length === tam && !melhor.some((o) => o.v.id === v.id)) melhor.push({ v, m }); }));
  // "a UPA", "na clínica": vale quando só um hospital tem essa palavra no nome e não vem outro nome depois ("UPA Sul" é outro)
  if (!melhor.length) { const m = new RegExp("\\b(upa|clinica|maternidade|instituto|uti|samu)\\b(?= (?:dia|hoje|amanha|ontem|me|ja|pagou|caiu|depositou|por|sd|sn|a noite|de noite|de dia|" + DIAS.join("|") + ")\\b| \\d| r\\$| ?$)").exec(t); if (m) { const l = hospitais.filter((v) => limpar(v.nome).split(" ").includes(m[1])); if (l.length === 1) melhor = [{ v: l[0], m }]; } }
  if (!melhor.length) return { ids: [], resto: t };
  const m = melhor[0].m, r = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
  return { ids: melhor.map((o) => o.v.id), resto: r, dito: m[0] };
}
const PARADA = "(?= a cada\\b| cada\\b| e\\b| vou\\b| ganh| receb| com\\b| semana\\b| na\\b| no\\b| dia\\b| de \\d| para\\b| por\\b| r\\$| hoje\\b| amanha\\b| depois\\b| ontem\\b| sd\\b| sn\\b| diurno| noturno| a noite| de noite| de dia| que\\b| \\d| (?:" + DIAS.join("|") + ")\\b| ?$)";
const RE_NOVO_HOSP = new RegExp("(?:\\b(?:no|na|em|do|da|pro|pra|para o|para a|n[oa]) )?\\b((?:hospital|hosp|upa|clinica|santa casa|pronto socorro|maternidade|instituto|uti|samu|ps|pa)\\b[a-z0-9 ]*?)" + PARADA);
// devolve as palavras como a pessoa escreveu (com acento): "alianca" -> "Aliança"
const comAcento = (nome, cru) => { const o = {}; String(cru).split(/\s+/).forEach((w) => { const x = w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ""); if (x && !(limpar(x) in o)) o[limpar(x)] = x; }); return nome.split(" ").map((w) => { const a = o[w.toLowerCase()]; return a && limpar(a) === w.toLowerCase() ? (w[0] === w[0].toUpperCase() ? a[0].toUpperCase() + a.slice(1) : a.toLowerCase()) : w; }).join(" "); };
// nome do gasto sem a palavrinha da frente ("no mercado" -> "Mercado")
const semPrep = (d) => { const x = String(d || "").trim().replace(/^((no|na|nos|nas|num|numa|nuns|numas|em|de|do|da|dos|das|dum|duma|com|o|a|os|as|um|uma|uns|umas|para|pra|pro|pelo|pela|ao|aos|meu|minha|esse|essa|este|esta)\s+)+/i, ""); return x ? x[0].toUpperCase() + x.slice(1) : ""; };
const titulo = (s) => s.split(" ").map((w) => (/^(upa|uti|samu|ps|pa)$/.test(w) ? w.toUpperCase() : /^(de|do|da|dos|das|e)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");

const SOBRA_NAO = new Set("upa clinica hosp pronto socorro o a os as um uma uns umas de do da dos das no na nos nas em e para pra pro por com que meu minha meus me eu la ai ali aqui plantao plantoes hospital mais extra extras trabalhei cobri outro outra novo nova ja foi vai vou ser fazer fiz tenho ter dar dei peguei pegar marcar marca marque adiciona adicionar adicione lanca lancar lance coloca colocar coloque bota botar anota anotar tem esse essa este esta isso dele dela ele ela colega amigo amiga ao aos as horas hora turno valor reais favor sallos salus entao ok bom oi ola porque pois mesmo so tambem agora la esta estou".split(" "));
const sobraDe = (r) => r.split(" ").filter((w) => w && w.length > 1 && !SOBRA_NAO.has(w) && !/^\d+$/.test(w)).join(" ");

const RE_VISTA = /\b(a vista|avista)\b/;
const RE_PASSAR = /\b(re)?pass(ei|ar|o|ando|ou|a)\b(?! fundo\b)|\bvendi\b|\bnao vou (mais )?(fazer|dar|poder)\b|\bdesisti\b|\bdesmarqu?(ei|e|ar|a)\b|\bcancel(a|ar|ei|e)\b|\bapag(a|ar|ue|uei)\b|\btir(a|ar|e|ei)\b|\bremov(e|er|a|i)\b|\bexclu(i|ir|a)\b/;
const RE_MUDAR = /\b(mud(a|ar|e|ei|ou)|troc(a|ar|o|ou)|troquei|alter(a|ar|e|ei)|corrig(e|ir|i|a)|ajust(a|ar|e|ei)|atualiz(a|ar|e|ei)|adi(a|ar|ei|e)|transfer(e|ir|i|a))\b/;
const RE_GASTO = /\b(gast(ei|o|ar|amos)|pagu?ei|pagar|pago|comprei|compra|despesa|custo|custou|conta de|abasteci|vence|boleto|deu)\b/;
const RE_NOVO = /\b(vou fazer|vou dar|vou pegar|peguei|pegar|marc(a|ar|quei|que)|adicion(a|ar|e|ei)|lanc(a|ar|e|ei)|coloc(a|ar|quei|que)|tenho|terei|novo plantao|mais um plantao|fiz|dei|fazer|farei|faco|trabalho|trabalhei|cobri|dou)\b/;
const RE_FOLGA = /\bfolga (ate|de caixa|do caixa|no caixa|de dinheiro)\b|\bquanto (eu )?tenho de folga\b|\bda (para|pra) (cobrir|fechar|pagar as contas)\b|\bdia mais apertado\b|\bvai faltar (dinheiro|caixa)\b|\bproximos 30 dias\b|\b(fico|ficar|vou ficar) no vermelho\b/;
// 25/12/2026: de que mês é a pergunta ("mês que vem", "em janeiro"...): 0 = este, 1 = o próximo, -1 = o passado. Antes, "quantas horas faço em janeiro?" respondia com as horas deste mês
const MESES_DITOS = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const mesDito = (t0, hojeIso) => {
  if (/\b(mes que vem|proximo mes|mes seguinte)\b/.test(t0)) return 1;
  if (/\b(mes passado|ultimo mes)\b/.test(t0)) return -1;
  const i = MESES_DITOS.findIndex((m) => new RegExp("\\b" + m + "\\b").test(t0)); if (i < 0) return 0;
  let d = (((i - (Number(String(hojeIso).slice(5, 7)) - 1)) % 12) + 12) % 12;
  // 26/12/2026: verbo no passado procura para trás ("quanto gastei em maio?"), no futuro, para a frente
  if (/\b(gastei|gastamos|recebi|recebemos|ganhei|ganhamos|faturei|paguei|pagamos|trabalhei|investi|aportei|apliquei|sobrou|entrou|caiu|cairam|saiu|sairam|fiz|dei|peguei)\b/.test(t0)) return d > 0 ? d - 12 : 0;
  if (/\b(vou|vai|vao|farei|terei|receberei)\b/.test(t0)) return d;
  if (d > 5) d -= 12; // o mês mais perto de hoje: até 5 à frente, senão para trás
  return d;
};
const RE_PERG = /^(qual|quais|quando|quanto|quantos|quantas|quem|o que|oque|que horas|que dia|cade|onde|tenho plantao|tem plantao)\b/;
// 14/12/2026: dar baixa falando ("caiu o pagamento do Central", "paguei a internet")
const RE_RECEBI = /\b(recebi|recebemos|caiu|cairam|entrou|entraram|pagaram|depositaram|depositou|creditaram|creditou|me pagou|pingou)\b/;
const RE_PAGUEI = /\b(paguei|pagamos|quitei|quitamos|acertei|dei baixa)\b|\b(esta|ta|foi|ficou) pag[ao]\b/;
const RE_A_PAGAR = /\b(vou pagar|tenho que pagar|preciso pagar|para pagar|a pagar)\b/;
const BAIXA_NAO = new Set("pagamento pagamentos dinheiro conta contas boleto boletos salario valor mes hoje ontem ja pelo pela pelos pelas num numa nos nas com sem tudo todos todas total inteiro inteira referente parcela fatura".split(" "));
const CAT_BAIXA = new Set(["energia", "agua", "internet", "telefone", "cartao", "academia"]);
const perto = (a, b) => Math.abs(Number(a) - Number(b)) <= Math.max(1, Number(b) * 0.01);
// palavras que dizem alguma coisa (para casar com o nome de uma conta ou de uma receita)
const sig = (t, deixa) => limpar(t).split(" ").filter((w) => w.length >= 3 && !/^\d/.test(w) && !SOBRA_NAO.has(w) && (!BAIXA_NAO.has(w) || (deixa && deixa.has(w))));
const casaNome = (pal, nome) => { const n = sig(nome, new Set(["fatura", "salario"])); if (!pal.length || !n.length) return false; return pal.every((w) => n.includes(w)) || n.every((w) => pal.includes(w)); };
// q: { vids, nome, data, valor, todos, soPlantao }. Preenche r.cands (o que está em aberto) e r.marc (o que já vem marcado)
function resolverReceber(r, q, ctx) {
  const hoje = ctx.hoje || todayStr(), rec = ((ctx.abertos || {}).rec || []).slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)));
  let l = rec, quem = false;
  if (q.vids && q.vids.length) { l = rec.filter((i) => q.vids.includes(i.vinculoId)); quem = true; }
  else {
    const pal = sig(q.nome || ""), porNome = pal.length ? rec.filter((i) => casaNome(pal, i.nome)) : [];
    if (porNome.length) { l = porNome; quem = true; }
    else if (/\b(salario|pro labore|prolabore)\b/.test(q.nome || "")) { const m = rec.filter((i) => i.tipo === "mensal"); if (m.length) { l = m; quem = true; } }
    else if (q.soPlantao) l = rec.filter((i) => i.tipo === "plantao");
  }
  let porDia = false;
  // 26/12/2026: "caiu hoje" é o dia do pagamento, não o do plantão; o dia do plantão só vale se a frase disser ("o plantão de hoje")
  const pagou = q.data && !q.diaPlantao && q.data >= mais(hoje, -1);
  if (q.data) { const l2 = l.filter((i) => (!pagou && i.trab === q.data) || i.dateIso === q.data); if (l2.length) { l = l2; porDia = true; } }
  // "pagou o plantão de novembro": o mês trabalhado (ou, no que não é plantão, o mês em que cai)
  if (q.mes >= 0) { const l2 = l.filter((i) => Number(String(i.trab || i.dateIso).slice(5, 7)) === q.mes + 1); if (l2.length) { l = l2; porDia = true; } }
  let marc;
  if (porDia || q.todos) marc = l;
  else { const venc = l.filter((i) => i.dateIso <= hoje); marc = venc.length ? venc : l.filter((i, k) => k === 0 || (l[0].tipo === "plantao" && i.tipo === "plantao" && i.vinculoId === l[0].vinculoId && i.dateIso === l[0].dateIso)); if (!quem && marc.length !== 1) marc = []; }
  if (q.valor && !porDia) {
    const um = l.filter((i) => perto(i.net, q.valor) || perto(i.gross, q.valor));
    if (um.length === 1) marc = um;
    else { let a = 0, k = 0; while (k < l.length && a < q.valor - 1) a += l[k++].net; if (k && perto(a, q.valor)) marc = l.slice(0, k);
      // o valor dito não fecha com nada: fica marcado só o recebimento mais parecido (até 10% de diferença) e a janela mostra a diferença
      else { const p = l.filter((i) => Math.abs(i.net - q.valor) <= q.valor * 0.1).sort((x, y) => Math.abs(x.net - q.valor) - Math.abs(y.net - q.valor))[0]; if (p) marc = [p]; } }
  }
  r.acao = "receber"; r.cands = l.slice(0, 40).map((i) => i.key); r.marc = marc.slice(0, 40).map((i) => i.key); r.valor = q.valor || 0;
  r.vid = q.vids && q.vids.length === 1 ? q.vids[0] : null;
  return quem;
}
// q: { nome, valor, data }. Devolve true se a frase é a baixa de uma conta que existe
function resolverPagar(r, q, ctx) {
  const hoje = ctx.hoje || todayStr(), contas = ((ctx.abertos || {}).contas || []).slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)));
  const abertas = contas.filter((c) => !c.paga), pal = sig(q.nome || "", new Set(["fatura"])), valor = Number(q.valor) || 0;
  r.desc = semPrep(String(q.nomeCru || q.nome || "").trim()); r.data = q.data || hoje; r.valor = valor; r.ja = "";
  if (!pal.length) {
    if (!q.generico || !abertas.length) return false;
    r.acao = "pagar"; r.cands = abertas.filter((c) => c.dateIso <= mais(hoje, 10)).slice(0, 8).map((c) => c.key); r.marc = []; return r.cands.length > 0;
  }
  let l = abertas.filter((c) => casaNome(pal, c.nome));
  if (!l.length) { const cat = guessExpCat(pal.join(" ")); if (CAT_BAIXA.has(cat)) l = abertas.filter((c) => c.cat === cat); }
  if (valor && l.length) { l = l.filter((c) => valor >= c.valor * 0.5 && valor <= c.valor * 2); if (!l.length) return false; }
  if (!l.length) {
    const ja = contas.find((c) => c.paga && casaNome(pal, c.nome));
    if (ja && !valor) { r.acao = "pagar"; r.ja = ja.nome; r.cands = []; r.marc = []; return true; }
    return false;
  }
  const nomes = new Set(l.map((c) => limpar(c.nome)));
  r.acao = "pagar"; r.cands = l.slice(0, 8).map((c) => c.key); r.marc = nomes.size === 1 ? [l[0].key] : [];
  return true;
}

// ---- cargo fixo (13/12/2026): trocar o dia, "não trabalhei" e lançar horas num dia
const CARGO_GEN = /^(hospital|hosp|upa|clinica|santa|casa|pronto|socorro|maternidade|instituto|centro|de|do|da|dos|das|e|no|na)$/;
function acharCargo(t, cargos) {
  const pal = new Set(t.split(" ")); let melhor = [], pts = 0;
  cargos.forEach((v) => {
    const ws = limpar(v.nome).split(" ").filter((w) => w.length >= 3 && !CARGO_GEN.test(w));
    let n = ws.filter((w) => pal.has(w)).length;
    (v.apelidos || []).forEach((a) => { const x = limpar(a); if (x.length >= 2 && new RegExp("\\b" + escRe(x) + "\\b").test(t)) n += 2; });
    if (!n) return;
    if (n > pts) { pts = n; melhor = [v.id]; } else if (n === pts) melhor.push(v.id);
  });
  return melhor;
}
// dia dito para o cargo. "sexta dia 12": vale o dia 12 se ele cai numa sexta; senão, a sexta mais perto. base = de onde contar o dia da semana
function dataCargo(t, hoje, base, sentido) {
  const m = RE_DIA_SEM.exec(t), outro = /\b\d{1,2}\/\d{1,2}\b|\b(amanha|hoje|ontem|anteontem)\b/.test(t) || RE_MES.test(t);
  if (!m || outro) return acharData(t, hoje, sentido).data;
  const alvo = DIAS.indexOf(m[2]), b = deIso(base || hoje); let delta;
  if (sentido < 0) delta = -((b.getDay() - alvo + 7) % 7);
  else { delta = (alvo - b.getDay() + 7) % 7; if (delta === 0 && (base && base !== hoje || m[4] || /proxim/.test(m[1] || ""))) delta = 7; }
  const pelaSemana = mais(base || hoje, delta), n = /\bdia (\d{1,2})\b/.exec(t);
  if (n) { const d = Number(n[1]); for (const k of sentido < 0 ? [0, -1] : [0, 1]) { const x = new Date(b.getFullYear(), b.getMonth() + k, d, 12); if (x.getDate() === d && x.getDay() === alvo) return iso(x); } }
  return pelaSemana;
}
// até quando vai a série: "até março", "até o fim do ano", "até dia 10/03"
function lerAte(t, hoje) {
  const h = deIso(hoje), tira = (m) => (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim(); let m;
  if ((m = /\bate (?:o )?(?:fim|final) do ano\b/.exec(t))) return { ate: h.getFullYear() + "-12-31", resto: tira(m) };
  if ((m = new RegExp("\\bate (?:o )?(?:(?:fim|final) d[eo] )?(?:mes de )?(" + MESES.join("|") + ")\\b").exec(t))) { const k = MESES.indexOf(m[1]), a = h.getFullYear() + (k < h.getMonth() ? 1 : 0); return { ate: iso(new Date(a, k + 1, 0, 12)), resto: tira(m) }; }
  if ((m = /\bate (?:o )?(?:dia )?\d.*$/.exec(t))) { const d = acharData(m[0].slice(4).replace(/^o /, ""), hoje, 1); if (d.data) return { ate: d.data, resto: (t.slice(0, m.index) + " " + d.resto).replace(/\s+/g, " ").trim() }; }
  return { ate: "", resto: t };
}
const RE_C_FALTA = /\bnao (vou |fui |irei |pude |vou poder )?(trabalh\w*|ir\b|fui\b|vou\b)|\bfalt(ei|ar|o|a)\b|\bfolg(a|uei|ar)\b|\b(re)?pass(ei|ar|o)\b|\bcobriu\b|\bvai (me )?cobrir\b|\bdesmarqu?(ei|e|ar|a)\b|\bcancel(a|ar|ei|e)\b|\btir(a|ar|e|ei)\b/;
const RE_C_HORAS = /\b(fiz|trabalhei|dei|cobri|lanc(a|ar|e|ei)|anot(a|ar|e|ei)|marc(a|ar|quei|que)|adicion(a|ar|e|ei)|coloc(a|ar|quei|que))\b/;
const RE_CARGO = /\b(diarismo|diarista|cargo|escala|coordenacao|preceptoria|ambulatorio|rotina)\b/;
// ctx.cargos: [{ id, nome, apelidos }]; ctx.escalaEm(id, dia) = horas da escala naquele dia (0 se não tem)
function lerCargo(r, t0, ctx) {
  const hoje = ctx.hoje || todayStr(), cargos = ctx.cargos || [], escalaEm = ctx.escalaEm || (() => 0);
  r.acao = "cargo"; r.modo = RE_MUDAR.test(t0) ? "troca" : RE_C_FALTA.test(t0) ? "falta" : RE_C_HORAS.test(t0) ? "horas" : "";
  const passado = /\b(faltei|nao fui|nao trabalhei|fiz|trabalhei|dei|cobri|ontem|anteontem)\b/.test(t0);
  let antes = t0, depois = "";
  if (r.modo === "troca") {
    const re = / (?:para|pra|pro|por)(?: a| o)? /g; let m, corte = -1, fim = 0;
    while ((m = re.exec(t0))) { if (acharData(t0.slice(m.index + m[0].length), hoje, 1).data) { corte = m.index; fim = m.index + m[0].length; } re.lastIndex = m.index + 1; }
    if (corte > 0) { antes = t0.slice(0, corte); depois = t0.slice(fim); }
  }
  r.data = dataCargo(antes, hoje, hoje, r.modo !== "troca" && passado ? -1 : 1);
  r.para = depois ? dataCargo(depois, hoje, r.data || hoje, 1) : "";
  const h = /\b(\d{1,2}) horas?\b/.exec(t0); r.horas = h ? Number(h[1]) : 0;
  let ids = acharCargo(t0, cargos);
  if (ids.length !== 1 && r.data) { const l = (ids.length ? cargos.filter((v) => ids.includes(v.id)) : cargos).filter((v) => escalaEm(v.id, r.data) > 0); if (l.length === 1) ids = [l[0].id]; }
  if (!ids.length && cargos.length === 1) ids = [cargos[0].id];
  r.cvid = ids.length === 1 ? ids[0] : null; r.cargoCands = ids.length > 1 ? ids : [];
  r.seguro = !!(r.cvid && r.modo && r.data && (r.modo !== "troca" || (r.para && r.para !== r.data)));
  return r;
}

// A leitura por regras. ctx: { hoje, hospitais: [{ id, nome, apelidos }], shifts: [{ id, date, vinculoId, periodo, hours, gross, recebido, passado }] }
// troca com colega entre lugares diferentes (15/12/2026): "o Fernando faz meu diarismo do Aliança e eu faço o dele no Metropolitano"
const RE_TROCA = /\btroc(a|as|ar|o|ou|quei|amos|ando|aram)\b|\bno lugar del[ea]\b|\bem troca\b|\bcobr(e|ir|ira) (para|pra) mim\b|\bfa(z|ra|rao) (para|pra) mim\b/;
const RE_EU_VOU = /\b(?:e )?eu (?:vou fazer|vou cobrir|vou|farei|faco|fico com|pego|cubro)\b|\bem troca(?: eu)?(?: fa(?:co|rei))?\b|\b(?:e )?(?:vou|farei|faco) (?:o|a) (?:dele|dela)\b/;
export function lugarDe(t, ctx, cru, exceto) { // exceto: o lugar do outro lado da troca ("o diarismo dele" não é o meu diarismo)
  const h = acharHospital(t, ctx.hospitais || []).ids.filter((i) => i !== exceto); if (h.length === 1) return { vid: h[0], cargo: false };
  const c = acharCargo(t, ctx.cargos || []).filter((i) => i !== exceto); if (c.length === 1) return { vid: c[0], cargo: true };
  const m = RE_NOVO_HOSP.exec(" " + t + " "); return m ? { nome: comAcento(titulo(m[1].trim()), cru || "") } : null;
}
function lerTroca(r, t0, cru, ctx) {
  const m = RE_EU_VOU.exec(t0); if (!m) return null;
  const a = t0.slice(0, m.index), b = t0.slice(m.index + m[0].length), hoje = ctx.hoje || todayStr();
  const de = lugarDe(a, ctx, cru), pa = de && de.vid ? lugarDe(b, ctx, cru, de.vid) : null;
  if (!de || !de.vid || !pa || (pa.vid && pa.vid === de.vid)) return null;
  const d1 = acharData(a, hoje, 1), d2 = acharData(b, hoje, 1), tu = acharTurno(b), v = acharValor(b, false);
  const cm = /\bcom (?:o |a )?(?:(?:dr|dra|doutor|doutora)\.? )?([A-ZÀ-Ú][\p{L}]+)/u.exec(cru) || /^\s*(?:o |a )?([A-ZÀ-Ú][\p{L}]+) (?:vai|fara|fará|faz|cobre|cobrirá|fica)/u.exec(cru);
  return { ...r, acao: "troca", deVid: de.vid, deCargo: de.cargo, paraVid: pa.vid || null, paraCargo: !!pa.cargo, paraNome: pa.nome || "", data: d1.data || d2.data, para: d2.data || d1.data, periodo: tu.periodo, horas: tu.horas, valor: v.valor, colega: cm ? cm[1] : "", quem: "", seguro: false };
}
export function interpretarFala(texto, ctx) {
  const hoje = ctx.hoje || todayStr(), hosp = ctx.hospitais || [], shifts = ctx.shifts || [];
  const cru = String(texto || "").trim(), t0 = extenso(limpar(cru));
  const r = { frase: cru, acao: null, data: "", periodo: "", horas: 0, valor: 0, vid: null, nomeNovo: "", cands: [], alvo: null, muda: {}, desc: "", pago: true, perg: "", seguro: false, sobra: "", dito: "" };
  if (!t0) return r;
  const temPl = /\bplanta(o|oes)\b/.test(t0), hm0 = acharHospital(t0, hosp);
  const cargos = ctx.cargos || [], cgIds = cargos.length ? acharCargo(t0, cargos) : [];
  if (RE_PERG.test(t0) || /\?\s*$/.test(cru) || RE_FOLGA.test(t0)) {
    r.acao = "pergunta";
    const quemIds = hm0.ids.length === 1 ? hm0.ids : cgIds.length === 1 ? cgIds : [];
    r.vid = quemIds[0] || null;
    r.per = /\bmes passado\b|\bultimo mes\b/.test(t0) ? "passado" : /\bsemana\b/.test(t0) ? "semana" : /\bhoje\b/.test(t0) ? "hoje" : "mes";
    r.mesD = mesDito(t0, hoje);
    const P = (re) => re.test(t0);
    r.perg = P(RE_FOLGA) ? "folga"
      : P(/\b(por hora|a hora|valor da hora|hora (trabalhada|de plantao))\b/) || (P(/\b(paga|pagam|rende|vale)\b/) && P(/\bmelhor\b/)) ? "hora"
      : P(/\b(investi|investido|aportei|apliquei)\b/) ? "investido"
      : P(/\b(imposto|impostos|separar)\b/) ? "imposto"
      : P(/\b(sobrou|sobra|sobrar)\b/) ? "sobra"
      : P(/\b(mais|menos) (do )?que (o |no )?mes passado\b|\bcompar\w*/) ? "comparar"
      : P(/\bproximo\b/) && !P(/\bproximo mes\b/) ? "proximo"
      : P(/\b(deve|devem|devendo)\b/) || (r.vid && P(/\b(falta|faltam|a receber|para receber|pra receber|cair|caiu|pagou|pagaram|atrasad\w*)\b/)) ? "deve"
      : P(/\b(caixa|saldo)\b/) ? "caixa"
      : P(/\bhoras\b/) && P(/\bquant/) ? "horas"
      : P(/\b(falta|faltam|tenho|preciso|para|pra|vou|a) pagar\b/) || P(/\b(vence|vencem|vencendo|venceu|boletos?)\b/) || (P(/\bcontas?\b/) && !P(/\bna conta\b/) && !P(/\b(gastei|paguei)\b/)) ? "contas"
      : P(/\b(gastei|gasto|gastos|gastamos|despesas?|paguei|saiu|sairam)\b/) ? "gasto"
      : P(/\b(recebi|caiu|entrou|ganhei|faturei)\b/) ? "recebido"
      : P(/\breceb/) || P(/\b(cair|entrar)\b/) ? "receber"
      : P(/\bquanto (eu )?tenho\b/) || P(/\btenho (agora|na conta|em conta|disponivel|guardado)\b/) ? "caixa"
      : P(/\bsemana\b/) ? "semana" : P(/\b(hoje|amanha)\b/) ? "proximo" : P(/\bquant\w* (plantao|plantoes|turnos?)\b/) ? "horas" : "";
    if (r.perg === "gasto") { const resto = t0.replace(/\b(qual|quais|quanto|quantos|quantas|que|eu|ja|gastei|gasto|gastos|gastamos|despesas?|paguei|saiu|sairam|com|de|do|da|no|na|em|o|a|esse|essa|este|esta|neste|nesse|mes|passado|ultimo|semana|hoje|foi|meu|minha|total|ate|agora|r\$|proximo|seguinte|vem|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g, " ").replace(/\s+/g, " ").trim(); const c = resto ? guessExpCat(resto) : "outros"; r.cat = c !== "outros" ? c : ""; }
    if (r.per === "semana" && r.perg !== "gasto" && r.perg !== "semana") r.per = "mes";
    r.seguro = !!r.perg; return r;
  }
  if (RE_TROCA.test(t0)) { const x = lerTroca(r, t0, cru, ctx); if (x) return x; }
  if (ctx.abertos && !RE_VISTA.test(t0) && !/\b(gastei|gastamos|comprei|abasteci)\b/.test(t0)) {
    const eRec = (RE_RECEBI.test(t0) || (/\bpagou\b/.test(t0) && (hm0.ids.length > 0 || cgIds.length > 0))) && !RE_PASSAR.test(t0) && !RE_MUDAR.test(t0) && !/\b(vou|vai|para|pra|a) receber\b/.test(t0);
    if (eRec) {
      let t = t0.replace(RE_RECEBI, " ").replace(/\bpagou\b/, " ").replace(/\s+/g, " ").trim();
      const h = acharHospital(t, hosp); t = h.resto; const cg = h.ids.length ? [] : acharCargo(t, cargos);
      const v = acharValor(t, false); t = v.resto; const d = acharData(t, hoje, -1); t = d.resto;
      // "a UPA me pagou 1.500": número sem "reais" também é o valor (de 100 para cima, que não seja um ano)
      if (!v.valor) { const s2 = acharValor(t, true); if (s2.valor >= 100 && !/\b20[2-3]\d\b/.test(t)) { v.valor = s2.valor; t = s2.resto; } }
      let mesQ = -1; if (!d.data) { const mm = new RegExp("\\b(?:d[eo] |em )?(?:mes de )?(" + MESES.join("|") + ")\\b").exec(t); if (mm) { mesQ = MESES.indexOf(mm[1]); t = (t.slice(0, mm.index) + " " + t.slice(mm.index + mm[0].length)).replace(/\s+/g, " ").trim(); } }
      const quem = resolverReceber(r, { mes: mesQ, vids: h.ids.length ? h.ids : cg, nome: t, data: d.data, valor: v.valor, todos: /\b(tudo|todos|todas)\b/.test(t0), soPlantao: temPl, diaPlantao: temPl }, ctx);
      r.data = d.data; r.dito = h.dito || "";
      const nomesC = new Set(cargos.filter((c) => cg.includes(c.id)).flatMap((c) => limpar(c.nome).split(" ")));
      r.sobra = quem ? sig(t).filter((w) => !nomesC.has(w) && !/^(plantao|plantoes|salario|diarismo)$/.test(w) && !(ctx.abertos.rec || []).some((i) => limpar(i.nome).split(" ").includes(w))).join(" ") : "";
      r.seguro = !!(quem && r.marc.length && !r.sobra);
      return r;
    }
    if (RE_PAGUEI.test(t0) && !RE_A_PAGAR.test(t0) && !temPl && !hm0.ids.length) {
      let t = t0.replace(RE_PAGUEI, " ").replace(/\s+/g, " ").trim();
      const v = acharValor(t, false); t = v.resto; const d = acharData(t, hoje, -1); t = d.resto;
      let valor = v.valor; if (!valor) { const v2 = acharValor(t, true); valor = v2.valor; t = v2.resto; }
      const fica = new Set(sig(t, new Set(["fatura"]))), nomeCru = cru.split(/\s+/).map((w) => w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "")).filter((w) => w && fica.has(limpar(w))).join(" ");
      const x = { ...r };
      if (resolverPagar(x, { nome: t, nomeCru, valor, data: d.data, generico: /\b(contas?|boletos?)\b/.test(t) }, ctx)) { x.dataDita = !!d.data; x.seguro = x.marc.length === 1; return x; }
    }
  }
  const temGasto = RE_GASTO.test(t0), temDinheiro = /\br\$|\b(reais|real|conto|contos|pila|pilas)\b/.test(t0);
  const deCargo = (RE_CARGO.test(t0) || cgIds.length > 0 || (cargos.length > 0 && !temPl && /\b(meu dia|minha escala|meu horario)\b/.test(t0))) && !temGasto && !temDinheiro && !RE_VISTA.test(t0);
  // frase com o nome de um cargo (e de nenhum hospital de plantão) é do cargo, mesmo dizendo "plantão"
  if (deCargo && (RE_CARGO.test(t0) || !hm0.ids.length) && (cgIds.length > 0 || !temPl)) return lerCargo(r, t0, ctx);
  const pagueiAlguem = temPl && RE_PAGUEI.test(t0) && !hm0.ids.length && !RE_VISTA.test(t0) && !RE_PASSAR.test(t0) && /\d/.test(t0);
  const dePlantao = (temPl && !pagueiAlguem) || (hm0.ids.length > 0 && !RE_GASTO.test(t0)) || /\b(sd|sn)\b/.test(t0);
  if (dePlantao) {
    r.acao = RE_VISTA.test(t0) ? "vista" : RE_PASSAR.test(t0) ? "passar" : RE_MUDAR.test(t0) ? "mudar" : "novo";
    let t = t0.replace(RE_VISTA, " ").replace(RE_PASSAR, " ").replace(RE_MUDAR, " ").replace(RE_NOVO, " ").replace(/\s+/g, " ").trim();
    let depois = "";
    if (r.acao === "mudar") { const i = t.lastIndexOf(" para "); if (i > 0) { depois = t.slice(i + 6); t = t.slice(0, i); }
      else { const k = t.lastIndexOf(" por "); if (k > 0) { const x = t.slice(k + 5); if (acharData(x, hoje, 1).data || acharTurno(x).periodo) { depois = x; t = t.slice(0, k); } } } }
    const h = acharHospital(t, hosp); t = h.resto; r.dito = h.dito || "";
    if (h.ids.length === 1) r.vid = h.ids[0];
    // "1800 a cada 12 horas" num plantão de 24h: o valor do plantão é o dobro
    let cadaH = 0; { const mc = /\b(?:a |por )?cada (\d{1,2}) horas?\b|\bpor (\d{1,2}) horas?\b|\bas (\d{1,2}) horas?\b/.exec(t); if (mc) { cadaH = Number(mc[1] || mc[2] || mc[3]); t = (t.slice(0, mc.index) + " " + t.slice(mc.index + mc[0].length)).replace(/\s+/g, " ").trim(); } }
    if (r.acao === "novo") { const c = lerCada(t); if (c.cada) { r.cada = c.cada; t = c.resto.replace(/\b(uma )?(serie|sequencia) de\b|\ba partir d[oa]s?\b/g, " ").replace(/\s+/g, " ").trim(); } }
    if (r.cada) { const a = lerAte(t, hoje); if (a.ate) { r.ate = a.ate; t = a.resto; } }
    const v = acharValor(t, false); t = v.resto; r.valor = v.valor;
    // 26/12/2026: "fiz um plantão dia 20" já aconteceu: procura o dia para trás
    const d = acharData(t, hoje, r.acao === "novo" && !r.cada && /\b(fiz|fizemos|dei|trabalhei|cobri|tirei)\b/.test(t0) ? -1 : 1); t = d.resto; r.data = d.data;
    const tu = acharTurno(t); t = tu.resto; r.periodo = tu.periodo; r.horas = tu.horas;
    if (cadaH && !r.horas) { r.horas = cadaH; if (cadaH === 24) r.periodo = ""; }
    else if (cadaH && r.valor && r.horas > cadaH && r.horas % cadaH === 0) r.valor = r.valor * (r.horas / cadaH);
    if (!h.ids.length && r.acao === "novo") { const m = RE_NOVO_HOSP.exec(" " + t + " "); if (m) { r.nomeNovo = comAcento(titulo(m[1].trim()), cru); r.dito = m[1].trim(); t = (" " + t + " ").replace(m[0], " ").trim(); } }
    // "plantão na UPA dia 5 1.200": número solto de 100 para cima, que não é ano, é o valor
    if (r.acao === "novo" && !r.valor) { const s2 = acharValor(t, true); if (s2.valor >= 100 && !/\b20[2-3]\d\b/.test(t)) { r.valor = s2.valor; t = s2.resto; } }
    r.sobra = sobraDe(t);
    if (r.acao === "novo" && !h.ids.length && !r.nomeNovo && r.sobra && r.sobra.length <= 30) r.dito = r.sobra; // pode virar apelido se a pessoa escolher o hospital
    if (r.acao === "novo") {
      const dup = r.vid && r.data && shifts.some((s) => s.vinculoId === r.vid && s.date === r.data && (!r.periodo || !s.periodo || s.periodo === r.periodo));
      r.dup = !!dup;
      r.seguro = !!(r.vid && r.data && !r.sobra && !dup);
      if (h.ids.length > 1) { r.hospCands = h.ids; r.seguro = false; }
      if (RE_GASTO.test(t0) && !/\b(pagando|por)\b/.test(t0)) r.seguro = false;
    } else {
      const ok = (s) => (!r.vid || s.vinculoId === r.vid) && (!r.data || s.date === r.data) && (!r.periodo || !s.periodo || s.periodo === r.periodo) && (!(h.ids.length > 1) || h.ids.includes(s.vinculoId));
      let l = shifts.filter((s) => ok(s) && (r.data || s.date >= mais(hoje, -1)) && !(r.acao !== "mudar" && s.passado)).sort((a, b) => a.date.localeCompare(b.date));
      if (r.horas && !r.periodo && l.length > 1) { const l2 = l.filter((s) => Number(s.hours) === r.horas); if (l2.length) l = l2; }
      r.cands = l.slice(0, 6).map((s) => s.id);
      if (l.length === 1) r.alvo = l[0].id;
      if (!l.length && !h.ids.length && r.acao !== "vista" && cargos.length && !temGasto && !temDinheiro) { const c = lerCargo({ ...r, cands: [], muda: {}, valor: 0 }, t0, ctx); if (c.cvid || !shifts.length) return c; }
      if (r.acao === "mudar") {
        let x = extenso(depois);
        const d2 = acharData(x, r.data || hoje, 1); x = d2.resto; if (d2.data) r.muda.date = d2.data;
        const t2 = acharTurno(x); x = t2.resto; if (t2.periodo) { r.muda.periodo = t2.periodo; r.muda.hours = t2.horas; } else if (t2.horas) { r.muda.hours = t2.horas; r.muda.periodo = ""; }
        const v2 = acharValor(x, true); x = v2.resto; if (v2.valor) r.muda.gross = v2.valor;
        // "muda o valor para 1800": o valor veio antes do "para"? não: se não achou nada depois, o que foi dito antes vale como mudança
        if (!Object.keys(r.muda).length) { if (r.valor) r.muda.gross = r.valor; }
        r.sobra = sobraDe(t + " " + x);
        r.seguro = !!(r.alvo && Object.keys(r.muda).length && !r.sobra);
      } else r.seguro = !!(r.alvo && !r.sobra && (r.vid || r.data));
    }
    return r;
  }
  // despesa do mês
  const pagoJa = /\b(gastei|paguei|comprei|abasteci|gastamos|custou|deu|pago)\b/.test(t0), aPagar = /\b(vou pagar|tenho que pagar|preciso pagar|para pagar|a pagar|vence|vencendo|boleto)\b/.test(t0);
  let t = t0;
  const v = acharValor(t, false); t = v.resto;
  const d = acharData(t, hoje, aPagar && !pagoJa ? 1 : -1); t = d.resto;
  const curta = !temGasto && !v.valor && /^(?:[a-z&]+ ){1,3}\d[\d.,]*$|^\d[\d.,]* (?:[a-z&]+ ?){1,3}$/.test(t) && !/\bdia\b/.test(t0) && guessExpCat(t.replace(/\d[\d.,]*/, " ").trim()) !== "outros" || (!temGasto && !v.valor && /^(?:almoco|jantar|lanche|cafe|marmita|presente)\b[a-z ]* \d[\d.,]*$/.test(t)); // "mercado 210,45 ontem": nome de gasto conhecido e um número
  let valor = v.valor; if (!valor && (temGasto || curta)) { const v2 = acharValor(t, true); valor = v2.valor; t = v2.resto; } // número solto só vale como valor com "gastei", "paguei"...
  if (!temGasto && !curta && !(valor && temDinheiro)) return r; // sem palavra de gasto nem de dinheiro não é despesa
  const nome = t.replace(new RegExp(RE_GASTO.source, "g"), " ").replace(/\b(vou|tenho que|preciso|uma?|com|no|na|em|de|do|da|o|a|para|pra|por|que|foi|eu|meu|minha|e|reais|real|hoje|dia)\b/g, " ").replace(/\s+/g, " ").trim();
  r.acao = "despesa"; r.valor = valor; r.data = d.data || hoje; r.pago = !(aPagar && !pagoJa); r.dataDita = !!d.data; // o nome sai das palavras como a pessoa escreveu (com acento)
  const fica = new Set(nome.split(" ")), orig = cru.split(/\s+/).map((w) => w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "")).filter((w) => w && fica.has(limpar(w)) && !/^\d/.test(w)).join(" ") || nome;
  r.desc = semPrep(orig);
  r.seguro = valor > 0 && nome.length >= 3;
  return r;
}

// ficha devolvida pela IA -> o mesmo formato das regras, conferido de novo pelo app
export function deFicha(f, frase, ctx) {
  const hoje = ctx.hoje || todayStr(), hosp = ctx.hospitais || [], shifts = ctx.shifts || [];
  const r = { frase, acao: null, data: "", periodo: "", horas: 0, valor: 0, vid: null, nomeNovo: "", cands: [], alvo: null, muda: {}, desc: "", pago: true, perg: "", seguro: false, sobra: "", dito: "", viaIA: true };
  if (!f || typeof f !== "object") return r;
  const dOk = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !isNaN(deIso(s)) ? s : "");
  const tOk = (s) => (s === "SD" || s === "SN" ? s : "");
  const num = (x, max) => { const n = Number(x); return isFinite(n) && n > 0 && n <= max ? n : 0; };
  const modoC = { cargo_troca: "troca", cargo_falta: "falta", cargo_horas: "horas" }[f.acao];
  if (modoC) {
    const cargos = ctx.cargos || [], escalaEm = ctx.escalaEm || (() => 0);
    r.acao = "cargo"; r.modo = modoC; r.data = dOk(f.dia); r.para = modoC === "troca" ? dOk(f.novoDia) : ""; r.horas = num(f.horas, 48);
    let ids = acharCargo(limpar(String(f.hospital || "")), cargos);
    if (ids.length !== 1 && r.data) { const l = (ids.length ? cargos.filter((v) => ids.includes(v.id)) : cargos).filter((v) => escalaEm(v.id, r.data) > 0); if (l.length === 1) ids = [l[0].id]; }
    if (!ids.length && cargos.length === 1) ids = [cargos[0].id];
    r.cvid = ids.length === 1 ? ids[0] : null; r.cargoCands = ids.length > 1 ? ids : [];
    return r;
  }
  if (f.acao === "troca") {
    const de = lugarDe(limpar(String(f.hospital || "")), ctx, String(f.hospital || "")), nomeP = String(f.outro || "").trim().slice(0, 60), pa = nomeP ? lugarDe(limpar(nomeP), ctx, nomeP, de && de.vid) || { nome: nomeP } : null;
    r.acao = "troca"; r.deVid = de && de.vid ? de.vid : null; r.deCargo = !!(de && de.cargo); r.paraVid = pa && pa.vid ? pa.vid : null; r.paraCargo = !!(pa && pa.cargo); r.paraNome = pa && !pa.vid ? (pa.nome && /[A-ZÀ-Ú]/.test(pa.nome) ? pa.nome : nomeP) : "";
    r.data = dOk(f.dia); r.para = dOk(f.novoDia) || r.data; r.periodo = tOk(f.turno); r.horas = f.turno === "24h" ? 24 : num(f.horas, 48); r.valor = num(f.valor, 1e6); r.colega = String(f.colega || "").trim().slice(0, 40); r.quem = "";
    return r;
  }
  if (f.acao === "receber" && ctx.abertos) {
    const nomeR = limpar(String(f.hospital || "")), h = acharHospital(nomeR, hosp), cg = h.ids.length ? [] : acharCargo(nomeR, ctx.cargos || []);
    resolverReceber(r, { vids: h.ids.length ? h.ids : cg, nome: limpar(String(f.descricao || "")) || nomeR, data: dOk(f.dia), valor: num(f.valor, 1e6), todos: false, soPlantao: false, diaPlantao: /\bplanta(o|oes)\b/.test(limpar(r.frase || "")) }, ctx);
    r.data = dOk(f.dia); return r;
  }
  if ((f.acao === "pagar" || (f.acao === "despesa" && f.pago !== false)) && ctx.abertos) {
    const cruN = String(f.descricao || "").trim().slice(0, 60), x = { ...r };
    if (resolverPagar(x, { nome: limpar(cruN), nomeCru: cruN, valor: num(f.valor, 1e6), data: dOk(f.dia), generico: f.acao === "pagar" }, ctx)) return x;
  }
  const acao = { novo: "novo", passar: "passar", vista: "vista", mudar: "mudar", despesa: "despesa", pagar: "despesa", pergunta: "pergunta" }[f.acao]; if (!acao) return r;
  r.acao = acao; r.data = dOk(f.dia); r.periodo = tOk(f.turno); r.horas = f.turno === "24h" ? 24 : num(f.horas, 48) || (r.periodo ? 12 : 0); r.valor = num(f.valor, 1e6);
  const nome = String(f.hospital || "").trim().slice(0, 60);
  if (nome) { const h = acharHospital(limpar(nome), hosp); if (h.ids.length === 1) r.vid = h.ids[0]; else if (acao === "novo") r.nomeNovo = nome; r.dito = limpar(nome); }
  if (acao === "pergunta") {
    r.perg = PERGS.includes(f.pergunta) ? f.pergunta : ""; r.per = ["mes", "passado", "semana", "hoje"].includes(f.periodo) ? f.periodo : "mes";
    if (!r.vid && nome) { const cg = acharCargo(limpar(nome), ctx.cargos || []); if (cg.length === 1) r.vid = cg[0]; }
    const c = String(f.descricao || "").trim(); r.cat = r.perg === "gasto" && c ? (EXP_CATS.find((k) => k.id === c || limpar(k.label) === limpar(c)) || { id: guessExpCat(c) }).id : ""; if (r.cat === "outros") r.cat = "";
    return r;
  }
  if (acao === "despesa") { r.desc = semPrep(String(f.descricao || "").trim().slice(0, 60)); r.pago = f.pago !== false; r.data = r.data || hoje; return r; }
  if (acao === "novo") { r.cada = Math.round(num(f.cada, 92)); if (r.cada < 2) r.cada = 0; if (r.cada === 15) r.cada = 14; r.ate = r.cada ? dOk(f.ate) : ""; }
  if (acao === "novo") { r.dup = !!(r.vid && r.data && shifts.some((s) => s.vinculoId === r.vid && s.date === r.data && (!r.periodo || !s.periodo || s.periodo === r.periodo))); return r; }
  const l = shifts.filter((s) => (!r.vid || s.vinculoId === r.vid) && (!r.data || s.date === r.data) && (!r.periodo || !s.periodo || s.periodo === r.periodo) && (r.data || s.date >= mais(hoje, -1)) && !(acao !== "mudar" && s.passado)).sort((a, b) => a.date.localeCompare(b.date));
  r.cands = l.slice(0, 6).map((s) => s.id); if (l.length === 1) r.alvo = l[0].id;
  if (acao === "mudar") { if (dOk(f.novoDia)) r.muda.date = f.novoDia; if (tOk(f.novoTurno)) { r.muda.periodo = f.novoTurno; r.muda.hours = 12; } else if (f.novoTurno === "24h") { r.muda.periodo = ""; r.muda.hours = 24; } if (num(f.novoValor, 1e6)) r.muda.gross = num(f.novoValor, 1e6); }
  return r;
}

// série de plantões (15/12/2026): "de 15 em 15 dias a partir do dia 3", "toda semana", "quinzenal até março"
export const ateSerie = (dia, hoje) => fimRepeticao(dia && dia > hoje ? dia : hoje); // padrão: fim do ano, igual à tela Lançar (26/12/2026)
const SERIE_MAX = 62; // uma vez por semana até o fim do ano seguinte
export function datasSerie(x) {
  if (!x || !x.data || !(x.cada > 0)) return x && x.data ? [x.data] : [];
  const out = []; let d = x.data; const fim = x.ate && x.ate >= x.data ? x.ate : x.data;
  while (d <= fim && out.length < SERIE_MAX) { out.push(d); d = mais(d, x.cada); }
  return out;
}
function lerCada(t) {
  const regras = [
    [/\b(?:de (\d) em \1|a cada (\d)) semanas?\b/, (m) => Number(m[1] || m[2]) * 7],
    [/\bde (\d{1,2}) em \1(?: dias?)?\b|\ba cada (\d{1,2}) dias?\b/, (m) => Number(m[1] || m[2])],
    [/\bquinzen(?:al|almente|a)\b|\bsemana sim,? semana nao\b/, () => 14],
    [/\btod[ao]s? (?:as? )?semanas?\b|\bsemanal(?:mente)?\b/, () => 7],
    // "toda segunda", "todas as quintas": a cada 7 dias, e o dia da semana fica para achar a data
    [/\btod[ao]s? (?:[ao]s? )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)s?(?: feiras?)?\b/, () => 7, (m) => m[1]],
  ];
  for (const [re, f, fica] of regras) { const m = re.exec(t); if (m) { let n = f(m); if (n === 15) n = 14; /* "de 15 em 15 dias" = semana sim, semana não, no mesmo dia da semana */ return { cada: n >= 2 && n <= 92 ? n : 0, resto: (t.slice(0, m.index) + " " + (fica ? fica(m) : "") + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim() }; } }
  return { cada: 0, resto: t };
}

const FRASE_MAX = 1200; // letras de uma frase (escala do mês inteira ditada)
const PERGS = ["proximo", "horas", "receber", "semana", "gasto", "caixa", "deve", "contas", "recebido", "folga", "hora", "investido", "imposto", "sobra", "comparar"];

// ---- várias coisas numa frase (14/12/2026): "gastei 50 no mercado e 30 na farmácia", "plantão sexta e sábado na UPA" ----
// corta em ";", "," e "e" (menos o "e" de dentro de um número: "mil e quinhentos") e abre "dias 12, 13 e 14" em um dia por pedaço
function pedacos(cru) {
  const txt = String(cru || "").replace(/\bdias?\s+(\d{1,2})((?:\s*,\s*\d{1,2})*)\s+e\s+(\d{1,2})\b(?!\s*(?:horas?\b|hs?\b|reais\b|\/|:))/gi, (m, a, meio, z) => ["dia " + a, ...(meio.match(/\d{1,2}/g) || []).map((n) => "dia " + n), "dia " + z].join(", "))
    .replace(/\b(tod[ao]s?(?:\s+[ao]s)?)\s+((?:segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)s?(?:-feiras?)?)((?:\s*,\s*(?:segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)s?(?:-feiras?)?)*)\s+e\s+(?:tod[ao]s?\s+)?(?:[ao]s?\s+)?((?:segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)s?(?:-feiras?)?)/gi, (m, q, a, meio, z) => [a, ...meio.split(",").map((x) => x.trim()).filter(Boolean), z].map((x) => q + " " + x).join(", "))
    .replace(/\bSD\s+e\s+SN\b/gi, "SD, SN").replace(/\bSN\s+e\s+SD\b/gi, "SN, SD");
  const out = [];
  txt.split(/\s*;\s*|,(?!\d)\s*|\s*\n\s*/).forEach((parte) => {
    const tk = parte.split(/\s+/).filter(Boolean); let acc = [];
    tk.forEach((w, i) => {
      if (limpar(w) !== "e" || !acc.length) { acc.push(w); return; }
      const a = limpar(tk[i - 1] || ""), d = limpar(tk[i + 1] || ""), na = numPal(a), nd = numPal(d);
      if ((na !== null && nd !== null && eJunta(na, nd === "mil" ? 1000 : nd)) || (a === "mil" && /^\d/.test(d))) { acc.push(w); return; }
      out.push(acc.join(" ")); acc = [];
    });
    if (acc.length) out.push(acc.join(" "));
  });
  return out.map((x) => x.trim()).filter(Boolean);
}
const RE_VERBOS = [RE_A_PAGAR, RE_RECEBI, RE_PAGUEI, RE_GASTO, RE_PASSAR, RE_MUDAR, RE_NOVO];
const inteiro = (x) => (x.acao === "despesa" ? x.valor > 0 && !!x.desc : x.acao === "novo" ? !!((x.data || x.cada > 0) && (x.vid || x.nomeNovo)) : x.acao === "receber" || x.acao === "pagar" ? x.cands.length > 0 : x.acao === "mudar" ? !!(x.alvo || x.cands.length) && Object.keys(x.muda).length > 0 : x.acao === "passar" || x.acao === "vista" ? !!(x.alvo || x.cands.length) : false);
const temDup = (x, shifts) => !!(x.vid && x.data && shifts.some((s) => s.vinculoId === x.vid && s.date === x.data && (!x.periodo || !s.periodo || s.periodo === x.periodo)));
// devolve sempre uma lista: [uma leitura] ou uma leitura por coisa dita. Na dúvida, vale a leitura única
export function lerVarias(texto, ctx) {
  texto = String(texto || "").replace(/[,;]?\s*\b(e )?(por a[ií] vai|assim por diante|etc\.?)\s*[.!]?\s*$/i, "").trim(); // "... e por aí vai"
  const um = interpretarFala(texto, ctx);
  if (um.acao === "pergunta" || um.acao === "cargo" || um.acao === "troca") return [um];
  const ps = pedacos(texto); if (ps.length < 2 || ps.length > 10) return [um];
  const out = []; let cabeca = "";
  for (const p of ps) {
    const k = extenso(limpar(p)); let m = null; for (const re of RE_VERBOS) { m = re.exec(k); if (m) break; }
    let frase = p;
    if (m) cabeca = m[0] + (/\bplanta(o|oes)\b/.test(k) ? " plantão" : "") + (RE_VISTA.test(k) ? " à vista" : "");
    else if (cabeca) frase = cabeca + " " + p; else if (/\bplanta(o|oes)\b/.test(k)) cabeca = "plantão"; else if (um.acao === "novo" && (um.cada > 0 || /^(sd|sn|noturno|diurno)\b/.test(k))) { cabeca = "plantão"; frase = "plantão " + p; } else return [um]; // "SD toda segunda e quarta": escala sem verbo
    let x = interpretarFala(frase, ctx);
    if (!x.acao && m && out.length && out[out.length - 1].acao === "novo") x = interpretarFala("plantão " + frase, ctx); // "..., e faço 24 horas quinzenal no Hospital X": segue sendo plantão
    if (!x.acao || x.acao === "pergunta" || x.acao === "cargo" || x.acao === "troca") return [um];
    // 25/12/2026: o primeiro pedaço era plantão sem dizer "plantão" ("faço SN toda terça na UPA...")? Os seguintes, sem verbo, também são
    // (antes, com hospital que o app ainda não conhece, o 2º pedaço não era entendido e a frase virava um plantão só, misturando os dois)
    if (m && x.acao === "novo" && !/\bplanta(o|oes)\b/.test(extenso(limpar(cabeca)))) cabeca += " plantão";
    // "amanhã na UPA SD e SN": o pedaço só com o turno é do mesmo dia e hospital do anterior
    const aq = out[out.length - 1]; if (aq && x.acao === "novo" && aq.acao === "novo" && x.periodo && !x.data && !x.cada && !x.vid && !x.nomeNovo && !aq.cada) { x.data = aq.data; x.vid = aq.vid; x.nomeNovo = aq.nomeNovo; x.dito = aq.dito; x.sobra = ""; }
    x.frase = um.frase; out.push(x);
  }
  // plantões novos: ou cada pedaço tem o seu dia (o hospital pode ser dito uma vez só), ou cada um tem o seu hospital (o dia dito uma vez)
  const nv = out.filter((x) => x.acao === "novo"), temH = (x) => !!(x.vid || x.nomeNovo);
  if (nv.length > 1) {
    const todosDia = nv.every((x) => x.data), todosHosp = nv.every(temH), escala = todosHosp && nv.every((x) => x.cada > 0); if (!todosDia && !todosHosp) return [um];
    const viz = (i, ok) => nv.slice(i + 1).find(ok) || nv.slice(0, i).reverse().find(ok);
    nv.forEach((x, i) => { if (!temH(x)) { const o = viz(i, temH); if (o) { x.vid = o.vid; x.nomeNovo = o.nomeNovo; x.dito = o.dito; x.sobra = ""; } } if (!x.data && !escala) { const o = viz(i, (y) => y.data); if (o) x.data = o.data; } });
    const mesmo = (a, b) => (a.vid ? a.vid === b.vid : !!a.nomeNovo && limpar(a.nomeNovo) === limpar(b.nomeNovo));
    if (nv.every((x) => x.cada > 0)) { const fimS = nv.filter((x) => x.ate).pop(); if (fimS) nv.forEach((x) => { if (!x.ate) x.ate = fimS.ate; }); } // "até março" vale para a escala toda
    nv.forEach((x, i) => { // valor e turno ditos uma vez valem para os plantões do mesmo hospital
      if (!x.valor) { const o = viz(i, (y) => y.valor && mesmo(x, y)); if (o) x.valor = o.valor; }
      if (!x.periodo && !x.horas) { const o = viz(i, (y) => (y.periodo || y.horas) && mesmo(x, y)); if (o) { x.periodo = o.periodo; x.horas = o.horas; } }
      x.dup = temDup(x, ctx.shifts || []); x.seguro = !!(x.vid && x.data && !x.sobra && !x.dup);
    });
    if (nv.some((x, i) => nv.some((y, j) => j > i && mesmo(x, y) && x.data === y.data && (x.periodo || "") === (y.periodo || "")))) return [um];
  }
  if (!out.every(inteiro)) return [um];
  // dia dito uma vez só vale para todos os gastos da frase
  const ds = out.filter((x) => x.acao === "despesa"), ditos = ds.filter((x) => x.dataDita);
  if (ds.length > 1 && ditos.length === 1) ds.forEach((x) => { x.data = ditos[0].data; });
  return out;
}

if (typeof window !== "undefined") window.__voz = { interpretarFala, lerVarias, deFicha, catVoz: (d, a) => catVoz(d, a) }; // para os testes
const EXEMPLOS = ["Peguei plantão sexta e sábado na UPA Norte", "Caiu o pagamento do Hospital Central", "Gastei 50 no mercado e 30 na farmácia", "Paguei a internet"];
const PERG_EX = ["Quanto ganho por hora?", "Quanto sobrou este mês?", "Qual hospital paga melhor?", "Gastei mais que no mês passado?"];
const IcFoto = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
// foto para a inteligência: JPEG de no máximo 1600 px no lado maior (menos dados e mais rápido)
function fotoJpeg(file) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { try { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.82).split(",")[1]); } catch (e) { falha(e); } };
    im.onerror = (e) => { URL.revokeObjectURL(url); falha(e); };
    im.src = url;
  });
}
const ROT = { novo: "Novo plantão", passar: "Tirar plantão da agenda", vista: "Plantão passado à vista", mudar: "Mudar plantão", despesa: "Despesa do mês", pergunta: "", cargo: "Cargo fixo", troca: "Troca com colega", receber: "Caiu na conta", pagar: "Conta paga" };
const QUEM_T = [["meu", "Cada um recebe do seu hospital"], ["onde", "Recebo de onde trabalhei"]];
const MODOS_C = [["troca", "Troquei o dia"], ["falta", "Não trabalhei"], ["horas", "Lançar horas"]];
const PER_ROT = { mes: "neste mês", passado: "no mês passado", semana: "nos últimos 7 dias", hoje: "hoje" };
const IcMic = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
// categoria que a pessoa já corrigiu para um gasto com esse nome (mesma gaveta da fatura do cartão); sem isso, o palpite do app
export const catVoz = (desc, apr) => {
  const k = chaveLoja(desc), a = apr || {}; if (!k) return guessExpCat(desc);
  if (a[k]) return a[k];
  const w = k.split(" "); if (w.length >= 2) { const achou = Object.keys(a).find((c) => { const x = c.split(" "); return x.length >= 2 && (c.startsWith(k + " ") || k.startsWith(c + " ")); }); if (achou) return a[achou]; }
  return guessExpCat(desc);
};

export default function VozSheet({ vinculos = [], shifts = [], presencas = [], liquido, consulta, abertos, catAprendida = {}, ouvirJa = false, session, historico = [], ops, onClose }) {
  useVoltar(true, onClose);
  const hoje = todayStr();
  const hospitais = vinculos.filter((v) => v.tipo === "plantao" || shifts.some((s) => s.vinculoId === v.id));
  const cargos = vinculos.filter((v) => v.tipo === "mensal" && !v.endMonth);
  // horas do cargo num dia: o que foi lançado à mão nesse dia ou, sem isso, a escala (dia marcado "não trabalhei" = 0)
  const escalaEm = (vid, dia) => { const v = vinculos.find((x) => x.id === vid); if (!v || !dia) return 0; const d = deIso(dia); return escalaDoMes(v, d.getFullYear(), d.getMonth()).filter((e) => e.date === dia && !e.off).reduce((a, e) => a + (Number(e.hours) || 0), 0); };
  const lancadoEm = (vid, dia) => presencas.filter((p) => p.vinculoId === vid && p.date === dia).reduce((a, p) => a + (Number(p.hours) || 0), 0);
  const horasEm = (vid, dia) => lancadoEm(vid, dia) || escalaEm(vid, dia);
  const ab = abertos ? abertos() : { rec: [], contas: [] };
  const recMap = Object.fromEntries(ab.rec.map((i) => [i.key, i])), contaMap = Object.fromEntries(ab.contas.map((c) => [c.key, c]));
  const ctx = { hoje, hospitais, shifts, cargos, escalaEm: horasEm, abertos: ab };
  const vMap = Object.fromEntries(vinculos.map((v) => [v.id, v]));
  const [txt, setTxt] = useState("");
  const [exAb, setExAb] = useState(false);
  const [itens, setItens] = useState(null);   // o que foi entendido (uma ou várias coisas, editáveis)
  const [aberto, setAberto] = useState(-1);    // com várias coisas: qual está aberta para ajustar
  const [pensando, setPensando] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [erro, setErro] = useState("");
  const [nota, setNota] = useState("");        // a inteligência não ajudou nesta frase: diz por quê
  const [verHist, setVerHist] = useState(false);
  const recRef = useRef(null), campo = useRef(null), nasceu = useRef(Date.now());
  // iPhone (13/12/2026): o botão de microfone aparece também, igual ao Android. Se o iPhone não deixar ouvir (no app instalado
  // pela Tela de Início isso pode acontecer), o botão some e fica a dica do microfone do teclado.
  const ehIos = typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const [micFalhou, setMicFalhou] = useState(false);
  const Rec0 = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  // iPhone com o Sallos aberto pelo ícone da Tela de Início: o reconhecimento do navegador liga o microfone mas não devolve
  // nenhuma palavra (vídeo do João, 14/12/2026). Ali o botão do microfone abre o teclado e a pessoa usa o ditado do iPhone,
  // que funciona; quando ela para de falar, o app entende sozinho.
  const iosApp = ehIos && typeof window !== "undefined" && (navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));
  const Rec = micFalhou || iosApp ? null : Rec0;
  // 19/12/2026 (pedido do João: "funcionar pelo botão do aplicativo, sem clicar em mais nada"): onde a escuta do navegador não
  // funciona (Sallos aberto pelo ícone no iPhone, ou navegador sem escuta), o botão grava o áudio, para sozinho quando a pessoa
  // termina de falar e manda para a função "voz" transformar em texto (modo "ouvir"). Precisa da conta aberta e da leitura de
  // áudio ligada no servidor; sem isso, continua o microfone do teclado.
  const podeGravar = typeof navigator !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined";
  const [gravaFora, setGravaFora] = useState(() => { try { return sessionStorage.getItem("sallos-voz-grava-fora") === "1"; } catch (e) { return false; } });
  const usaGravar = podeGravar && !gravaFora && (!!session || (typeof window !== "undefined" && !!window.__sallosVozAudio));
  const gravRef = useRef(null), ouvidoRef = useRef("");
  const [lendoAudio, setLendoAudio] = useState(false);
  useEffect(() => () => { const g = gravRef.current; if (g) g.cancelar(); }, []);
  const [ditando, setDitando] = useState(false);
  const ditou = useRef(false), ditT = useRef(null);
  useEffect(() => () => clearTimeout(ditT.current), []);
  const ditar = () => { setErro(""); setNota(""); setItens(null); ditou.current = false; setDitando(true); campo.current && campo.current.focus(); };
  const aoDigitar = (e) => {
    const v = e.target.value, tipo = (e.nativeEvent && e.nativeEvent.inputType) || "";
    if (ditando) {
      if (v.length - txt.length >= 2 || /dictation/i.test(tipo)) ditou.current = true; // o ditado entra de palavra em palavra; o dedo, letra a letra
      clearTimeout(ditT.current);
      if (ditou.current && v.trim().length >= 3) ditT.current = setTimeout(() => { setDitando(false); try { campo.current && campo.current.blur(); } catch (er) {} entender(v); }, 2500);
    }
    setTxt(v); if (itens) setItens(null); setErro(""); setNota("");
  };
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); try { recRef.current && recRef.current.abort(); } catch (e) {} }; }, []);
  useEffect(() => { registrarUso(ouvirJa ? "_voz:segurou" : "voz"); }, []);
  const r = itens && itens.length === 1 ? itens[0] : null;

  const ultimoDe = (vid) => shifts.filter((s) => s.vinculoId === vid && !s.passado).sort((a, b) => b.date.localeCompare(a.date))[0];
  const alvoDe = (x) => (x && x.alvo ? shifts.find((s) => s.id === x.alvo) : null);
  const liqDe = (x) => { const a = alvoDe(x); return a ? liquido(vMap[a.vinculoId], a.gross) : 0; };
  // completa o que a frase não disse com o último plantão do hospital
  const completar = (x) => {
    if (x.acao === "cargo") { // horas: as do dia que ia trabalhar; sem isso, as da escala do cargo
      if (x.horas || !x.cvid) return x;
      const v = vMap[x.cvid] || {}, h = (x.modo !== "horas" && x.data && horasEm(x.cvid, x.data)) || Math.max(0, ...(v.escala || []).map((s) => Number(s.horas) || 0)) || 12;
      return { ...x, horas: h };
    }
    if (x.acao === "troca") { // o plantão que a pessoa deixa; turno, horas e valor de onde ela vai
      const y = { ...x }, a = !y.deCargo && y.deVid && y.data ? shifts.filter((s) => s.vinculoId === y.deVid && s.date === y.data && !s.passado)[0] : null;
      y.alvoT = a ? a.id : null;
      if (!y.periodo && !y.horas) { if (a) { y.periodo = a.periodo || ""; y.horas = Number(a.hours) || 12; } else y.horas = (y.deCargo && y.deVid && y.data && horasEm(y.deVid, y.data)) || 12; }
      if (!y.horas) y.horas = 12;
      if (y.quem === "onde" && !y.paraCargo && y.paraVid && !y.valor) { const u = ultimoDe(y.paraVid); if (u) y.valor = Number(u.gross) || 0; }
      return y;
    }
    if (x.acao === "vista") return x.alvo && !x.valor && !x.valorPosto ? { ...x, valor: Math.round(liqDe(x) * 100) / 100, valorPosto: true } : x;
    if (x.acao !== "novo") return x;
    if (x.cada > 0 && !x.ate) x = { ...x, ate: ateSerie(x.data, hoje) };
    if (!x.vid) return x.horas ? x : { ...x, horas: 12 };
    const u = ultimoDe(x.vid), y = { ...x };
    if (u) { if (!y.valor) y.valor = Number(u.gross) || 0; if (!y.periodo && !y.horas) { y.periodo = u.periodo || ""; y.horas = Number(u.hours) || 12; } }
    if (!y.horas) y.horas = 12;
    y.dup = !!(y.data && shifts.some((s) => s.vinculoId === y.vid && s.date === y.data && (!y.periodo || !s.periodo || s.periodo === y.periodo)));
    if (y.cada > 0) y.dup = false; // na série, o que já está na agenda é pulado
    return y;
  };
  // por que a IA não ajudou (aparece embaixo do "Não entendi", para a pessoa saber o que fazer)
  const iaMotivo = useRef("");
  const MOTIVOS = { conta: "Entre na sua conta para a inteligência conferir as frases.", semnet: "Sem internet: usei só as regras simples.", login: "Sua conta não foi reconhecida. Saia e entre de novo.", uso: "A inteligência ainda não foi ligada (falta um passo no servidor).", limite: "Você chegou ao limite de frases com inteligência deste mês.", chave: "A chave da inteligência não foi aceita.", ia: "A inteligência não respondeu agora (pode ser falta de crédito).", ocupado: "A inteligência está ocupada. Tente de novo em instantes.", tempo: "A inteligência demorou demais. Tente de novo.", nada: "A inteligência também não entendeu essa frase.", fora: "Não consegui falar com a inteligência.", ouvir_fora: "A leitura de áudio ainda não foi ligada no servidor.", chave_ouvir: "A chave da leitura de áudio não foi aceita.", ouvir: "A leitura de áudio não respondeu agora.", audio: "O áudio ficou curto ou comprido demais." };
  // devolve { fichas, v } (v = versão da função; a antiga manda só uma ficha e não conhece "recebi/paguei")
  const pedirIA = async (frase, extra = null) => {
    iaMotivo.current = "";
    if (!session || !_sb) { iaMotivo.current = "conta"; return null; }
    if (typeof navigator !== "undefined" && navigator.onLine === false) { iaMotivo.current = "semnet"; return null; }
    let passou = false;
    try {
      const { data } = await _sb.auth.getSession(); const token = data && data.session && data.session.access_token; if (!token) { iaMotivo.current = "conta"; return null; }
      const corpo = { ...(extra || {}), frase: frase.slice(0, FRASE_MAX), hoje, hospitais: hospitais.slice(0, 30).map((v) => ({ nome: v.nome, apelidos: (v.apelidos || []).slice(0, 5) })),
        cargos: cargos.slice(0, 12).map((v) => ({ nome: v.nome, dias: [...new Set((v.escala || []).flatMap(diasAtivos))].sort().map((d) => DIAS_PT[d]) })),
        plantoes: shifts.filter((s) => s.date >= mais(hoje, -7) && s.date <= mais(hoje, 60)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 40).map((s) => ({ dia: s.date, hospital: (vMap[s.vinculoId] || {}).nome || "", turno: s.periodo || (Number(s.hours) === 24 ? "24h" : "") })) };
      const ctl = new AbortController(), tm = setTimeout(() => { passou = true; ctl.abort(); }, extra && extra.modo === "ouvir" ? 30000 : 20000);
      const resp = await fetch(VOZ_URL, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: ctl.signal });
      clearTimeout(tm);
      let j = null; try { j = await resp.json(); } catch (e) {}
      if (j && typeof j.texto === "string") ouvidoRef.current = j.texto.trim();
      if (!resp.ok) { let m = j && j.erro; if (extra && extra.modo === "ouvir" && m === "frase") m = "ouvir_fora"; /* função antiga, que ainda não lê áudio */ iaMotivo.current = MOTIVOS[m] ? m : "fora"; registrarUso("_voz:erro-" + iaMotivo.current); return null; }
      if (j && (j.ficha || (Array.isArray(j.fichas) && j.fichas.length))) return j;
      iaMotivo.current = "nada"; return null;
    } catch (e) { iaMotivo.current = passou ? "tempo" : "fora"; return null; }
  };
  // 14/12/2026 (pedido do João): toda frase passa pela inteligência; as regras do aparelho são a reserva (sem conta, sem internet
  // ou quando a inteligência falha). Pergunta que as regras leram com certeza é respondida na hora.
  const entender = async (frase0, pronto) => {
    const frase = String(frase0 === undefined ? txt : frase0).trim(); if (!frase || pensando) return;
    setErro(""); setNota(""); setAberto(-1);
    const regras = lerVarias(frase, ctx), r0 = regras[0];
    let lista = regras;
    if (!(regras.length === 1 && r0.acao === "pergunta" && r0.seguro)) {
      setPensando(true);
      // áudio: a função já devolveu a ficha junto com o texto (pronto); null = ela tentou e não leu nada, não chama de novo
      const j0 = pronto !== undefined ? pronto : (typeof window !== "undefined" && window.__sallosVozIA) ? await window.__sallosVozIA(frase, ctx) : await pedirIA(frase);
      setPensando(false);
      const j = !j0 ? null : Array.isArray(j0) ? { fichas: j0 } : j0.fichas || j0.ficha ? j0 : { ficha: j0 };
      if (j) {
        const nova = Number(j.v) >= 2, fichas = (Array.isArray(j.fichas) && j.fichas.length ? j.fichas : [j.ficha]).slice(0, 10);
        let ys = fichas.map((f) => deFicha(f, frase, ctx)).filter((y) => y.acao);
        if (ys.length > 1) ys = ys.filter((y) => y.acao !== "pergunta");
        // a função antiga não conhece "recebi/paguei", as perguntas novas nem várias coisas: aí fica o que as regras leram
        const soRegras = !nova && (regras.length > 1 || regras.some((x) => x.acao === "receber" || x.acao === "pagar" || (x.acao === "pergunta" && x.perg && !["proximo", "horas", "receber", "semana"].includes(x.perg)) || (x.acao === "cargo" && !ys.some((y) => y.acao === "cargo"))));
        if (ys.length && !soRegras) lista = ys; else if (!ys.length) iaMotivo.current = "nada";
      }
    }
    // 15/12/2026: se a inteligência leu a frase e não achou nada a fazer, o palpite das regras não vale (virava despesa com a frase inteira)
    if (iaMotivo.current === "nada" && lista === regras) lista = regras.filter((x) => x.acao === "pergunta" && x.seguro);
    lista = lista.filter((x) => x.acao);
    if (lista.some((x) => x.acao === "cargo") && !cargos.length) { setItens(null); setErro("Você ainda não tem cargo fixo cadastrado.\nCadastre pelo botão + › Cargo fixo."); return; }
    if (!lista.length) { setItens(null); setErro("Não entendi. Diga o que aconteceu, o hospital e o dia." + (MOTIVOS[iaMotivo.current] ? "\n" + MOTIVOS[iaMotivo.current] : "")); return; }
    if (session && iaMotivo.current && iaMotivo.current !== "conta" && lista === regras) setNota(MOTIVOS[iaMotivo.current] || "");
    // 26/12/2026: o mesmo plantão dito duas vezes na frase aparece (e entra) uma vez só
    const visto = new Set();
    setItens(lista.map(completar).filter((x) => { if (x.acao !== "novo" || x.cada > 0 || !x.data) return true; const k = [x.vid || limpar(x.nomeNovo), x.data, x.periodo || x.horas].join("|"); if (visto.has(k)) return false; visto.add(k); return true; }));
  };
  // foto do comprovante, recibo, boleto ou holerite (14/12/2026): a inteligência lê e devolve fichas para conferir
  const fotoRef = useRef(null);
  const entenderFoto = async (file) => {
    if (!file || pensando) return;
    setErro(""); setNota(""); setAberto(-1); setItens(null); setTxt("");
    if (!session && !(typeof window !== "undefined" && window.__sallosVozFoto)) { setErro("Para ler foto, entre na sua conta.\nA foto vai para a inteligência só para ler o valor e a data."); return; }
    setPensando(true);
    let j0 = null;
    try {
      const img = await fotoJpeg(file);
      j0 = typeof window !== "undefined" && window.__sallosVozFoto ? await window.__sallosVozFoto(img, ctx) : await pedirIA("(foto)", { modo: "foto", imagem: img });
    } catch (e) { j0 = null; }
    setPensando(false);
    const fichas = j0 ? (Array.isArray(j0) ? j0 : Array.isArray(j0.fichas) && j0.fichas.length ? j0.fichas : j0.ficha ? [j0.ficha] : []) : [];
    const lista = fichas.slice(0, 6).map((f) => deFicha(f, String(f.descricao || f.hospital || ""), ctx)).filter((y) => y.acao && y.acao !== "pergunta");
    registrarUso(lista.length ? "_voz:foto" : "_voz:foto-nada");
    if (!lista.length) { setErro("Não consegui ler a foto. Tente com mais luz e o valor à vista." + (MOTIVOS[iaMotivo.current] && iaMotivo.current !== "nada" ? "\n" + MOTIVOS[iaMotivo.current] : "")); return; }
    setNota("Lido da foto."); setItens(lista.map(completar));
  };
  // manda o áudio gravado: a função devolve o texto e, na mesma chamada, a ficha
  const enviarAudio = async (blob) => {
    setLendoAudio(true); ouvidoRef.current = ""; let j = null;
    try {
      if (typeof window !== "undefined" && window.__sallosVozAudio) { j = await window.__sallosVozAudio(blob); if (j && j.texto) ouvidoRef.current = String(j.texto); }
      else { const b64 = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1] || ""); fr.onerror = no; fr.readAsDataURL(blob); });
        j = await pedirIA("", { modo: "ouvir", audio: b64, tipo: (blob.type || "audio/mp4").split(";")[0] }); }
    } catch (e) { j = null; }
    setLendoAudio(false);
    const texto = ouvidoRef.current;
    if (!texto) {
      const m = iaMotivo.current;
      // servidor ainda sem a leitura de áudio: volta para o microfone do teclado (e não tenta gravar de novo nesta visita)
      if (m === "ouvir_fora" || m === "chave_ouvir") { setGravaFora(true); try { sessionStorage.setItem("sallos-voz-grava-fora", "1"); } catch (e) {} registrarUso("_voz:audio-fora"); ditar(); return; }
      setErro((m === "nada" || !m ? "Não entendi o áudio. Fale de novo, mais perto do celular, ou escreva." : "Não consegui ler o áudio agora. Escreva a frase ou use o microfone do teclado.") + (MOTIVOS[m] && m !== "nada" ? "\n" + MOTIVOS[m] : ""));
      registrarUso("_voz:audio-falhou"); return;
    }
    registrarUso("_voz:audio"); setTxt(texto);
    entender(texto, j && (j.ficha || (Array.isArray(j.fichas) && j.fichas.length)) ? j : null);
  };
  // grava pelo botão do app. Para sozinho 2 s depois que a pessoa para de falar; sem nenhuma fala em 7 s, desiste; tocar de novo para na hora.
  const gravar = async () => {
    if (gravRef.current) { gravRef.current.parar(); return; }
    if (lendoAudio || pensando) return;
    setErro(""); setNota(""); setItens(null); setDitando(false);
    const AC = window.AudioContext || window.webkitAudioContext; let ac = null; try { ac = AC ? new AC() : null; } catch (e) { ac = null; } // criado no toque (o iPhone exige)
    const ctl = { fim: false, cancelado: false, parar: () => { ctl.cancelado = true; }, cancelar: () => { ctl.cancelado = true; } }; gravRef.current = ctl; setOuvindo(true);
    let stream = null;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { gravRef.current = null; setOuvindo(false); try { ac && ac.close(); } catch (er) {} if (ctl.cancelado) return; setErro("O microfone não foi liberado.\nLibere o microfone para o Sallos nos ajustes do celular, ou escreva a frase."); return; }
    const solta = () => { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {} try { ac && ac.close(); } catch (e) {} };
    if (ctl.cancelado) { solta(); gravRef.current = null; setOuvindo(false); return; } // fechou a janela (ou tocou de novo) enquanto o celular pedia a permissão
    const tipo = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => { try { return window.MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || "";
    let rec = null; try { rec = new window.MediaRecorder(stream, tipo ? { mimeType: tipo, audioBitsPerSecond: 32000 } : undefined); } catch (e) { try { rec = new window.MediaRecorder(stream); } catch (er) { rec = null; } }
    if (!rec) { solta(); gravRef.current = null; setOuvindo(false); setGravaFora(true); ditar(); return; }
    const partes = []; let falou = false, mediu = false, relogio = null; const t0 = Date.now(); let ultimoSom = 0;
    rec.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
    ctl.parar = () => { if (ctl.fim) return; ctl.fim = true; clearInterval(relogio); try { rec.stop(); } catch (e) { solta(); gravRef.current = null; setOuvindo(false); } };
    ctl.cancelar = () => { ctl.cancelado = true; ctl.parar(); };
    rec.onstop = () => {
      solta(); gravRef.current = null; setOuvindo(false);
      if (ctl.cancelado) return;
      const blob = new Blob(partes, { type: rec.mimeType || tipo || "audio/mp4" });
      if ((mediu && !falou) || blob.size < 600) { setErro("Não ouvi. Toque no microfone e fale de novo, ou escreva."); return; }
      enviarAudio(blob);
    };
    // mede o volume para saber quando a pessoa começou e quando parou de falar
    let an = null, buf = null;
    try { if (ac) { if (ac.state === "suspended") await ac.resume(); if (ac.state === "running") { an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); buf = new Uint8Array(an.fftSize); } } } catch (e) { an = null; }
    if (ctl.fim || ctl.cancelado) { solta(); gravRef.current = null; setOuvindo(false); return; }
    let piso = 0, nPiso = 0, seguidos = 0;
    relogio = setInterval(() => {
      const agora = Date.now(), dt = agora - t0;
      if (an) {
        an.getByteTimeDomainData(buf); let q = 0; for (let i = 0; i < buf.length; i++) { const x = (buf[i] - 128) / 128; q += x * x; } const rms = Math.sqrt(q / buf.length);
        mediu = true;
        if (dt < 300) { piso += rms; nPiso++; }
        const limiar = Math.max(0.02, Math.min(0.06, (nPiso ? piso / nPiso : 0) * 3));
        if (rms > limiar) { seguidos++; if (seguidos >= 2) { falou = true; ultimoSom = agora; } } else seguidos = 0;
        if (falou && agora - ultimoSom > 2000) return ctl.parar();
        if (!falou && dt > 7000) return ctl.parar();
      } else if (dt > 15000) return ctl.parar(); // sem medir o volume: para em 15 s ou no toque
      if (dt > 45000) ctl.parar();
    }, 100);
    try { rec.start(); } catch (e) { clearInterval(relogio); solta(); gravRef.current = null; setOuvindo(false); setGravaFora(true); ditar(); }
  };
  const falar = (auto) => {
    if (!Rec) { if (usaGravar) gravar(); else ditar(); return; }
    if (ouvindo) { try { recRef.current.stop(); } catch (e) {} return; }
    try {
      // O navegador encerra sozinho depois de uma pausa curta. Para a pessoa poder falar devagar e pensando,
      // o app volta a ouvir e só conclui depois de PAUSA_MS sem nenhuma palavra nova (ou ao tocar no microfone de novo).
      const PAUSA_MS = 2500, ESPERA_MS = 7000;
      let base = "", atual = "", parar = false, relogio = null, acabou = false, negado = false;
      const tudo = () => (base + " " + atual).replace(/\s+/g, " ").trim();
      const concluir = () => { if (acabou) return; acabou = true; clearTimeout(relogio); setOuvindo(false); const t = tudo(); if (t) entender(t); else if (negado && auto === true) { /* abriu ouvindo e o aparelho não deixou: fica o botão do microfone para a pessoa tocar */ } else if (negado) { setMicFalhou(true); setErro(usaGravar ? "Não consegui ouvir. Toque no microfone e fale de novo." : "Não consegui ouvir por aqui. Toque no campo e use o microfone do teclado."); } else if (ehIos) { setMicFalhou(true); setErro(usaGravar ? "Não consegui ouvir. Toque no microfone e fale de novo." : "Não consegui ouvir por aqui. Toque no microfone de novo e fale pelo microfone do teclado."); } else setErro("Não ouvi. Fale de novo ou escreva."); };
      const armar = (ms) => { clearTimeout(relogio); relogio = setTimeout(() => { parar = true; try { recRef.current.stop(); } catch (e) { concluir(); } }, ms); };
      const ouvir = () => {
        const rec = new Rec(); recRef.current = rec; rec.lang = "pt-BR"; rec.interimResults = true; rec.continuous = ehIos; // iPhone: uma escuta só, começada no toque (voltar a ouvir sem toque o iPhone recusa)
        rec.maxAlternatives = 1;
        rec.onresult = (e) => { let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; atual = s; setTxt(tudo()); armar(PAUSA_MS); };
        rec.onerror = (e) => { if (e && (e.error === "no-speech" || e.error === "aborted")) return; if (e && /not-allowed|service-not-allowed|audio-capture|language/.test(e.error || "")) negado = true; parar = true; if (ehIos) setTimeout(concluir, 400); };
        rec.onend = () => { base = tudo(); atual = ""; if (parar || acabou || ehIos) { concluir(); return; } try { ouvir(); } catch (e) { concluir(); } };
        rec.stop0 = rec.stop; rec.stop = () => { parar = true; rec.stop0(); };
        rec.abort0 = rec.abort; rec.abort = () => { acabou = true; clearTimeout(relogio); rec.abort0(); };
        rec.start();
      };
      setErro(""); setItens(null); setOuvindo(true); ouvir(); armar(ESPERA_MS);
    } catch (e) { setOuvindo(false); if (auto !== true) setMicFalhou(true); campo.current && campo.current.focus(); }
  };
  // aberto segurando o +: começa a ouvir quando o dedo solta (o microfone só pode começar num toque); se já soltou, tenta na hora
  useEffect(() => {
    if (!ouvirJa) return;
    let feito = false; const ir = (auto) => { if (feito) return; feito = true; falar(auto); };
    const h = () => ir(false); window.addEventListener("sallos-voz-ouvir", h);
    const t = setTimeout(() => ir(true), typeof window !== "undefined" && window.__vozSoltou ? 60 : 1500);
    return () => { window.removeEventListener("sallos-voz-ouvir", h); clearTimeout(t); };
  }, []);

  const upd = (k, fn) => setItens((l) => (l ? l.map((x, i) => (i === k ? fn(x) : x)) : l));
  const tirar = (k) => { setItens((l) => { const n = l.filter((x, i) => i !== k); return n.length ? n : null; }); setAberto(-1); };
  const nomeDe = (s) => (vMap[s.vinculoId] || {}).nome || "Plantão";
  const linhaPl = (s) => `${nomeDe(s)} · ${diaRot(s.date)}${s.periodo ? " · " + s.periodo : s.hours ? " · " + fmtHoras(s.hours) : ""}`;
  const dm = (d) => fmtDatePt(d).slice(0, 5);
  const catDe = (x) => x.cat || catVoz(x.desc, catAprendida);
  // hospital novo dito em dois plantões da mesma frase: a resposta de "quando paga" vale para os dois
  const prazoDe = (x) => { if (x.prazo !== undefined && x.prazo !== null) return x.prazo; const o = (itens || []).find((y) => y !== x && y.acao === "novo" && !y.vid && y.prazo !== undefined && y.prazo !== null && limpar(y.nomeNovo) === limpar(x.nomeNovo)); return o ? o.prazo : null; };
  const somaRec = (x) => x.marc.reduce((a, k) => a + ((recMap[k] || {}).net || 0), 0);

  const jaTem = (x, d) => !!(x.vid && shifts.some((s) => s.vinculoId === x.vid && s.date === d && (!x.periodo || !s.periodo || s.periodo === x.periodo)));
  const serieNovas = (x) => datasSerie(x).filter((d) => !jaTem(x, d));
  // 25/12/2026: plantão novo no mesmo horário de outro trabalho: a confirmação avisa, sem travar
  const bateDe = (x) => (x && x.acao === "novo" && x.data && !x.dup ? mesmoHorarioTxt(mesmoHorario({ datas: x.cada > 0 ? serieNovas(x) : [x.data], faixa: faixaTurno({ periodo: x.periodo, hours: x.horas }), shifts, presencas, vinculos })) : "");
  // o que falta para poder confirmar
  const faltaDe = (x) => {
    if (!x || x.acao === "pergunta") return "";
    const alvo = alvoDe(x);
    if (x.acao === "novo") {
      if (!x.vid && !x.nomeNovo.trim()) return "Escolha o hospital.";
      if (!x.data) return x.cada > 0 ? "Diga o dia do primeiro plantão." : "Diga o dia do plantão.";
      if (x.dup) return "Esse plantão já está na agenda.";
      if (x.cada > 0 && !serieNovas(x).length) return "Esses plantões já estão na agenda.";
      if (!x.vid && prazoDe(x) === null) return "Diga quando esse hospital costuma pagar.";
      return "";
    }
    if (x.acao === "cargo") {
      if (!x.cvid) return "Escolha o cargo.";
      if (!x.modo) return "Escolha o que aconteceu.";
      if (!x.data) return x.modo === "troca" ? "Diga o dia que você ia trabalhar." : "Diga o dia.";
      if (x.modo !== "horas" && !horasEm(x.cvid, x.data)) return "Esse cargo não tem trabalho marcado nesse dia.";
      if (x.modo === "troca" && !x.para) return "Diga o novo dia.";
      if (x.modo === "troca" && x.para === x.data) return "O novo dia é o mesmo.";
      if (x.modo !== "falta" && !(Number(x.horas) > 0)) return "Diga as horas.";
      return "";
    }
    if (x.acao === "troca") {
      const deN = (vMap[x.deVid] || {}).nome || "";
      if (!x.deVid) return "Escolha onde você deixa de ir.";
      if (!x.data) return "Diga o dia que você deixa de ir.";
      if (x.deCargo && !horasEm(x.deVid, x.data)) return `${deN} não tem trabalho marcado nesse dia.`;
      if (!x.deCargo && !x.alvoT) return `Não achei plantão de ${deN} nesse dia.`;
      if (!x.paraVid && !String(x.paraNome || "").trim()) return "Diga onde você vai trabalhar.";
      if (x.paraVid === x.deVid) return "Os dois lugares são o mesmo.";
      if (!x.para) return "Diga o dia que você vai.";
      if (!x.quem) return "Diga quem paga você.";
      if (x.quem === "onde" && !x.paraCargo && !(Number(x.valor) > 0)) return "Diga quanto você recebe por esse dia.";
      if (x.quem === "onde" && !x.paraVid && (x.prazo === undefined || x.prazo === null)) return "Diga quando esse hospital costuma pagar.";
      return "";
    }
    if (x.acao === "despesa") return !(Number(x.valor) > 0) ? "Diga o valor." : !x.desc.trim() ? "Diga com o que foi o gasto." : "";
    if (x.acao === "receber") return x.marc.length ? "" : x.cands.length ? "Marque o que caiu." : "Não achei nada em aberto para receber.";
    if (x.acao === "pagar") return x.marc.length ? "" : x.ja ? `${x.ja} já está paga neste mês.` : x.cands.length ? "Marque a conta que você pagou." : "Não achei essa conta em aberto.";
    if (!alvo) return x.cands.length ? "Escolha o plantão." : "Não achei esse plantão na agenda.";
    if (alvo.passado && x.acao !== "mudar") return "Esse plantão já foi passado à vista.";
    if (x.acao === "mudar" && !Object.keys(x.muda).length) return "Diga o que muda: dia, turno ou valor.";
    return "";
  };
  const opDe = (x) => {
    const alvo = alvoDe(x);
    if (x.acao === "troca") {
      const deN = (vMap[x.deVid] || {}).nome || "", paN = x.paraVid ? (vMap[x.paraVid] || {}).nome || "" : String(x.paraNome || "").trim(), com = x.colega ? " com " + x.colega : "";
      if (x.quem === "meu") return [{ op: "evento", arg: { data: x.para, titulo: `Troca${com} · ${paN}`, nota: `No lugar de ${deN} (${dm(x.data)}). Cada um recebe do seu hospital.` } }];
      const sai = x.deCargo ? { op: "cargo", arg: { vid: x.deVid, modo: "falta", de: x.data } } : { op: "passar", arg: x.alvoT };
      const vai = x.paraCargo ? { op: "cargo", arg: { vid: x.paraVid, modo: "horas", de: x.para, horas: Number(x.horas) || 12 } }
        : { op: "novo", arg: { vid: x.paraVid, nome: paN, data: x.para, periodo: x.periodo, horas: x.horas, valor: Number(x.valor) || 0, prazo: x.paraVid ? undefined : x.prazo, apelido: "" } };
      return [sai, vai];
    }
    if (x.acao === "novo" && x.cada > 0) { const base = opDe({ ...x, cada: 0 }); return serieNovas(x).map((d) => ({ op: "novo", arg: { ...base.arg, data: d } })); }
    if (x.acao === "novo") return { op: "novo", arg: { vid: x.vid, nome: x.vid ? vMap[x.vid].nome : x.nomeNovo.trim(), data: x.data, periodo: x.periodo, horas: x.horas, valor: x.valor, prazo: x.vid ? undefined : prazoDe(x), apelido: x.vid && x.dito && x.ensinar ? x.dito : "" } };
    if (x.acao === "passar") return { op: "passar", arg: alvo.id };
    if (x.acao === "vista") return { op: "vista", arg: { id: alvo.id, valor: Number(x.valor) || 0 } };
    if (x.acao === "mudar") return { op: "mudar", arg: { id: alvo.id, muda: x.muda } };
    if (x.acao === "cargo") return { op: "cargo", arg: { vid: x.cvid, modo: x.modo, de: x.data, para: x.para, horas: Number(x.horas) || 0 } };
    if (x.acao === "despesa") return { op: "despesa", arg: { desc: x.desc.trim(), valor: Number(x.valor) || 0, data: x.data || hoje, pago: x.pago, cat: catDe(x) } };
    if (x.acao === "receber") return { op: "receber", arg: { marcas: x.marc.map((k) => (recMap[k] || {}).marca), nomes: x.marc.map((k) => (recMap[k] || {}).nome) } };
    if (x.acao === "pagar") return { op: "pagar", arg: { data: x.data || hoje, contas: x.marc.map((k) => { const c = contaMap[k] || {}; return { ref: c.ref, nome: c.nome, valor: x.marc.length === 1 && Number(x.valor) > 0 ? Number(x.valor) : 0 }; }) } };
    return null;
  };
  const faltas = (itens || []).map(faltaDe), travado = !itens || faltas.some(Boolean);
  const confirmar = () => {
    if (travado) return;
    const lista = itens.filter((x) => x.acao !== "pergunta");
    const feitos = ops.fazer(lista.flatMap((x) => { const o = opDe(x); return Array.isArray(o) ? o : [o]; }).filter(Boolean));
    lista.forEach((x) => { if (x.acao === "despesa" && x.catMudou && x.cat) ops.aprenderCat(x.desc.trim(), x.cat); });
    if (feitos.length) ops.anotar(lista[0].frase, feitos.join(" + "));
    onClose();
  };
  // uma linha para cada coisa, quando a frase trouxe várias
  const resumoDe = (x) => {
    const alvo = alvoDe(x);
    if (x.acao === "troca") return [`Troca${x.colega ? " com " + x.colega : ""}`, `${(vMap[x.deVid] || {}).nome || "?"} ${x.data ? dm(x.data) : ""} → ${x.paraVid ? (vMap[x.paraVid] || {}).nome : x.paraNome || "?"} ${x.para ? dm(x.para) : ""}`];
    if (x.acao === "novo" && x.cada > 0) { const n = serieNovas(x).length; return [x.vid ? (vMap[x.vid] || {}).nome : x.nomeNovo || "Hospital?", [x.data && x.cada % 7 === 0 ? `${new Date(x.data + "T12:00:00").getDay() % 6 ? "Toda" : "Todo"} ${DIAS_ROT[new Date(x.data + "T12:00:00").getDay()]}${x.cada === 14 ? ", quinzenal" : x.cada > 14 ? `, a cada ${x.cada / 7} semanas` : ""}` : `A cada ${x.cada} dias`, x.periodo || "", `${n} ${n === 1 ? "plantão" : "plantões"}${x.data ? " desde " + dm(x.data) : ""}`, x.valor ? fmtBRL(x.valor) + " cada" : ""].filter(Boolean).join(" · ")]; }
    if (x.acao === "novo") return [x.vid ? (vMap[x.vid] || {}).nome : x.nomeNovo || "Hospital?", [x.data ? diaRot(x.data) : "sem dia", x.periodo || fmtHoras(x.horas || 12), x.valor ? fmtBRL(x.valor) : ""].filter(Boolean).join(" · ")];
    if (x.acao === "despesa") return [x.desc || "Gasto", [fmtBRL(x.valor), x.data === hoje ? "hoje" : dm(x.data), (EXP_CAT_MAP[catDe(x)] || {}).label, x.pago ? "" : "a pagar"].filter(Boolean).join(" · ")];
    if (x.acao === "receber") { const n = x.marc.length, p = recMap[x.marc[0]] || recMap[x.cands[0]] || {}; return [n > 1 ? `${n} recebimentos` : p.nome || "Recebimento", n ? fmtBRL(somaRec(x)) : ""]; }
    if (x.acao === "pagar") { const c = contaMap[x.marc[0]] || contaMap[x.cands[0]] || {}; return [x.marc.length > 1 ? `${x.marc.length} contas` : c.nome || x.desc || "Conta", x.marc.length ? fmtBRL(x.marc.length === 1 && x.valor ? x.valor : x.marc.reduce((a, k) => a + ((contaMap[k] || {}).valor || 0), 0)) : ""]; }
    if (x.acao === "cargo") return [(vMap[x.cvid] || {}).nome || "Cargo", [(MODOS_C.find((m) => m[0] === x.modo) || [])[1], x.data ? dm(x.data) : "", x.modo === "troca" && x.para ? "→ " + dm(x.para) : ""].filter(Boolean).join(" · ")];
    return [alvo ? nomeDe(alvo) : "Plantão", alvo ? [diaRot(alvo.date), x.acao === "vista" ? "saída de " + fmtBRL(x.valor) : ""].filter(Boolean).join(" · ") : ""];
  };

  const C = consulta ? consulta() : null;
  const resposta = (() => {
    if (!r || r.acao !== "pergunta") return null;
    const fut = shifts.filter((s) => s.date >= hoje && !s.passado).sort((a, b) => a.date.localeCompare(b.date));
    const quando = PER_ROT[r.per] || PER_ROT.mes, per = typeof r.mesD === "number" && r.mesD ? r.mesD : r.per === "passado" ? -1 : 0, de = r.vid && vMap[r.vid] ? vMap[r.vid].nome : "";
    const noMes = per === 0 ? PER_ROT.mes : per === -1 ? PER_ROT.passado : "em " + MONTHS_PT[(((Number(hoje.slice(5, 7)) - 1 + per) % 12) + 12) % 12].toLowerCase();
    if (r.perg === "proximo") return fut.length ? { t: "Seu próximo plantão", l: fut.slice(0, 1).map(linhaPl) } : { t: "Nenhum plantão na agenda daqui para frente", l: [] };
    if (r.perg === "semana") { const l = fut.filter((s) => s.date <= mais(hoje, 6)); return { t: l.length ? `${l.length} ${l.length === 1 ? "plantão" : "plantões"} nos próximos 7 dias` : "Nenhum plantão nos próximos 7 dias", l: l.map(linhaPl) }; }
    if (!C) return { t: "Não consegui consultar agora.", l: [] };
    if (r.perg === "horas") { const w = C.trabalho ? C.trabalho(per) : { horas: C.horas(per), turnos: 0, dias: 0 };
      return { t: w.horas > 0 || w.turnos > 0 ? `${fmtHoras(w.horas)} ${per < 0 ? "trabalhadas " : per > 0 ? "marcadas " : ""}${noMes}` : `Nada marcado ${noMes}`, l: w.turnos > 0 ? [`${w.turnos} ${w.turnos === 1 ? "plantão" : "plantões"} em ${w.dias} ${w.dias === 1 ? "dia" : "dias"}`] : [] }; }
    if (r.perg === "receber") return { t: `${fmtBRL(C.receber(r.vid, per))} ${per === 0 ? "ainda para receber neste mês" : per < 0 ? "ainda sem cair, " + noMes.replace(/^no /, "do ").replace(/^em /, "de ") : "para receber " + noMes}`, l: de ? [de] : [] };
    if (r.perg === "recebido") { const x = C.recebido(per, r.vid); return { t: `${fmtBRL(x.caiu)} já caíram ${noMes}`, l: [de, x.falta > 0.004 ? `Ainda falta cair ${fmtBRL(x.falta)}` : ""].filter(Boolean) }; }
    if (r.perg === "folga") {
      const f = C.folga && C.folga(); if (!f) return { t: "Não consegui consultar agora.", l: [] };
      const ap = f.aperto, l = [f.prox ? `Próxima entrada: ${f.prox.nome} · ${dm(f.prox.iso)}` : "Nenhuma entrada marcada nos próximos 30 dias", `Dia mais apertado: ${ap.iso === hoje ? "hoje" : dm(ap.iso)} · ${fmtBRL(ap.saldo)}`];
      if (f.naoCaiu > 0.004) l.push(`Fora da conta: ${fmtBRL(f.naoCaiu)} que ainda não caiu`);
      return { t: f.folga < 0 ? `Faltam ${fmtBRL(-f.folga)} até ${dm(f.ate)}` : `Folga de ${fmtBRL(f.folga)} até ${dm(f.ate)}`, l };
    }
    if (r.perg === "caixa") return { t: `${fmtBRL(C.caixa())} em caixa hoje`, l: [] };
    if (r.perg === "hora" && C.hora) { const x = C.hora(per); if (!(x.hora > 0)) return { t: `Sem horas de plantão ${noMes}`, l: [] }; return { t: `${fmtBRL(x.hora)} por hora ${noMes}`, l: x.hosp.length > 1 ? x.hosp.slice(0, 4).map((h, i) => `${i === 0 ? "Melhor: " : ""}${h.nome} · ${fmtBRL(h.hora)}/h`) : [`${fmtHoras(x.horas)} trabalhadas`] }; }
    if (["investido", "imposto", "sobra"].includes(r.perg) && C.mes) { const x = C.mes(per), q = noMes;
      if (r.perg === "investido") return { t: `${fmtBRL(x.investido)} investidos ${q}`, l: [] };
      if (r.perg === "imposto") return { t: `${fmtBRL(x.imposto)} de imposto ${q}`, l: [] };
      return { t: `${x.sobra >= 0 ? "Sobram" : "Faltam"} ${fmtBRL(Math.abs(x.sobra))} ${q}`, l: [`Entra ${fmtBRL(x.entrou)} · contas ${fmtBRL(x.saiu)}`] }; }
    if (r.perg === "comparar" && C.mes) { const a = C.mes(0), b = C.mes(-1), dg = a.saiu - b.saiu; return { t: Math.abs(dg) < 1 ? "Contas iguais às do mês passado" : `${fmtBRL(Math.abs(dg))} ${dg > 0 ? "a mais" : "a menos"} em contas que no mês passado`, l: [`Este mês: ${fmtBRL(a.saiu)}`, `Mês passado: ${fmtBRL(b.saiu)}`] }; }
    if (r.perg === "gasto") { const outroMes = (r.per || "mes") === "mes" && per !== 0; const x = C.gasto(outroMes ? per : r.per || "mes", r.cat), rot = r.cat ? " com " + ((EXP_CAT_MAP[r.cat] || {}).label || "") : ""; return { t: `${fmtBRL(x.pago)} pagos${rot} ${outroMes ? noMes : quando}`, l: x.aberto > 0.004 ? [`Ainda falta pagar ${fmtBRL(x.aberto)}`] : [] }; }
    if (r.perg === "contas") { const l = C.contas(), tot = l.reduce((a, c) => a + c.valor, 0); return l.length ? { t: `${fmtBRL(tot)} em contas para pagar`, l: l.slice(0, 5).map((c) => `${c.nome} · ${c.dateIso < hoje ? "venceu " : "vence "}${c.dateIso === hoje ? "hoje" : dm(c.dateIso)} · ${fmtBRL(c.valor)}`).concat(l.length > 5 ? [`e mais ${l.length - 5}`] : []) } : { t: "Nenhuma conta em aberto", l: [] }; }
    if (r.perg === "deve") {
      const l = C.deve(r.vid), tot = l.reduce((a, i) => a + i.net, 0), atr = l.filter((i) => i.dateIso < hoje).reduce((a, i) => a + i.net, 0);
      if (!l.length) return { t: de ? `${de} não deve nada a você agora` : "Ninguém deve nada a você agora", l: [] };
      const por = {}; l.forEach((i) => { const n = (vMap[i.vinculoId] || {}).nome || i.nome; por[n] = (por[n] || 0) + i.net; });
      const linhas = de ? l.slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso))).slice(0, 5).map((i) => `${i.dateIso < hoje ? "Devia ter caído " : i.dateIso === hoje ? "Cai hoje, " : "Cai "}${i.dateIso === hoje ? "" : dm(i.dateIso)} · ${fmtBRL(i.net)}`.replace("hoje,  ·", "hoje ·")) : Object.entries(por).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `${n} · ${fmtBRL(v)}`);
      return { t: de ? `${de} deve ${fmtBRL(tot)} a você` : `${fmtBRL(tot)} para receber de trabalho já feito`, l: (atr > 0.004 ? [`Em atraso: ${fmtBRL(atr)}`] : []).concat(linhas) };
    }
    return { t: "Posso responder: próximo plantão, horas do mês, quanto falta receber, quanto um hospital deve, saldo em caixa, quanto gastou e contas para pagar.", l: [] };
  })();
  const TURNOS = [["SD", "SD · dia", 12], ["SN", "SN · noite", 12], ["", "24h", 24]];
  const limparTudo = () => { setItens(null); setTxt(""); setErro(""); setNota(""); setAberto(-1); campo.current && campo.current.focus(); };
  const quandoCai = (i) => (i.dateIso < hoje ? "devia cair " + dm(i.dateIso) : i.dateIso === hoje ? "cai hoje" : "cai " + dm(i.dateIso));
  const marcar = (k, key) => upd(k, (x) => ({ ...x, marc: x.marc.includes(key) ? x.marc.filter((y) => y !== key) : [...x.marc, key], valor: x.acao === "pagar" ? 0 : x.valor }));
  // "paguei X" que na verdade é um gasto novo: lê de novo sem olhar as contas que existem
  const viraGasto = (k) => upd(k, (x) => { const y = interpretarFala(/\b(gast|pagu|compr)/i.test(x.frase) && (itens || []).length === 1 ? x.frase : "paguei " + (x.valor || "") + " " + x.desc, { ...ctx, abertos: null }); return y.acao === "despesa" ? { ...y, frase: x.frase } : { ...x, acao: "despesa", pago: true, desc: x.desc || "", valor: x.valor || 0, data: x.data || hoje, cands: [], marc: [] }; });

  // os campos de uma coisa entendida. k = posição na lista
  const campos = (x, k) => {
    const set = (p) => upd(k, (y) => completar({ ...y, ...p })), setR = (fn) => upd(k, fn);
    const alvo = alvoDe(x), liqAlvo = liqDe(x), falta = faltas[k];
    const mudaTxt = x.acao === "mudar" ? [x.muda.date && `Dia: ${alvo ? dm(alvo.date) + " → " : ""}${diaRot(x.muda.date)}`, (x.muda.periodo !== undefined || x.muda.hours) && `Turno: ${x.muda.periodo || fmtHoras(x.muda.hours || 0)}`, x.muda.gross && `Valor: ${fmtBRL(x.muda.gross)}`].filter(Boolean) : [];
    const umaConta = x.acao === "pagar" && x.marc.length === 1 ? contaMap[x.marc[0]] : null;
    return (
      <>
        {x.acao === "novo" && (
          <>
            <div className="fala-l"><span>Hospital</span>
              <div className="fala-chips">{hospitais.slice(0, 6).map((v) => <button key={v.id} type="button" className={`preset-btn ${x.vid === v.id ? "on" : ""}`} aria-pressed={x.vid === v.id} onClick={() => set({ vid: v.id, valor: 0, ensinar: x.ensinar || (!x.vid && !!x.dito) })}>{v.nome}</button>)}</div>
              {!x.vid && <input type="text" id="voz-hosp" value={x.nomeNovo} maxLength={60} placeholder="Nome do hospital novo" aria-label="Nome do hospital" onChange={(e) => set({ nomeNovo: e.target.value })} />}
            </div>
            <label className="fala-l"><span>{x.cada > 0 ? "Primeiro plantão" : "Dia"}</span><input type="date" id="voz-dia" value={x.data} onChange={(e) => set({ data: e.target.value })} />{x.data && <small>{diaRot(x.data)}</small>}</label>
            <div className="fala-l" id="voz-repete"><span>Repete</span><div className="fala-chips">{[[0, "Não"], [7, "Semanal"], [14, "Quinzenal"]].concat(x.cada > 0 && ![7, 14].includes(x.cada) ? [[x.cada, `A cada ${x.cada} dias`]] : []).map(([c, rot]) => <button key={c} type="button" data-cada={c} className={`preset-btn ${(x.cada || 0) === c ? "on" : ""}`} aria-pressed={(x.cada || 0) === c} onClick={() => set({ cada: c, ate: c ? x.ate || ateSerie(x.data, hoje) : "" })}>{rot}</button>)}</div></div>
            {x.cada > 0 && (() => { const ds = datasSerie(x), novas = serieNovas(x), ja = ds.length - novas.length; return (
              <>
                <label className="fala-l"><span>Até</span><input type="date" id="voz-ate" value={x.ate || ""} min={x.data || undefined} onChange={(e) => set({ ate: e.target.value })} /></label>
                <div className="fala-serie" id="voz-serie"><b>{novas.length} {novas.length === 1 ? "plantão" : "plantões"}{ja > 0 ? ` · ${ja} já ${ja === 1 ? "estava" : "estavam"} na agenda` : ""}</b><span>{ds.slice(0, 10).map((d) => <i key={d} className={jaTem(x, d) ? "ja" : ""}>{dm(d)}</i>)}{ds.length > 10 && <i>+{ds.length - 10}</i>}</span>{ds.length >= SERIE_MAX && <small>No máximo {SERIE_MAX} de uma vez.</small>}</div>
              </>); })()}
            <div className="fala-l"><span>Turno</span><div className="fala-chips">{TURNOS.map(([p, rot, h]) => { const on = p ? x.periodo === p : !x.periodo && x.horas === h; return <button key={rot} type="button" className={`preset-btn ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set({ periodo: p, horas: h })}>{rot}</button>; })}{!x.periodo && x.horas !== 24 && <b className="fala-h">{fmtHoras(x.horas)}</b>}</div></div>
            {bateDe(x) && <div className="fala-bate" id="voz-bate" role="status"><IconClock size={16} /><span>{bateDe(x)}</span></div>}
            <label className="fala-l"><span>Valor do plantão (R$)</span><MoneyInput id="voz-valor" value={x.valor || ""} onChange={(v) => setR((y) => ({ ...y, valor: Number(v) || 0 }))} /></label>
            {!x.vid && x.nomeNovo.trim() && <div className="fala-l" id="voz-prazo"><PrazoPicker unit="dias" refIso={x.data || undefined} value={prazoDe(x)} onChange={(v) => setR((y) => ({ ...y, prazo: v }))} /></div>}
          </>
        )}
        {x.acao === "troca" && (() => {
          const lug = [...hospitais, ...cargos.filter((c) => !hospitais.some((h) => h.id === c.id))].slice(0, 8), ehC = (v) => cargos.some((c) => c.id === v.id);
          const deN = (vMap[x.deVid] || {}).nome || "", paN = x.paraVid ? (vMap[x.paraVid] || {}).nome || "" : String(x.paraNome || "").trim();
          return (
            <>
              <div className="fala-l"><span>Você deixa de ir</span><div className="fala-chips" id="voz-troca-de">{lug.map((v) => <button key={v.id} type="button" className={`preset-btn ${x.deVid === v.id ? "on" : ""}`} aria-pressed={x.deVid === v.id} onClick={() => set({ deVid: v.id, deCargo: ehC(v), periodo: "", horas: 0 })}>{v.nome}</button>)}</div></div>
              <div className="fala-l"><span>Você vai no lugar do colega</span><div className="fala-chips" id="voz-troca-para">{lug.filter((v) => v.id !== x.deVid).map((v) => <button key={v.id} type="button" className={`preset-btn ${x.paraVid === v.id ? "on" : ""}`} aria-pressed={x.paraVid === v.id} onClick={() => set({ paraVid: v.id, paraCargo: ehC(v), paraNome: "", valor: 0 })}>{v.nome}</button>)}<button type="button" className={`preset-btn ${!x.paraVid ? "on" : ""}`} aria-pressed={!x.paraVid} onClick={() => set({ paraVid: null, paraCargo: false, valor: 0 })}>Outro</button></div>
                {!x.paraVid && <input type="text" id="voz-troca-nome" value={x.paraNome || ""} maxLength={60} placeholder="Nome do hospital" aria-label="Nome do hospital onde você vai" onChange={(e) => set({ paraNome: e.target.value })} />}
              </div>
              <div className="fala-2">
                <label className="fala-l"><span>Dia que deixa</span><input type="date" id="voz-dia" value={x.data || ""} onChange={(e) => set({ data: e.target.value, para: !x.para || x.para === x.data ? e.target.value : x.para, periodo: "", horas: 0 })} />{x.data && <small>{diaRot(x.data)}</small>}</label>
                <label className="fala-l"><span>Dia que você vai</span><input type="date" id="voz-para" value={x.para || ""} onChange={(e) => set({ para: e.target.value })} />{x.para && <small>{diaRot(x.para)}</small>}</label>
              </div>
              {!x.paraCargo && <div className="fala-l"><span>Turno</span><div className="fala-chips">{TURNOS.map(([p, rot, h]) => { const on = p ? x.periodo === p : !x.periodo && x.horas === h; return <button key={rot} type="button" className={`preset-btn ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set({ periodo: p, horas: h })}>{rot}</button>; })}{!x.periodo && x.horas !== 24 && <b className="fala-h">{fmtHoras(x.horas)}</b>}</div></div>}
              <label className="fala-l"><span>Com quem (se quiser)</span><input type="text" id="voz-colega" value={x.colega || ""} maxLength={40} onChange={(e) => setR((y) => ({ ...y, colega: e.target.value }))} /></label>
              <div className="fala-l"><span>Quem paga você?</span><div className="fala-chips" id="voz-quem">{QUEM_T.map(([q, rot]) => <button key={q} type="button" data-quem={q} className={`preset-btn ${x.quem === q ? "on" : ""}`} aria-pressed={x.quem === q} onClick={() => set({ quem: q })}>{rot}</button>)}</div></div>
              {x.quem === "onde" && !x.paraCargo && <label className="fala-l"><span>Quanto recebe por esse dia (R$)</span><MoneyInput id="voz-valor" value={x.valor || ""} onChange={(v) => setR((y) => ({ ...y, valor: Number(v) || 0 }))} /></label>}
              {x.quem === "onde" && !x.paraVid && String(x.paraNome || "").trim() && <div className="fala-l" id="voz-prazo"><PrazoPicker unit="dias" value={x.prazo === undefined ? null : x.prazo} onChange={(v) => setR((y) => ({ ...y, prazo: v }))} /></div>}
              {x.quem && !falta && <div className="fala-nota" id="voz-troca-nota">{x.quem === "meu"
                ? `${deN} continua na agenda e no seu dinheiro. O dia ${dm(x.para)} fica no calendário como troca em ${paN}, sem valor.`
                : `${deN} ${dm(x.data)} ${x.deCargo ? "fica como não trabalhado" : "sai da agenda"}. ${paN} ${dm(x.para)} ${x.paraCargo ? `ganha ${fmtHoras(x.horas)}` : "entra como plantão seu"}.`}</div>}
            </>
          );
        })()}
        {(x.acao === "passar" || x.acao === "vista" || x.acao === "mudar") && (
          <>
            {alvo ? <div className="fala-pl" id="voz-alvo"><i style={{ background: (vMap[alvo.vinculoId] || {}).cor || "#94A3B8" }} /><span><b>{nomeDe(alvo)}</b><small>{diaRot(alvo.date)}{alvo.periodo ? " · " + alvo.periodo : ""} · {fmtBRL(liqAlvo)}</small></span>{x.cands.length > 1 && <button type="button" className="link-btn" onClick={() => setR((y) => ({ ...y, alvo: null, valor: 0, valorPosto: false }))}>trocar</button>}</div>
              : x.cands.length ? <div className="fala-esc" id="voz-escolha"><span>Qual plantão?</span>{x.cands.map((id) => { const s = shifts.find((y) => y.id === id); return s ? <button key={id} type="button" onClick={() => set({ alvo: id, valor: 0, valorPosto: false })}>{linhaPl(s)}</button> : null; })}</div> : null}
            {x.acao === "passar" && alvo && <div className="fala-nota">Sai da agenda e dos recebimentos.</div>}
            {x.acao === "vista" && alvo && (
              <>
                <div className="fala-nota">Continua na agenda, marcado como passado à vista. Sai do seu mês o valor abaixo.</div>
                <label className="fala-l"><span>Saída de hoje (R$)</span><MoneyInput id="voz-saida" value={x.valor || ""} onChange={(v) => setR((y) => ({ ...y, valor: Number(v) || 0 }))} /></label>
              </>
            )}
            {x.acao === "mudar" && mudaTxt.map((m) => <div key={m} className="fala-muda">{m}</div>)}
          </>
        )}
        {x.acao === "cargo" && (
          <>
            <div className="fala-l"><span>Cargo</span><div className="fala-chips" id="voz-cargos">{cargos.slice(0, 6).map((v) => <button key={v.id} type="button" className={`preset-btn ${x.cvid === v.id ? "on" : ""}`} aria-pressed={x.cvid === v.id} onClick={() => set({ cvid: v.id, horas: 0 })}>{v.nome}</button>)}</div></div>
            <div className="fala-l"><span>O que aconteceu</span><div className="fala-chips" id="voz-modos">{MODOS_C.map(([m, rot]) => <button key={m} type="button" data-modo={m} className={`preset-btn ${x.modo === m ? "on" : ""}`} aria-pressed={x.modo === m} onClick={() => set({ modo: m })}>{rot}</button>)}</div></div>
            {x.modo === "troca" ? (
              <div className="fala-2">
                <label className="fala-l"><span>Ia trabalhar</span><input type="date" id="voz-dia" value={x.data} onChange={(e) => set({ data: e.target.value, horas: 0 })} />{x.data && <small>{diaRot(x.data)}</small>}</label>
                <label className="fala-l"><span>Vou trabalhar</span><input type="date" id="voz-para" value={x.para || ""} onChange={(e) => set({ para: e.target.value })} />{x.para && <small>{diaRot(x.para)}</small>}</label>
              </div>
            ) : <label className="fala-l"><span>Dia</span><input type="date" id="voz-dia" value={x.data} onChange={(e) => set({ data: e.target.value, horas: x.modo === "falta" ? 0 : x.horas })} />{x.data && <small>{diaRot(x.data)}</small>}</label>}
            {x.modo && x.modo !== "falta" && <label className="fala-l"><span>Horas</span><input type="number" id="voz-ch" inputMode="decimal" min="1" max="48" step="0.5" value={x.horas || ""} onChange={(e) => setR((y) => ({ ...y, horas: Number(e.target.value) || 0 }))} /></label>}
            {x.modo === "troca" && !falta && <div className="fala-nota">{diaRot(x.data)} fica como não trabalhado e as horas vão para {diaRot(x.para)}.</div>}
            {x.modo === "falta" && !falta && <div className="fala-nota">O dia fica marcado como não trabalhado ({fmtHoras(horasEm(x.cvid, x.data))} a menos no mês).</div>}
          </>
        )}
        {x.acao === "despesa" && (
          <>
            <label className="fala-l"><span>Com o quê</span><input type="text" id="voz-desc" value={x.desc} maxLength={60} onChange={(e) => setR((y) => ({ ...y, desc: e.target.value }))} /></label>
            <label className="fala-l"><span>Valor (R$)</span><MoneyInput id="voz-valor" value={x.valor || ""} onChange={(v) => setR((y) => ({ ...y, valor: Number(v) || 0 }))} /></label>
            <div className="fala-2">
              <label className="fala-l"><span>Dia</span><input type="date" id="voz-dia" value={x.data} onChange={(e) => setR((y) => ({ ...y, data: e.target.value }))} /></label>
              <label className="fala-l"><span>Categoria</span><select id="voz-cat" value={catDe(x)} onChange={(e) => setR((y) => ({ ...y, cat: e.target.value, catMudou: true }))}>{EXP_CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
            </div>
            <div className="fala-chips"><button type="button" className={`preset-btn ${x.pago ? "on" : ""}`} aria-pressed={x.pago} onClick={() => setR((y) => ({ ...y, pago: true }))}>Já paguei</button><button type="button" className={`preset-btn ${!x.pago ? "on" : ""}`} aria-pressed={!x.pago} onClick={() => setR((y) => ({ ...y, pago: false }))}>Ainda vou pagar</button></div>
          </>
        )}
        {x.acao === "receber" && x.cands.length > 0 && (
          <>
            <div className="fala-cks" id="voz-rec">{x.cands.map((key) => { const i = recMap[key]; if (!i) return null; const on = x.marc.includes(key); return (
              <button key={key} type="button" role="checkbox" aria-checked={on} className={`fala-ck ${on ? "on" : ""}`} onClick={() => marcar(k, key)}><i aria-hidden="true">{on && <IconCheck size={13} color="#fff" />}</i><span><b>{i.nome}</b><small>{i.trab ? "plantão " + dm(i.trab) + " · " : ""}{quandoCai(i)}</small></span><em>{fmtBRL(i.net)}</em></button>); })}</div>
            {x.marc.length > 1 && <div className="fala-tot"><span>{x.marc.length} marcados</span><b>{fmtBRL(somaRec(x))}</b></div>}
            {x.valor > 0 && x.marc.length > 0 && !perto(somaRec(x), x.valor) && !perto(x.marc.reduce((a, q) => a + ((recMap[q] || {}).gross || 0), 0), x.valor) && <div className="fala-bate" id="voz-valor-nao-bate">Você disse {fmtBRL(x.valor)}, e o marcado soma {fmtBRL(somaRec(x))}. Confira.</div>}
          </>
        )}
        {x.acao === "pagar" && (
          <>
            {x.cands.length > 0 && <div className="fala-cks" id="voz-contas">{x.cands.map((key) => { const c = contaMap[key]; if (!c) return null; const on = x.marc.includes(key); return (
              <button key={key} type="button" role="checkbox" aria-checked={on} className={`fala-ck ${on ? "on" : ""}`} onClick={() => marcar(k, key)}><i aria-hidden="true">{on && <IconCheck size={13} color="#fff" />}</i><span><b>{c.nome}</b><small>{c.dateIso < hoje ? "venceu " + dm(c.dateIso) : c.dateIso === hoje ? "vence hoje" : "vence " + dm(c.dateIso)}</small></span><em>{fmtBRL(c.valor)}</em></button>); })}</div>}
            {umaConta && (
              <div className="fala-2">
                <label className="fala-l"><span>Valor pago (R$)</span><MoneyInput id="voz-pago" value={x.valor || umaConta.valor || ""} onChange={(v) => setR((y) => ({ ...y, valor: Number(v) || 0 }))} /></label>
                <label className="fala-l"><span>Dia que pagou</span><input type="date" id="voz-dia" value={x.data || hoje} max={hoje} onChange={(e) => setR((y) => ({ ...y, data: e.target.value }))} /></label>
              </div>
            )}
            {(x.desc || x.valor > 0) && <button type="button" className="link-btn fala-troca" id="voz-gasto-novo" onClick={() => viraGasto(k)}>É um gasto novo, não uma conta que já existe</button>}
          </>
        )}
        {falta && <div className="fala-falta" id="voz-falta">{falta}</div>}
      </>
    );
  };
  const toque = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 1100;
  const jaSegurou = (() => { try { return localStorage.getItem("mediplan-voz-segurou") === "1"; } catch (e) { return true; } })();
  const fecharFora = () => { if (ouvirJa && Date.now() - nasceu.current < 700) return; onClose(); };

  return (
    <div className="sheet-backdrop" onClick={fecharFora}>
      <div className="sheet fala" id="voz-sheet" role="dialog" aria-modal="true" aria-label="Fale ou escreva" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-title">Fale ou escreva</div>
        <div className="fala-cx">
          <textarea ref={campo} id="voz-txt" rows={2} value={txt} placeholder="Ex.: Peguei um plantão SN na UPA Norte sexta" enterKeyHint="send" aria-label="O que aconteceu"
            onChange={aoDigitar} onBlur={() => { if (!ditou.current) setDitando(false); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); entender(); } }} />
          {(Rec || ehIos || usaGravar) && <button type="button" className={`fala-mic ${ouvindo || ditando ? "on" : ""}`} id="voz-mic" aria-pressed={ouvindo || ditando} aria-label={ouvindo ? "Parar de ouvir" : "Falar"} onClick={() => falar()}><IcMic /></button>}
        </div>
        {ouvindo && <div className="fala-st" role="status" id="voz-ouvindo">Ouvindo…</div>}
        {lendoAudio && <div className="fala-st" role="status" id="voz-lendo"><span className="giro" aria-hidden="true" /> Entendendo o que você falou…</div>}
        {ditando && !ouvindo && <div className="fala-st" role="status" id="voz-ditar">Toque no microfone do teclado e fale.</div>}
        {pensando && <div className="fala-st" role="status"><span className="giro" aria-hidden="true" /> Entendendo…</div>}
        {erro && <div className="fala-erro" role="alert" id="voz-erro">{erro.split("\n").map((l, k) => (k ? <small key={k} id="voz-motivo" style={{ display: "block", marginTop: 4, fontWeight: 400 }}>{l}</small> : <span key={k}>{l}</span>))}</div>}
        {!itens && !pensando && (
          <>
            <button type="button" className="btn btn-primary fala-ir" id="voz-entender" disabled={!txt.trim()} onClick={() => entender()}>Entender</button>
            {!txt.trim() && !ouvindo && <>
              <button type="button" className="link-btn fala-ex-ab" id="voz-exemplos" aria-expanded={exAb} onClick={() => setExAb(!exAb)}>{exAb ? "Fechar os exemplos" : "O que posso falar?"}</button>
              {exAb && <>
                <div className="fala-ex-t">Perguntar</div>
                <div className="fala-ex">{PERG_EX.map((e) => <button key={e} type="button" onClick={() => { setTxt(e); entender(e); }}>{e}</button>)}</div>
                <div className="fala-ex-t">Lançar</div>
                <div className="fala-ex">{EXEMPLOS.map((e) => <button key={e} type="button" onClick={() => { setTxt(e); entender(e); }}>{e}</button>)}</div>
              </>}
            </>}
            {!Rec && !ehIos && !txt.trim() && <div className="fala-dica">Para falar, toque no microfone do teclado.</div>}
            {exAb && Rec && toque && !jaSegurou && !txt.trim() && !ouvindo && <div className="fala-dica" id="voz-dica-segurar">Segure o botão + para abrir já ouvindo.</div>}
          </>
        )}
        {resposta && <div className="fala-resp" id="voz-resposta"><b>{resposta.t}</b>{resposta.l.map((x) => <span key={x}>{x}</span>)}</div>}
        {r && r.acao !== "pergunta" && (
          <div className="fala-conf" id="voz-conf" data-acao={r.acao}>
            <div className="fala-eti">{ROT[r.acao]}</div>
            {campos(r, 0)}
            {nota && <div className="fala-nota" id="voz-nota">{nota} Confira com atenção.</div>}
            <div className="fz-btns">
              <button type="button" className="btn btn-primary" id="voz-ok" disabled={travado} onClick={confirmar}><IconCheck size={15} color="#fff" /> Confirmar</button>
              <button type="button" className="btn btn-ghost" id="voz-outra" onClick={limparTudo}>Outra frase</button>
            </div>
          </div>
        )}
        {itens && itens.length > 1 && (
          <div className="fala-varios" id="voz-lista">
            <div className="fala-eti">{itens.length} coisas nesta frase</div>
            {itens.map((x, k) => { const [t, s] = resumoDe(x), f = faltas[k], ab1 = aberto === k; return (
              <div key={k} className={`fala-it ${ab1 ? "ab" : ""} ${f ? "falta" : ""}`} data-acao={x.acao}>
                <div className="fala-it-c">
                  <button type="button" className="fala-it-t" aria-expanded={ab1} onClick={() => setAberto(ab1 ? -1 : k)}><small>{ROT[x.acao]}</small><b>{t}</b>{s && <span>{s}</span>}{f && !ab1 && <em>{f}</em>}</button>
                  <button type="button" className="fala-it-x" aria-label={`Tirar ${t} da lista`} onClick={() => tirar(k)}><IconX size={16} /></button>
                </div>
                {ab1 && <div className="fala-it-e">{campos(x, k)}</div>}
              </div>); })}
            {nota && <div className="fala-nota" id="voz-nota">{nota} Confira com atenção.</div>}
            <div className="fz-btns">
              <button type="button" className="btn btn-primary" id="voz-ok" disabled={travado} onClick={confirmar}><IconCheck size={15} color="#fff" /> Confirmar os {itens.length}</button>
              <button type="button" className="btn btn-ghost" id="voz-outra" onClick={limparTudo}>Outra frase</button>
            </div>
          </div>
        )}
        {resposta && <div className="fz-btns"><button type="button" className="btn btn-ghost" id="voz-outra" onClick={limparTudo}>Outra pergunta</button></div>}
        {!itens && historico.length > 0 && (
          <div className="fala-hist">
            <button type="button" className="link-btn" id="voz-hist-bt" aria-expanded={verHist} onClick={() => setVerHist(!verHist)}>Feito por voz ({historico.length})</button>
            {verHist && historico.slice(0, 10).map((h) => <div key={h.em} className="fala-hi"><small>{fmtDatePt(String(h.em).slice(0, 10)).slice(0, 5)} · “{h.frase}”</small><span>{h.feito}</span></div>)}
          </div>
        )}
      </div>
    </div>
  );
}
