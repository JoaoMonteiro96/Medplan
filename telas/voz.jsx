// Sallos Voice (13/12/2026): lançar por fala ou texto. Tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
// Etapa 1: regras no aparelho (interpretarFala). Etapa 2: se as regras não ficam seguras e a pessoa está logada, a função "voz"
// do Supabase devolve só uma ficha. Etapa 3: o app confere a ficha e mostra a confirmação. Nada é gravado sem "Confirmar".
import React, { useState, useEffect, useRef } from "react";
import { EXP_CATS, IconCheck, MoneyInput, PrazoPicker, _sb, fmtBRL, fmtDatePt, fmtHoras, guessExpCat, pagEm, registrarUso, todayStr, useVoltar } from "../app.jsx";

const VOZ_URL = "https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/voz";
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const deIso = (s) => new Date(s + "T12:00:00");
const mais = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const DIAS_PT = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const diaRot = (s) => { if (!s) return ""; const h = todayStr(); return (s === h ? "hoje, " : s === mais(h, 1) ? "amanhã, " : "") + DIAS_PT[deIso(s).getDay()] + " " + fmtDatePt(s).slice(0, 5); };

const limpar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/r\$\s*/g, " r$ ").replace(/(\d)\s*(h|hs|hrs)\b/g, "$1 horas").replace(/[“”"!?;:()]/g, " ").replace(/[.,](?!\d)/g, " ").replace(/-feira/g, "").replace(/\s+/g, " ").trim();

// números por extenso ("mil e quinhentos" -> 1500). "um/uma" sozinho fica como está (é artigo)
const NUM = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
const extenso = (t) => {
  const p = t.split(" "), out = [];
  for (let i = 0; i < p.length; i++) {
    if (!(p[i] in NUM) && p[i] !== "mil") { out.push(p[i]); continue; }
    let total = 0, cur = 0, j = i, n = 0;
    while (j < p.length) {
      const w = p[j];
      if (w in NUM) { cur += NUM[w]; n++; j++; }
      else if (w === "mil") { total += (cur || 1) * 1000; cur = 0; n++; j++; }
      else if (w === "e" && j + 1 < p.length && (p[j + 1] in NUM || p[j + 1] === "mil") && n > 0) j++;
      else break;
    }
    if (n === 1 && (p[i] === "um" || p[i] === "uma")) { out.push(p[i]); continue; }
    out.push(String(total + cur)); i = j - 1;
  }
  return out.join(" ").replace(/(\d+(?:[.,]\d+)?) mil(?: e (\d+))?\b/g, (m, a, b) => String(Math.round(Number(a.replace(",", ".")) * 1000 + (Number(b) || 0))));
};
const valorDe = (s) => { let x = String(s); if (/,\d{1,2}$/.test(x)) x = x.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ""); else x = x.replace(",", "."); const n = Number(x); return isFinite(n) ? n : 0; };

// data dita na frase. sentido: +1 = para frente (plantão), -1 = para trás (gasto já feito)
const RE_DIA_SEM = new RegExp("\\b(?:(proxim[ao]|ness[ae]|nest[ae]|ess[ae]|est[ae]) )?(" + DIAS.join("|") + ")( feira)?( que vem| da semana que vem| da proxima semana)?\\b");
const RE_MES = new RegExp("\\b(?:dia )?(\\d{1,2})(?: do| de)? (" + MESES.join("|") + ")(?: de (\\d{4}))?\\b");
function acharData(t, hoje, sentido) {
  const h = deIso(hoje); let m;
  const fim = (iso0, m0) => ({ data: iso0, resto: (t.slice(0, m0.index) + " " + t.slice(m0.index + m0[0].length)).replace(/\s+/g, " ").trim() });
  const montar = (d, mes, ano) => { const x = new Date(ano, mes, d, 12); return x.getDate() === d ? iso(x) : null; };
  if ((m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t))) {
    let ano = m[3] ? Number(m[3].length === 2 ? "20" + m[3] : m[3]) : h.getFullYear(); const mes = Number(m[2]) - 1, d = Number(m[1]);
    if (!m[3]) { const c = montar(d, mes, ano); if (c && sentido > 0 && c < mais(hoje, -60)) ano++; if (c && sentido < 0 && c > mais(hoje, 60)) ano--; }
    const r = montar(d, mes, ano); if (r) return fim(r, m);
  }
  if ((m = RE_MES.exec(t))) {
    let ano = m[3] ? Number(m[3]) : h.getFullYear(); const mes = MESES.indexOf(m[2]), d = Number(m[1]);
    if (!m[3]) { const c = montar(d, mes, ano); if (c && sentido > 0 && c < mais(hoje, -60)) ano++; if (c && sentido < 0 && c > mais(hoje, 60)) ano--; }
    const r = montar(d, mes, ano); if (r) return fim(r, m);
  }
  if ((m = /\bdepois de amanha\b/.exec(t))) return fim(mais(hoje, 2), m);
  if ((m = /\bamanha\b/.exec(t))) return fim(mais(hoje, 1), m);
  if ((m = /\bhoje\b/.exec(t))) return fim(hoje, m);
  if ((m = /\banteontem\b/.exec(t))) return fim(mais(hoje, -2), m);
  if ((m = /\bontem\b/.exec(t))) return fim(mais(hoje, -1), m);
  if ((m = RE_DIA_SEM.exec(t))) {
    const alvo = DIAS.indexOf(m[2]), agora = h.getDay(); let delta;
    if (sentido < 0) delta = -((agora - alvo + 7) % 7);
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
  if ((m = /r\$ ?(\d[\d.,]*)(?: reais)?/.exec(r)) || (m = /\b(\d[\d.,]*) ?(?:reais|real|contos?|pilas?)\b/.exec(r)) || (m = /\b(?:por|valor de|valor|pagando) (\d[\d.,]*)\b/.exec(r)) || (solto && (m = /\b(\d[\d.,]*)\b/.exec(r)))) { const v = valorDe(m[1]); tira(m); return { valor: v, resto: r }; }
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
  if (!melhor.length) return { ids: [], resto: t };
  const m = melhor[0].m, r = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
  return { ids: melhor.map((o) => o.v.id), resto: r, dito: m[0] };
}
const PARADA = "(?= dia\\b| de \\d| para\\b| por\\b| r\\$| hoje\\b| amanha\\b| depois\\b| ontem\\b| sd\\b| sn\\b| diurno| noturno| a noite| de noite| de dia| que\\b| \\d| (?:" + DIAS.join("|") + ")\\b| ?$)";
const RE_NOVO_HOSP = new RegExp("\\b(?:no|na|em|do|da|pro|pra|para o|para a|n[oa]) ((?:hospital|hosp|upa|clinica|santa casa|pronto socorro|maternidade|instituto|uti|samu|ps|pa)\\b[a-z0-9 ]*?)" + PARADA);
const titulo = (s) => s.split(" ").map((w) => (/^(upa|uti|samu|ps|pa)$/.test(w) ? w.toUpperCase() : /^(de|do|da|dos|das|e)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");

const SOBRA_NAO = new Set("upa clinica hosp pronto socorro o a os as um uma uns umas de do da dos das no na nos nas em e para pra pro por com que meu minha meus me eu la ai ali aqui plantao plantoes hospital mais outro outra novo nova ja foi vai vou ser fazer fiz tenho ter dar dei peguei pegar marcar marca marque adiciona adicionar adicione lanca lancar lance coloca colocar coloque bota botar anota anotar tem esse essa este esta isso dele dela ele ela colega amigo amiga ao aos as horas hora turno valor reais favor sallos salus entao ok bom oi ola porque pois mesmo so tambem agora la esta estou".split(" "));
const sobraDe = (r) => r.split(" ").filter((w) => w && w.length > 1 && !SOBRA_NAO.has(w) && !/^\d+$/.test(w)).join(" ");

const RE_VISTA = /\b(a vista|avista)\b/;
const RE_PASSAR = /\b(re)?pass(ei|ar|o|ando|ou|a)\b|\bvendi\b|\bnao vou (mais )?(fazer|dar|poder)\b|\bdesisti\b|\bdesmarqu?(ei|e|ar|a)\b|\bcancel(a|ar|ei|e)\b|\bapag(a|ar|ue|uei)\b|\btir(a|ar|e|ei)\b|\bremov(e|er|a|i)\b|\bexclu(i|ir|a)\b/;
const RE_MUDAR = /\b(mud(a|ar|e|ei|ou)|troc(a|ar|o|ou)|troquei|alter(a|ar|e|ei)|corrig(e|ir|i|a)|ajust(a|ar|e|ei)|atualiz(a|ar|e|ei)|adi(a|ar|ei|e)|transfer(e|ir|i|a))\b/;
const RE_GASTO = /\b(gast(ei|o|ar|amos)|pagu?ei|pagar|pago|comprei|compra|despesa|custo|custou|conta de|abasteci|vence|boleto|deu)\b/;
const RE_NOVO = /\b(vou fazer|vou dar|vou pegar|peguei|pegar|marc(a|ar|quei|que)|adicion(a|ar|e|ei)|lanc(a|ar|e|ei)|coloc(a|ar|quei|que)|tenho|terei|novo plantao|mais um plantao|fiz|dei|fazer|farei)\b/;
const RE_PERG = /^(qual|quais|quando|quanto|quantos|quantas|que horas|que dia|cade|onde|tenho plantao|tem plantao)\b/;

// A leitura por regras. ctx: { hoje, hospitais: [{ id, nome, apelidos }], shifts: [{ id, date, vinculoId, periodo, hours, gross, recebido, passado }] }
export function interpretarFala(texto, ctx) {
  const hoje = ctx.hoje || todayStr(), hosp = ctx.hospitais || [], shifts = ctx.shifts || [];
  const cru = String(texto || "").trim(), t0 = extenso(limpar(cru));
  const r = { frase: cru, acao: null, data: "", periodo: "", horas: 0, valor: 0, vid: null, nomeNovo: "", cands: [], alvo: null, muda: {}, desc: "", pago: true, perg: "", seguro: false, sobra: "", dito: "" };
  if (!t0) return r;
  const temPl = /\bplanta(o|oes)\b/.test(t0), hm0 = acharHospital(t0, hosp);
  if (RE_PERG.test(t0) || /\?\s*$/.test(cru)) {
    r.acao = "pergunta";
    r.perg = /\bproximo\b/.test(t0) ? "proximo" : /\bhoras\b/.test(t0) && /\bquant/.test(t0) ? "horas" : /\breceb/.test(t0) || /\b(cair|entrar)\b/.test(t0) ? "receber" : /\bsemana\b/.test(t0) ? "semana" : /\b(hoje|amanha)\b/.test(t0) ? "proximo" : "";
    r.seguro = !!r.perg; return r;
  }
  const dePlantao = temPl || (hm0.ids.length > 0 && !RE_GASTO.test(t0)) || /\b(sd|sn)\b/.test(t0);
  if (dePlantao) {
    r.acao = RE_VISTA.test(t0) ? "vista" : RE_PASSAR.test(t0) ? "passar" : RE_MUDAR.test(t0) ? "mudar" : "novo";
    let t = t0.replace(RE_VISTA, " ").replace(RE_PASSAR, " ").replace(RE_MUDAR, " ").replace(RE_NOVO, " ").replace(/\s+/g, " ").trim();
    let depois = "";
    if (r.acao === "mudar") { const i = t.lastIndexOf(" para "); if (i > 0) { depois = t.slice(i + 6); t = t.slice(0, i); } }
    const h = acharHospital(t, hosp); t = h.resto; r.dito = h.dito || "";
    if (h.ids.length === 1) r.vid = h.ids[0];
    const v = acharValor(t, false); t = v.resto; r.valor = v.valor;
    const d = acharData(t, hoje, 1); t = d.resto; r.data = d.data;
    const tu = acharTurno(t); t = tu.resto; r.periodo = tu.periodo; r.horas = tu.horas;
    if (!h.ids.length && r.acao === "novo") { const m = RE_NOVO_HOSP.exec(" " + t + " "); if (m) { r.nomeNovo = titulo(m[1].trim()); r.dito = m[1].trim(); t = (" " + t + " ").replace(m[0], " ").trim(); } }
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
  // cargo fixo (diarismo, coordenação...): o Voice ainda não mexe na escala do cargo; melhor dizer do que chutar
  const cargos = ctx.cargos || [];
  const temGasto = RE_GASTO.test(t0), temDinheiro = /\br\$|\b(reais|real|conto|contos|pila|pilas)\b/.test(t0);
  const deTrabalho = /\b(diarismo|diarista|cargo|escala|coordenacao|preceptoria|ambulatorio|rotina)\b/.test(t0) || (cargos.length > 0 && acharHospital(t0, cargos).ids.length > 0);
  if (deTrabalho && !temGasto && !temDinheiro) { r.acao = "cargo"; return r; }
  // despesa do mês
  const pagoJa = /\b(gastei|paguei|comprei|abasteci|gastamos|custou|deu|pago)\b/.test(t0), aPagar = /\b(vou pagar|tenho que pagar|preciso pagar|para pagar|a pagar|vence|vencendo|boleto)\b/.test(t0);
  let t = t0;
  const v = acharValor(t, false); t = v.resto;
  const d = acharData(t, hoje, aPagar && !pagoJa ? 1 : -1); t = d.resto;
  let valor = v.valor; if (!valor && temGasto) { const v2 = acharValor(t, true); valor = v2.valor; t = v2.resto; } // número solto só vale como valor com "gastei", "paguei"...
  if (!temGasto && !(valor && temDinheiro)) return r; // sem palavra de gasto nem de dinheiro não é despesa
  const nome = t.replace(RE_GASTO, " ").replace(/\b(vou|tenho que|preciso|uma?|com|no|na|em|de|do|da|o|a|para|pra|por|que|foi|eu|meu|minha|e|reais|real|hoje|dia)\b/g, " ").replace(/\s+/g, " ").trim();
  r.acao = "despesa"; r.valor = valor; r.data = d.data || hoje; r.pago = !(aPagar && !pagoJa); // o nome sai das palavras como a pessoa escreveu (com acento)
  const fica = new Set(nome.split(" ")), orig = cru.split(/\s+/).map((w) => w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "")).filter((w) => w && fica.has(limpar(w)) && !/^\d/.test(w)).join(" ") || nome;
  r.desc = orig ? orig[0].toUpperCase() + orig.slice(1) : "";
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
  const acao = { novo: "novo", passar: "passar", vista: "vista", mudar: "mudar", despesa: "despesa", pergunta: "pergunta" }[f.acao]; if (!acao) return r;
  r.acao = acao; r.data = dOk(f.dia); r.periodo = tOk(f.turno); r.horas = f.turno === "24h" ? 24 : num(f.horas, 48) || (r.periodo ? 12 : 0); r.valor = num(f.valor, 1e6);
  const nome = String(f.hospital || "").trim().slice(0, 60);
  if (nome) { const h = acharHospital(limpar(nome), hosp); if (h.ids.length === 1) r.vid = h.ids[0]; else if (acao === "novo") r.nomeNovo = nome; r.dito = limpar(nome); }
  if (acao === "pergunta") { r.perg = ["proximo", "horas", "receber", "semana"].includes(f.pergunta) ? f.pergunta : ""; return r; }
  if (acao === "despesa") { r.desc = String(f.descricao || "").trim().slice(0, 60); r.pago = f.pago !== false; r.data = r.data || hoje; return r; }
  if (acao === "novo") { r.dup = !!(r.vid && r.data && shifts.some((s) => s.vinculoId === r.vid && s.date === r.data && (!r.periodo || !s.periodo || s.periodo === r.periodo))); return r; }
  const l = shifts.filter((s) => (!r.vid || s.vinculoId === r.vid) && (!r.data || s.date === r.data) && (!r.periodo || !s.periodo || s.periodo === r.periodo) && (r.data || s.date >= mais(hoje, -1)) && !(acao !== "mudar" && s.passado)).sort((a, b) => a.date.localeCompare(b.date));
  r.cands = l.slice(0, 6).map((s) => s.id); if (l.length === 1) r.alvo = l[0].id;
  if (acao === "mudar") { if (dOk(f.novoDia)) r.muda.date = f.novoDia; if (tOk(f.novoTurno)) { r.muda.periodo = f.novoTurno; r.muda.hours = 12; } else if (f.novoTurno === "24h") { r.muda.periodo = ""; r.muda.hours = 24; } if (num(f.novoValor, 1e6)) r.muda.gross = num(f.novoValor, 1e6); }
  return r;
}

if (typeof window !== "undefined") window.__voz = { interpretarFala, deFicha }; // para os testes
const EXEMPLOS = ["Peguei um plantão SN na UPA Norte sexta", "Passei o plantão do dia 20", "Gastei 250 reais de gasolina hoje", "Qual meu próximo plantão?"];
const ROT = { novo: "Novo plantão", passar: "Tirar plantão da agenda", vista: "Plantão passado à vista", mudar: "Mudar plantão", despesa: "Despesa do mês", pergunta: "" };
const IcMic = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;

export default function VozSheet({ vinculos = [], shifts = [], liquido, consulta, session, historico = [], ops, onClose }) {
  useVoltar(true, onClose);
  const hoje = todayStr();
  const hospitais = vinculos.filter((v) => v.tipo === "plantao" || shifts.some((s) => s.vinculoId === v.id));
  const ctx = { hoje, hospitais, shifts, cargos: vinculos.filter((v) => v.tipo === "mensal") };
  const vMap = Object.fromEntries(vinculos.map((v) => [v.id, v]));
  const [txt, setTxt] = useState("");
  const [r, setR] = useState(null);      // o que foi entendido (editável)
  const [pensando, setPensando] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [erro, setErro] = useState("");
  const [prazo, setPrazo] = useState(null);
  const [verHist, setVerHist] = useState(false);
  const recRef = useRef(null), campo = useRef(null);
  // iPhone (13/12/2026): o botão de microfone aparece também, igual ao Android. Se o iPhone não deixar ouvir (no app instalado
  // pela Tela de Início isso pode acontecer), o botão some e fica a dica do microfone do teclado.
  const ehIos = typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const [micFalhou, setMicFalhou] = useState(false);
  const Rec0 = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const Rec = micFalhou ? null : Rec0;
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); try { recRef.current && recRef.current.abort(); } catch (e) {} }; }, []);
  useEffect(() => { registrarUso("voz"); }, []);

  const ultimoDe = (vid) => shifts.filter((s) => s.vinculoId === vid && !s.passado).sort((a, b) => b.date.localeCompare(a.date))[0];
  // completa o que a frase não disse com o último plantão do hospital
  const completar = (x) => {
    if (x.acao !== "novo") return x;
    if (!x.vid) return x.horas ? x : { ...x, horas: 12 };
    const u = ultimoDe(x.vid), y = { ...x };
    if (u) { if (!y.valor) y.valor = Number(u.gross) || 0; if (!y.periodo && !y.horas) { y.periodo = u.periodo || ""; y.horas = Number(u.hours) || 12; } }
    if (!y.horas) y.horas = 12;
    y.dup = !!(y.data && shifts.some((s) => s.vinculoId === y.vid && s.date === y.data && (!y.periodo || !s.periodo || s.periodo === y.periodo)));
    return y;
  };
  // por que a IA não ajudou (aparece embaixo do "Não entendi", para a pessoa saber o que fazer)
  const iaMotivo = useRef("");
  const MOTIVOS = { conta: "Entre na sua conta para a inteligência ajudar nas frases difíceis.", semnet: "Sem internet: usei só as regras simples.", login: "Sua conta não foi reconhecida. Saia e entre de novo.", uso: "A inteligência ainda não foi ligada (falta um passo no servidor).", limite: "Você chegou ao limite de frases com inteligência deste mês.", chave: "A chave da inteligência não foi aceita.", ia: "A inteligência não respondeu agora (pode ser falta de crédito).", ocupado: "A inteligência está ocupada. Tente de novo em instantes.", tempo: "A inteligência demorou demais. Tente de novo.", nada: "A inteligência também não entendeu essa frase.", fora: "Não consegui falar com a inteligência." };
  const pedirIA = async (frase) => {
    iaMotivo.current = "";
    if (!session || !_sb) { iaMotivo.current = "conta"; return null; }
    if (typeof navigator !== "undefined" && navigator.onLine === false) { iaMotivo.current = "semnet"; return null; }
    let passou = false;
    try {
      const { data } = await _sb.auth.getSession(); const token = data && data.session && data.session.access_token; if (!token) { iaMotivo.current = "conta"; return null; }
      const corpo = { frase: frase.slice(0, 300), hoje, hospitais: hospitais.slice(0, 30).map((v) => ({ nome: v.nome, apelidos: (v.apelidos || []).slice(0, 5) })),
        plantoes: shifts.filter((s) => s.date >= mais(hoje, -7) && s.date <= mais(hoje, 60)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 40).map((s) => ({ dia: s.date, hospital: (vMap[s.vinculoId] || {}).nome || "", turno: s.periodo || (Number(s.hours) === 24 ? "24h" : "") })) };
      const ctl = new AbortController(), tm = setTimeout(() => { passou = true; ctl.abort(); }, 20000);
      const resp = await fetch(VOZ_URL, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: ctl.signal });
      clearTimeout(tm);
      let j = null; try { j = await resp.json(); } catch (e) {}
      if (!resp.ok) { const m = j && j.erro; iaMotivo.current = MOTIVOS[m] ? m : "fora"; registrarUso("_voz:erro-" + iaMotivo.current); return null; }
      if (j && j.ficha) return j.ficha;
      iaMotivo.current = "nada"; return null;
    } catch (e) { iaMotivo.current = passou ? "tempo" : "fora"; return null; }
  };
  const entender = async (frase0) => {
    const frase = String(frase0 === undefined ? txt : frase0).trim(); if (!frase || pensando) return;
    setErro(""); setPrazo(null);
    let x = interpretarFala(frase, ctx);
    if (x.acao === "cargo") { setR(null); setErro("Ainda não sei mexer em cargo fixo por aqui.\nAbra o dia na Agenda e toque no cargo para mudar ou marcar que não trabalhou."); return; }
    if (!x.seguro) {
      setPensando(true);
      const f = (typeof window !== "undefined" && window.__sallosVozIA) ? await window.__sallosVozIA(frase, ctx) : await pedirIA(frase);
      setPensando(false);
      if (f) { const y = deFicha(f, frase, ctx); if (y.acao) x = y; else iaMotivo.current = "nada"; }
    }
    if (!x.acao) { setR(null); setErro("Não entendi. Diga o que aconteceu, o hospital e o dia." + (MOTIVOS[iaMotivo.current] ? "\n" + MOTIVOS[iaMotivo.current] : "")); return; }
    setR(completar(x));
  };
  const falar = () => {
    if (!Rec) { campo.current && campo.current.focus(); return; }
    if (ouvindo) { try { recRef.current.stop(); } catch (e) {} return; }
    try {
      // O navegador encerra sozinho depois de uma pausa curta. Para a pessoa poder falar devagar e pensando,
      // o app volta a ouvir e só conclui depois de PAUSA_MS sem nenhuma palavra nova (ou ao tocar no microfone de novo).
      const PAUSA_MS = 3500, ESPERA_MS = 9000;
      let base = "", atual = "", parar = false, relogio = null, acabou = false, negado = false;
      const tudo = () => (base + " " + atual).replace(/\s+/g, " ").trim();
      const concluir = () => { if (acabou) return; acabou = true; clearTimeout(relogio); setOuvindo(false); const t = tudo(); if (t) entender(t); else if (negado) { setMicFalhou(true); setErro("Não consegui ouvir por aqui. Toque no campo e use o microfone do teclado."); } else setErro("Não ouvi. Fale de novo ou escreva."); };
      const armar = (ms) => { clearTimeout(relogio); relogio = setTimeout(() => { parar = true; try { recRef.current.stop(); } catch (e) { concluir(); } }, ms); };
      const ouvir = () => {
        const rec = new Rec(); recRef.current = rec; rec.lang = "pt-BR"; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = (e) => { let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; atual = s; setTxt(tudo()); armar(PAUSA_MS); };
        rec.onerror = (e) => { if (e && (e.error === "no-speech" || e.error === "aborted")) return; if (e && /not-allowed|service-not-allowed|audio-capture|language/.test(e.error || "")) negado = true; parar = true; if (ehIos) setTimeout(concluir, 400); };
        rec.onend = () => { base = tudo(); atual = ""; if (parar || acabou) { concluir(); return; } try { ouvir(); } catch (e) { concluir(); } };
        rec.stop0 = rec.stop; rec.stop = () => { parar = true; rec.stop0(); };
        rec.abort0 = rec.abort; rec.abort = () => { acabou = true; clearTimeout(relogio); rec.abort0(); };
        rec.start();
      };
      setErro(""); setR(null); setOuvindo(true); ouvir(); armar(ESPERA_MS);
    } catch (e) { setOuvindo(false); setMicFalhou(true); campo.current && campo.current.focus(); }
  };

  const set = (p) => setR((x) => completar({ ...x, ...p }));
  const alvo = r && r.alvo ? shifts.find((s) => s.id === r.alvo) : null;
  const nomeDe = (s) => (vMap[s.vinculoId] || {}).nome || "Plantão";
  const linhaPl = (s) => `${nomeDe(s)} · ${diaRot(s.date)}${s.periodo ? " · " + s.periodo : s.hours ? " · " + fmtHoras(s.hours) : ""}`;
  const liqAlvo = alvo ? liquido(vMap[alvo.vinculoId], alvo.gross) : 0;
  useEffect(() => { if (r && r.acao === "vista" && alvo && !r.valor) setR((x) => ({ ...x, valor: Math.round(liqAlvo * 100) / 100 })); }, [r && r.alvo, r && r.acao]);

  // o que falta para poder confirmar
  const falta = (() => {
    if (!r || r.acao === "pergunta") return "";
    if (r.acao === "novo") {
      if (!r.vid && !r.nomeNovo.trim()) return "Escolha o hospital.";
      if (!r.data) return "Diga o dia do plantão.";
      if (r.dup) return "Esse plantão já está na agenda.";
      if (!r.vid && prazo === null) return "Diga quando esse hospital costuma pagar.";
      return "";
    }
    if (r.acao === "despesa") return !(Number(r.valor) > 0) ? "Diga o valor." : !r.desc.trim() ? "Diga com o que foi o gasto." : "";
    if (!alvo) return r.cands.length ? "Escolha o plantão." : "Não achei esse plantão na agenda.";
    if (alvo.passado && r.acao !== "mudar") return "Esse plantão já foi passado à vista.";
    if (r.acao === "mudar" && !Object.keys(r.muda).length) return "Diga o que muda: dia, turno ou valor.";
    return "";
  })();
  const confirmar = () => {
    if (!r || falta) return;
    let feito = "";
    if (r.acao === "novo") { feito = ops.novo({ vid: r.vid, nome: r.vid ? vMap[r.vid].nome : r.nomeNovo.trim(), data: r.data, periodo: r.periodo, horas: r.horas, valor: r.valor, prazo: r.vid ? undefined : prazo, apelido: r.vid && r.dito && r.ensinar ? r.dito : "" }); }
    else if (r.acao === "passar") feito = ops.passar(alvo.id);
    else if (r.acao === "vista") feito = ops.vista(alvo.id, Number(r.valor) || 0);
    else if (r.acao === "mudar") feito = ops.mudar(alvo.id, r.muda);
    else if (r.acao === "despesa") feito = ops.despesa({ desc: r.desc.trim(), valor: Number(r.valor) || 0, data: r.data || hoje, pago: r.pago, cat: r.cat || guessExpCat(r.desc) });
    if (feito) ops.anotar(r.frase, feito);
    onClose();
  };

  const resposta = (() => {
    if (!r || r.acao !== "pergunta") return null;
    const fut = shifts.filter((s) => s.date >= hoje && !s.passado).sort((a, b) => a.date.localeCompare(b.date));
    if (r.perg === "proximo") return fut.length ? { t: "Seu próximo plantão", l: fut.slice(0, 1).map(linhaPl) } : { t: "Nenhum plantão na agenda daqui para frente", l: [] };
    if (r.perg === "semana") { const l = fut.filter((s) => s.date <= mais(hoje, 6)); return { t: l.length ? `${l.length} ${l.length === 1 ? "plantão" : "plantões"} nos próximos 7 dias` : "Nenhum plantão nos próximos 7 dias", l: l.map(linhaPl) }; }
    const c = consulta ? consulta() : {};
    if (r.perg === "horas") return { t: `${fmtHoras(c.horas || 0)} trabalhadas neste mês`, l: [] };
    if (r.perg === "receber") return { t: `${fmtBRL(c.receber || 0)} ainda para receber neste mês`, l: [] };
    return { t: "Posso responder: próximo plantão, plantões da semana, horas do mês e quanto falta receber.", l: [] };
  })();
  const TURNOS = [["SD", "SD · dia", 12], ["SN", "SN · noite", 12], ["", "24h", 24]];
  const mudaTxt = r && r.acao === "mudar" ? [r.muda.date && `Dia: ${alvo ? fmtDatePt(alvo.date).slice(0, 5) + " → " : ""}${diaRot(r.muda.date)}`, (r.muda.periodo !== undefined || r.muda.hours) && `Turno: ${r.muda.periodo || fmtHoras(r.muda.hours || 0)}`, r.muda.gross && `Valor: ${fmtBRL(r.muda.gross)}`].filter(Boolean) : [];

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet fala" id="voz-sheet" role="dialog" aria-modal="true" aria-label="Fale ou escreva" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-title">Fale ou escreva</div>
        <div className="fala-cx">
          <textarea ref={campo} id="voz-txt" rows={2} value={txt} placeholder="Ex.: Peguei um plantão SN na UPA Norte sexta" enterKeyHint="send" aria-label="O que aconteceu"
            onChange={(e) => { setTxt(e.target.value); if (r) setR(null); setErro(""); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); entender(); } }} />
          {Rec && <button type="button" className={`fala-mic ${ouvindo ? "on" : ""}`} id="voz-mic" aria-pressed={ouvindo} aria-label={ouvindo ? "Parar de ouvir" : "Falar"} onClick={falar}><IcMic /></button>}
        </div>
        {ouvindo && <div className="fala-st" role="status">Ouvindo…</div>}
        {pensando && <div className="fala-st" role="status"><span className="giro" aria-hidden="true" /> Entendendo…</div>}
        {erro && <div className="fala-erro" role="alert" id="voz-erro">{erro.split("\n").map((l, k) => (k ? <small key={k} id="voz-motivo" style={{ display: "block", marginTop: 4, fontWeight: 400 }}>{l}</small> : <span key={k}>{l}</span>))}</div>}
        {!r && !pensando && (
          <>
            <button type="button" className="btn btn-primary fala-ir" id="voz-entender" disabled={!txt.trim()} onClick={() => entender()}>Entender</button>
            {!txt.trim() && <div className="fala-ex">{EXEMPLOS.map((e) => <button key={e} type="button" onClick={() => { setTxt(e); entender(e); }}>{e}</button>)}</div>}
            {!Rec && !txt.trim() && <div className="fala-dica">Para falar, toque no microfone do teclado.</div>}
          </>
        )}
        {resposta && <div className="fala-resp" id="voz-resposta"><b>{resposta.t}</b>{resposta.l.map((x) => <span key={x}>{x}</span>)}</div>}
        {r && r.acao !== "pergunta" && (
          <div className="fala-conf" id="voz-conf" data-acao={r.acao}>
            <div className="fala-eti">{ROT[r.acao]}</div>
            {r.acao === "novo" && (
              <>
                <div className="fala-l"><span>Hospital</span>
                  <div className="fala-chips">{hospitais.slice(0, 6).map((v) => <button key={v.id} type="button" className={`preset-btn ${r.vid === v.id ? "on" : ""}`} aria-pressed={r.vid === v.id} onClick={() => set({ vid: v.id, valor: 0, ensinar: r.ensinar || (!r.vid && !!r.dito) })}>{v.nome}</button>)}</div>
                  {!r.vid && <input type="text" id="voz-hosp" value={r.nomeNovo} maxLength={60} placeholder="Nome do hospital novo" aria-label="Nome do hospital" onChange={(e) => set({ nomeNovo: e.target.value })} />}
                </div>
                <label className="fala-l"><span>Dia</span><input type="date" id="voz-dia" value={r.data} onChange={(e) => set({ data: e.target.value })} />{r.data && <small>{diaRot(r.data)}</small>}</label>
                <div className="fala-l"><span>Turno</span><div className="fala-chips">{TURNOS.map(([p, rot, h]) => { const on = p ? r.periodo === p : !r.periodo && r.horas === h; return <button key={rot} type="button" className={`preset-btn ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set({ periodo: p, horas: h })}>{rot}</button>; })}{!r.periodo && r.horas !== 24 && <b className="fala-h">{fmtHoras(r.horas)}</b>}</div></div>
                <label className="fala-l"><span>Valor do plantão (R$)</span><MoneyInput id="voz-valor" value={r.valor || ""} onChange={(v) => setR((x) => ({ ...x, valor: Number(v) || 0 }))} /></label>
                {!r.vid && r.nomeNovo.trim() && <div className="fala-l" id="voz-prazo"><span>Quando esse hospital costuma pagar?</span><PrazoPicker unit="dias" value={prazo} onChange={setPrazo} /></div>}
              </>
            )}
            {(r.acao === "passar" || r.acao === "vista" || r.acao === "mudar") && (
              <>
                {alvo ? <div className="fala-pl" id="voz-alvo"><i style={{ background: (vMap[alvo.vinculoId] || {}).cor || "#94A3B8" }} /><span><b>{nomeDe(alvo)}</b><small>{diaRot(alvo.date)}{alvo.periodo ? " · " + alvo.periodo : ""} · {fmtBRL(liqAlvo)}</small></span>{r.cands.length > 1 && <button type="button" className="link-btn" onClick={() => setR((x) => ({ ...x, alvo: null, valor: 0 }))}>trocar</button>}</div>
                  : r.cands.length ? <div className="fala-esc" id="voz-escolha"><span>Qual plantão?</span>{r.cands.map((id) => { const s = shifts.find((x) => x.id === id); return s ? <button key={id} type="button" onClick={() => setR((x) => ({ ...x, alvo: id, valor: 0 }))}>{linhaPl(s)}</button> : null; })}</div> : null}
                {r.acao === "passar" && alvo && <div className="fala-nota">Sai da agenda e dos recebimentos.</div>}
                {r.acao === "vista" && alvo && (
                  <>
                    <div className="fala-nota">Continua na agenda, marcado como passado à vista. Sai do seu mês o valor abaixo.</div>
                    <label className="fala-l"><span>Saída de hoje (R$)</span><MoneyInput id="voz-saida" value={r.valor || ""} onChange={(v) => setR((x) => ({ ...x, valor: Number(v) || 0 }))} /></label>
                  </>
                )}
                {r.acao === "mudar" && mudaTxt.map((x) => <div key={x} className="fala-muda">{x}</div>)}
              </>
            )}
            {r.acao === "despesa" && (
              <>
                <label className="fala-l"><span>Com o quê</span><input type="text" id="voz-desc" value={r.desc} maxLength={60} onChange={(e) => setR((x) => ({ ...x, desc: e.target.value }))} /></label>
                <label className="fala-l"><span>Valor (R$)</span><MoneyInput id="voz-valor" value={r.valor || ""} onChange={(v) => setR((x) => ({ ...x, valor: Number(v) || 0 }))} /></label>
                <div className="fala-2">
                  <label className="fala-l"><span>Dia</span><input type="date" id="voz-dia" value={r.data} onChange={(e) => setR((x) => ({ ...x, data: e.target.value }))} /></label>
                  <label className="fala-l"><span>Categoria</span><select id="voz-cat" value={r.cat || guessExpCat(r.desc)} onChange={(e) => setR((x) => ({ ...x, cat: e.target.value }))}>{EXP_CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
                </div>
                <div className="fala-chips"><button type="button" className={`preset-btn ${r.pago ? "on" : ""}`} aria-pressed={r.pago} onClick={() => setR((x) => ({ ...x, pago: true }))}>Já paguei</button><button type="button" className={`preset-btn ${!r.pago ? "on" : ""}`} aria-pressed={!r.pago} onClick={() => setR((x) => ({ ...x, pago: false }))}>Ainda vou pagar</button></div>
              </>
            )}
            {falta && <div className="fala-falta" id="voz-falta">{falta}</div>}
            <div className="fz-btns">
              <button type="button" className="btn btn-primary" id="voz-ok" disabled={!!falta} onClick={confirmar}><IconCheck size={15} color="#fff" /> Confirmar</button>
              <button type="button" className="btn btn-ghost" id="voz-outra" onClick={() => { setR(null); setTxt(""); setErro(""); campo.current && campo.current.focus(); }}>Outra frase</button>
            </div>
          </div>
        )}
        {resposta && <div className="fz-btns"><button type="button" className="btn btn-ghost" id="voz-outra" onClick={() => { setR(null); setTxt(""); campo.current && campo.current.focus(); }}>Outra pergunta</button></div>}
        {!r && historico.length > 0 && (
          <div className="fala-hist">
            <button type="button" className="link-btn" id="voz-hist-bt" aria-expanded={verHist} onClick={() => setVerHist(!verHist)}>Feito por voz ({historico.length})</button>
            {verHist && historico.slice(0, 10).map((h) => <div key={h.em} className="fala-hi"><small>{fmtDatePt(String(h.em).slice(0, 10)).slice(0, 5)} · “{h.frase}”</small><span>{h.feito}</span></div>)}
          </div>
        )}
      </div>
    </div>
  );
}
