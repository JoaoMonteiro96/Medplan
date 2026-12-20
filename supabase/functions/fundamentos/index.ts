// Sallos: indicadores de um FII ou de uma ação (plano Pro da brapi, 29/11/2026), dividend yield por ano (08/12/2026)
// e histórico longo de preços.
// O app chama ?t=HGLG11. A resposta fica guardada 24 horas na tabela "fundamentos".
// Na primeira vez de cada ativo, também grava até 10 anos de preços em "precos_hist" (sem apagar o que já existe):
// fechamento, máxima, mínima e, desde 20/12/2026, abertura e volume (para o gráfico de velas; marca "histV: 2").
// O token fica no segredo BRAPI_TOKEN (Edge Functions > Secrets).
// Só responde para quem está logado no app (para ninguém de fora gastar a cota da brapi); quem não está logado
// lê o que já está guardado na tabela "fundamentos", que é aberta para leitura.
import { createClient } from "npm:@supabase/supabase-js@2";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const TOKEN = Deno.env.get("BRAPI_TOKEN") ?? "";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
const brapi = async (caminho: string) => {
  const r = await fetch("https://brapi.dev" + caminho, { headers: { Authorization: "Bearer " + TOKEN } });
  if (!r.ok) return null;
  return await r.json().catch(() => null);
};
// quem chama precisa estar logado (o app manda o login da pessoa)
async function logado(req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt || jwt.startsWith("sb_")) return false;
  try { const { data } = await sb.auth.getUser(jwt); return !!data?.user; } catch (_e) { return false; }
}
const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null);

