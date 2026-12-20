// Contas da análise técnica (gráfico da Análise completa). Só matemática, sem tela: o teste roda este arquivo direto.
// São as fórmulas públicas de sempre (média móvel, IFR de Wilder, MACD, Bollinger, estocástico, ADX, ATR, OBV).
// Cada barra: { d: "AAAA-MM-DD", o: abertura, h: máxima, l: mínima, c: fechamento, v: volume ou null }

const soma = (a) => a.reduce((s, x) => s + x, 0);

// média móvel simples: null enquanto não há n valores
export function media(vals, n) {
  const out = new Array(vals.length).fill(null); if (!(n >= 1)) return out;
  let s = 0;
  for (let i = 0; i < vals.length; i++) { s += vals[i]; if (i >= n) s -= vals[i - n]; if (i >= n - 1) out[i] = s / n; }
  return out;
}
// média móvel exponencial: começa pela média simples dos n primeiros
export function mediaExp(vals, n) {
  const out = new Array(vals.length).fill(null); if (!(n >= 1) || vals.length < n) return out;
  const k = 2 / (n + 1); let e = soma(vals.slice(0, n)) / n; out[n - 1] = e;
  for (let i = n; i < vals.length; i++) { e = vals[i] * k + e * (1 - k); out[i] = e; }
  return out;
}
// média de uma série que começa com vazios (ex.: a linha de sinal do MACD)
function mediaDe(serie, n, exp) {
  const ini = serie.findIndex((x) => x !== null), out = new Array(serie.length).fill(null);
  if (ini < 0) return out;
  const m = (exp ? mediaExp : media)(serie.slice(ini), n);
  m.forEach((x, i) => { out[ini + i] = x; });
  return out;
}
// Bandas de Bollinger: média de n e k desvios-padrão para cima e para baixo
export function bollinger(vals, n = 20, k = 2) {
  const meio = media(vals, n), sup = meio.map(() => null), inf = meio.map(() => null);
  for (let i = n - 1; i < vals.length; i++) {
    let q = 0; for (let j = i - n + 1; j <= i; j++) q += (vals[j] - meio[i]) ** 2;
    const dp = Math.sqrt(q / n); sup[i] = meio[i] + k * dp; inf[i] = meio[i] - k * dp;
  }
  return { meio, sup, inf };
}
// IFR (RSI) de Wilder, de 0 a 100
export function ifr(vals, n = 14) {
  const out = new Array(vals.length).fill(null); if (vals.length <= n) return out;
  let g = 0, p = 0;
  for (let i = 1; i <= n; i++) { const d = vals[i] - vals[i - 1]; if (d >= 0) g += d; else p -= d; }
  g /= n; p /= n; out[n] = p === 0 ? 100 : 100 - 100 / (1 + g / p);
  for (let i = n + 1; i < vals.length; i++) {
    const d = vals[i] - vals[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; p = (p * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = p === 0 ? 100 : 100 - 100 / (1 + g / p);
  }
  return out;
}
// MACD: média exponencial rápida − lenta; sinal = média exponencial da linha; histograma = linha − sinal
export function macd(vals, r = 12, l = 26, s = 9) {
  const a = mediaExp(vals, r), b = mediaExp(vals, l);
  const linha = vals.map((_, i) => (a[i] !== null && b[i] !== null ? a[i] - b[i] : null));
  const sinal = mediaDe(linha, s, true);
  return { linha, sinal, hist: linha.map((x, i) => (x !== null && sinal[i] !== null ? x - sinal[i] : null)) };
}
// Estocástico lento: onde o fechamento está entre a mínima e a máxima de n barras (0 a 100), suavizado
export function estocastico(barras, n = 14, k = 3, d = 3) {
  const bruto = barras.map((_, i) => {
    if (i < n - 1) return null;
    let hi = -Infinity, lo = Infinity; for (let j = i - n + 1; j <= i; j++) { hi = Math.max(hi, barras[j].h); lo = Math.min(lo, barras[j].l); }
    return hi > lo ? ((barras[i].c - lo) / (hi - lo)) * 100 : 50;
  });
  const K = mediaDe(bruto, k, false);
  return { k: K, d: mediaDe(K, d, false) };
}
const tr = (b, ant) => (ant ? Math.max(b.h - b.l, Math.abs(b.h - ant.c), Math.abs(b.l - ant.c)) : b.h - b.l);
// ATR de Wilder: quanto o preço costuma andar por barra
export function atr(barras, n = 14) {
  const out = new Array(barras.length).fill(null); if (barras.length <= n) return out;
  let a = 0; for (let i = 1; i <= n; i++) a += tr(barras[i], barras[i - 1]);
  a /= n; out[n] = a;
  for (let i = n + 1; i < barras.length; i++) { a = (a * (n - 1) + tr(barras[i], barras[i - 1])) / n; out[i] = a; }
  return out;
}
// ADX de Wilder com +DI e −DI: força do movimento (não diz a direção)
export function adx(barras, n = 14) {
  const N = barras.length, mais = new Array(N).fill(null), menos = new Array(N).fill(null), out = new Array(N).fill(null);
  if (N <= n * 2) return { adx: out, mais, menos };
  let sTR = 0, sP = 0, sM = 0; const dx = new Array(N).fill(null);
  for (let i = 1; i < N; i++) {
    const up = barras[i].h - barras[i - 1].h, dn = barras[i - 1].l - barras[i].l;
    const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0, t = tr(barras[i], barras[i - 1]);
    if (i <= n) { sTR += t; sP += p; sM += m; } else { sTR = sTR - sTR / n + t; sP = sP - sP / n + p; sM = sM - sM / n + m; }
    if (i >= n) {
      mais[i] = sTR > 0 ? (sP / sTR) * 100 : 0; menos[i] = sTR > 0 ? (sM / sTR) * 100 : 0;
      const s = mais[i] + menos[i]; dx[i] = s > 0 ? (Math.abs(mais[i] - menos[i]) / s) * 100 : 0;
    }
  }
  let a = 0; for (let i = n; i < n * 2; i++) a += dx[i];
  a /= n; out[n * 2 - 1] = a;
  for (let i = n * 2; i < N; i++) { a = (a * (n - 1) + dx[i]) / n; out[i] = a; }
  return { adx: out, mais, menos };
}
// OBV: soma o volume nos dias de alta e tira nos de queda
export function obv(barras) {
  let s = 0;
  return barras.map((b, i) => { if (i > 0 && b.v != null) { if (b.c > barras[i - 1].c) s += b.v; else if (b.c < barras[i - 1].c) s -= b.v; } return s; });
}
// HiLo: média das máximas e das mínimas de n barras; a linha fica embaixo do preço na alta e em cima na queda
export function hilo(barras, n = 8) {
  const mh = media(barras.map((b) => b.h), n), ml = media(barras.map((b) => b.l), n), out = new Array(barras.length).fill(null);
  let alta = null;
  for (let i = n; i < barras.length; i++) {
    if (barras[i].c > mh[i - 1]) alta = true; else if (barras[i].c < ml[i - 1]) alta = false;
    if (alta !== null) out[i] = { v: alta ? ml[i - 1] : mh[i - 1], alta };
  }
  return out;
}
// junta os dias em semanas ("S", começando na segunda) ou em meses ("M")
export function agrupar(barras, por) {
  if (por !== "S" && por !== "M") return barras;
  const chave = (d) => {
    if (por === "M") return d.slice(0, 7);
    const [y, m, dd] = d.split("-").map(Number), dt = new Date(Date.UTC(y, m - 1, dd));
    dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7)); return dt.toISOString().slice(0, 10);
  };
  const out = []; let k0 = null;
  for (const b of barras) {
    const k = chave(b.d), u = out[out.length - 1];
    if (k !== k0) { out.push({ ...b, d0: b.d }); k0 = k; } else {
      u.h = Math.max(u.h, b.h); u.l = Math.min(u.l, b.l); u.c = b.c; u.d = b.d;
      u.v = u.v == null && b.v == null ? null : (u.v || 0) + (b.v || 0);
      if (b.vivo) { u.vivo = true; u.em = b.em; } if (b.semAb) u.semAb = true;
    }
  }
  return out;
}
// Heikin-Ashi: velas "suavizadas" (cada uma parte da média da anterior)
export function heikin(barras) {
  const out = [];
  barras.forEach((b, i) => {
    const c = (b.o + b.h + b.l + b.c) / 4, o = i ? (out[i - 1].o + out[i - 1].c) / 2 : (b.o + b.c) / 2;
    out.push({ ...b, o, c, h: Math.max(b.h, o, c), l: Math.min(b.l, o, c), real: b.c });
  });
  return out;
}
// Suporte e resistência: topos e fundos (o maior ou o menor de `janela` barras para cada lado) que o preço tocou
// mais de uma vez, juntando os que ficam a menos de `tol` um do outro. Devolve até `q` abaixo e `q` acima do último preço.
export function niveis(barras, { janela = 4, tol = 0.018, q = 2 } = {}) {
  const pv = [];
  for (let i = janela; i < barras.length - janela; i++) {
    let topo = true, fundo = true;
    for (let j = i - janela; j <= i + janela; j++) { if (barras[j].h > barras[i].h) topo = false; if (barras[j].l < barras[i].l) fundo = false; }
    if (topo) pv.push(barras[i].h); if (fundo) pv.push(barras[i].l);
  }
  pv.sort((a, b) => a - b);
  const gr = [];
  for (const p of pv) { const g = gr[gr.length - 1]; if (g && p / g.v - 1 < tol) { g.n++; g.s += p; g.v = g.s / g.n; } else gr.push({ v: p, s: p, n: 1 }); }
  const ult = barras.length ? barras[barras.length - 1].c : 0;
  // primeiro os que o preço tocou mais de uma vez; se faltar, completa com o topo ou o fundo mais perto
  const lado = (acima) => {
    const c = gr.filter((g) => (acima ? g.v > ult * 1.005 : g.v < ult * 0.995)).sort((a, b) => (acima ? a.v - b.v : b.v - a.v));
    return [...c.filter((g) => g.n >= 2), ...c.filter((g) => g.n < 2)].slice(0, q).sort((a, b) => (acima ? a.v - b.v : b.v - a.v)).map((g) => ({ v: g.v, toques: g.n, tipo: acima ? "res" : "sup" }));
  };
  const sup = lado(false), res = lado(true);
  return [...res.reverse(), ...sup];
}
// Fibonacci: do fundo ao topo do período (ou do topo ao fundo, se o topo veio antes)
export const FIBO = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
export function fibonacci(barras) {
  if (!barras.length) return null;
  let iT = 0, iF = 0;
  barras.forEach((b, i) => { if (b.h > barras[iT].h) iT = i; if (b.l < barras[iF].l) iF = i; });
  const topo = barras[iT].h, fundo = barras[iF].l;
  if (!(topo > fundo)) return null;
  const sobe = iF < iT; // o fundo veio antes: mede a volta a partir do topo
  return { topo, fundo, iTopo: iT, iFundo: iF, sobe, niveis: FIBO.map((p) => ({ p, v: sobe ? topo - (topo - fundo) * p : fundo + (topo - fundo) * p })) };
}
// Canal de tendência: reta que melhor acompanha os fechamentos (regressão linear) e k desvios para cada lado
export function canal(vals, k = 2) {
  const n = vals.length; if (n < 3) return null;
  const mx = (n - 1) / 2, my = soma(vals) / n; let sxy = 0, sxx = 0;
  vals.forEach((y, x) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; });
  const b = sxy / sxx, a = my - b * mx; let q = 0;
  vals.forEach((y, x) => { q += (y - (a + b * x)) ** 2; });
  return { a, b, dp: Math.sqrt(q / n) * k };
}
// valores redondos para o eixo (1, 2, 2,5, 5 × potência de 10)
export function marcas(min, max, alvo = 4) {
  if (!(max > min)) return { passo: 1, vals: [min] };
  const bruto = (max - min) / alvo, p10 = Math.pow(10, Math.floor(Math.log10(bruto))), m = bruto / p10;
  const passo = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p10, vals = [];
  for (let v = Math.ceil(min / passo - 1e-9) * passo; v <= max + 1e-9 && vals.length < 12; v += passo) vals.push(Math.round(v / passo) * passo);
  return { passo, vals };
}
