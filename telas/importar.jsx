// ImportTab: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { parseTabelaFatura, parseFaturaFoto, refData, pdfEmFotos, ehPlanilha, textoDe, abrirContato, adiantarLeitorFoto, CRIPTO_MAP, ehCodigo, semCodigos, mesmaLoja, TEAL, addDaysIso, EXP_CATS, chaveLoja, catCompra, catDoBanco, guessExpCat, ehRendaFixa, fmtUSD, computePortfolio, ASSET_DB, ASSET_NAME, stripAcc, parseAmountBR, parseOFX, SALDO_ANTERIOR_RE, parseCSV, parseStatementLines, faturaInfo, guessYear, pdfToLines, readTextSmart, fileToTables, normH, excelDate, numB3, tickerFrom, cleanTicker, b3Category, findB3Header, CARD_PAY_RE, INVEST_RE, pad, todayStr, fmtBRL, fmtDatePt, IconUpload, fmtQty, AJUDA, Kpi, juntarConfig, juntar3, ProIc, lerPrint, provLiquido, calcProventos, resultadoVendas, impostoVendas, notaIso, tickerValido, parseNotaCorretagem, separarNegocios, chaveRF, chavesRF } from "../app.jsx";

function parseB3Tables(tables) {
  const out = []; const info = { proventos: 0, eventos: [], outros: 0, tipos: [] };
  const addTipo = (t) => { if (!info.tipos.includes(t)) info.tipos.push(t); };
  tables.forEach(({ name, rows }) => {
    const hi = findB3Header(rows); if (hi < 0) return;
    const H = rows[hi].map(normH);
    const col = (...names) => { for (const n of names) { const i = H.findIndex((h) => h === n); if (i >= 0) return i; } for (const n of names) { const i = H.findIndex((h) => h.startsWith(n)); if (i >= 0) return i; } return -1; };
    const data = rows.slice(hi + 1).filter((r) => r && r.some((c) => String(c).trim() !== ""));
    const cES = col("entrada/saida"), cMov = col("movimentacao"), cProd = col("produto"), cDataNeg = col("data do negocio"), cTipoMov = col("tipo de movimentacao");
    const cCod = col("codigo de negociacao"), cQtd = col("quantidade"), cPreco = col("preco unitario", "preco"), cValOp = col("valor da operacao", "valor"), cData = col("data");
    if (cES >= 0 && cMov >= 0 && cProd >= 0) {
      addTipo("Movimentação");
      data.forEach((r) => {
        const mov = normH(r[cMov]); const es = normH(r[cES]); const prod = String(r[cProd] || "").trim();
        if (!mov || /excluido|cancelado/.test(mov)) return;
        if (/^(dividendo|juros sobre capital|rendimento)/.test(mov)) { info.proventos++; return; }
        if (/^(desdobro|grupamento|bonificacao|fracao|leilao de fracao|direito|cessao|amortizacao|incorporacao)/.test(mov)) { info.eventos.push(`${prod.split(" - ")[0]}: ${String(r[cMov]).trim()} em ${fmtDatePt(excelDate(r[cData]) || "")}`); return; }
        let side = null;
        if (/^(transferencia - liquidacao|compra|venda|aplicacao|resgate|vencimento)/.test(mov)) side = es.startsWith("cred") ? "compra" : es.startsWith("deb") ? "venda" : null;
        if (!side) { info.outros++; return; }
        const date = excelDate(r[cData]); const qty = numB3(r[cQtd]); const price = numB3(r[cPreco]); let val = numB3(r[cValOp]);
        const tk = tickerFrom(prod); const cat = b3Category(tk, name, prod);
        if (isNaN(val) && !isNaN(qty) && !isNaN(price)) val = qty * price;
        if (!date || isNaN(val) || val === 0) { info.outros++; return; }
        const isRF = cat === "Renda Fixa" || !tk;
        out.push({ kind: "trade", src: "mov", date, ticker: isRF ? prod : tk, name: isRF ? "" : prod.split(" - ").slice(1).join(" - ").trim(), category: isRF ? "Renda Fixa" : cat, side,
          qty: !isRF && !isNaN(qty) ? Math.abs(qty) : 0, price: !isRF && !isNaN(price) ? price : 0, amount: Math.abs(val) });
      });
      return;
    }
    if (cDataNeg >= 0 && cCod >= 0 && cTipoMov >= 0) {
      addTipo("Negociação");
      data.forEach((r) => {
        const tipo = normH(r[cTipoMov]); const side = tipo.startsWith("compra") ? "compra" : tipo.startsWith("venda") ? "venda" : null;
        if (!side) return;
        const tk = cleanTicker(r[cCod]); const qty = numB3(r[cQtd]); const price = numB3(r[cPreco]); let val = numB3(r[cValOp]);
        if (isNaN(val) && !isNaN(qty) && !isNaN(price)) val = qty * price;
        const date = excelDate(r[cDataNeg]);
        if (!date || !tk || isNaN(qty) || qty <= 0 || isNaN(val)) return;
        out.push({ kind: "trade", src: "neg", date, ticker: tk, name: "", category: b3Category(tk, name, ""), side, qty, price: isNaN(price) ? val / qty : price, amount: Math.abs(val) });
      });
      return;
    }
    const cFech = col("preco de fechamento"), cVals = ["valor atualizado", "valor liquido", "valor bruto"].flatMap((n) => H.map((h, i) => (h.startsWith(n) ? i : -1)).filter((i) => i >= 0)), cVal = cVals.length ? cVals[0] : -1, cAplic = col("valor aplicado");
    if (cQtd >= 0 && (cFech >= 0 || cVal >= 0) && (cProd >= 0 || cCod >= 0)) {
      addTipo("Posição");
      data.forEach((r) => {
        const prod = cProd >= 0 ? String(r[cProd] || "").trim() : "";
        if (/^total/i.test(prod) || (!prod && (cCod < 0 || !String(r[cCod] || "").trim()))) return;
        const tk = cCod >= 0 && String(r[cCod] || "").trim() ? cleanTicker(r[cCod]) : tickerFrom(prod);
        const cat = b3Category(tk, name, prod);
        const qty = numB3(r[cQtd]); const price = cFech >= 0 ? numB3(r[cFech]) : NaN; let value = cVals.map((i) => numB3(r[i])).find((v) => v > 0); if (value === undefined) value = NaN; // o CDB vem com "-" no valor de mercado (MTM) e o valor na curva
        if (isNaN(value) && !isNaN(qty) && !isNaN(price)) value = qty * price;
        if (isNaN(value) || value <= 0) { if (prod && !(qty === 0)) info.semValor = (info.semValor || []).concat(prod.slice(0, 50)); return; }
        const applied = cAplic >= 0 ? numB3(r[cAplic]) : NaN;
        if (cat === "Renda Fixa" || !tk) out.push({ kind: "pos", ticker: prod || tk, name: "", category: "Renda Fixa", qty: 0, price: 0, value, applied: isNaN(applied) ? null : applied });
        else out.push({ kind: "pos", ticker: tk, name: prod.split(" - ").slice(1).join(" - ").trim(), category: cat, qty: isNaN(qty) ? 0 : qty, price: isNaN(price) ? (qty > 0 ? value / qty : 0) : price, value });
      });
    }
  });
  const agg = {}; const res = [];
  out.forEach((r) => {
    if (r.kind !== "pos") { res.push(r); return; }
    const k = r.category + "|" + r.ticker;
    if (agg[k]) { agg[k].qty += r.qty; agg[k].value += r.value; if (r.applied) agg[k].applied = (agg[k].applied || 0) + r.applied; }
    else { agg[k] = { ...r }; res.push(agg[k]); }
  });
  return { rows: res, info };
}

// ================= leitura de carteira e de notas em qualquer formato =================
// Funciona com texto de PDF, de print (lido no aparelho), de planilha ou colado.
// "loc" é o jeito de escrever números: "br" (1.234,56) ou "us" (1,234.56).
function detectLoc(txt) {
  const t = String(txt || "");
  const br = (t.match(/\d\.\d{3},\d{1,2}(?!\d)/g) || []).length * 3 + (t.match(/\d,\d{2}(?![\d.,])/g) || []).length;
  const us = (t.match(/\d,\d{3}\.\d{1,2}(?!\d)/g) || []).length * 3 + (t.match(/\d\.\d{2}(?![\d.,])/g) || []).length;
  return us > br ? "us" : "br";
}

function numLoc(raw, loc) {
  if (typeof raw === "number") return raw;
  let s = String(raw || "").replace(/[^\d.,\-]/g, "");
  if (!/\d/.test(s)) return NaN;
  const neg = /-/.test(s); s = s.replace(/-/g, "");
  if (s.includes(".") && s.includes(",")) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    s = (loc === "us" && /^\d{1,3}(,\d{3})+$/.test(s)) ? s.replace(/,/g, "") : (s.split(",").length > 2 ? s.replace(/,/g, "") : s.replace(",", "."));
  } else if (s.includes(".")) {
    if (s.split(".").length > 2 || (loc === "br" && /^\d{1,3}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, "");
  }
  const n = Number(s); return isNaN(n) ? NaN : (neg ? -n : n);
}

const NUM_RE = /-?\d[\d.,]*/g;

const numsOf = (l, loc) => (String(l).match(NUM_RE) || []).map((t) => numLoc(t.replace(/[.,]$/, ""), loc)).filter((n) => !isNaN(n));

const US_STOP = new Set("US USD BRL COM INC CORP CO LTD PLC ETF ADR CL THE AND OF DE DA DO DOS DAS EM RS SA ON PN PNA PNB UNT CI FII PM QTD EUA TOTAL CASH BUY SELL AGENCY NA SHS REIT LP LLC HOLDINGS GROUP TRUST FUND CLASS SPDR VANGUARD ISHARES AJUDA ATIVOS VALOR SUAS ACOES MINHA DETALHES CARTEIRA MERCADO ABERTO NEGOCIAR COMPRAR VENDER".split(" "));

// código da B3 com correção de leitura de print (O→0, I→1…) e conferência na lista de ativos
function tickerBR(tok) {
  const m = String(tok || "").toUpperCase().match(/^([A-Z0-9]{4})([0-9OILSB]{1,2})F?$/);
  if (!m) return "";
  const cru = m[1] + m[2]; if (/\d/.test(m[1]) && ehCodigo(cru)) return cru; // B3SA3, B5P211…
  const letras = m[1].replace(/0/g, "O").replace(/1/g, "I").replace(/5/g, "S").replace(/8/g, "B");
  if (!/^[A-Z]{4}$/.test(letras)) return "";
  const suf = m[2].replace(/[OQ]/g, "0").replace(/[IL]/g, "1").replace(/S/g, "5").replace(/B/g, "8");
  const t = letras + suf;
  if (ASSET_NAME[t]) return t;
  const cands = ASSET_DB.filter((a) => a.t.startsWith(letras) && a.t.slice(4).startsWith(suf));
  if (cands.length === 1) return cands[0].t;
  // final lido como letra (29/12/2026): "BBASS" é BBAS3 (único da lista), e "cotas" ou "dados" não são papel (viravam COTA5, DADO5)
  if (/[A-Z]/.test(m[2])) { const mesmos = ASSET_DB.filter((a) => a.t.slice(0, 4) === letras); return mesmos.length === 1 && m[2].length === mesmos[0].t.length - 4 ? mesmos[0].t : ""; }
  return /^(3|4|5|6|7|8|11|12|13|3[1-9])$/.test(suf) ? t : "";
}

function acharTicker(linha, ext) {
  const toks = String(linha || "").replace(/[|•·,;:()]/g, " ").split(/\s+/).filter(Boolean);
  if (!ext) {
    for (const t of toks) { const k = tickerBR(t); if (k) return k; }
    // print: "IvvBi" vira IVVB11 quando a linha é curta
    if (toks.length <= 3) for (const t of toks) { const m = t.match(/^([A-Za-z]{4})([0-9OoIilLsSbB]{1,2})$/); if (m) { const k = tickerBR(m[1].toUpperCase() + m[2].toUpperCase()); if (k) return k; } }
    return "";
  }
  // exterior: códigos de 1 a 5 letras (ex.: AAPL, JPM, BRK.B)
  // linha com números: o código vem antes do primeiro número; sem números: linha curta, código no fim
  const iNum = toks.findIndex((t) => /\d/.test(t));
  const antes = iNum >= 0 ? toks.slice(0, iNum) : toks;
  const ok = (t) => /^[A-Z]{1,5}(\.[A-Z])?$/.test(t) && !US_STOP.has(t) && (t.length > 1 || antes.length === 1);
  if (iNum >= 0) { const c = antes.filter(ok); return c.length ? c[c.length - 1] : ""; }
  if (toks.length <= 2 && ok(toks[toks.length - 1])) return toks[toks.length - 1];
  if (toks.length === 1 && /^[A-Za-z]{2,5}$/.test(toks[0]) && !US_STOP.has(toks[0].toUpperCase()) && toks[0] !== toks[0][0].toUpperCase() + toks[0].slice(1).toLowerCase()) return toks[0].toUpperCase();
  return "";
}

// nome de um título de renda fixa numa linha do print (ex.: "Tesouro Selic 2031", "CDB Banco X 110% CDI")
function nomeRendaFixa(linha) {
  const l = String(linha || "");
  const m = l.match(/\btesouro\s+(selic|ipca\s*\+?|prefixado|educa\s*\+?|renda\s*\+?|igp-?m\s*\+?)(\s+com\s+juros\s+semestrais)?(\s+aposentadoria\s+extra)?(?:\s+(20\d{2}))?/i);
  if (m) {
    const fam = { selic: "Selic", prefixado: "Prefixado" }[m[1].toLowerCase()] || m[1].replace(/\s+/g, "").replace(/\+?$/, "+").replace(/^ipca/i, "IPCA").replace(/^educa/i, "Educa").replace(/^renda/i, "Renda").replace(/^igp-?m/i, "IGPM");
    return ["Tesouro", fam, m[2] ? "com Juros Semestrais" : "", m[3] ? "Aposentadoria Extra" : "", m[4] || ""].filter(Boolean).join(" ");
  }
  const o = l.match(/^\s*(cdb|lci|lca|lc|cri|cra|deb[eê]ntures?)\b(.*)$/i);
  if (o) { const n = (o[1].toUpperCase() + o[2].replace(/(R\$|US\$)\s*-?[\d.,]+/g, " ").replace(DINHEIRO, " ")).replace(/\s+/g, " ").trim().replace(/^DEB[EÊ]NTURES?/i, "Debênture"); if (n.length >= 3) return n.slice(0, 60); }
  return "";
}

const LBL = {
  qty: /quantidade|\bqtde?\b|\bcotas\b|\bshares\b|quantity/i,
  pm: /pre[cç]o m[eé]dio|custo m[eé]dio|\bp\.?m\.?\b|average|avg/i,
  price: /pre[cç]o atual|pre[cç]o do ativo|cota[cç][aã]o|[uú]ltimo pre[cç]o|last price|current price/i,
  value: /^posi[cç][aã]o\b|^saldo\b(?!\s+(?:em conta|dispon))|posi[cç][aã]o atual|valor atual|saldo atual|market value|valor de mercado|valor bruto|saldo bruto|valor l[ií]quido|saldo l[ií]quido/i,
  inv: /valor investido|valor aplicado|\baplicado\b|\binvestido\b|custo total|total investido|cost basis|investimento inicial|valor da aplica[cç][aã]o/i,
};

// "1.300 ações", "50 cotas", "10 shares": o número vem antes da palavra
const QTD_ANTES = /(?:^|\s)(\d[\d.,]*)\s*(?:a[cç][oõ]es|a[cç][aã]o|cotas?|unidades?|shares?)\b/i;
const DINHEIRO = /(?:R\$\s*)?-?\d{1,3}(?:\.\d{3})*,\d{2}(?![\d%])/g;
const GANHO_RF = /^(?:rendimento|rendeu|rendendo|lucro|ganho|rentabilidade)\b/i;
const CRIPTO_RE = /\b(bitcoin|btc|ethereum|ether|eth)\b/i;
// todos os rótulos da linha com o número de cada um ("Quantidade 1.300 · Preço médio R$ 10,02")
function rotulosDaLinha(l, loc) {
  const ach = Object.keys(LBL).map((k) => { const m = l.match(LBL[k]); return m ? { k, i: m.index, f: m.index + m[0].length } : null; }).filter(Boolean).sort((a, b) => a.i - b.i || b.f - a.f).filter((x, n, a) => !n || x.i >= a[n - 1].f);
  const nums = (t) => numsOf(semCodigos(t).replace(/\(\s*-?[\d.,]+%\s*\)/g, " ").replace(/-?[\d.,]+%/g, " "), loc);
  const out = ach.map((x, n) => ({ k: x.k, v: nums(l.slice(x.f, n + 1 < ach.length ? ach[n + 1].i : undefined))[0] }));
  if (out.length === 1 && out[0].v === undefined) out[0].v = nums(l)[0];
  return out.filter((x) => x.v !== undefined);
}
// fundo numa lista simples (nome e valor, sem "Fundo - Pós-Fixado"): só quando o nome tem cara de fundo
function nomeFundo(l) {
  if (/imobili/i.test(l) || !(FUNDO_SIGLA.test(l) || /^fundo\s+(?!de\s+(?:invest|reserva)|imobili)[A-Za-zÀ-ú]{3}/i.test(l))) return "";
  const n = l.replace(DINHEIRO, " ").replace(/[-+]?\d+(?:,\d+)?\s?%/g, " ").replace(/\s+/g, " ").trim().replace(/^[^A-Za-zÀ-ú0-9]+|[^A-Za-zÀ-ú0-9)]+$/g, "");
  return n.length >= 6 ? n.slice(0, 60) : "";
}

const temData = (l) => /\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b/.test(l);