// FII: P/VP, rendimento de 1 e 12 meses, valor patrimonial por cota, patrimônio, cotistas
async function fii(t: string) {
  const j = await brapi("/api/v2/fii/indicators?symbols=" + encodeURIComponent(t));
  const x = j?.fiis?.[0];
  if (!x) return null;
  return {
    tipo: "fii", data: String(x.asOfDate || "").slice(0, 10) || null, nome: x.name || null,
    pvp: n(x.priceToNav), vpCota: n(x.navPerShare), dy12: n(x.dividendYield12m), dy1: n(x.dividendYield1m), retornoMes: n(x.monthlyReturn),
    cotistas: n(x.totalInvestors), cotas: n(x.sharesOutstanding), patrimonio: n(x.equity), ativos: n(x.totalAssets),
    tipoFii: x.segmentType || null, segmento: x.segmentoAtuacao || null, gestao: x.tipoGestao || null, administrador: x.administratorName || null,
    versao: 3,
  };
}
// ação, unit, ETF ou BDR: múltiplos e números da empresa
async function acao(t: string) {
  const j = await brapi("/api/quote/" + encodeURIComponent(t) + "?modules=defaultKeyStatistics,financialData,summaryProfile");
  const x = j?.results?.[0];
  if (!x) return null;
  const k = x.defaultKeyStatistics || {}, f = x.financialData || {}, s = x.summaryProfile || {};
  return {
    tipo: "acao", nome: x.longName || x.shortName || null, versao: 3,
    pl: n(x.priceEarnings) ?? n(k.trailingPE), pvp: n(k.priceToBook), lpa: n(x.earningsPerShare) ?? n(k.trailingEps), vpa: n(k.bookValue),
    dy: n(k.dividendYield), roe: n(f.returnOnEquity), roa: n(f.returnOnAssets),
    margemBruta: n(f.grossMargins), margemOper: n(f.operatingMargins), margemLiq: n(f.profitMargins) ?? n(k.profitMargins), margemEbitda: n(f.ebitdaMargins),
    dividaPl: n(f.debtToEquity), divida: n(f.totalDebt), caixa: n(f.totalCash), liqCorrente: n(f.currentRatio),
    receita: n(f.totalRevenue), ebitda: n(f.ebitda), lucro: n(k.netIncomeToCommon), fcl: n(f.freeCashflow), fco: n(f.operatingCashflow),
    valorMercado: n(x.marketCap) ?? n(k.marketCap), ev: n(k.enterpriseValue), evEbitda: n(k.enterpriseToEbitda), evReceita: n(k.enterpriseToRevenue),
    crescReceita: n(f.revenueGrowth), crescLucro: n(f.earningsGrowth), crescReceitaAno: n(f.revenueGrowthAnnual), crescLucroAno: n(f.earningsGrowthAnnual),
    acoes: n(k.sharesOutstanding), beta: n(k.beta), volume: n(x.regularMarketVolume), trimestre: k.mostRecentQuarter ? String(k.mostRecentQuarter).slice(0, 10) : null,
    setor: s.sectorDisp || s.sector || null, industria: s.industryDisp || s.industry || null, listagem: s.listingSegment || null, funcionarios: n(s.fullTimeEmployees),
  };
}
// até 10 anos de preços de cada dia, para o gráfico de 5 anos e as velas da Análise completa.
// A abertura e o volume entram pela função do banco "precos_hist_completar", que só completa o dia que já existe
// quando o fechamento é o mesmo (a B3 é quem manda). Sem essa função no banco, grava como antes e devolve velas: false.
async function historico(t: string) {
  const j = await brapi("/api/quote/" + encodeURIComponent(t) + "?range=10y&interval=1d");
  const h = (j?.results?.[0]?.historicalDataPrice ?? []) as Record<string, number>[];
  const porDia = new Map<string, Record<string, unknown>>();
  for (const x of h) {
    if (!(n(x.close) && x.close > 0 && n(x.date))) continue;
    const data = new Date((x.date - 3 * 3600) * 1000).toISOString().slice(0, 10); // dia em Brasília
    porDia.set(data, {
      ticker: t, data, fechamento: Math.round(x.close * 100) / 100, maxima: n(x.high), minima: n(x.low),
      abertura: n(x.open) && x.open > 0 ? Math.round(x.open * 100) / 100 : null, volume: n(x.volume) && x.volume > 0 ? Math.round(x.volume) : null,
    });
  }
  const linhas = [...porDia.values()];
  let velas = linhas.length > 0;
  for (let i = 0; velas && i < linhas.length; i += 1000) {
    const { error } = await sb.rpc("precos_hist_completar", { linhas: linhas.slice(i, i + 1000) });
    if (error) velas = false;
  }
  if (!velas) {
    const antes = linhas.map((x) => ({ ticker: x.ticker, data: x.data, fechamento: x.fechamento, maxima: x.maxima, minima: x.minima }));
    for (let i = 0; i < antes.length; i += 1000) await sb.from("precos_hist").upsert(antes.slice(i, i + 1000), { onConflict: "ticker,data", ignoreDuplicates: true });
  }
  return { n: linhas.length, velas };
}

// 08/12/2026: dividend yield de cada ano (proventos por ação/cota com data com no ano ÷ preço médio do ano),
// dos últimos 5 anos fechados e do ano atual até agora. Proventos e preços da brapi (cashDividends e fechamento mensal).
type Prov = { rate?: number; lastDatePrior?: string; paymentDate?: string; label?: string; isinCode?: string };
export function calcDyAnos(precos: { date: number; close: number }[], provs: Prov[], hoje = new Date()) {
  const anoHoje = hoje.getFullYear();
  const conta: Record<string, number> = {};
  provs.forEach((p) => { if (p.isinCode) conta[p.isinCode] = (conta[p.isinCode] || 0) + 1; });
  const isin = Object.keys(conta).sort((a, b) => conta[b] - conta[a])[0];
  const vistos = new Set<string>(), porAno: Record<number, number> = {};
  for (const p of provs) {
    const r = Number(p.rate); const d = String(p.lastDatePrior || p.paymentDate || "").slice(0, 10);
    if (!(r > 0) || !/^\d{4}-/.test(d) || /AMORT|SUBSCR|RESTIT/i.test(String(p.label || ""))) continue;
    if (isin && p.isinCode && p.isinCode !== isin) continue; // outra classe de ação da mesma empresa
    const k = d + "|" + String(p.label || "") + "|" + r.toFixed(8);
    if (vistos.has(k)) continue; vistos.add(k);
    const a = Number(d.slice(0, 4)); porAno[a] = (porAno[a] || 0) + r;
  }
  const precoAno: Record<number, number[]> = {};
  for (const h of precos) { if (!(h && h.close > 0 && h.date)) continue; const a = new Date(h.date * 1000).getUTCFullYear(); (precoAno[a] = precoAno[a] || []).push(h.close); }
  const anos = [];
  for (let a = anoHoje - 5; a <= anoHoje; a++) {
    const ps = precoAno[a]; if (!ps || ps.length < (a === anoHoje ? 1 : 6)) continue; // ano com poucos meses de preço daria uma média torta
    const preco = ps.reduce((x, y) => x + y, 0) / ps.length, porAcao = porAno[a] || 0;
    anos.push({ ano: a, porAcao: Math.round(porAcao * 10000) / 10000, preco: Math.round(preco * 100) / 100, dy: preco > 0 ? Math.round((porAcao / preco) * 10000) / 10000 : null, parcial: a === anoHoje });
  }
  return anos;
}
async function dyAnos(t: string) {
  const j = await brapi("/api/quote/" + encodeURIComponent(t) + "?dividends=true&range=10y&interval=1mo");
  const x = j?.results?.[0];
  if (!x) return null;
  return calcDyAnos(x.historicalDataPrice || [], x.dividendsData?.cashDividends || []);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return resp("ok");
  if (!TOKEN) return resp({ erro: "Falta o segredo BRAPI_TOKEN" }, 500);
  const t = (new URL(req.url).searchParams.get("t") || "").toUpperCase().trim();
  if (!/^[A-Z0-9]{4}\d{1,2}B?$/.test(t)) return resp({ erro: "código inválido" }, 400);
  const { data: guardado } = await sb.from("fundamentos").select("dados,atualizado,hist_em").eq("ticker", t).maybeSingle();
  const dadosG = (guardado?.dados ?? null) as Record<string, unknown> | null;
  const guardadoResp = () => resp({ ticker: t, ...(dadosG as Record<string, unknown>), em: guardado!.atualizado });
  const fresco = !!guardado && dadosG?.versao === 3 && Date.now() - new Date(guardado.atualizado as string).getTime() < 24 * 3600e3;
  const temVelas = Number(dadosG?.histV) >= 2; // abertura e volume desse papel já gravados
  if (fresco && temVelas) return guardadoResp();
  if (!(await logado(req))) return guardado ? guardadoResp() : resp({ erro: "entre na sua conta para buscar" }, 401);
  let dados: Record<string, unknown> | null = null;
  if (fresco) dados = { ...(dadosG as Record<string, unknown>) }; // indicadores em dia: falta só a abertura e o volume
  else {
    dados = /11B?$/.test(t) ? await fii(t) : null;
    if (!dados) dados = await acao(t);
    if (!dados) return resp({ ticker: t, erro: "sem dados" }, guardado ? 200 : 404);
    try { const dya = await dyAnos(t); if (dya && dya.length) dados.dyAnos = dya; } catch (_e) { /* segue sem */ }
  }
  let histEm = guardado?.hist_em ?? null, velas = temVelas;
  const tentou = Number(dadosG?.velasTent) || 0; // última tentativa de gravar as velas que não deu certo
  if (!histEm || (!temVelas && Date.now() - tentou > 6 * 3600e3)) {
    try { const r = await historico(t); if (r.n && !histEm) histEm = new Date().toISOString(); if (r.velas) velas = true; } catch (_e) { /* tenta de novo depois */ }
    if (!velas) dados.velasTent = Date.now();
  } else if (!temVelas && tentou) dados.velasTent = tentou;
  if (velas) { dados.histV = 2; delete dados.velasTent; }
  const agora = fresco ? (guardado!.atualizado as string) : new Date().toISOString();
  await sb.from("fundamentos").upsert({ ticker: t, dados, atualizado: agora, hist_em: histEm });
  return resp({ ticker: t, ...dados, em: agora });
});