// Cartões da corretora com o saldo de cada aplicação (ex.: app da XP):
//  - lista de renda fixa: título, "Saldo R$ x", "Rendimento R$ y", "Vencimento dd/mm/aaaa";
//  - lista de fundos de investimento: nome do fundo, "Fundo - Pós-Fixado", "Saldo", "Saldo líquido", "Rendimento";
//  - tela de um título só: nome grande, "Saldo a mercado" (ou "Saldo"), "Valor aplicado", "Vencimento";
//  - tela de um fundo só: "Fundos de investimento" no topo, nome grande, a classe ("Renda Fixa"), "Saldo", "Valor aplicado" (sem vencimento).
// Devolve [{ ticker: nome (título com o ano), rf: true, cat: "Fundos" (só fundo), saldo, ganho, inv, venc, semNome }]
// linha do tipo, logo abaixo do nome: "Tesouro Direto - Inflação", "Fundo - Pós-Fixado", "CDB - Prefixado"…
const CARTAO_TIPO = /^([A-Za-zÀ-ú]+(?:\s+[A-Za-zÀ-ú]+){0,2})\s*[-–—]\s*(?:p[oó]s[\s-]?fixad|pr[eé][\s-]?fixad|infla[cç][aã]o|multimercado|a[cç][oõ]es|internacional|cambial|renda\s+fixa|h[ií]brid)\S*\s*$/i;
const CARTAO_FUNDO = /^(?:fundos?(?!\s+imobili)|previd[eê]ncia)\b/i;
// linhas que nunca são o nome da aplicação
const CARTAO_ROTULO = /^(saldo|rendimento|rentabilidade|vencimento|cotiza|liquida|resgat|investir|aplicar|risco|atualizado|total\b|considera|meus\s+ativos|valor\s*aplicado|valor\s*investido)|R\s?\$|\bativo\(s\)|encontrad/i;
// tela de um fundo só: o título do topo, a linha da classe e as siglas que só nome de fundo tem
const FUNDO_TOPO = /^\W*(?:\S{1,3}\s+){0,2}(?:fundos?\s*de\s*[il1]nvestimentos?|previd[eê]ncia(?:\s+privada)?)(?:\s+\S{1,3}){0,3}\s*$/i;
const FUNDO_CLASSE = /^(?:renda\s*fixa|multimercados?|a[cç][oõ]es|infla[cç][aã]o|p[oó]s[\s-]?fixad[oa]|pr[eé][\s-]?fixad[oa]|cambial|internacional|h[ií]brido|cr[eé]dito\s+privado|alternativos?|pgbl|vgbl)$/i;
const FUNDO_SIGLA = /\b(?:FIC|FIF|FIM|FIA|FIRF|FIDC|FICFIM|FICFIF)\b/;
// a leitura da foto às vezes põe um resto de ícone antes do rótulo ("x Saldo a mercado", "(CS Vencimento")
const semLixoRotulo = (l) => l.replace(/^(?:\S{1,4}\s+){1,2}(?=(?:saldo|rendimento|vencimento|valor\s*aplicado|valor\s*investido)\b)/i, "");
// A leitura da foto erra uma letra aqui e ali, e cada celular erra num lugar ("Satdo", "WValoraplicado", "R5 1.200,00"), ou põe o
// valor na linha de baixo do rótulo. Antes de procurar os cartões, os rótulos voltam a ser os certos e cada um fica com o seu valor.
const CARTAO_ROT = [["saldo", "Saldo", 1], ["valoraplicado", "Valor aplicado", 2], ["valorinvestido", "Valor investido", 2], ["rendimento", "Rendimento", 1], ["vencimento", "Vencimento", 1]];
const distLetras = (a, b) => { let v = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = n; } return v[b.length]; };
const CARTAO_VALOR = /^\W*(?:[▲▼▴▾+-]\s*)?R\$\s*-?\s*\d{1,3}(?:\.?\d{3})*,\d{2}\W*$/, CARTAO_DATA = /^\W*\d{2}\/\d{2}\/\d{4}\W*$/;
function arrumaCartoes(linhas) {
  const ls = linhas.map((bruta) => {
    const l = bruta.replace(/^total\s+(investido|aplicado)\b/i, "Valor $1").replace(/\bR\s?[$S§5s]\s?(?=[-−]?\s?\d{1,3}(?:\.\d{3})*,\d{2}(?!\d))/g, "R$ ");
    if (CARTAO_ROTULO.test(semLixoRotulo(l).replace(/R\s?\$.*$/, ""))) return l;
    // só mexe em linha que é rótulo + valor (ou data), ou o rótulo sozinho
    const m = l.match(/^(.*?)((?:[▲▼▴▾+-]\s*)?R\$.*|\d{2}\/\d{2}\/\d{4}.*)?$/), txt = stripAcc(m[1].toLowerCase()).replace(/[^a-z]/g, "");
    if (txt.length < 4 || txt.length > 20) return l;
    let melhor = null;
    CARTAO_ROT.forEach(([alvo, certo, max]) => { for (let ini = 0; ini <= 4; ini++) for (let tam = alvo.length - 1; tam <= alvo.length + 1; tam++) { if (ini + tam > txt.length || txt.length - ini - tam > 2) continue; const d = distLetras(txt.slice(ini, ini + tam), alvo); if (d <= max && (!melhor || d < melhor.d)) melhor = { d, certo }; } });
    // sem valor na linha, só quando a palavra veio quase igual e sozinha (para não trocar um nome)
    if (!melhor || (!m[2] && (melhor.d > 1 || txt.length > melhor.certo.replace(/ /g, "").length + 1))) return l;
    return melhor.certo + (m[2] ? " " + m[2] : "");
  });
  const usada = new Set();
  ls.forEach((l, i) => {
    const r = semLixoRotulo(l), data = /^vencimento\W*$/i.test(r);
    if (!data && !/^(?:saldo(?:\s+a\s+mercado|\s+l[ií]quido)?|valor\s*aplicado|valor\s*investido|rendimento)\W*$/i.test(r)) return;
    for (let k = i + 1; k < ls.length && k <= i + 4; k++) if (!usada.has(k) && (data ? CARTAO_DATA : CARTAO_VALOR).test(ls[k])) { usada.add(k); ls[i] = r.replace(/\W+$/, "") + " " + ls[k].trim(); break; }
  });
  return ls.filter((_, i) => !usada.has(i));
}
const temCartoes = (texto) => /\bsaldo\b/i.test(texto) && (/vencimento|valor\s*(?:aplicado|investido)/i.test(texto) || String(texto || "").split(/\r?\n/).some((l) => { const m = l.trim().match(CARTAO_TIPO); return m && CARTAO_FUNDO.test(m[1]); }));
function lerRendaFixaCartoes(linhas, loc) {
  const out = []; let cur = null;
  const din = (l) => { const m = l.match(/R\s?\$\s*-?\s*[\d][\d.,]*/); return m ? numLoc(m[0].replace(/[^\d.,]/g, ""), loc) : null; };
  const codigo = (l) => { const m = l.match(/^(NTN-?\s?[A-Z]\s?\d?|LTN|LFT)\b/i); if (!m) return ""; const c = m[1].toUpperCase().replace(/\s+/g, "").replace(/^NTN(?!-)/, "NTN-"); return c + (c === "NTN-B" && /\bprinc/i.test(l) ? " Principal" : ""); };
  const anoDe = (l) => (String(l).match(/\b(20\d{2})\b/) || ["", ""])[1];
  // nome escrito na tela, sem o resto de ícone que a leitura deixa no fim (ex.: "… RL ” Õ")
  const limpaNome = (l) => { let t = String(l || "").replace(/[“”"'`´‘’«»<>|•·€]+/g, " ").replace(/\s+/g, " ").trim(); for (let k = 0; k < 2; k++) { const n = t.replace(/\s+\S$/, ""); if (n === t) break; t = n; } return t.replace(/^[^A-Za-zÀ-ú0-9]+/, "").slice(0, 60).trim(); };
  const serveNome = (bruta) => { const n = limpaNome(bruta); return n.length >= 4 && /[A-Za-zÀ-ú]{3}/.test(n) && !CARTAO_ROTULO.test(String(bruta || "").trim()) && !CARTAO_TIPO.test(String(bruta || "").trim()); };
  // tela de um título só (sem a linha do tipo): se o nome grande não foi lido, o cartão entra mesmo assim, para a pessoa escrever o nome
  const umSo = !linhas.some((l) => CARTAO_TIPO.test(l)) && linhas.some((l) => /saldo\s+a\s+mercado|valor\s*(?:aplicado|investido)/i.test(l));
  // fundo sozinho na tela: o nome fica entre o topo e a classe/risco/saldo; sem o topo (print cortado), vale a linha com sigla de fundo
  let fundoSo = null;
  if (umSo) {
    const ate = linhas.findIndex((l) => /^saldo\b/i.test(semLixoRotulo(l))), antes = linhas.slice(0, ate < 0 ? 0 : ate);
    const topo = antes.findIndex((l) => FUNDO_TOPO.test(l));
    const de = topo >= 0 ? topo + 1 : antes.findIndex((l) => FUNDO_SIGLA.test(l));
    if (de >= 0) {
      const partes = [];
      for (let k = de; k < antes.length && partes.length < 3; k++) {
        if (FUNDO_CLASSE.test(limpaNome(antes[k])) || /\brisco\s*(?:baixo|m[eé]dio|alto)/i.test(antes[k])) break;
        if (serveNome(antes[k])) partes.push(limpaNome(antes[k]));
      }
      fundoSo = { nome: partes.join(" ").slice(0, 60).trim(), li: de, cat: "Fundos" };
    }
  }
  const fecha = () => {
    const saldo = cur ? cur.saldo || cur.liq || 0 : 0;
    if (cur && saldo > 0 && (cur.nome || cur.venc || cur.inv > 0 || (cur.tipo && cur.ganho !== undefined))) {
      let nome = cur.nome || (cur.cat === "Fundos" ? "Fundo de investimento" : "Renda fixa");
      const ano = cur.venc ? cur.venc.slice(0, 4) : cur.ano || "";
      if (cur.cat !== "Fundos" && !/20\d{2}/.test(nome) && ano) nome += " " + ano;
      if (!cur.nome) { const iguais = out.filter((o) => o.semNome && o.ticker.replace(/ \(\d+\)$/, "") === nome).length; if (iguais) nome += " (" + (iguais + 1) + ")"; }
      const temInv = cur.inv > 0;
      const ganho = temInv ? Math.round((saldo - cur.inv) * 100) / 100 : Number(cur.ganho) || 0;
      out.push({ ticker: nome, rf: true, ...(cur.cat ? { cat: cur.cat } : {}), saldo, value: saldo, ganho, ...(temInv || cur.ganho !== undefined ? { inv: temInv ? cur.inv : Math.round((saldo - ganho) * 100) / 100 } : { semInv: true }), ...(cur.venc ? { venc: cur.venc } : {}), ...(cur.nome ? {} : { semNome: true }) });
    }
    cur = null;
  };
  linhas.forEach((bruta, li) => {
    const tp = bruta.match(CARTAO_TIPO);
    if (tp) {
      if (/imobili/i.test(tp[1])) return; // fundo imobiliário tem código da bolsa: é lido pela leitura normal
      const fundo = CARTAO_FUNDO.test(tp[1]);
      // título já reconhecido nas linhas de cima ("Tesouro Selic 2029", "NTN-B1"…): a linha do tipo só passa
      if (!fundo && cur && !cur.saldo && !cur.liq && li - cur.li <= 2) return;
      // senão, o nome é a linha de cima (o de fundo é sempre texto livre); nome comprido pode quebrar em duas linhas
      let nome = li > 0 && serveNome(linhas[li - 1]) ? limpaNome(linhas[li - 1]) : "";
      if (nome && nome.length <= 24 && li > 1 && serveNome(linhas[li - 2]) && (limpaNome(linhas[li - 2]).match(/(?:^|\s)[A-ZÀ-Ú][A-Za-zÀ-ú]{2,}/g) || []).length >= 2) nome = (limpaNome(linhas[li - 2]) + " " + nome).slice(0, 60).trim();
      fecha();
      cur = { nome, li, tipo: true, ...(fundo ? { cat: "Fundos" } : {}) };
      return;
    }
    const nm = fundoSo || /tesouro direto\s*[-–]/i.test(bruta) ? "" : nomeRendaFixa(bruta) || codigo(bruta);
    if (nm) { fecha(); cur = { nome: nm, li, ano: anoDe(bruta) }; return; }
    const l = semLixoRotulo(bruta);
    if (/^saldo\s+l[ií]quido\b/i.test(l)) { const v = din(l); if (cur && v > 0 && !cur.liq) cur.liq = v; return; }
    if (/^saldo\b/i.test(l)) {
      const v = din(l); if (!(v > 0)) return;
      if (!cur && umSo) cur = fundoSo ? { ...fundoSo } : { nome: "", li };
      if (cur && !cur.saldo) cur.saldo = v; // "Saldo" (bruto) vem antes do "Saldo líquido"; vale o primeiro
      return;
    }
    if (!cur) return;
    if (!cur.saldo && /juros\s+semestrais/i.test(l) && !/semestrais/i.test(cur.nome)) { const a = (l.match(/20\d{2}/) || [""])[0]; cur.nome = (cur.nome.replace(/\s+20\d{2}$/, "") + " com Juros Semestrais " + a).trim(); cur.li = li; return; }
    if (/^valor\s*(aplicado|investido)\b/i.test(l)) { const v = din(l); if (v > 0 && !cur.inv) cur.inv = v; return; }
    if (/^rendimento\b/i.test(l)) { const v = din(l); if (v !== null && cur.ganho === undefined) cur.ganho = /[-−▼▾]\s*R\s?\$|R\s?\$\s*-/.test(l) || /^rendimento\s+[vyw]\s+R\s?\$/i.test(l) ? -v : v; return; }
    if (/^vencimento\b/i.test(l)) { const m = l.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (m) cur.venc = `${m[3]}-${m[2]}-${m[1]}`; if (cur.saldo || cur.liq) fecha(); }
  });
  fecha();
  return out;
}

// Lê a carteira: devolve [{ticker, qty, pm, price, value, inv}]
function lerCarteiraTexto(texto, ext) {
  let semNome = [];
  const arrumadas = ext ? [] : arrumaCartoes(String(texto || "").split(/\r?\n/).map((l) => l.replace(/[|_]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean));
  if (!ext && temCartoes(arrumadas.join("\n"))) {
    const cartoes = lerRendaFixaCartoes(arrumadas, detectLoc(texto));
    if (cartoes.some((c) => !c.semNome)) return cartoes;
    semNome = cartoes; // só cartões sem nome lido: valem se a leitura normal, abaixo, não achar nada
  }
  const linhas = String(texto || "").split(/\r?\n/).map((l) => l.replace(/[|_]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const loc = detectLoc(texto);
  const mapa = {}; const ordem = [], repetidos = [];
  const pega = (tk) => { if (!mapa[tk]) { mapa[tk] = { ticker: tk }; ordem.push(tk); } return mapa[tk]; };
  const put = (r, k, v) => { if (v > 0 && !(r[k] > 0)) r[k] = v; };
  const temMedio = /m[eé]dio|average/i.test(texto) && !/market value|pre[cç]o atual|cota[cç][aã]o/i.test(texto);
  let atual = null, desde = 0, caixinhas = false; const soNome = [];
  const reais = (l) => (l.match(DINHEIRO) || []).map((m) => numLoc(m.replace(/[^\d.,]/g, ""), "br")).filter((v) => v > 0);
  linhas.forEach((l, li) => {
    const deRF = atual && atual.rf; // "Vence em 10/05/2028  +R$ 500,00": a data é do título, não de uma compra
    if (/^(BUY|SELL|COMPRA|VENDA)\b/i.test(l) || (temData(l) && !(deRF && /venc/i.test(l)) && !(!ext && nomeRendaFixa(l)))) { atual = null; return; }
    if (deRF && /venc/i.test(l)) { const dv = l.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (dv && !atual.venc) atual.venc = `${dv[3]}-${dv[2]}-${dv[1]}`; }
    if (deRF && li !== desde && atual.ganho === undefined && !(atual.inv > 0)) {
      const g = l.match(/([+\-−])\s*R\$\s*(\d[\d.]*,\d{2})/) || (GANHO_RF.test(l) ? [0, /[-−▼▾]/.test(l) ? "-" : "+", (l.match(/\d[\d.]*,\d{2}(?!\s?%)/) || [])[0]] : null);
      if (g && g[2]) { atual.ganho = numLoc(g[2], "br") * (g[1] === "+" ? 1 : -1); return; }
    }
    if (atual && li - desde > 9) atual = null;
    const tk = acharTicker(l, ext);
    const lbl = Object.keys(LBL).find((k) => LBL[k].test(l));
    if (!ext && !tk && /^\W*(?:minhas?\s+|meus?\s+)?(?:caixinhas?|cofrinhos?|porquinhos?)\W*$/i.test(l)) { caixinhas = true; atual = null; return; }
    let rfN = !ext && !tk ? (/^\W*(tesouro|cdb|lci|lca|lc|cri|cra|deb[eê]nt)/i.test(l) || !lbl ? nomeRendaFixa(l) : "") : "", fundo = "";
    if (!rfN && !ext && !tk && !lbl) rfN = fundo = nomeFundo(l);
    if (!rfN && caixinhas && !tk && !lbl) { const m = l.match(/^(.*?[A-Za-zÀ-ú]{3}.*?)\s+R\$\s*\d[\d.]*,\d{2}$/); if (m && !GANHO_RF.test(m[1]) && !/^total/i.test(m[1])) rfN = "Caixinha " + m[1].replace(/^[^A-Za-zÀ-ú0-9]+/, "").slice(0, 50); }
    const cr = !ext && !tk && !rfN ? l.match(CRIPTO_RE) : null;
    if (cr) {
      const r = pega(/^b/i.test(cr[1]) ? "BTC" : "ETH"); r.cat = "Cripto"; atual = r; desde = li;
      const q = l.match(/(\d[\d.,]*)\s*(?:btc|eth)\b/i) || l.match(/\b(?:btc|eth)\s*(0[.,]\d+)/i), qn = q ? Number(/[.,].*[.,]/.test(q[1]) ? numLoc(q[1], "br") : q[1].replace(",", ".")) : 0;
      put(r, "qty", qn); if (!lbl) put(r, "value", reais(l.replace(q ? q[0] : "", " "))[0]);
      if (!lbl) return;
    }
    if (rfN) {
      // título de renda fixa: os valores vêm nas linhas de baixo ("Valor investido", "Valor atual"); se vier um valor na mesma linha, é o atual
      // dois títulos com o mesmo nome na lista são duas aplicações (os valores se somam em juntarCarteira)
      let r = pega(rfN); if (r.value > 0 && reais(l).length && Math.abs(r.value - reais(l)[0]) > 0.005) { r = { ticker: rfN }; repetidos.push(r); }
      r.rf = true; if (fundo) r.cat = "Fundos"; atual = r; desde = li;
      const dv = l.match(/venc\S*\s+(\d{2})\/(\d{2})\/(\d{4})/i); if (dv) r.venc = `${dv[3]}-${dv[2]}-${dv[1]}`;
      let din = reais(l); if (din.length >= 3 && Math.abs(din[0] * din[1] - din[2]) <= din[2] * 0.01) din = din.slice(2); // quantidade × preço = valor
      const rot = lbl ? rotulosDaLinha(l, loc) : []; if (rot.length) { rot.forEach((x) => put(r, x.k, x.v)); return; }
      if (din.length === 1) put(r, "value", din[0]); else if (din.length >= 2) { put(r, "inv", din[0]); put(r, "value", din[1]); }
      return;
    }
    const ns = numsOf(semCodigos(l).replace(/\(\s*-?[\d.,]+%\s*\)/g, " ").replace(/-?[\d.,]+%/g, " "), loc);
    // o código e os rótulos na mesma linha ("ITSA4 Quantidade 1.300 PM 10,02"): os números são deste papel, não do de cima
    if (tk && lbl && (!ext || new RegExp("^" + tk.replace(".", "\\.") + "\\s+-?[\\d$U]").test(l))) { atual = pega(tk); desde = li; }
    if (atual && !atual.rf && atual.cat !== "Cripto") {
      const q = l.match(QTD_ANTES);
      if (q && !(tk && !lbl && tk !== atual.ticker)) {
        if (tk) { atual = pega(tk); desde = li; }
        put(atual, "qty", numLoc(q[1], loc));
        const resto = l.replace(q[0], " "), rs = rotulosDaLinha(resto, loc); rs.forEach((x) => { if (x.k !== "qty") put(atual, x.k, x.v); });
        if (!rs.length) { const d = (resto.match(/(?:US\$|R\$|\$)\s*\d[\d.,]*/) || [])[0]; if (d && tk) put(atual, "value", numLoc(d.replace(/[^\d.,]/g, ""), loc)); }
        return;
      }
    }
    if (tk && !lbl) {
      const r = pega(tk); atual = r; desde = li;
      const qj = l.match(QTD_ANTES); if (qj) { put(r, "qty", numLoc(qj[1], loc)); const d = (l.replace(qj[0], " ").match(/(?:US\$|R\$|\$)\s*\d[\d.,]*/) || [])[0]; if (d) put(r, "value", numLoc(d.replace(/[^\d.,]/g, ""), loc)); return; }
      // linha de tabela: código + números. Procura quantidade × preço = valor
      const nn = ns.filter((n) => n >= 0);
      let ok = false;
      for (let i = 0; i < Math.min(nn.length, 5) && !ok; i++) for (let j = 0; j < Math.min(nn.length, 6) && !ok; j++) for (let k = 0; k < Math.min(nn.length, 7) && !ok; k++) {
        if (i === j || j === k || i === k || !(nn[i] > 0 && nn[j] > 0 && nn[k] > 0)) continue;
        if (k > j && j > i - 1 && Math.abs(nn[i] * nn[j] - nn[k]) <= Math.max(0.02, nn[k] * 0.012)) { put(r, "qty", nn[i]); put(r, temMedio ? "pm" : "price", nn[j]); put(r, temMedio ? "inv" : "value", nn[k]); ok = true; }
      }
      // lista colada: só código e números (ex.: "ITSA4 1.300 11,17")
      const limpa = l.replace(/R\$|US\$|\$/g, " ").split(/\s+/).filter(Boolean).every((t) => /\d/.test(t) || acharTicker(t, ext) === tk || t.length <= 2);
      if (!ok && limpa && nn.length >= 2 && nn.length <= 3) { put(r, "qty", nn[0]); put(r, "pm", nn[1]); if (nn[2]) put(r, "price", nn[2]); }
      if (!ok && nn.length === 0) soNome.push(r);
      // só um valor em dinheiro ao lado do código: é o saldo (a quantidade costuma vir na linha de baixo)
      if (!ok && nn.length === 1 && /(?:US\$|R\$|\$)\s*\d/.test(l)) put(r, "value", nn[0]);
      return;
    }
    if (atual && lbl && ns.length) {
      rotulosDaLinha(l, loc).forEach((x) => put(atual, x.k, x.v));
    }
  });
  // lista do app (ex.: Nomad/Avenue): códigos numa coluna e "US$ valor / US$ rendimento" na outra
  const vazios = soNome.filter((r) => !(r.qty > 0) && !(r.value > 0));
  if (vazios.length) {
    const vals = [];
    const dinheiro = (m) => { let t = m.replace(/[^\d.,]/g, ""); if (loc === "br" && /^\d{1,3}\.\d{5}$/.test(t)) t = t.slice(0, -2).replace(".", "") + "," + t.slice(-2); return numLoc(t, loc); };
    linhas.forEach((l) => { const ms = l.match(/(?:US\$|R\$)\s*-?[\d][\d.,]*/g); if (ms && !Object.keys(LBL).some((k) => LBL[k].test(l))) ms.forEach((m) => vals.push({ v: dinheiro(m), neg: /[-−▼▾*]/.test(l) })); });
    if (vals.length === vazios.length * 2) vazios.forEach((r, i) => { r.value = vals[2 * i].v; const g = vals[2 * i + 1].v * (vals[2 * i + 1].neg ? -1 : 1); r.ganho = g; r.inv = Math.round((r.value - g) * 100) / 100; });
  }
  [...ordem.map((t) => mapa[t]), ...repetidos].forEach((r) => {
    if (r.rf) {
      // saldo de hoje e o que foi investido: com os dois, o rendimento aparece certo na carteira
      if (r.value > 0 && !(r.inv > 0) && r.ganho !== undefined && r.ganho < r.value) r.inv = Math.round((r.value - r.ganho) * 100) / 100;
      if (r.value > 0 && r.inv > 0) r.saldo = r.value;
    } else if (!ext && r.cat !== "Cripto" && r.qty > 0 && r.value > 0 && !(r.price > 0) && r.value / r.qty < 0.3) { r.price = r.value; delete r.value; } // o número ao lado do código era o preço de um papel, não o saldo
  });
  const achados = [...ordem.map((t) => mapa[t]), ...repetidos].filter((r) => r.qty > 0 || r.value > 0 || r.inv > 0 || r.pm > 0);
  return achados.length ? achados : semNome;
}

// Planilha qualquer: acha as colunas pelo nome
function lerCarteiraTabelas(tables, ext) {
  const out = []; out.fora = []; // fora: linhas com valor que o app não reconheceu (aparecem no aviso)
  const NOME = /c[oó]d|ativo|ticker|papel|s[ií]mbolo|symbol|produto|t[ií]tulo|investimento|^nome|^fundo|aplica[cç][aã]o/i, NAO = /valor|data|saldo|total|quant|pre[cç]o|tipo/i;
  (tables || []).forEach((tb) => {
    const rows = tb.rows || [];
    const temQ = (r) => r.some((c) => LBL.qty.test(String(c)) || /^qtd/i.test(String(c))), temV = (r) => r.some((c) => /investido|aplicado|saldo|valor/i.test(String(c)));
    const hi = rows.findIndex((r) => r.some((c) => NOME.test(String(c)) && !NAO.test(String(c))) && (temQ(r) || (!ext && temV(r))) && !r.some((c) => typeof c === "number"));
    if (hi < 0) { const txt = rows.map((r) => r.map((c) => (typeof c === "number" && !ext ? String(c).replace(".", ",") : c)).join("  ")).join("\n"); out.push(...lerCarteiraTexto(txt, ext)); return; }
    const H = rows[hi].map((c) => String(c));
    const col = (re, not) => H.findIndex((c) => re.test(c) && !(not && not.test(c)));
    const cT0 = col(/c[oó]d|ticker|papel|s[ií]mbolo|symbol|ativo|produto/i, NAO), cT = cT0 >= 0 ? cT0 : col(NOME, NAO), cN = H.findIndex((c, i) => i !== cT && NOME.test(c) && !NAO.test(c)), cQ = H.findIndex((c) => LBL.qty.test(c) || /^qtd/i.test(c));
    // "Preço de compra" e "preço pago" são o preço médio daquela compra
    const cPm = col(/m[eé]dio|\bpm\b|average|avg|pre[cç]o (?:de compra|pago)|custo unit/i), cP = col(/atual|cota[cç]|fechamento|[uú]ltimo|price|pre[cç]o/i, /m[eé]dio|average|avg|valor|saldo|compra|pago/i);
    const cV = col(/valor atual|valor de hoje|posi[cç]|market value|saldo|valor de mercado|valor bruto|valor l[ií]quido/i), cI = col(/investido|aplicado|custo total|cost basis/i), cS = col(/^valor(?: total)?(?: \(r\$\))?$/i);
    const amostra = rows.slice(hi + 1, hi + 30).map((r) => [r[cQ], r[cPm], r[cP]].join(" ")).join(" ");
    const loc = detectLoc(amostra);
    rows.slice(hi + 1).forEach((r) => {
      const tk = acharTicker(String(r[cT] || ""), ext) || (ext ? "" : tickerBR(String(r[cT] || "").split(/\s|-/)[0]));
      const n = (c) => (c >= 0 ? numLoc(r[c], loc) : NaN);
      if (!tk) {
        // renda fixa e fundos não têm código: valem pelo nome e pelo valor (antes a linha sumia sem aviso)
        const nome = [r[cT], cN >= 0 ? r[cN] : ""].map((x) => String(x || "").trim()).filter(Boolean).sort((x, y) => (nomeRendaFixa(y) ? 1 : 0) - (nomeRendaFixa(x) ? 1 : 0))[0] || "";
        if (ext || !/[A-Za-zÀ-ú]{3}/.test(nome) || /^(sub)?total/i.test(nome)) return;
        const vq = n(cQ) > 0 && n(cPm) > 0 ? Math.round(n(cQ) * n(cPm) * 100) / 100 : NaN, inv = n(cI) > 0 ? n(cI) : vq > 0 ? vq : n(cS), value = n(cV);
        const linha = r.map((x) => String(x === undefined ? "" : x)).join(" "), rf = nomeRendaFixa(nome), cripto = nome.match(CRIPTO_RE);
        if (cripto && !rf) { const o = { ticker: /^b/i.test(cripto[1]) ? "BTC" : "ETH", cat: "Cripto", qty: n(cQ), pm: n(cPm), inv: n(cI), value }; Object.keys(o).forEach((k) => { if (typeof o[k] === "number" && !(o[k] > 0)) delete o[k]; }); if (o.qty > 0) { out.push(o); return; } }
        if ((rf || FUNDO_SIGLA.test(nome) || /fundo|previd|renda fixa|\bcdi\b|p[oó]s[- ]?fixad/i.test(linha)) && (inv > 0 || value > 0)) { const f = !rf && (FUNDO_SIGLA.test(nome) || /fundo|previd/i.test(linha)); out.push({ ticker: (rf && rf.length >= 8 ? rf : nome).slice(0, 60), rf: true, ...(f ? { cat: "Fundos" } : {}), ...(inv > 0 ? { inv } : {}), ...(value > 0 ? { value } : { value: inv }), ...(inv > 0 && value > 0 ? { saldo: value } : {}) }); }
        else if (inv > 0 || value > 0 || n(cQ) > 0) out.fora.push(nome.slice(0, 40));
        return;
      }
      const o = { ticker: tk, qty: n(cQ), pm: n(cPm), price: n(cP), value: n(cV), inv: n(cI) };
      Object.keys(o).forEach((k) => { if (k !== "ticker" && !(o[k] > 0)) delete o[k]; });
      if (o.qty > 0 || o.value > 0) out.push(o);
    });
  });
  return out;
}

// Junta o que veio de vários arquivos: o PDF traz a quantidade, o print traz o preço médio…
// 29/12/2026: o mesmo papel em duas corretoras (ou em duas linhas da planilha) se soma; antes só a primeira contava. A mesma posição
// mostrada em dois arquivos (quantidade igual, ou prints que se repetem) conta uma vez. "modos" = escolha da pessoa ({ papel: "um" | "soma" })
const CAMPOS_CART = ["qty", "pm", "price", "value", "inv", "ganho", "rf", "cat", "saldo", "venc", "semNome", "semInv"];
function juntarCarteira(lista, modos = {}) {
  const m = {}, ordem = [];
  lista.forEach((r, i) => { if (!m[r.ticker]) { m[r.ticker] = []; ordem.push(r.ticker); } m[r.ticker].push({ arq: "x" + i, ...r }); });
  const r2 = (n) => Math.round(n * 100) / 100, igual = (a, b, tol) => Math.abs(a - b) <= tol;
  const completa = (r) => {
    if (!(r.pm > 0) && r.inv > 0 && r.qty > 0) r.pm = Math.round((r.inv / r.qty) * 10000) / 10000;
    if (!(r.price > 0) && r.value > 0 && r.qty > 0) r.price = Math.round((r.value / r.qty) * 10000) / 10000;
    return r;
  };
  const quanto = (r) => (r.rf ? r.saldo || r.value || r.inv : r.qty) || 0;
  return ordem.map((tk) => {
    // partes: posições diferentes; cada item entra na parte que mostra a mesma posição, ou abre uma nova
    const partes = []; let repetiu = false;
    m[tk].forEach((r) => {
      const q = quanto(r);
      const p = partes.find((x) => { if (x.arqs.has(r.arq)) return false; const xq = quanto(x); if (modos[tk] === "um") return true; if (!q || !xq) return true; if (modos[tk] === "soma") return false; return igual(q, xq, r.rf ? 0.005 : 1e-6) && !(r.pm > 0 && x.pm > 0 && !igual(r.pm, x.pm, x.pm * 0.01)); });
      if (!p) { const n = { ticker: tk, arqs: new Set([r.arq]) }; CAMPOS_CART.forEach((k) => { if (r[k] !== undefined) n[k] = r[k]; }); partes.push(n); return; }
      if (q && quanto(p)) repetiu = true;
      const ultimo = modos[tk] === "um" && q; // "usar só o último arquivo"
      CAMPOS_CART.forEach((k) => { if (r[k] !== undefined && (ultimo || p[k] === undefined)) p[k] = r[k]; }); p.arqs.add(r.arq);
    });
    partes.forEach(completa);
    const o = partes[0]; const arqs = new Set(partes.flatMap((p) => [...p.arqs])).size;
    if (partes.length > 1) {
      const soma = (k) => (partes.every((p) => p[k] > 0) ? r2(partes.reduce((a, p) => a + p[k], 0)) : undefined);
      if (!o.rf) {
        const qty = Math.round(partes.reduce((a, p) => a + (p.qty || 0), 0) * 1e8) / 1e8;
        const pm = partes.every((p) => p.pm > 0) ? Math.round((partes.reduce((a, p) => a + p.qty * p.pm, 0) / qty) * 10000) / 10000 : undefined;
        Object.assign(o, { qty, pm, value: soma("value"), inv: soma("inv") }); o.price = (partes.find((p) => p.price > 0) || {}).price;
      } else { const v = soma("value"); Object.assign(o, { inv: soma("inv"), saldo: soma("saldo"), value: v, ganho: undefined }); if (partes.some((p) => p.semInv)) o.semInv = true; }
    }
    const { arqs: _a, ...res } = o; Object.keys(res).forEach((k) => { if (res[k] === undefined) delete res[k]; });
    if (partes.length > 1) res.somou = partes.length; else if (repetiu) res.repetiu = true;
    if (arqs > 1) res.arquivos = arqs;
    return res;
  });
}

// Extrato mensal de corretora americana (Apex: Nomad, Avenue e outras) — compras e vendas do mês
// data americana: AAAA-MM-DD, ou MM/DD/AAAA (se o primeiro número passa de 12, é DD/MM/AAAA)
const dataUS = (t) => { if (/^\d{4}-/.test(t)) return t; const [x, y, z] = t.split("/"); return Number(x) > 12 ? `${z}-${y}-${x}` : `${z}-${x}-${y}`; };

// Confirmação de negócio no padrão Apex Clearing (Nomad e outras corretoras americanas):
// seções "You Bought" / "You Sold" e linhas "data negócio · data liquidação · código · quantidade · preço · bruto · taxas… · líquido"
function lerConfirmacaoApex(lines) {
  const out = []; let lado = "";
  const L = (lines || []).map((raw) => String(raw || "").replace(/\s+/g, " ").trim());
  L.forEach((l, i) => {
    if (/\byou\s+bought\b|\bbought\b\s*$/i.test(l)) lado = "compra";
    else if (/\byou\s+sold\b|\bsold\b\s*$/i.test(l)) lado = "venda";
    const m = l.match(/^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\s+(?:(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\s+)?([A-Z][A-Z0-9.]{0,6})\s+(-?\d[\d,]*\.?\d*(?:\s+-?\$?\d[\d,]*\.?\d*){2,})/);
    if (!m || US_STOP.has(m[2])) return;
    const ns = numsOf(m[3].replace(/\$/g, ""), "us").map(Math.abs);
    const [q, p, bruto] = ns;
    if (!(q > 0 && p > 0 && bruto > 0) || Math.abs(q * p - bruto) > Math.max(0.05, bruto * 0.01)) return;
    const liquido = ns.length >= 4 ? ns[ns.length - 1] : bruto;
    // nome do ativo na linha "DESC:" logo abaixo
    let nome = "";
    for (let k = 1; k <= 3 && i + k < L.length; k++) { const d = L[i + k].match(/DESC(?:RIPTION)?:\s*(.+?)(?:\s+Trade\s*#|\s+CAP:|$)/i); if (d) { nome = d[1].trim(); break; } }
    const sideTxt = l.match(/\b(BUY|SELL|BOUGHT|SOLD)\b/i);
    const side = sideTxt ? (/^(SELL|SOLD)/i.test(sideTxt[1]) ? "venda" : "compra") : (lado || "compra");
    out.push({ kind: "trade", src: "neg", nota: true, moeda: "USD", date: dataUS(m[1]), ticker: m[2].replace(/\.$/, ""), spec: nome || m[2], name: nome, incerto: false, category: "Exterior", side, qty: q, price: p, amount: Math.round((liquido > 0 ? liquido : bruto) * 100) / 100 });
  });
  return out;
}

function lerTradesExterior(lines) {
  const apex = lerConfirmacaoApex(lines);
  if (apex.length) return apex;
  const out = []; const loc = "us";
  // 26/12/2026: extrato americano escreve mês/dia/ano. Um número acima de 12 em qualquer data decide; sem isso, decide a língua do extrato
  const ds = [...(lines || []).join("\n").matchAll(/\b(\d{2})\/(\d{2})\/\d{4}\b/g)], mesAntes = ds.some((d) => Number(d[2]) > 12) ? true : ds.some((d) => Number(d[1]) > 12) ? false : null;
  (lines || []).forEach((raw) => {
    const l = String(raw || "").replace(/\s+/g, " ").trim();
    const m = l.match(/^(BUY|SELL|BOUGHT|SOLD|COMPRA|VENDA)\s+(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\s+(?:(?:\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\s+)?(.+)$/i);
    if (!m) return;
    const resto = m[3]; const iN = resto.search(/\s-?\d[\d,]*\.?\d*\s/);
    if (iN < 0) return;
    const tk = acharTicker(resto, true); if (!tk) return;
    const ns = numsOf(resto.slice(iN), loc).filter((n) => n > 0);
    let q = 0, p = 0, a = 0;
    for (let i = 0; i < Math.min(ns.length, 3) && !a; i++) for (let j = i + 1; j < Math.min(ns.length, 4) && !a; j++) for (let k = j + 1; k < Math.min(ns.length, 5) && !a; k++)
      if (Math.abs(ns[i] * ns[j] - ns[k]) <= Math.max(0.02, ns[k] * 0.012)) { q = ns[i]; p = ns[j]; a = ns[k]; }
    if (!a) return;
    const pd = m[2].split("/"), us = mesAntes === null ? /^(BUY|SELL|BOUGHT|SOLD)$/i.test(m[1]) : mesAntes;
    const d = pd.length === 3 ? (us ? `${pd[2]}-${pd[0]}-${pd[1]}` : `${pd[2]}-${pd[1]}-${pd[0]}`) : m[2];
    out.push({ kind: "trade", src: "neg", nota: true, moeda: "USD", date: d, ticker: tk, spec: resto.slice(0, iN).trim(), name: "", incerto: false, category: "Exterior", side: /^(SELL|SOLD|VENDA)/i.test(m[1]) ? "venda" : "compra", qty: q, price: p, amount: a });
  });
  return out;
}

// Nota de corretagem em modelo próprio (fora do padrão B3) ou lida de foto:
// procura linhas com código, compra/venda e quantidade × preço = total.
function lerNotaGenerica(lines) {
  lines = separarNegocios(lines);
  const loc = detectLoc((lines || []).join("\n"));
  let data = null; const out = [], totais = {};
  (lines || []).forEach((raw) => {
    const l = String(raw || "").replace(/\s+/g, " ").trim();
    // a Rico/XP escreve o total de cada papel ("Quantidade Total: 475"): serve para conferir a soma do que foi lido
    const qt = l.match(/Quantidade Total:?\s*([\d.]+)/i);
    if (qt) { const t0 = acharTicker(l, false); if (t0) totais[t0] = (totais[t0] || 0) + Number(qt[1].replace(/\./g, "")); return; }
    const d = notaIso(l); if (d && !/liquida/i.test(l) && /preg[aã]o|neg[oó]cio|data|opera/i.test(l)) data = d; else if (d && !data && !/liquida/i.test(l)) data = d; // 08/12/2026: "Data liquidação" não troca a data do pregão
    const tk = acharTicker(l, false); if (!tk) return;
    const ml = l.match(/(?:^|\s)(C|V|COMPRA|VENDA|COMPRAS|VENDAS)(?=\s)/i);
    const lado = !ml ? "" : /^C/i.test(ml[1]) ? "compra" : "venda";
    if (!lado) return;
    const ns = numsOf(semCodigos(l).replace(/\d{2}\/\d{2}\/\d{4}/g, " ").replace(/\b\d-BOVESPA\b|\bD\+?\d[A-Z]?\b|\bN[12M]\b|\bNM\b/gi, " "), loc).filter((n) => n > 0);
    // quantidade × preço = valor; fica a conta de maior valor (números soltos como "1-BOVESPA", "D2S" ou "N2" davam 1 × 2 = 2)
    let q = 0, p = 0, a = 0;
    for (let i = 0; i < ns.length; i++) for (let j = 0; j < ns.length; j++) for (let k = 0; k < ns.length; k++)
      if (i !== j && j !== k && i !== k && Number.isInteger(ns[i]) && ns[k] > a && Math.abs(ns[i] * ns[j] - ns[k]) <= Math.max(0.02, ns[k] * 0.005)) { q = ns[i]; p = ns[j]; a = ns[k]; }
    if (!a) return;
    out.push({ date: data, spec: tk, tk, side: lado, qty: q, price: p, amount: a });
  });
  const rows = out.map((t) => ({ kind: "trade", src: "neg", nota: true, date: t.date || todayStr(), semData: !t.date, ticker: t.tk, spec: t.spec, name: ASSET_NAME[t.tk] || "", incerto: true, category: b3Category(t.tk, "", ""), side: t.side, qty: t.qty, price: t.price, amount: t.amount }));
  // conferência: papel cuja soma lida não bate com o "Quantidade Total" da nota
  const lidos = {}; rows.forEach((r) => { if (r.side === "compra" || r.side === "venda") lidos[r.ticker] = (lidos[r.ticker] || 0) + r.qty; });
  const confere = Object.keys(totais).filter((t) => Math.abs((lidos[t] || 0) - totais[t]) > 0.0001).map((t) => ({ ticker: t, nota: totais[t], lido: lidos[t] || 0 }));
  return { rows, outros: 0, ehNota: rows.length > 0, datas: [...new Set(rows.map((r) => r.date))].sort(), confere };
}
// 08/12/2026: confere o total de compras e de vendas do resumo da nota ("Compras à vista", "Vendas à vista") com a soma
// das linhas lidas. Pega qualquer negócio perdido, em qualquer modelo de nota (não só os que trazem "Quantidade Total").
function conferirResumo(lines, rows) {
  const vals = {}; let data = "";
  (lines || []).forEach((raw) => {
    const l = String(raw || "").replace(/\s+/g, " ");
    const d = notaIso(l); if (d && /preg[aã]o/i.test(l)) data = d;
    for (const m of l.matchAll(/(compras|vendas)\s+[àaá]\s+vista\s+([\d.]+,\d{2})/gi)) {
      const k = (/^c/i.test(m[1]) ? "compra" : "venda"), v = Number(m[2].replace(/\./g, "").replace(",", "."));
      (vals[k] = vals[k] || new Set()).add(data + "|" + v); // a mesma nota pode repetir o resumo em cada página
    }
  });
  const out = [];
  ["compra", "venda"].forEach((lado) => {
    if (!vals[lado]) return;
    const nota = Math.round([...vals[lado]].reduce((a, x) => a + Number(x.split("|")[1]), 0) * 100) / 100;
    const lido = Math.round((rows || []).filter((r) => r.kind === "trade" && r.side === lado && r.moeda !== "USD").reduce((a, r) => a + Math.abs(Number(r.amount) || 0), 0) * 100) / 100;
    if (Math.abs(nota - lido) > 0.05) out.push({ ticker: lado === "compra" ? "Compras" : "Vendas", resumo: true, nota, lido });
  });
  return out;
}
if (typeof window !== "undefined") window.__mp = { conferirResumo, pdfToLines, parseNotaCorretagem, lerCarteiraTexto, lerCarteiraTabelas, juntarCarteira, lerTradesExterior, lerNotaGenerica, parseB3Tables, detectLoc, numLoc, catCompra, chaveLoja };

// ---- avisos do Importar (29/12/2026): o que falhou aparece sempre, com o que fazer
const NOME_FONTE = { nota: "Nota de corretagem", b3: "Planilha da B3", print: "Print do app", cpdf: "PDF da corretora", cplan: "Planilha própria", ext: "Corretora no exterior", fatura: "Fatura do cartão" };
const ehFoto = (f) => /^image\//.test(f.type || "") || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name || "");
const ehPdf = (f) => /pdf$/i.test(f.type || "") || /\.pdf$/i.test(f.name || "");
const porqueNaoAbriu = (e, f) => {
  const m = String((e && e.message) || "");
  if (f.size === 0) return `“${f.name}” está vazio. Baixe o arquivo de novo.`;
  if (ehFoto(f) && /abrir essa imagem/i.test(m)) return `Não consegui abrir a foto “${f.name}”. Abra a foto no celular, tire um print dela e escolha o print.`;
  if (e && (e.name === "InvalidPDFException" || e.name === "MissingPDFException" || /invalid pdf|pdf structure/i.test(m))) return `“${f.name}” não abriu: o PDF está incompleto ou não é um PDF. Baixe de novo no site ou no app do banco.`;
  return `Não consegui ler “${f.name}”. ${/^(Não|Sem|Verifique|O leitor)/.test(m) ? m : "Baixe o arquivo de novo e tente outra vez."}`;
};
// linhas de texto de um PDF; PDF escaneado (sem texto) é lido como foto
async function linhasDoPdf(f, pwd, onBusy) {
  const linhas = await pdfToLines(await f.arrayBuffer(), pwd);
  if (linhas.join("").replace(/\s/g, "").length > 20) return { linhas, foto: false };
  const out = []; const pags = await pdfEmFotos(await f.arrayBuffer(), pwd);
  for (let i = 0; i < pags.length; i++) out.push(...String(await lerPrint(pags[i], (p) => onBusy(`Lendo ${f.name} como foto… ${Math.round(((i + p) / pags.length) * 100)}%`))).split(/\r?\n/));
  return { linhas: out, foto: out.length > 0 };
}
// o arquivo é de outra opção do Importar? devolve qual ("" = não sei)
function opcaoCerta({ linhas, tabelas }, atual) {
  const txt = (linhas || (tabelas || []).flatMap((t) => t.rows.map((r) => r.join("  ")))).join("\n"), hoje = new Date(), serve = (x) => (x !== atual ? x : "");
  if (tabelas && parseB3Tables(tabelas).rows.length) return serve("b3");
  if (/nota\s+de\s+(corretagem|negocia)/i.test(txt)) return serve("nota");
  const compras = tabelas ? tabelas.flatMap((t) => parseTabelaFatura(t.rows, hoje.getFullYear(), hoje)) : parseStatementLines(linhas || [], hoje.getFullYear(), hoje);
  const cart = tabelas ? lerCarteiraTabelas(tabelas, false) : lerCarteiraTexto(txt, false);
  if (cart.length && !(compras.length > cart.length)) return serve(tabelas ? "cplan" : "cpdf");
  if (compras.length && (tabelas || /fatura|cart[aã]o|limite|vencimento/i.test(txt))) return serve("fatura");
  return "";
}
// sem saída nunca: se nada foi lido, a pessoa escreve à mão ou fala com a gente
function SaidaImportar({ sugere, onTrocar, goTab, destino }) {
  return (
    <div className="imp-saida" id="imp-saida">
      {sugere && <button type="button" className="btn btn-primary sm" id="imp-trocar" onClick={onTrocar}>Abrir em {NOME_FONTE[sugere]}</button>}
      {goTab && <button type="button" className="btn btn-ghost sm" id="imp-mao" onClick={() => goTab(destino)}>Escrever à mão</button>}
      <button type="button" className="btn btn-ghost sm" id="imp-contato" onClick={abrirContato}>Falar com a gente</button>
    </div>
  );
}
function SenhaPdf({ files, onAbrir }) {
  const [v, setV] = useState("");
  if (!files.length) return null;
  return (
    <form className="form-grid" id="imp-senha" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (v) { onAbrir(files, v); setV(""); } }}>
      <div className="field"><label>{files.length === 1 ? "Senha do PDF" : `Senha dos ${files.length} PDFs`}</label><input type="password" value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" />{files.length > 1 && <div className="field-hint">Se cada um tiver uma senha, abra um por vez: os outros continuam esperando.</div>}</div>
      <div className="field" style={{ display: "flex", alignItems: "flex-end" }}><button className="btn btn-primary" disabled={!v}>Abrir PDF</button></div>
    </form>
  );
}
const Erros = ({ lista }) => (lista.length ? <div className="note-bad imp-erros" role="alert">{lista.map((x, i) => <div key={i}>{x}</div>)}</div> : null);
// campo de número que guarda o que a pessoa digitou: antes "10,0" virava "10" e não dava para escrever 10,05
function CampoValor({ value, onChange }) {
  const mostra = (v) => (v === undefined || v === null || v === "" || !(Number(v) > 0) ? "" : String(v).replace(".", ","));
  const [txt, setTxt] = useState(null);
  return <input inputMode="decimal" value={txt !== null ? txt : mostra(value)} onBlur={() => setTxt(null)} onChange={(e) => { const x = e.target.value.replace(/[^\d,.]/g, ""); setTxt(x); const n = numLoc(x.replace(/[.,]$/, ""), "br"); onChange(x === "" || isNaN(n) ? "" : /^0\.\d+$/.test(x) ? Number(x) : n); }} />;
}

function CarteiraImport({ fonte, commitPrint, investments = [], portfolio, goTab, pendentes, onPendentes, onTrocar }) {
  const ext = fonte === "ext";
  const [lidos, setLidos] = useState([]); // [{nome, itens}]
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(""); const [erros, setErros] = useState([]), [fora, setFora] = useState([]);
  const [texto, setTexto] = useState("");
  const [modo, setModo] = useState("inicial"); const [data, setData] = useState(todayStr());
  const [feito, setFeito] = useState(null);
  const [comSenha, setComSenha] = useState([]), [sugere, setSugere] = useState(null), [modos, setModos] = useState({}); // senha: PDFs esperando; sugere: { fonte, files }
  const ref = useRef(null);
  const fmtM = ext ? fmtUSD : fmtBRL, simb = ext ? "US$" : "R$";
  const jaTem = new Set(investments.map((i) => String(i.description || "").toUpperCase()));
  // títulos de renda fixa que já estão na carteira, pelo nome (sem acento, maiúscula ou espaço)
  const rfTem = useMemo(() => { const m = new Map(); ((portfolio && portfolio.positions) || []).forEach((p) => { if (ehRendaFixa(p.category)) m.set(chaveRF(p.description), p); }); return m; }, [portfolio]);
  const accept = { print: "image/*,.pdf,application/pdf", cpdf: ".pdf,application/pdf,image/*", cplan: ".xlsx,.xls,.csv,.txt,.ods,text/csv", ext: ".pdf,.csv,.xlsx,.xls,application/pdf,image/*" }[fonte] || "*";
  const nota = (t) => { const it = lerCarteiraTexto(t, ext); return !it.length ? 0 : it.some((r) => r.semNome || r.semInv) ? 1 : 2; };
  const ler = async (files, senha) => {
    setErros([]); setFeito(null); setSugere(null);
    const falhas = [], travados = [], novos = []; let troca = null;
    for (const f of Array.from(files || [])) {
      try {
        setBusy("Lendo " + f.name + "…");
        let itens = [], conteudo = {};
        if (f.size === 0) { falhas.push(porqueNaoAbriu(null, f)); continue; }
        if (ehFoto(f)) { const tx = await lerPrint(f, (p, vez) => setBusy(`${vez >= 2 ? "Lendo de outro jeito" : "Lendo " + f.name}… ${Math.round(p * 100)}%`), nota); itens = lerCarteiraTexto(tx, ext); conteudo = { linhas: tx.split(/\r?\n/) }; }
        else if (ehPdf(f)) { const { linhas } = await linhasDoPdf(f, senha, setBusy); itens = lerCarteiraTexto(linhas.join("\n"), ext); conteudo = { linhas }; }
        else { const tabelas = await fileToTables(f); itens = lerCarteiraTabelas(tabelas, ext); conteudo = { tabelas }; }
        const certa = !itens.length || conteudo.tabelas || /nota\s+de\s+(corretagem|negocia)/i.test((conteudo.linhas || []).join(" ")) ? opcaoCerta(conteudo, fonte) : "";
        if (certa && (!itens.length || certa === "b3" || certa === "nota")) { troca = { fonte: certa, files: [...((troca && troca.fonte === certa && troca.files) || []), f] }; falhas.push(`“${f.name}” parece ser de outra opção: ${NOME_FONTE[certa]}.`); }
        else if (!itens.length) falhas.push(`Não encontrei investimentos em “${f.name}”. ${ehFoto(f) ? "O print precisa mostrar o nome e o valor de cada investimento." : "Confira se é o arquivo da posição ou da carteira."}`);
        else novos.push({ nome: f.name, itens, fora: itens.fora || [] });
      } catch (e) {
        if (e && e.name === "PasswordException") { travados.push(f); falhas.push(senha ? `A senha não abriu “${f.name}”. Tente de novo.` : `“${f.name}” tem senha. Digite abaixo (em geral, os primeiros dígitos do CPF).`); }
        else falhas.push(porqueNaoAbriu(e, f));
      }
    }
    if (novos.length) { setLidos((p) => [...p, ...novos]); setFora((p) => [...p, ...novos.flatMap((n) => n.fora)]); }
    setErros(falhas); setComSenha((p) => [...p.filter((x) => !Array.from(files).includes(x)), ...travados]); setSugere(troca); setBusy("");
  };
  useEffect(() => { if (pendentes && pendentes.length) { onPendentes(); ler(pendentes); } }, []);
  const lerTexto = () => { const itens = lerCarteiraTexto(texto, ext || /US\$/.test(texto)); if (!itens.length) setErros(["Não encontrei códigos com quantidade nessa lista. Use uma linha por investimento: código, quantidade e preço médio."]); else { setErros([]); setLidos((p) => [...p, { nome: "lista colada", itens }]); setTexto(""); } };
  const base = useMemo(() => juntarCarteira(lidos.flatMap((l, i) => l.itens.map((x) => ({ ...x, arq: i }))), modos), [lidos, modos]);
  const rows = base.map((r) => {
    const e = edits[r.ticker] || {};
    const pmCalc = !(lidos.some((l) => l.itens.some((x) => x.ticker === r.ticker && x.pm > 0))) && r.pm > 0;
    const nomeUse = r.semNome && e.nome !== undefined && String(e.nome).trim() ? String(e.nome).trim().slice(0, 60) : r.ticker;
    const existe = r.rf ? chavesRF(nomeUse).map((k) => rfTem.get(k)).find(Boolean) || null : null;
    const o = { ...r, pmCalc, existe, nomeUse, on: r.rf ? true : !jaTem.has(r.ticker), ...e };
    o.semQtd = !(Number(o.qty) > 0);
    if (o.rf) { o.invUse = e.inv !== undefined ? Number(e.inv) || 0 : Number(r.inv) > 0 ? Number(r.inv) : r.semInv ? (existe ? existe.cost : 0) : Number(r.value) || 0; o.falta = o.on && !(o.invUse > 0); }
    else o.falta = o.on && (o.semQtd ? !(Number(o.inv) > 0) : !(Number(o.pm) > 0));
    return o;
  });
  const setRow = (tk, p) => setEdits((d) => { const n = { ...(d[tk] || {}), ...p }; Object.keys(n).forEach((k) => { if (n[k] === undefined) delete n[k]; }); return { ...d, [tk]: n }; });
  const marcados = rows.filter((r) => r.on), faltando = marcados.filter((r) => r.falta);
  const adicionar = () => {
    if (!marcados.length || faltando.length) return;
    const e = commitPrint(marcados.map((r) => r.rf ? { ticker: r.nomeUse, rf: true, cat: r.cat, inv: r.invUse, existe: r.existe, saldo: Number(r.saldo) || 0, venc: r.venc } : ({ ticker: r.ticker, ...(r.cat ? { cat: r.cat } : {}), qty: Number(r.qty) || 0, pm: Number(r.pm) || 0, inv: Number(r.inv) || 0, price: Number(r.price) || 0, value: Number(r.value) || 0 })), modo, modo === "aporte" ? data : todayStr(), ext);
    setFeito(e); setLidos([]); setEdits({}); setModos({}); setErros([]); setFora([]);
  };
  const numIn = (v, on) => <CampoValor value={v} onChange={on} />;
  return (
    <div className="pr ci" data-fonte={fonte}>
      {feito && <div className="note-info" role="status">{feito.investimentos - (feito.ajustados || 0) > 0 ? <>{feito.investimentos - (feito.ajustados || 0)} {feito.investimentos - (feito.ajustados || 0) === 1 ? "ativo adicionado" : "ativos adicionados"} {modo === "inicial" ? "como carteira inicial" : "como aporte"}{feito.ajustados ? "; " : ". "}</> : null}{feito.ajustados ? <>{feito.ajustados} {feito.ajustados === 1 ? "investimento corrigido" : "investimentos corrigidos"}, sem somar. </> : null}Dá para desfazer no histórico de importações, abaixo.{goTab && <> <button className="link-btn" onClick={() => goTab("investimentos")}>Ver investimentos</button></>}</div>}
      {fonte === "colar" ? (<>
        <textarea className="cart-colar" rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={"Copie do site da corretora e cole aqui. Exemplo:\nITSA4  1.300  11,17\nHGLG11  180  165,00"} />
        <button className="btn btn-primary sm" style={{ marginTop: 8 }} disabled={!texto.trim()} onClick={lerTexto}>Ler lista</button>
      </>) : (<>
        <button className="drop" onClick={() => ref.current && ref.current.click()}>
          <IconUpload size={26} color={TEAL} />
          <b>{lidos.length ? "Adicionar outro arquivo" : fonte === "print" ? "Escolher print" : ext ? "Escolher arquivo ou print" : "Escolher arquivo"}</b>
          <span>{{ print: "Print da tela da carteira. Pode escolher vários.", cpdf: "PDF de posição, custódia ou extrato mensal da corretora.", cplan: "Excel (.xlsx, .xls) ou CSV com código, quantidade e preço médio.", ext: "Extrato mensal em PDF, CSV ou prints do app. Pode juntar vários: o app combina as informações." }[fonte]}</span>
        </button>
        <input ref={ref} type="file" multiple accept={accept} style={{ display: "none" }} onChange={(e) => { ler(e.target.files); e.target.value = ""; }} />
      </>)}
      {busy && <div className="field-hint com-giro" style={{ marginTop: 10 }} role="status"><i className="giro" aria-hidden="true" />{busy}</div>}
      <Erros lista={erros} />
      <SenhaPdf files={comSenha} onAbrir={ler} />
      {erros.length > 0 && !comSenha.length && (sugere || !lidos.length) && !busy && <SaidaImportar sugere={sugere && sugere.fonte} onTrocar={() => onTrocar(sugere.fonte, sugere.files)} goTab={goTab} destino="investimentos" />}
      {fora.length > 0 && <div className="note-bad" id="ci-fora">Ficaram de fora, porque não reconheci: {[...new Set(fora)].slice(0, 8).join(", ")}{fora.length > 8 ? "…" : ""}. Lance à mão em Investimentos.</div>}
      {lidos.length > 0 && <div className="ci-lidos">Lido: {lidos.map((l) => l.nome).join(", ")} <button type="button" className="link-btn" onClick={() => { setLidos([]); setEdits({}); setModos({}); setFora([]); setErros([]); }}>limpar</button></div>}
      {rows.length > 0 && (
        <div className="pr-res">
          <div className="ci-top"><b>Encontrei {rows.length} {rows.length === 1 ? "ativo" : "ativos"}.</b><span>Confira os números. O que faltar fica em vermelho.{ext ? " Valores em dólar." : ""}</span></div>
          <div className="ci-head" aria-hidden="true"><span /><span>Ativo</span><span>Quantidade</span><span>Preço médio ({simb})</span><span>Preço atual ({simb})</span></div>
          {rows.map((r) => (
            <div key={r.ticker} className={`ci-row ${r.on ? "" : "off"} ${r.falta ? "falta" : ""}`} data-tk={r.ticker}>
              <input type="checkbox" checked={r.on} onChange={(e) => setRow(r.ticker, { on: e.target.checked })} aria-label={"Incluir " + r.ticker} />
              <div className="ci-tk">{r.semNome ? <label className="ci-nome"><small>Não li o nome. Escreva:</small><input value={r.nome !== undefined ? r.nome : r.ticker} maxLength={60} aria-label="Nome do investimento" onChange={(e) => setRow(r.ticker, { nome: e.target.value })} /></label> : <b>{r.ticker}</b>}<small>{r.rf ? (r.existe ? (chaveRF(r.existe.description) !== chaveRF(r.nomeUse) ? "é o seu " + r.existe.description : "já está na carteira") : r.cat === "Fundos" ? "Fundo de investimento" : "Renda fixa") : jaTem.has(r.ticker) ? "já está na carteira" : r.cat ? r.cat : ext ? "Exterior" : b3Category(r.ticker)}</small>
                {(r.somou || (r.repetiu && r.arquivos > 1)) && <small className="ci-junta" data-junta>{r.somou ? `Somei ${r.somou} ${r.arquivos > 1 ? "posições" : "linhas"}` : `Igual em ${r.arquivos} arquivos: contei uma vez`}{r.arquivos > 1 && <> · <button type="button" className="link-btn" onClick={() => { setModos((p) => ({ ...p, [r.ticker]: r.somou ? "um" : "soma" })); setRow(r.ticker, { qty: undefined, pm: undefined, inv: undefined, price: undefined }); }}>{r.somou ? "é a mesma, não somar" : "são duas, somar"}</button></>}</small>}</div>
              {r.rf ? (
                <div className="ci-semq" data-rf>
                  {r.saldo > 0 && <span className="ci-rf-saldo" data-rf-lido>Saldo <b>{fmtBRL(r.saldo)}</b>{r.invUse > 0 && <> · Rendimento <b className={(Number(r.saldo) - r.invUse) >= 0 ? "up" : "down"}>{(Number(r.saldo) - r.invUse >= 0 ? "+ " : "− ") + fmtBRL(Math.abs(Number(r.saldo) - r.invUse))}</b></>}{r.venc ? <> · vence {fmtDatePt(r.venc)}</> : null}</span>}
                  <span>{!(r.invUse > 0) ? <b>Não li o valor investido. Escreva:</b> : r.existe ? (Math.abs(r.existe.cost - r.invUse) < 0.005 ? <>Já está com <b>{fmtBRL(r.existe.cost)}</b>. Nada muda.</> : <>Investido hoje no app: <b>{fmtBRL(r.existe.cost)}</b>. Vai ficar <b>{fmtBRL(r.invUse)}</b>, igual à corretora, sem somar.</>) : r.saldo > 0 ? <>Entra com <b>{fmtBRL(r.invUse)}</b> investidos (saldo menos rendimento).</> : r.value > 0 && !(Number(r.inv) > 0) ? <>Li só este valor. Confira se é o que você <b>investiu</b>, e não o saldo de hoje.</> : <>Entra com o valor investido.</>}</span>
                  <label className="ci-f"><small>Valor investido (R$)</small>{numIn(r.invUse || "", (v) => setRow(r.ticker, { inv: v }))}</label>
                </div>
              ) : r.semQtd ? (
                <div className="ci-semq">
                  <span>{Number(r.inv) > 0 ? <>Sem quantidade no arquivo. Entra pelo valor: investido <b>{fmtM(r.inv)}</b>{r.value > 0 ? <>, hoje <b>{fmtM(r.value)}</b></> : null}.</> : <>{r.value > 0 ? <>Hoje vale <b>{fmtM(r.value)}</b>. </> : null}<b>Não li a quantidade. Escreva:</b></>}</span>
                  <label className="ci-f"><small>{Number(r.inv) > 0 ? "Quantidade (se souber)" : "Quantidade"}</small>{numIn(r.qty, (v) => setRow(r.ticker, { qty: v }))}</label>
                </div>
              ) : (<div className="ci-fs">
                <label className="ci-f"><small>Quantidade</small>{numIn(r.qty, (v) => setRow(r.ticker, { qty: v }))}</label>
                <label className="ci-f"><small>Preço médio ({simb})</small>{numIn(r.pm === undefined ? "" : Math.round(r.pm * 100) / 100, (v) => setRow(r.ticker, { pm: v }))}
                  {!(Number(r.pm) > 0) && r.price > 0 && r.on && <button type="button" className="link-btn ci-usar" onClick={() => setRow(r.ticker, { pm: r.price })}>usar o preço atual</button>}
                  {r.pmCalc && Number(r.pm) > 0 && <em className="ci-calc">calculado pelo rendimento do app</em>}
                </label>
                <label className="ci-f"><small>Preço atual ({simb})</small>{numIn(r.price === undefined ? "" : Math.round(r.price * 100) / 100, (v) => setRow(r.ticker, { price: v }))}</label>
              </div>)}
            </div>
          ))}
          {faltando.length > 0 && <div className="note-bad">Falta {faltando.every((r) => r.rf) ? "o valor investido" : faltando.every((r) => r.semQtd && !r.rf) ? "a quantidade" : faltando.some((r) => r.rf) ? "um número" : "o preço médio"} de {faltando.map((r) => r.ticker).join(", ")}. Aparece no app da corretora, na tela de cada {faltando.every((r) => r.rf) ? "título" : "ativo"}.{faltando.some((r) => !r.rf && !r.semQtd) ? " Se não souber o preço médio, use o preço atual." : ""}</div>}
          <div className="field" style={{ marginTop: 12 }}><label>Adicionar como</label>
            <div className="chip-row" role="group" aria-label="Adicionar como">
              <button type="button" className={`chip sm ${modo === "inicial" ? "active" : ""}`} aria-pressed={modo === "inicial"} onClick={() => setModo("inicial")}>Carteira que já tenho</button>
              <button type="button" className={`chip sm ${modo === "aporte" ? "active" : ""}`} aria-pressed={modo === "aporte"} onClick={() => setModo("aporte")}>Compra nova</button>
            </div>
            <div className="field-hint">{modo === "inicial" ? "Para o que você já tinha antes de usar o app. Não conta como aporte do mês." : "Entra como investimento do mês, na data abaixo."}</div>
          </div>
          {modo === "aporte" && <div className="field" style={{ maxWidth: 220 }}><label>Data da compra</label><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>}
          <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!marcados.length || faltando.length > 0} onClick={adicionar}>Adicionar {marcados.length} {marcados.length === 1 ? "ativo" : "ativos"}</button>
        </div>
      )}
      <ImportDicas source={fonte} />
    </div>
  );
}

const CARTEIRA_FONTES = [
  { id: "b3", ic: "planilha", nome: "Planilha da B3", rec: true, sub: "Tudo o que está no seu CPF, de todas as corretoras do Brasil." },
  { id: "print", ic: "celular", nome: "Print do app", sub: "Uma foto da tela da carteira. Você confere antes de salvar." },
  { id: "cpdf", ic: "pdf", nome: "PDF da corretora", sub: "Extrato de posição ou de custódia." },
  { id: "cplan", ic: "calculo", nome: "Planilha própria", sub: "Excel ou CSV com código, quantidade e preço médio." },
  { id: "colar", ic: "colar", nome: "Copiar e colar", sub: "Copie a lista do site da corretora e cole." },
  { id: "ext", ic: "globo", nome: "Corretora no exterior", sub: "Avenue, Nomad, Inter, XP, Interactive Brokers. Valores em dólar." },
];

const ACEITA_FATURA = ".ofx,.ofc,.qfx,.csv,.txt,.xlsx,.xls,.ods,.pdf,application/pdf,text/csv,image/*";
const CARTEIRA_SRC = CARTEIRA_FONTES.map((f) => f.id);

function ImportDicas({ source }) {
  const T = {
    nota: ["Serve para qualquer corretora", "Corretoras brasileiras como XP, Rico, Clear, BTG, Itaú, Bradesco, Ágora, Genial, Inter, Nubank e Toro.", "Aceita o PDF no padrão da B3 e o modelo próprio da corretora. Se a nota tiver senha, o app pede (em geral, os primeiros dígitos do CPF).", "Também lê foto ou print da nota. Nesse caso, confira os números antes de importar.", "Notas já importadas não entram de novo. O arquivo não sai do seu celular."],
    b3: ["Como baixar da B3", "1. Entre em investidor.b3.com.br com seu CPF.", "2. Em Extratos → Negociação, baixe todo o período desde a primeira compra, em Excel. É dela que sai o preço médio certo.", "3. Em Extratos → Posição, baixe a planilha de hoje para conferir as quantidades."],
    print: ["Dica", "Ações e FIIs: tire o print na tela que mostra código, quantidade e preço médio.", "Renda fixa e fundos de investimento: o print da lista, com o nome e o saldo de cada um.", "Pode mandar vários prints. A imagem é lida no seu celular. Confira cada linha antes de salvar."],
    cpdf: ["Onde achar", "No app ou site da corretora, procure por Extrato de custódia, Posição consolidada ou Extrato mensal."],
    cplan: ["Formato", "Uma linha por investimento, com as colunas código, quantidade e preço médio. Os nomes das colunas podem variar; o app reconhece."],
    colar: ["Formato", "Uma linha por investimento: código, quantidade e preço médio. Você confere antes de salvar."],
    ext: ["Investimentos no exterior", "Os valores ficam em dólar e o app mostra o total em reais com o dólar do dia.", "Avenue, Nomad e Inter: use o extrato mensal em PDF ou um print da carteira.", "Interactive Brokers e outras: o relatório de posição em CSV."],
    fatura: ["Qual formato escolher", "OFX, CSV ou Excel são os mais confiáveis. O Nubank envia a fatura em CSV por e-mail.", "PDF funciona na maioria dos bancos. Também lê foto ou print da lista de compras: aí confira os valores."],
  }[source];
  if (!T) return null;
  // 09/12/2026: fechado, para a tela ficar limpa; abre ao tocar
  return <details className="tips" id={source === "nota" ? "nota-tips" : undefined}><summary><b>{T[0]}</b></summary>{T.slice(1).map((t, i) => <span key={i}>{t}</span>)}</details>;
}

function ImportTab({ buildExpenseItems, buildIncomeItems, importedKeys, commitImport, importLog, undoImport, goTab, commitB3, portfolio, investments, commitPrint, fonteInicial, limparFonte, catAprendida = {}, aprenderCat, lancados = [] }) {
  const [b3JaTinha, setB3JaTinha] = useState(true); // planilha de posição: os papéis novos a pessoa já tinha
  const [b3raw, setB3raw] = useState([]);
  const [b3info, setB3info] = useState(null);
  const [source, setSource] = useState(fonteInicial === "extrato" ? "fatura" : (fonteInicial || "nota"));
  useEffect(() => { adiantarLeitorFoto(source === "print"); }, [source]); // o leitor de foto já abre antes de a pessoa ir para a galeria
  useEffect(() => { if (fonteInicial && limparFonte) limparFonte(); }, []);
  const [raw, setRaw] = useState([]);
  const [label, setLabel] = useState("");
  const [invert, setInvert] = useState(false);
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState("");
  const [erros, setErros] = useState([]), [infos, setInfos] = useState([]); // infos: o que o app resolveu sozinho (arquivo repetido, sinal trocado)
  const [comSenha, setComSenha] = useState([]), [sugere, setSugere] = useState(null), [pendentes, setPendentes] = useState(null);
  const [datasNota, setDatasNota] = useState({}); // nota sem data legível: a pessoa escolhe o dia do pregão
  const lidosRef = useRef({ n: 0, sig: new Set() }); // arquivos já lidos nesta importação
  const [filter, setFilter] = useState("todos");
  const [done, setDone] = useState(null);
  const [fatNome, setFatNome] = useState("Cartão de crédito");
  const [fatVenc, setFatVenc] = useState("");
  const [fatPago, setFatPago] = useState(null);
  const [fatInfo, setFatInfo] = useState(null);
  const [fatTotal, setFatTotal] = useState("");
  const fileRef = useRef(null);

  const reset = () => { setRaw([]); setB3raw([]); setB3info(null); setEdits({}); setLabel(""); setErros([]); setInfos([]); setInvert(false); setComSenha([]); setSugere(null); setDatasNota({}); lidosRef.current = { n: 0, sig: new Set() }; setFatNome("Cartão de crédito"); setFatVenc(""); setFatPago(null); setFatInfo(null); setFatTotal(""); };

  // Fatura: junta as linhas de um arquivo, em qualquer formato
  const lerFatura = async (f, pwd, today) => {
    const deLinhas = (linhas, foto) => {
      const txt = linhas.join(" "), ref = refData(txt, today), ano = ref ? Number(ref.slice(0, 4)) : guessYear(txt), fi = faturaInfo(linhas, ano);
      const rows = foto ? parseFaturaFoto(linhas, ano, today, ref) : parseStatementLines(linhas, ano, today, ref);
      const ult = rows.map((r) => r.date).sort().pop(); // vencimento sem ano: nunca muito antes da última compra
      if (fi.venc && ult && fi.venc < addDaysIso(ult, -40)) fi.venc = (Number(fi.venc.slice(0, 4)) + 1) + fi.venc.slice(4);
      return { rows, fi, foto, conteudo: { linhas } };
    };
    if (ehFoto(f)) return deLinhas(String(await lerPrint(f, (p) => setBusy(`Lendo a foto ${f.name}… ${Math.round(p * 100)}%`))).split(/\r?\n/), true);
    if (ehPdf(f)) { const { linhas, foto } = await linhasDoPdf(f, pwd, setBusy); return deLinhas(linhas, foto); }
    const buf = await f.arrayBuffer();
    if (ehPlanilha(buf)) { const tabelas = await fileToTables(f), txt = tabelas.flatMap((t) => t.rows.map((r) => r.join(" "))).join(" "), ref = refData(txt, today), ano = ref ? Number(ref.slice(0, 4)) : guessYear(txt); return { rows: tabelas.flatMap((t) => parseTabelaFatura(t.rows, ano, today, ref)), conteudo: { tabelas } }; }
    const txt = textoDe(buf);
    if (/<OFX>|<STMTTRN>/i.test(txt) || /\.(ofx|ofc|qfx)$/i.test(f.name)) return { rows: parseOFX(txt), conteudo: {} };
    const ref = refData(txt, today);
    return { rows: parseCSV(txt, ref ? Number(ref.slice(0, 4)) : guessYear(txt), today, ref), conteudo: { tabelas: await fileToTables(f) } };
  };
  // Alguns bancos escrevem a compra com o sinal trocado: se quase tudo parece crédito, o app inverte sozinho (antes, as compras ficavam
  // de fora e o pagamento da fatura entrava como gasto)
  const NAO_COMPRA = /\bpag(amento|to|to\.)?\b|\bpgto\b|payment|saldo|credito|estorn|reembols|devolu|cancelad|refund|desconto|cashback/i;
  const acertaSinal = (rows) => {
    const v = (r) => (r.fmt === "ofx" ? r.amount : -r.amount), uteis = rows.filter((r) => !NAO_COMPRA.test(stripAcc(r.desc))), pos = uteis.filter((r) => v(r) > 0).length, neg = uteis.length - pos;
    const pagSaiu = rows.some((r) => /\bpag(amento|to)\b|\bpgto\b|payment/i.test(stripAcc(r.desc)) && v(r) < 0);
    return pos > neg && (pos >= 2 || pagSaiu) ? { rows: rows.map((r) => ({ ...r, amount: -r.amount })), trocou: true } : { rows, trocou: false };
  };
  const handleFiles = async (files, pwd, src = source) => {
    setErros([]); setDone(null); setSugere(null);
    const list = Array.from(files || []);
    if (!list.length) return;
    const today = new Date(), falhas = [], avisos = [], travados = [], entrou = []; let troca = null;
    let notas = [], outros = 0, confere = [], b3 = [], all = []; let inf = { proventos: 0, eventos: [], outros: 0, tipos: [], semValor: [] };
    const outraOpcao = (f, conteudo) => { const c = opcaoCerta(conteudo || {}, src); if (!c) return false; troca = { fonte: c, files: [...((troca && troca.fonte === c && troca.files) || []), f] }; falhas.push(`“${f.name}” parece ser de outra opção: ${NOME_FONTE[c]}.`); return true; };
    // o mesmo arquivo escolhido duas vezes ("nota.pdf" e "nota (1).pdf") não entra em dobro
    const repetido = (f, assinatura) => { const L = lidosRef.current; if (L.sig.has(assinatura)) { avisos.push(`“${f.name}” é igual a um arquivo que você já escolheu. Ficou de fora.`); return true; } L.sig.add(assinatura); return false; };
    for (const f of list) {
      try {
        setBusy("Lendo " + f.name + "…");
        if (f.size === 0) { falhas.push(porqueNaoAbriu(null, f)); continue; }
        const arq = ++lidosRef.current.n;
        if (src === "nota") {
          const ehImg = ehFoto(f);
          const lido = ehImg ? { linhas: String(await lerPrint(f, (p) => setBusy(`Lendo a foto ${f.name}… ${Math.round(p * 100)}%`))).split(/\r?\n/), foto: true } : ehPdf(f) ? await linhasDoPdf(f, pwd, setBusy) : { linhas: [], tabelas: await fileToTables(f) };
          const linhas = lido.linhas;
          let r = parseNotaCorretagem(linhas);
          // corretora no exterior (extrato mensal com BUY/SELL) ou nota em modelo próprio / foto
          if (r.rows.length === 0) { const ex = lerTradesExterior(linhas); if (ex.length) r = { rows: ex, outros: 0, ehNota: true }; }
          if (r.rows.length === 0) { const g = lerNotaGenerica(linhas); if (g.rows.length) r = g; }
          if (r.rows.length === 0) {
            if (r.ehNota) falhas.push(`Li “${f.name}”, mas não achei compras ou vendas à vista nela.`);
            else if (!outraOpcao(f, lido.tabelas ? { tabelas: lido.tabelas } : { linhas })) falhas.push(lido.foto ? `Não consegui ler compras e vendas em “${f.name}”. Tente uma foto mais nítida, de frente, só da parte dos negócios.` : `Não reconheci “${f.name}” como nota de corretagem.`);
            continue;
          }
          // número da nota (ou o nome do arquivo): a mesma compra em duas corretoras no mesmo dia não vira "já importado"
          const nNota = (linhas.join(" ").match(/N[rº°o.]*\.?\s*(?:da\s+)?nota\s*:?\s*(\d{3,})/i) || [])[1];
          if (repetido(f, "nota|" + (nNota || "") + "|" + r.rows.map((x) => [x.date, x.ticker || x.spec, x.side, x.qty, x.amount].join(",")).join(";"))) continue;
          const doc = nNota ? "n" + nNota : "f" + f.name;
          notas = notas.concat(r.rows.map((x) => ({ ...x, doc, arq, arqNome: f.name }))); outros += r.outros; if (r.confere) confere = confere.concat(r.confere);
          if (!lido.foto) confere = confere.concat(conferirResumo(linhas, r.rows));
        } else if (src === "b3") {
          const tabelas = await fileToTables(f), { rows, info } = parseB3Tables(tabelas);
          if (!rows.length) { if (!outraOpcao(f, { tabelas })) falhas.push(`Não reconheci “${f.name}” como planilha da B3. Use os arquivos de Posição, Negociação ou Movimentação da Área do Investidor.`); continue; }
          if (repetido(f, "b3|" + rows.map((x) => [x.kind, x.date, x.ticker, x.side, x.qty, x.amount, x.value].join(",")).join(";"))) continue;
          b3 = b3.concat(rows.map((x) => ({ ...x, arq })));
          inf = { proventos: inf.proventos + info.proventos, eventos: inf.eventos.concat(info.eventos), outros: inf.outros + info.outros, tipos: [...new Set(inf.tipos.concat(info.tipos))], semValor: inf.semValor.concat(info.semValor || []) };
        } else {
          const { rows: r0, fi, foto, conteudo } = await lerFatura(f, pwd, today);
          if (!r0.length) { if (!outraOpcao(f, conteudo)) falhas.push(`Não encontrei compras em “${f.name}”. ${foto ? "Tente uma foto mais nítida, só da lista de compras, ou baixe a fatura em PDF no app do banco." : "Confira se é a fatura do cartão. O app do banco costuma ter em PDF, OFX ou CSV."}`); continue; }
          const { rows, trocou } = src === "fatura" ? acertaSinal(r0) : { rows: r0 };
          if (repetido(f, "fat|" + rows.map((x) => [x.date, x.desc, x.amount, x.fitid || ""].join(",")).join(";"))) continue;
          if (trocou) avisos.push(`Em “${f.name}” o banco escreve as compras com o sinal trocado. O app já acertou.`);
          if (foto) avisos.push(`“${f.name}” foi lida como foto. Confira os valores antes de importar.`);
          if (fi && (fi.total || fi.venc)) setFatInfo(fi);
          all = all.concat(rows.map((r, i) => ({ ...r, id: arq + ":" + i, arq })));
        }
        entrou.push(f.name);
      } catch (e) {
        if (e && e.name === "PasswordException") { travados.push(f); falhas.push(pwd ? `A senha não abriu “${f.name}”. Tente de novo.` : `“${f.name}” tem senha. Digite abaixo (em geral, os primeiros dígitos do CPF).`); }
        else falhas.push(porqueNaoAbriu(e, f));
      }
    }
    setBusy(""); setErros(falhas); setInfos((p) => p.concat(avisos)); setSugere(troca);
    setComSenha((p) => [...p.filter((x) => !list.includes(x)), ...travados]);
    if (notas.length) { setB3raw((p) => p.concat(notas)); setB3info((p) => ({ proventos: 0, eventos: [], outros: (p ? p.outros : 0) + outros, tipos: ["Nota de corretagem"], nota: true, notaOutros: (p && p.notaOutros ? p.notaOutros : 0) + outros, notaConfere: ((p && p.notaConfere) || []).concat(confere) })); }
    if (b3.length) { setB3raw((p) => p.concat(b3)); setB3info((p) => (p ? { proventos: p.proventos + inf.proventos, eventos: p.eventos.concat(inf.eventos), outros: p.outros + inf.outros, tipos: [...new Set(p.tipos.concat(inf.tipos))], semValor: (p.semValor || []).concat(inf.semValor) } : inf)); }
    if (all.length) setRaw((p) => p.concat(all));
    if (entrou.length) setLabel((l) => (l ? l + ", " : "") + entrou.join(", "));
  };
  // o arquivo era de outra opção: muda para ela e já lê
  const trocarFonte = (fonte, files) => { setErros([]); setSugere(null); setSource(fonte); if (["print", "cpdf", "cplan", "ext"].includes(fonte)) setPendentes(files); else handleFiles(files, undefined, fonte); };
  const avisosJsx = (<>
    {infos.length > 0 && <div className="note-info" id="imp-infos" style={{ marginTop: 12 }}>{infos.map((x, i) => <div key={i}>{x}</div>)}</div>}
    <Erros lista={erros} />
    <SenhaPdf files={comSenha} onAbrir={(f, v) => handleFiles(f, v)} />
  </>);

  // classifica cada linha: nova despesa, baixa de conta existente, entrada, ou ignorar
  // 26/12/2026: "Já importado antes" só vale se o lançamento ainda existe (apagou a despesa, o arquivo entra de novo).
  // Lançamentos novos guardam a chave (ik); os de antes disso valem pelo lote. "bx:" = deu baixa numa conta que já existia
  const entrou = (k) => {
    const lote = importedKeys[k]; if (!lote) return false; if (importedKeys["bx:" + k]) return true;
    const l = lancados.filter((x) => x.batch === lote); if (l.length) return l.some((x) => !x.ik || x.ik === k);
    const e = (importLog || []).find((x) => x.id === lote); return !e || e.baixas > 0;
  };
  const rows = useMemo(() => {
    const today = new Date();
    const expCache = {}, incCache = {};
    const used = new Set();
    const monthOf = (iso) => [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1];
    const valorDe = (r) => { let a = Number(r.amount); if (r.fmt !== "ofx" && source === "fatura") a = -a; return invert ? -a : a; };
    const chaveDe = (r, amount) => `${r.date}|${amount.toFixed(2)}|${stripAcc(r.desc).replace(/\s+/g, " ").slice(0, 40)}`;
    // 26/12/2026: a parcela entra na chave (a de novembro e a de dezembro têm a mesma data, loja e valor). Fatura importada antes
    // disso não tem a parcela guardada: só é a mesma se as compras à vista deste arquivo também já entraram
    const semParc = raw.filter((r) => !r.parc && valorDe(r) < 0), jaVista = !semParc.length || semParc.some((r) => entrou(chaveDe(r, valorDe(r))));
    // 26/12/2026: estorno desconta da fatura; pagamento da fatura anterior continua de fora. É estorno quando o banco escreve ou quando
    // há uma compra da mesma loja, de valor igual ou maior, neste arquivo
    const compras = source === "fatura" ? raw.filter((r) => valorDe(r) < 0) : [];
    const ehEstorno = (r) => { const d = stripAcc(r.desc); return !/\bpag(amento|to|to\.)?\b|\bpgto\b|payment|saldo|credito rotativo/i.test(d) && (/estorn|reembols|devolu|cancelad|chargeback|refund/i.test(d) || compras.some((c) => mesmaLoja(r.desc, c.desc) && -valorDe(c) >= valorDe(r) - 0.01)); };
    // a mesma compra em dois arquivos (OFX e CSV do mesmo mês, períodos que se cruzam) conta uma vez; duas iguais no mesmo arquivo são duas compras
    const vistas = {}, repete = (key, arq) => { const m = vistas[key] = vistas[key] || {}; m[arq] = (m[arq] || 0) + 1; return Object.keys(m).some((a) => a !== String(arq) && m[a] >= m[arq]); };
    return raw.map((r) => {
      const amount = valorDe(r);
      const out = amount < 0;
      const kSem = chaveDe(r, amount), key = r.fitid ? "fit:" + r.fitid + ":" + amount.toFixed(2) : r.parc ? kSem + "|p" + r.parc : kSem;
      const kLoja = chaveLoja(r.desc), adiv = guessExpCat(r.desc);
      const cat0 = (kLoja && catAprendida[kLoja]) || (adiv !== "outros" ? adiv : catDoBanco(r.banco) || "outros");
      const base = { id: r.id, date: r.date, desc: r.desc, parc: r.parc || "", amount, out, key, category: cat0, action: out ? "novo" : "receita", reason: "", matchItem: null, matchLabel: "" };
      let auto = null;
      if (entrou(key) || (r.parc && jaVista && entrou(kSem))) auto = { action: "ignorar", reason: "Já importado antes" };
      else if (repete(key, r.arq)) auto = { action: "ignorar", reason: "Já veio em outro arquivo" };
      else if (out && source === "fatura" && /^(?:pag(?:amento|to)|pgto)\.?(?:\s+(?:recebido|efetuado|de fatura|da fatura|fatura|on ?line|em \d.*))*$/i.test(stripAcc(r.desc).trim())) auto = { action: "ignorar", reason: "Pagamento da fatura" };
      else if (out && source === "extrato" && CARD_PAY_RE.test(r.desc)) auto = { action: "ignorar", reason: "Pagamento de fatura. Importe a fatura do cartão para ver cada gasto" };
      else if (!out && source === "fatura" && ehEstorno(r)) auto = { action: "abater", reason: "Estorno: desconta da fatura" };
      else if (!out && source === "fatura") auto = { action: "ignorar", reason: "Crédito ou pagamento da fatura" };
      else if (source === "fatura" && SALDO_ANTERIOR_RE.test(stripAcc(r.desc))) auto = { action: "ignorar", reason: "Saldo da fatura anterior: esses gastos já entraram no mês passado" };
      else if (source !== "fatura" && INVEST_RE.test(r.desc)) auto = { action: "ignorar", reason: "Parece aplicação ou resgate de investimento" };
      let row = auto ? { ...base, ...auto } : base;
      if (!auto) {
        const [y, m] = monthOf(r.date);
        const mk = y + "-" + m;
        const abs = Math.abs(amount);
        if (out) {
          const items = (expCache[mk] = expCache[mk] || buildExpenseItems(y, m)).filter((i) => !i.paid && !used.has(i.key));
          // na fatura, valor igual não basta (o restaurante de R$ 89,90 dava baixa na Internet de R$ 89,90): o nome tem de ser o mesmo.
          // Sem o nome, a baixa continua na lista de escolhas, mas a compra entra na fatura
          const best = items.map((i) => ({ i, diff: Math.abs(i.amount - abs), nome: mesmaLoja(r.desc, i.description) })).filter((x) => x.diff <= Math.max(0.5, x.i.amount * 0.005)).sort((a, b) => b.nome - a.nome || a.diff - b.diff)[0];
          if (best && source === "fatura" && !best.nome) row = { ...row, matchItem: best.i, matchLabel: `${best.i.description} · vence ${best.i.dateLabel.slice(0, 5)}` };
          else if (best) { used.add(best.i.key); row = { ...row, action: "baixar", matchItem: best.i, matchLabel: `${best.i.description} · vence ${best.i.dateLabel.slice(0, 5)}` }; }
        } else {
          const items = (incCache[mk] = incCache[mk] || buildIncomeItems(y, m)).filter((i) => !i.recebido && !used.has(i.key));
          const best = items.map((i) => ({ i, diff: Math.abs(i.net - abs) })).filter((x) => x.diff <= Math.max(2, x.i.net * 0.02)).sort((a, b) => a.diff - b.diff)[0];
          if (best) { used.add(best.i.key); row = { ...row, action: "receber", matchItem: best.i, matchLabel: `${best.i.nome} · ${fmtBRL(best.i.net)}` }; }
        }
      }
      const ed = edits[r.id];
      return ed ? { ...row, ...ed } : row;
    });
  }, [raw, source, invert, edits, importedKeys, catAprendida, lancados]);


  // ---------- revisão B3 ----------
  const b3rows = useMemo(() => {
    if (!b3raw.length) return [];
    const hasNeg = b3raw.some((r) => r.kind === "trade" && r.src === "neg");
    const posMap = {}; portfolio.positions.forEach((p) => { posMap[p.description] = p; });
    const manualTk = new Set(investments.filter((i) => !String(i.source || "").startsWith("b3")).map((i) => i.description));
    // 26/12/2026: compras e vendas que já entraram por nota (a chave da nota tem o número ou o arquivo no fim) ou planilha
    const velhaDe = (r) => `b3t:${r.date}|${r.ticker}|${r.side}|${r.qty}|${Number(r.amount).toFixed(2)}`;
    const porVelha = {}; Object.keys(importedKeys).forEach((k) => { if (!k.startsWith("b3t:")) return; const p = k.split("|"); if (p.length > 5) (porVelha[p.slice(0, 5).join("|")] = porVelha[p.slice(0, 5).join("|")] || []).push([p.slice(5).join("|"), importedKeys[k]]); });
    const vivo = (lote, r) => investments.some((i) => i.batch === lote && String(i.description || "").toUpperCase() === String(r.ticker || "").toUpperCase());
    // a mesma nota com outro nome de arquivo: sem o número da nota, é a mesma se todos os negócios dela já entraram juntos
    const mesmaNota = {}; [...new Set(b3raw.map((r) => r.doc).filter(Boolean))].forEach((d) => {
      const l = b3raw.filter((r) => r.doc === d && r.kind === "trade"), cand = l.map((r) => (porVelha[velhaDe(r)] || []).filter(([d2, lt]) => d2 !== d && (d[0] === "f" || d2[0] === "f") && vivo(lt, r)));
      if (l.length && cand.every((c) => c.length)) { const comum = cand[0].find(([d2]) => cand.every((c) => c.some((x) => x[0] === d2))); if (comum) mesmaNota[d] = comum[0]; }
    });
    const vistas = {}, repete = (key, arq) => { const m = vistas[key] = vistas[key] || {}; m[arq] = (m[arq] || 0) + 1; return Object.keys(m).some((a) => a !== String(arq) && m[a] >= m[arq]); };
    const vezes = {}; // planilha com dois negócios iguais: só os que a nota já trouxe ficam de fora
    const base = b3raw.map((r0, idx) => {
      const id = "b3:" + idx;
      if (r0.semData) { const d = datasNota[r0.arq]; r0 = { ...r0, date: d || r0.date, faltaData: !d }; }
      let r = r0;
      if (r0.nota) {
        // na nota, o código pode ser corrigido na revisão; sem código válido a linha não entra
        const ed = edits[id] || {};
        const tk = r0.moeda === "USD" ? String(ed.ticker !== undefined ? ed.ticker : r0.ticker).toUpperCase().replace(/[^A-Z.]/g, "") : cleanTicker(ed.ticker !== undefined ? ed.ticker : r0.ticker);
        if (r0.moeda === "USD") { r = { ...r0, ticker: tk, category: "Exterior" }; if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(tk)) return { ...r, id, key: "", action: "ignorar", semTicker: true, reason: "Digite o código do ativo (ex.: AAPL)" }; }
        else r = { ...r0, ticker: tk, name: tk === r0.ticker ? r0.name : (ASSET_NAME[tk] || ""), category: tickerValido(tk) ? ((portfolio.positions.find((x) => x.isQty && x.description === tk) || {}).category || b3Category(tk, "", "")) : r0.category };
        if (r0.moeda !== "USD" && !tickerValido(tk)) return { ...r, id, key: "", action: "ignorar", semTicker: true, reason: "Digite o código do ativo (ex.: PETR4) para importar" };
      }
      if (r.kind !== "trade") return { ...r, id };
      const keyVelha = velhaDe(r);
      const key = r.doc ? keyVelha + "|" + r.doc : keyVelha; // 09/12/2026: notas guardam de qual nota vieram
      const irmas = porVelha[keyVelha] || [];
      let loteJa = importedKeys[key] || (r.doc ? importedKeys[keyVelha] : "");
      if (!loteJa && r.doc && mesmaNota[r.doc]) loteJa = (irmas.find((x) => x[0] === mesmaNota[r.doc]) || [])[1] || "";
      if (!loteJa && !r.doc && irmas.length) {
        const lotes = new Set(irmas.map((x) => x[1])), n = vezes[keyVelha] = (vezes[keyVelha] || 0) + 1;
        const ja = investments.filter((i) => lotes.has(i.batch) && String(i.description || "").toUpperCase() === String(r.ticker || "").toUpperCase() && i.date === r.date && (i.tipo === "venda") === (r.side === "venda") && Number(i.qty) === Number(r.qty) && Math.abs(Math.abs(Number(i.amount) || 0) - Math.abs(Number(r.amount) || 0)) < 0.01);
        if (n <= ja.length) loteJa = ja[n - 1].batch;
      }
      let action = "importar", reason = "";
      if (r.arq && !(r.doc && r.doc[0] === "f") && repete(key, r.arq)) { action = "ignorar"; reason = "Já veio em outro arquivo"; }
      // "já importado" só se o lançamento daquela importação ainda existe (apagado à mão, pode entrar de novo)
      else if (loteJa && investments.some((i) => i.batch === loteJa && String(i.description || "").toUpperCase() === String(r.ticker || "").toUpperCase())) { action = "ignorar"; reason = "Já importado antes"; }
      else if (hasNeg && r.src === "mov" && r.category !== "Renda Fixa") { action = "ignorar"; reason = "Já vem na planilha de negociação"; }
      else if (r.category === "Renda Fixa" && portfolio.positions.some((x) => x.category === "Renda Fixa" && (stripAcc(x.description).includes(stripAcc(r.ticker)) || stripAcc(r.ticker).includes(stripAcc(x.description))))) { action = "ignorar"; reason = "Você já tem esse título na carteira"; }
      else if (manualTk.has(r.ticker)) reason = "Você já lançou este ativo à mão. Confira para não duplicar";
      else if (r.nota && r.incerto && !(edits[id] && edits[id].ticker !== undefined)) reason = "Código deduzido pelo nome que está na nota. Confira";
      const row = { ...r, id, key, action, reason };
      return edits[id] ? { ...row, ...edits[id], ticker: row.ticker } : row;
    });
    const batchQty = {}; const batchRF = new Set();
    base.forEach((r) => { if (r.kind === "trade" && r.action === "importar" && r.category === "Renda Fixa") batchRF.add(r.ticker); });
    base.forEach((r) => { if (r.kind === "trade" && r.action === "importar" && r.qty > 0) batchQty[r.ticker] = (batchQty[r.ticker] || 0) + (r.side === "compra" ? r.qty : -r.qty); });
    // preço médio depois das compras da nota: (custo atual + compras) / (quantidade atual + quantidade comprada)
    const pmNota = {}, posArq = {};
    const repetePos = (r) => { const k = r.category + "|" + r.ticker; if (posArq[k] === undefined) posArq[k] = r.arq; return posArq[k] !== r.arq; };
    base.forEach((r) => { if (r.nota && r.action === "importar" && r.side === "compra" && r.qty > 0) { const g = pmNota[r.ticker] = pmNota[r.ticker] || { qty: 0, amount: 0 }; g.qty += r.qty; g.amount += r.amount; } });
    return base.map((r) => {
      if (r.nota && r.action === "importar" && r.side === "compra" && pmNota[r.ticker]) {
        const pos = portfolio.positions.find((x) => x.isQty && x.description === r.ticker), g = pmNota[r.ticker];
        const novo = ((pos ? (pos.usd ? pos.costUsd : pos.cost) : 0) + g.amount) / ((pos ? pos.qty : 0) + g.qty);
        return { ...r, pmAntes: pos ? pos.avg : null, pmDepois: novo };
      }
      if (r.kind !== "pos") return r;
      if (r.arq && repetePos(r)) return { ...r, action: "ignorar", hasApp: true, reason: "Já veio em outro arquivo", ...(edits[r.id] || {}) };
      let row;
      if (r.category === "Renda Fixa") {
        const n = stripAcc(r.ticker);
        const p = posMap[r.ticker] || portfolio.positions.find((x) => x.category === "Renda Fixa" && (stripAcc(x.description).includes(n) || n.includes(stripAcc(x.description))));
        row = p ? { ...r, action: "valor", target: p.description, hasApp: true, reason: `Atualiza o saldo de “${p.description}”` }
          : batchRF.has(r.ticker) ? { ...r, action: "valor", target: r.ticker, hasApp: true, reason: "Atualiza o valor do título importado acima" }
          : { ...r, action: "criar", hasApp: false, reason: "Título novo na carteira" };
      } else {
        const p = posMap[r.ticker];
        const appQty = (p ? p.qty : 0) + (batchQty[r.ticker] || 0);
        if (!p && !batchQty[r.ticker]) row = { ...r, action: "criar", hasApp: false, reason: "Ativo novo. O preço médio fica igual ao de fechamento; ajuste depois se souber o real" };
        else if (Math.abs(appQty - r.qty) < 0.0001) row = { ...r, action: "cotacao", hasApp: true, reason: "Quantidade confere. Só atualiza a cotação" };
        // 08/12/2026: B3 com MENOS que o app não reduz sozinho (a B3 leva 2 dias úteis para mostrar compras novas; reduzir
        // apagava compras recém-importadas da nota). A pessoa escolhe "Ajustar" se quiser.
        else if (r.qty < appQty) row = { ...r, action: "cotacao", hasApp: true, diff: r.qty - appQty, reason: `No app: ${Number(appQty.toFixed(4))} · na B3: ${r.qty}. A B3 leva 2 dias úteis para mostrar compras novas: só ajuste se tiver certeza` };
        else row = { ...r, action: "ajustar", hasApp: true, diff: r.qty - appQty, reason: `No app: ${Number(appQty.toFixed(4))} · na B3: ${r.qty}` };
      }
      return edits[r.id] ? { ...row, ...edits[r.id] } : row;
    });
  }, [b3raw, edits, importedKeys, portfolio, investments, datasNota]);
  const b3Options = (r) => {
    if (r.semTicker) return [["ignorar", "Falta o código do ativo"]];
    if (r.kind === "trade") return [["importar", r.side === "compra" ? "Importar compra" : "Importar venda"], ["ignorar", "Ignorar"]];
    if (r.category === "Renda Fixa") return (r.target ? [["valor", "Atualizar o saldo"]] : []).concat([["criar", "Adicionar à carteira"], ["ignorar", "Ignorar"]]);
    return r.hasApp ? [["cotacao", "Só atualizar cotação"]].concat(r.diff ? [["ajustar", "Ajustar quantidade para a da B3"]] : []).concat([["ignorar", "Ignorar"]]) : [["criar", "Adicionar à carteira"], ["ignorar", "Ignorar"]];
  };
  const b3active = b3rows.filter((r) => r.action !== "ignorar");
  const semDataArqs = Object.values(b3raw.filter((r) => r.semData).reduce((m, r) => { m[r.arq] = { arq: r.arq, nome: r.arqNome || "nota" }; return m; }, {}));
  const faltaData = b3active.some((r) => r.faltaData);
  const b3novos = b3rows.filter((r) => r.kind === "pos" && r.action === "criar").length;
  const doImportB3 = () => { const entry = commitB3(b3rows, label || (source === "nota" ? "Nota de corretagem" : "Planilha B3"), b3JaTinha); setDone(entry); reset(); };

  const setEdit = (id, patch) => setEdits((p) => ({ ...p, [id]: { ...(p[id] || {}), ...patch } }));
  // muda a categoria de uma compra: vale para todas as compras da mesma loja nesta importação e fica aprendido para as próximas
  const mudarCat = (r, cat) => {
    const k = chaveLoja(r.desc);
    setEdits((p) => { const n = { ...p }; rows.filter((x) => x.id === r.id || (k && chaveLoja(x.desc) === k)).forEach((x) => { n[x.id] = { ...(n[x.id] || {}), category: cat }; }); return n; });
    if (aprenderCat && k) aprenderCat(r.desc, cat);
  };
  const active = rows.filter((r) => r.action !== "ignorar");
  const sum = (arr) => arr.reduce((a, r) => a + Math.abs(r.amount), 0);
  const novos = rows.filter((r) => r.action === "novo"), abates = rows.filter((r) => r.action === "abater"), baixas = rows.filter((r) => r.action === "baixar" || r.action === "receber"), entradas = rows.filter((r) => r.action === "receita"), ignor = rows.filter((r) => r.action === "ignorar");
  const shown = rows.filter((r) => filter === "todos" ? true : filter === "saidas" ? r.out && r.action !== "ignorar" : filter === "entradas" ? !r.out && r.action !== "ignorar" : r.action === "ignorar")
    .sort((a, b) => b.date.localeCompare(a.date));

  const ehFatura = source === "fatura" && novos.length > 0;
  const fatVencDef = useMemo(() => { const ds = novos.map((r) => r.date).sort(); return ds.length ? addDaysIso(ds[ds.length - 1], 10) : todayStr(); }, [rows]);
  const fatVencV = fatVenc || (fatInfo && fatInfo.venc) || fatVencDef, fatPagoV = fatPago === null ? fatVencV < todayStr() : fatPago;
  // valor da fatura: o que você digitar; se não, o total a pagar lido do PDF; se não houver, a soma das compras
  const fatSoma = Math.max(0, Math.round((sum(novos) - sum(abates)) * 100) / 100);
  const fatDigitado = fatTotal.trim() === "" ? NaN : parseAmountBR(fatTotal.includes(",") ? fatTotal : /^\D*\d{1,3}(\.\d{3})+$/.test(fatTotal.trim()) ? fatTotal.replace(/\./g, "") : fatTotal.replace(".", ","));
  const fatLido = fatInfo && fatInfo.total ? fatInfo.total : null;
  // compra que deu baixa numa conta já lançada (ex.: Netflix) sai do total da fatura, senão contaria duas vezes
  const fatBaixas = source === "fatura" ? Math.round(rows.reduce((a, r) => a + (r.out && r.action === "baixar" ? Math.abs(r.amount) : 0), 0) * 100) / 100 : 0;
  const fatCheio = fatDigitado > 0 ? fatDigitado : fatLido, fatTotV = fatCheio ? Math.max(0, Math.round((fatCheio - fatBaixas) * 100) / 100) : fatSoma;
  const fatDif = Math.round((fatTotV - fatSoma) * 100) / 100;
  const doImport = () => {
    const entry = commitImport(rows, label || "Importação", ehFatura ? { nome: fatNome, dueDate: fatVencV, paid: fatPagoV, total: fatTotV } : null);
    setDone(entry); reset();
  };

  const actionOptions = (r) => r.out
    ? [["novo", source === "fatura" ? "Incluir na fatura" : "Criar despesa (já paga)"], ...(r.matchItem ? [["baixar", "Dar baixa: " + r.matchItem.description]] : []), ["ignorar", "Ignorar"]]
    : [...(source === "fatura" ? [["abater", "Estorno: descontar da fatura"]] : []), ["receita", "Registrar como entrada"], ...(r.matchItem ? [["receber", "Marcar recebido: " + r.matchItem.nome]] : []), ["ignorar", "Ignorar"]];

  return (
    <div>
      {done && (
        <div className="card done-card">
          <div className="card-head"><h3 className="card-title">Importação concluída</h3></div>
          <div className="line-sub" style={{ fontSize: 14, color: "var(--text)" }}>
            {(() => { // 25/12/2026: frase inteira, sem "(s)" e sem contar o que foi zero ("0 conta(s) conciliada(s)")
              const pl = (n, um, varios) => n + " " + (n === 1 ? um : varios), junta = (l) => l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0] || "";
              if (done.investimentos !== undefined) { const li = [done.investimentos ? pl(done.investimentos, "lançamento criado", "lançamentos criados") : "", done.cotacoes ? pl(done.cotacoes, "cotação atualizada", "cotações atualizadas") : ""].filter(Boolean); return li.length ? junta(li) + "." : "Nada novo para lançar."; }
              const pagas = done.baixas ? pl(done.baixas, "conta que você já tinha foi marcada como paga", "contas que você já tinha foram marcadas como pagas") : "";
              if (done.fatura) return `Fatura lançada como uma despesa só, de ${fmtBRL(done.total)}, com ${pl(done.fatura, "compra", "compras")} dentro.` + (pagas ? " " + pagas[0].toUpperCase() + pagas.slice(1) + "." : "");
              const l = [done.despesas ? pl(done.despesas, "despesa criada", "despesas criadas") + ` (${fmtBRL(done.total)})` : "", pagas, done.entradas ? pl(done.entradas, "entrada registrada", "entradas registradas") : ""].filter(Boolean);
              return l.length ? junta(l).replace(/^./, (c) => c.toUpperCase()) + "." : "Nada novo para lançar.";
            })()}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            {done.investimentos !== undefined ? <button className="btn btn-primary sm" onClick={() => goTab("investimentos")}>Ver carteira</button> : <button className="btn btn-primary sm" onClick={() => goTab("despesas")}>Ver contas</button>}
            {done.entradas > 0 && <button className="btn btn-ghost sm" onClick={() => goTab("faturamento")}>Ver recebimentos</button>}
            <button className="btn btn-ghost sm" onClick={() => goTab("inicio")}>Ir para Hoje</button>
          </div>
        </div>
      )}

      {raw.length === 0 && b3raw.length === 0 && (
        <div className="card">
          <div className="card-head"><h3 className="card-title">O que você quer importar?</h3></div>
          <div className="choice-row imp3">
            <button className={`choice ${source === "nota" ? "on" : ""}`} id="src-nota" onClick={() => setSource("nota")}><b>Nota de corretagem</b><em>Todo mês</em><span>Compras e vendas do mês, em PDF ou foto.</span></button>
            <button className={`choice ${CARTEIRA_SRC.includes(source) ? "on" : ""}`} id="src-carteira" onClick={() => setSource(CARTEIRA_SRC.includes(source) ? source : "b3")}><b>Minha carteira</b><em>Uma vez, no começo</em><span>O que você já tem hoje, no Brasil e fora.</span></button>
            <button className={`choice ${source === "fatura" ? "on" : ""}`} onClick={() => setSource("fatura")}><b>Fatura do cartão</b><em>Todo mês</em><span>Os gastos do mês, por categoria.</span></button>
          </div>

          {CARTEIRA_SRC.includes(source) && (<>
            <div className="card-head" style={{ marginTop: 18 }}><h3 className="card-title">Como você quer trazer a carteira?</h3></div>
            <div className="cart-fontes" role="radiogroup">
              {CARTEIRA_FONTES.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={source === f.id} className={`cart-f ${source === f.id ? "on" : ""}`} data-fonte={f.id} onClick={() => setSource(f.id)}>
                  <span className="cart-f-ic" aria-hidden="true"><ProIc n={f.ic} size={20} color="var(--verde-t)" /></span>
                  <span className="cart-f-t"><b>{f.nome}{f.rec && <i>mais precisa</i>}</b><small>{f.sub}</small></span>
                </button>
              ))}
            </div>
          </>)}

          <div className="card-head" style={{ marginTop: 18 }}><h3 className="card-title">{source === "print" ? "Escolha o print" : source === "colar" ? "Cole a lista" : "Anexe o arquivo"}</h3></div>
          {["print", "cpdf", "cplan", "colar", "ext"].includes(source) ? <CarteiraImport key={source} pendentes={pendentes} onPendentes={() => setPendentes(null)} onTrocar={trocarFonte} fonte={source} commitPrint={commitPrint} investments={investments} portfolio={portfolio} goTab={goTab} /> : (<>
          {source !== "colar" && <button className="drop" onClick={() => fileRef.current && fileRef.current.click()}>
            <IconUpload size={26} color={TEAL} />
            <b>{source === "nota" || source === "ext" ? "Escolher arquivo ou foto" : "Escolher arquivo"}</b>
            <span>{source === "nota" ? "PDF da nota de qualquer corretora, ou foto da nota. Pode escolher várias de uma vez." : source === "b3" ? "Planilhas de Posição, Negociação ou Movimentação (Excel ou CSV). Pode escolher várias." : source === "cpdf" ? "PDF de posição, custódia ou extrato mensal da corretora." : source === "cplan" ? "Excel (.xlsx, .xls) ou CSV com código, quantidade e preço médio." : source === "ext" ? "PDF do extrato mensal, CSV ou print da carteira da corretora no exterior." : "PDF, CSV ou OFX da fatura, baixado do app ou site do banco."}</span>
          </button>}
          <input ref={fileRef} type="file" multiple accept={source === "nota" ? ".pdf,application/pdf,image/*" : source === "b3" ? ".xlsx,.xls,.csv" : source === "cpdf" ? ".pdf,application/pdf" : source === "cplan" ? ".xlsx,.xls,.csv,.ods,text/csv" : source === "ext" ? ".pdf,.csv,.xlsx,application/pdf,image/*" : ACEITA_FATURA} style={{ display: "none" }} onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
          {busy && <div className="field-hint com-giro" style={{ marginTop: 10 }} role="status"><i className="giro" aria-hidden="true" />{busy}</div>}
          {avisosJsx}
          {erros.length > 0 && !comSenha.length && !busy && <SaidaImportar sugere={sugere && sugere.fonte} onTrocar={() => trocarFonte(sugere.fonte, sugere.files)} goTab={goTab} destino={source === "fatura" ? "despesas" : "investimentos"} />}
          <ImportDicas source={source} />
          </>)}
        </div>
      )}


      {b3raw.length > 0 && (
        <>
          <div className="kpi-row">
            <Kpi label="Compras e vendas" value={b3rows.filter((r) => r.kind === "trade" && r.action !== "ignorar").length} sub="lançamentos novos" />
            {b3info && b3info.nota && !b3rows.some((r) => r.kind === "pos") ? (
              <>
                <Kpi label="Compras" value={(b3rows.length && b3rows.every((r) => r.moeda === "USD") ? fmtUSD : fmtBRL)(b3rows.filter((r) => r.action !== "ignorar" && r.side === "compra").reduce((a, r) => a + r.amount, 0))} sub="total a importar" />
                <Kpi label="Vendas" value={(b3rows.length && b3rows.every((r) => r.moeda === "USD") ? fmtUSD : fmtBRL)(b3rows.filter((r) => r.action !== "ignorar" && r.side === "venda").reduce((a, r) => a + r.amount, 0))} tone="var(--brick)" sub="total a importar" />
              </>
            ) : (
              <>
                <Kpi label="Posições" value={b3rows.filter((r) => r.kind === "pos").length} sub="ativos na planilha" />
                <Kpi label="Cotações" value={b3rows.filter((r) => r.kind === "pos" && r.action !== "ignorar").length} tone="var(--verde-t)" sub="serão atualizadas" />
              </>
            )}
            <Kpi label="Ignorados" value={b3rows.filter((r) => r.action === "ignorar").length} />
          </div>
          {busy && <div className="field-hint com-giro" role="status"><i className="giro" aria-hidden="true" />{busy}</div>}
          {(erros.length > 0 || infos.length > 0 || comSenha.length > 0) && <div className="card" id="b3-avisos">{avisosJsx}</div>}
          {b3info && (b3info.semValor || []).length > 0 && <div className="note-bad" role="alert">Sem valor na planilha, ficaram de fora: {b3info.semValor.slice(0, 6).join(", ")}{b3info.semValor.length > 6 ? "…" : ""}. Lance à mão em Investimentos.</div>}
          {semDataArqs.length > 0 && <div className="card" id="nota-data">{semDataArqs.map((d) => <div className="field" key={d.arq} style={{ marginBottom: 8 }}><label htmlFor={"nd-" + d.arq}>Não li a data em “{d.nome}”. Qual foi o dia do pregão?</label><input id={"nd-" + d.arq} type="date" max={todayStr()} value={datasNota[d.arq] || ""} onChange={(e) => setDatasNota((p) => ({ ...p, [d.arq]: e.target.value }))} /></div>)}</div>}
          {b3info && b3info.nota && (b3info.notaConfere || []).length > 0 && (
            <div className="note-bad" id="nota-confere" role="alert">
              <b>A soma não bate com a nota.</b> Confira as linhas antes de importar:
              {b3info.notaConfere.map((c, i) => <div key={c.ticker + i} style={{ marginTop: 4 }}>{c.resumo ? <>{c.ticker}: o resumo da nota soma {fmtBRL(c.nota)}, o app leu {fmtBRL(c.lido)}.</> : <>{c.ticker}: a nota diz {fmtQty(c.nota)} no total, o app leu {fmtQty(c.lido)}.</>}</div>)}
            </div>
          )}
          {b3info && b3info.nota && (
            <div className="note-info" id="nota-aviso">
              Confira o código de cada ativo antes de importar. As taxas da nota não entram no preço.
              {b3rows.some((r) => r.semTicker) && <div style={{ marginTop: 4 }}>Em {b3rows.filter((r) => r.semTicker).length} linha(s) a nota traz só o nome da empresa. Digite o código para elas entrarem.</div>}
              {b3info.notaOutros > 0 && <div style={{ marginTop: 4 }}>{b3info.notaOutros} operação(ões) de opções, termo ou futuros ficaram de fora.</div>}
            </div>
          )}
          {b3info && (b3info.proventos > 0 || b3info.eventos.length > 0) && (
            <div className="note-info">
              {b3info.proventos > 0 && <div>{b3info.proventos} provento(s) da planilha foram ignorados.</div>}
              {b3info.eventos.length > 0 && <div style={{ marginTop: 4 }}>Eventos que mudam a quantidade e precisam de ajuste manual: {b3info.eventos.slice(0, 6).join("; ")}{b3info.eventos.length > 6 ? "…" : ""}. Importar a planilha de Posição corrige a quantidade.</div>}
            </div>
          )}
          <div className="card flush imp-card">
            <div className="card-head pad">
              <h3 className="card-title">Revise antes de importar</h3>
              <button className="link-btn" onClick={() => fileRef.current && fileRef.current.click()}>adicionar arquivo</button>
            </div>
            <input ref={fileRef} type="file" multiple accept={source === "b3" ? ".xlsx,.xls,.csv,.ods" : ".pdf,application/pdf,image/*"} style={{ display: "none" }} onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
            {b3novos > 0 && (
              <div className="field pad-x" id="b3-ja-tinha" style={{ margin: "0 0 14px" }}><label>{b3novos === 1 ? "Este ativo novo, você" : `Estes ${b3novos} ativos novos, você`}</label>
                <div className="chip-row" role="group" aria-label="Quando você comprou">
                  <button type="button" className={`chip sm ${b3JaTinha ? "active" : ""}`} aria-pressed={b3JaTinha} data-ja="sim" onClick={() => setB3JaTinha(true)}>Já tinha antes do app</button>
                  <button type="button" className={`chip sm ${b3JaTinha ? "" : "active"}`} aria-pressed={!b3JaTinha} data-ja="nao" onClick={() => setB3JaTinha(false)}>Comprei agora</button>
                </div>
                <div className="field-hint">{b3JaTinha ? "Não mexe no seu caixa." : "Sai do seu caixa, com a data de hoje."}</div>
              </div>
            )}
            {b3rows.length > 3 && <div className="imp-conta" data-imp-conta>{b3rows.length} itens · role para ver todos</div>}
            <div className="imp-list">
              {b3rows.map((r) => (
                <div key={r.id} className={`imp-row ${r.action === "ignorar" ? "off" : ""}`}>
                  <div className="imp-top">
                    <div className="imp-main">
                      <div className="imp-desc">{r.kind === "trade" ? `${r.side === "compra" ? "Compra" : "Venda"} · ${r.ticker || r.spec}` : r.ticker}</div>
                      <div className="line-sub">
                        {r.kind === "trade" ? `${r.faltaData ? "sem data" : fmtDatePt(r.date)} · ${r.category}${r.qty > 0 ? ` · ${fmtQty(r.qty)} x ${(r.moeda === "USD" ? fmtUSD : fmtBRL)(r.price)}` : ""}` : `${r.category}${r.qty > 0 ? ` · ${Number(r.qty)} un. · fechamento ${fmtBRL(r.price)}` : ""}`}
                        {r.nota && r.ticker ? " · na nota: " + r.spec : ""}
                        {r.pmDepois ? <span className="pm-line" data-pm>{r.pmAntes ? <>Preço médio: {(r.moeda === "USD" ? fmtUSD : fmtBRL)(r.pmAntes)} → <b>{(r.moeda === "USD" ? fmtUSD : fmtBRL)(r.pmDepois)}</b></> : <>Preço médio inicial: <b>{(r.moeda === "USD" ? fmtUSD : fmtBRL)(r.pmDepois)}</b></>}</span> : null}
                        {r.reason ? " · " + r.reason : ""}
                      </div>
                    </div>
                    <div className="mono imp-amt" style={{ color: r.kind === "trade" ? (r.side === "compra" ? "var(--text)" : "var(--brick)") : "var(--verde-t)" }}>{(r.moeda === "USD" ? fmtUSD : fmtBRL)(r.kind === "trade" ? r.amount : r.value)}</div>
                  </div>
                  <div className="imp-ctrl">
                    {r.nota && <input className={`tk-in ${r.semTicker ? "need" : ""}`} aria-label="Código do ativo" placeholder={r.moeda === "USD" ? "Código (AAPL)" : "Código (PETR4)"} maxLength={7} value={(edits[r.id] && edits[r.id].ticker !== undefined) ? edits[r.id].ticker : r.ticker} onChange={(e) => setEdit(r.id, { ticker: e.target.value.toUpperCase().replace(/[^A-Z0-9.]/g, "") })} />}
                    <select value={r.action} onChange={(e) => setEdit(r.id, { action: e.target.value })}>
                      {b3Options(r).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
            <div className="imp-actions">
              <button className="btn btn-ghost" onClick={reset}>Cancelar</button>
              <button className="btn btn-primary" disabled={b3active.length === 0 || faltaData} onClick={doImportB3}>{faltaData ? "Falta a data da nota" : `Importar ${b3active.length} ${b3active.length === 1 ? "item" : "itens"}`}</button>
            </div>
          </div>
        </>
      )}

      {raw.length > 0 && (
        <>
          <div className="kpi-row">
            <Kpi label="Novas despesas" value={novos.length} sub={fmtBRL(sum(novos) - sum(abates)) + (abates.length ? " já sem estorno" : "")} tone="var(--brick)" />
            <Kpi label="Contas conciliadas" value={baixas.length} sub="dar baixa no que já existe" tone="var(--verde-t)" />
            <Kpi label="Entradas" value={entradas.length} sub={fmtBRL(sum(entradas))} />
            <Kpi label="Ignorados" value={ignor.length} sub="não serão importados" />
          </div>

          <div className="card flush imp-card">
            <div className="card-head pad">
              <h3 className="card-title">Revise antes de importar</h3>
              <button className="link-btn" onClick={() => fileRef.current && fileRef.current.click()}>adicionar arquivo</button>
            </div>
            <input ref={fileRef} type="file" multiple accept={ACEITA_FATURA} style={{ display: "none" }} onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
            <div className="pad-x">
              <div className="chip-row" style={{ marginBottom: 10 }}>
                {[["todos", `Todos (${rows.length})`], ["saidas", "Saídas"], ["entradas", "Entradas"], ["ignorados", `Ignorados (${ignor.length})`]].map(([k, l]) => (
                  <button key={k} className={`chip ${filter === k ? "active" : ""}`} onClick={() => setFilter(k)}>{l}</button>
                ))}
              </div>
              <label className="check-line"><input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} /> Inverter sinais (use se as compras aparecerem como entradas)</label>
              {busy && <div className="field-hint com-giro" role="status"><i className="giro" aria-hidden="true" />{busy}</div>}
              {avisosJsx}
              {ehFatura && (
                <div className="fat-box" id="fat-box">
                  <b id="fat-total-txt">Tudo entra como uma despesa só: {fmtBRL(fatTotV)}</b>
                  <span>{fatLido && !(fatDigitado > 0) ? (fatBaixas > 0 ? `É o total da fatura menos ${fmtBRL(fatBaixas)} de contas que você já tinha. ` : "Esse é o total a pagar que está na fatura. ") : ""}As {novos.length} compras ficam guardadas dentro dela. Em Despesas, toque na fatura para ver os gastos por categoria.</span>
                  {Math.abs(fatDif) >= 0.01 && <span id="fat-dif">As compras marcadas somam {fmtBRL(fatSoma)}. A diferença de {fmtBRL(Math.abs(fatDif))} {fatDif < 0 ? "são créditos, estornos e pagamentos a mais do mês anterior" : "são encargos ou saldo que veio do mês anterior"}, e fica anotada dentro da fatura.</span>}
                  <div className="field" style={{ marginTop: 8 }}><label htmlFor="fat-total">Valor a pagar neste mês (R$)</label><input id="fat-total" inputMode="decimal" value={fatTotal} onChange={(e) => setFatTotal(e.target.value)} placeholder={fatTotV.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} /><div className="field-hint">Deixe em branco para usar {fatLido ? "o total lido do PDF" : "a soma das compras"}.</div></div>
                  <div className="form-grid" style={{ marginTop: 8 }}>
                    <div className="field"><label>Nome</label><input id="fat-nome" value={fatNome} onChange={(e) => setFatNome(e.target.value)} placeholder="Cartão de crédito" /></div>
                    <div className="field"><label>Vencimento da fatura</label><input id="fat-venc" type="date" value={fatVencV} onChange={(e) => setFatVenc(e.target.value)} /></div>
                  </div>
                  <label className="check-line"><input id="fat-pago" type="checkbox" checked={fatPagoV} onChange={(e) => setFatPago(e.target.checked)} /> Esta fatura já foi paga</label>
                </div>
              )}
            </div>
            {(() => {
              // compras que o app não reconheceu: uma linha por loja, com 1 toque para escolher a categoria
              const semCat = rows.filter((x) => x.out && x.action === "novo" && x.category === "outros");
              if (!semCat.length) return null;
              const lojas = Object.values(semCat.reduce((m, x) => { const k = chaveLoja(x.desc) || x.desc; (m[k] = m[k] || { k, r: x, n: 0, v: 0 }).n += 1; m[k].v += Math.abs(x.amount); return m; }, {})).sort((a, b) => b.v - a.v);
              const RAPIDAS = [["restaurante", "Restaurante"], ["mercado", "Mercado"], ["compras", "Compras"], ["transporte", "Transporte"], ["saude", "Saúde"], ["moradia", "Casa"], ["lazer", "Lazer"]];
              return (
                <div className="rev-outros" id="revisar-outros">
                  <b>Revisar {semCat.length} {semCat.length === 1 ? "compra" : "compras"} em Outros</b>
                  <small>Escolha uma vez: o app lembra dessa loja nas próximas faturas.</small>
                  {lojas.slice(0, 12).map((l) => (
                    <div key={l.k} className="rev-l" data-loja={l.k}>
                      <div className="rev-t"><span>{l.r.desc}</span><b className="mono">{fmtBRL(l.v)}{l.n > 1 ? ` · ${l.n}x` : ""}</b></div>
                      <div className="chip-row rev-c">
                        {RAPIDAS.map(([c, nome]) => <button key={c} type="button" className="chip sm" onClick={() => mudarCat(l.r, c)}>{nome}</button>)}
                        <select aria-label={"Outra categoria para " + l.r.desc} value="" onChange={(e) => e.target.value && mudarCat(l.r, e.target.value)}>
                          <option value="">Outra…</option>
                          {EXP_CATS.filter((c) => c.id !== "outros" && !RAPIDAS.some(([k]) => k === c.id)).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                        </select>
                      </div>
                    </div>
                  ))}
                  {lojas.length > 12 && <small>e mais {lojas.length - 12} lojas: ajuste na lista abaixo.</small>}
                </div>
              );
            })()}
            <div className="imp-list">
              {shown.length === 0 && <div className="empty-state">Nada neste filtro.</div>}
              {shown.map((r) => (
                <div key={r.id} className={`imp-row ${r.action === "ignorar" ? "off" : ""}`}>
                  <div className="imp-top">
                    <div className="imp-main"><div className="imp-desc">{r.desc}{r.parc ? " · parcela " + r.parc : ""}</div><div className="line-sub">{fmtDatePt(r.date)}{r.reason ? " · " + r.reason : ""}{r.matchLabel && (r.action === "baixar" || r.action === "receber") ? " · conta encontrada: " + r.matchLabel : ""}</div></div>
                    <div className="mono imp-amt" style={{ color: r.out ? "var(--brick)" : "var(--verde-t)" }}>{r.out ? "−" : "+"} {fmtBRL(Math.abs(r.amount))}</div>
                  </div>
                  <div className="imp-ctrl">
                    <select value={r.action} onChange={(e) => setEdit(r.id, { action: e.target.value })}>
                      {actionOptions(r).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                    {r.out && r.action === "novo" && (
                      <select value={r.category} onChange={(e) => mudarCat(r, e.target.value)}>
                        {EXP_CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="imp-actions">
              <button className="btn btn-ghost" onClick={reset}>Cancelar</button>
              <button className="btn btn-primary" disabled={active.length === 0} onClick={doImport}>Importar {active.length} {active.length === 1 ? "lançamento" : "lançamentos"}</button>
            </div>
          </div>
        </>
      )}

      {importLog.length > 0 && (
        <div className="card">
          <div className="card-head"><h3 className="card-title">Importações anteriores</h3></div>
          {importLog.map((l) => (
            <div key={l.id} className="line-item">
              <div className="line-main"><div className="line-title">{l.label}</div><div className="line-sub">{fmtDatePt(l.date)} · {l.investimentos !== undefined ? [[l.investimentos, "investimento", "investimentos"], [l.cotacoes, "cotação", "cotações"]].filter((x) => x[0]).map((x) => x[0] + " " + x[x[0] === 1 ? 1 : 2]).join(", ") || "nada novo" : [[l.despesas, "despesa", "despesas"], [l.entradas, "entrada", "entradas"], [l.baixas, "conta baixada", "contas baixadas"]].filter((x) => x[0]).map((x) => x[0] + " " + x[x[0] === 1 ? 1 : 2]).join(", ") || "nada novo"}</div></div>
              <button className="btn btn-ghost sm" onClick={() => { if (window.confirm("Desfazer esta importação? Os lançamentos criados por ela serão apagados. Baixas em contas e cotações atualizadas não são revertidas.")) undoImport(l.id); }}>Desfazer</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ImportTab;
