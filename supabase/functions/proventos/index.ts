// Sallos: proventos (dividendos, JCP e rendimentos) de uma ação ou FII, direto da B3 (dados públicos).
// 30/12/2026: a B3 recusa boa parte das consultas do servidor, e um JCP anunciado podia levar mais de uma semana para aparecer
// (o da VAMO3). Agora a brapi (plano que o Sallos já assina, segredo BRAPI_TOKEN) é consultada junto e completa o que faltar.
// Versão de 31/12/2026 (3). O app chama ?t=BTAL11. A resposta fica guardada 12 horas na tabela "proventos_b3".
import { createClient } from "npm:@supabase/supabase-js@2";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sallos-cron", "Content-Type": "application/json" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
const b64 = (o: unknown) => btoa(JSON.stringify(o));
const iso = (br: string) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(br || "").trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const num = (v: string) => Number(String(v || "").replace(/\./g, "").replace(",", "."));
// sufixo do código -> tipo da ação no código ISIN (3 = ON, 4 = PN, 5 = PNA, 6 = PNB, 11 = unit)
const ISIN: Record<string, string> = { "3": "ACNOR", "4": "ACNPR", "5": "ACNPA", "6": "ACNPB", "7": "ACNPC", "8": "ACNPD", "11": "CDAM" };

// aumente quando a leitura mudar: listas guardadas por uma versão antiga são refeitas na próxima consulta; sem ?t, a função diz a versão
const VERSAO = 3;
const log: string[] = [];
async function b3(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", Accept: "application/json, text/plain, */*", Referer: "https://sistemaswebb3-listados.b3.com.br/" }, signal: AbortSignal.timeout(8000) });
  const txt = await r.text();
  log.push(r.status + " " + txt.slice(0, 120));
  if (!r.ok) return null;
  let j = null; try { j = JSON.parse(txt); } catch (_e) { /* */ }
  return Array.isArray(j) ? j[0] : j;
}

type Prov = { data_com: string | null; pagamento: string | null; valor: number; tipo: string; ref: string };
const lista = (cd: Record<string, string>[]): Prov[] => (cd || []).map((x) => ({ data_com: iso(x.lastDatePrior), pagamento: iso(x.paymentDate), valor: num(x.rate), tipo: String(x.label || "").trim(), ref: String(x.relatedTo || "").trim() }))
  .filter((x) => x.valor > 0 && x.data_com);

// ok = a fonte respondeu de verdade (lista vazia vale: há papel que não paga); null = a fonte falhou
async function buscarB3(t: string): Promise<{ proventos: Prov[]; nome: string } | null> {
  const m = /^([A-Z0-9]{4})(\d{1,2})B?$/.exec(t);
  if (!m) return null;
  const [, raiz, suf] = m;
  if (suf === "11") {
    const f = await b3("https://sistemaswebb3-listados.b3.com.br/fundsProxy/fundsCall/GetListedSupplementFunds/" + b64({ cnpj: "0", identifierFund: raiz, typeFund: 7 })).catch(() => null);
    if (f && (f.cashDividends?.length || f.fund)) {
      // se vierem várias classes (ex.: units), fica só com a cota do fundo (CTF) ou a unit (CDA)
      const cd = f.cashDividends || [], cls = (x: Record<string, string>) => String(x.isinCode || x.assetIssued || "").slice(6, 9);
      const pref = ["CTF", "CDA"].find((k) => cd.some((x: Record<string, string>) => cls(x) === k));
      return { proventos: lista(pref ? cd.filter((x: Record<string, string>) => cls(x) === pref) : cd), nome: f.fund || "" };
    }
  }
  const c = await b3("https://sistemaswebb3-listados.b3.com.br/listedCompaniesProxy/CompanyCall/GetListedSupplementCompany/" + b64({ issuingCompany: raiz, language: "pt-br" })).catch(() => null);
  if (!c) return null;
  const tipo = ISIN[suf];
  const cd = (c.cashDividends || []).filter((x: Record<string, string>) => !tipo || String(x.isinCode || x.assetIssued || "").slice(6).startsWith(tipo));
  return { proventos: lista(cd), nome: c.tradingName || "" };
}

// === JUNTAR-INI (testado em ferramentas/testes/proventos-juntar.cjs) ===
type ProvBrapi = { rate?: number; rawRate?: number; lastDatePrior?: string | null; paymentDate?: string | null; label?: string; isinCode?: string; relatedTo?: string };
const dia = (v: unknown) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? String(v).slice(0, 10) : null);
const maisDias = (iso: string, n: number) => new Date(Date.parse(iso + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const jeito = (tipo: string) => (/JRS|JUROS|JCP/i.test(tipo) ? "jcp" : /REND/i.test(tipo) ? "rend" : /AMORT/i.test(tipo) ? "amort" : "div");
// só do último ano até os próximos 45 dias: há banco com JCP mensal marcado até 2028, que a B3 também não mostra
// depois de uma bonificação ou desdobramento, a brapi divide os proventos antigos; aqui o valor volta ao original (bonificação) ou o item
// fica de fora (outros eventos), senão o mesmo JCP apareceria duas vezes, com valores diferentes (visto no ITUB4)
type Evento = { factor?: number; label?: string; lastDatePrior?: string | null };
function listaBrapi(cd: ProvBrapi[], t: string, hoje: string, eventos: Evento[] = []): Prov[] {
  const suf = t.slice(4).replace(/B$/, ""), classe = suf === "11" ? null : ISIN[suf];
  const valorPago = (x: ProvBrapi) => {
    if (x.rawRate) return Number(x.rawRate);
    const c = dia(x.lastDatePrior) || ""; let v = Number(x.rate);
    for (const e of eventos || []) { const d = dia(e.lastDatePrior); if (!d || c > d) continue; v = /BONIF/i.test(String(e.label || "")) && Number(e.factor) > 1 ? v * Number(e.factor) : 0; }
    return Math.round(v * 1e8) / 1e8;
  };
  return (cd || []).map((x) => ({ isin: String(x.isinCode || ""), data_com: dia(x.lastDatePrior), pagamento: dia(x.paymentDate), valor: valorPago(x), tipo: /^JCP$/i.test(String(x.label || "").trim()) ? "JRS CAP PROPRIO" : String(x.label || "").trim(), ref: String(x.relatedTo || "").trim() }))
    .filter((x) => x.valor > 0 && x.data_com && x.data_com >= maisDias(hoje, -400) && x.data_com <= maisDias(hoje, 45) && !/SUBSCR|RESTIT/i.test(x.tipo))
    .filter((x) => !x.isin || (classe ? x.isin.slice(6).startsWith(classe) : !/^ACN/.test(x.isin.slice(6))))
    .map(({ isin: _i, ...x }) => x);
}
// põe em "base" só o que ainda não está lá. O mesmo provento tem o mesmo tipo e valor, e o mesmo pagamento ou a mesma data com;
// dois iguais com pagamentos diferentes (JCP da Petrobras em duas parcelas) são dois de verdade e continuam dois.
function juntar(base: Prov[], outra: Prov[]): Prov[] {
  const out = base.map((x) => ({ ...x })), livres = new Set(out.map((_x, i) => i)), sobra: Prov[] = [];
  const perto = (a: Prov, b: Prov) => jeito(a.tipo) === jeito(b.tipo) && Math.abs(a.valor - b.valor) <= Math.max(1e-6, a.valor * 5e-4);
  const semPag = (x: Prov) => !x.pagamento || /^9999/.test(x.pagamento);
  for (const x of outra) { const i = out.findIndex((y, k) => livres.has(k) && perto(x, y) && x.data_com === y.data_com && x.pagamento === y.pagamento); if (i >= 0) livres.delete(i); else sobra.push(x); }
  for (const x of sobra) {
    if (!semPag(x) && out.some((y) => perto(x, y) && y.pagamento === x.pagamento)) continue; // a mesma parcela com outra data com
    const i = out.findIndex((y, k) => livres.has(k) && perto(x, y) && x.data_com === y.data_com);
    if (i >= 0) { livres.delete(i); if (semPag(out[i]) && !semPag(x)) out[i].pagamento = x.pagamento; continue; }
    out.push({ ...x });
  }
  // a brapi às vezes traz o mesmo JCP duas vezes, cheio e já sem o imposto (85% ou 82,5% exatos; visto na B3SA3): fica o cheio, que o app desconta
  const jaSemImposto = (x: Prov) => !x.ref && jeito(x.tipo) === "jcp" && out.some((y) => y !== x && jeito(y.tipo) === "jcp" && y.data_com === x.data_com && y.pagamento === x.pagamento && [0.85, 0.825].some((k) => Math.abs(y.valor * k - x.valor) <= 1e-7));
  return out.filter((x) => !jaSemImposto(x)).sort((a, b) => String(b.data_com).localeCompare(String(a.data_com)));
}
// a fonte às vezes corrige o valor depois do anúncio (B3SA3 em 31/12/2026: de 0,1008 para 0,1010). O mesmo provento com até 1% de diferença
// aparece uma vez só: vale o que tem a referência da B3, depois o que veio agora, depois o maior
function semRevisados(todos: Prov[], agora: Prov[]): Prov[] {
  const nota = (x: Prov) => (x.ref ? 2 : 0) + (agora.some((y) => jeito(y.tipo) === jeito(x.tipo) && y.data_com === x.data_com && y.valor === x.valor) ? 1 : 0);
  const troca = (x: Prov, y: Prov) => { const d = Math.abs(x.valor - y.valor); return y !== x && jeito(y.tipo) === jeito(x.tipo) && y.data_com === x.data_com && y.pagamento === x.pagamento && d > 0 && d <= x.valor * 0.01 && (nota(y) > nota(x) || (nota(y) === nota(x) && y.valor > x.valor)); };
  return todos.filter((x) => x.ref || !todos.some((y) => troca(x, y)));
}
// === JUNTAR-FIM ===

const BRAPI = Deno.env.get("BRAPI_TOKEN") ?? "";
async function brapi(caminho: string) {
  if (!BRAPI) return null;
  try {
    const r = await fetch("https://brapi.dev" + caminho, { headers: { Authorization: "Bearer " + BRAPI }, signal: AbortSignal.timeout(8000) });
    log.push("brapi " + r.status);
    return r.ok ? await r.json() : null;
  } catch (_e) { return null; }
}
async function buscarBrapi(t: string): Promise<Prov[] | null> {
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  if (/11B?$/.test(t)) {
    const f = await brapi("/api/v2/fii/dividends?symbols=" + encodeURIComponent(t));
    if (f?.dividends?.length) return listaBrapi(f.dividends, t, hoje);
  }
  const j = await brapi("/api/quote/" + encodeURIComponent(t) + "?dividends=true");
  const x = j?.results?.[0];
  return x ? listaBrapi(x.dividendsData?.cashDividends || [], t, hoje, x.dividendsData?.stockDividends || []) : null;
}

// as duas fontes ao mesmo tempo, mais o que já estava guardado (a B3 só mostra uns 12 meses e o histórico vai crescendo).
// null = nenhuma respondeu: fica o guardado e a próxima consulta tenta de novo.
async function buscar(t: string, guardado: { proventos?: Prov[]; nome?: string } | null) {
  const [a, b] = await Promise.all([buscarB3(t), buscarBrapi(t)]);
  if (!a && !b) return null;
  const antes = guardado?.proventos ?? [];
  // sem a B3, o guardado entra inteiro (dois JCPs de mesmo valor em meses diferentes, com o mesmo pagamento, são dois; visto na VIVT3)
  return { v: VERSAO, proventos: semRevisados(juntar(a ? juntar(a.proventos, antes) : antes, b ?? []), [...(a?.proventos ?? []), ...(b ?? [])]), nome: a?.nome || guardado?.nome || "" };
}

// Senha das tarefas automáticas: o agendador do Supabase manda o cabeçalho x-sallos-cron com o valor do
// segredo CRON_SEGREDO (guardado no painel, em Edge Functions). Sem esse segredo, a função aceita qualquer
// chamada, para nada parar durante a troca.
const CRON_SEGREDO = Deno.env.get("CRON_SEGREDO") ?? "";
const doAgendador = (req: Request) => CRON_SEGREDO !== "" && !!CRON_SEGREDO && req.headers.get("x-sallos-cron") === CRON_SEGREDO; // sem segredo no painel, ninguém passa (09/12/2026)
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return resp("ok");
  const u = new URL(req.url);
  const t = (u.searchParams.get("t") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  log.length = 0;
  if (!/^(?=\d{0,3}[A-Z])[A-Z0-9]{4}\d{1,2}$/.test(t)) return resp({ erro: "informe ?t=TICKER (ex.: PETR4, MXRF11)", versao: VERSAO }, 400);
  const debug = u.searchParams.has("debug") && !!CRON_SEGREDO && doAgendador(req);
  const { data: c } = await sb.from("proventos_b3").select("dados,em").eq("ticker", t).maybeSingle();
  if (c && !debug && c.dados?.v === VERSAO && Date.now() - new Date(c.em).getTime() < 12 * 3600e3) return resp(c.dados);
  // limite de buscas novas na B3: no máximo 200 por hora (o resto recebe o que já está guardado)
  const { count } = await sb.from("proventos_b3").select("ticker", { count: "exact", head: true }).gte("em", new Date(Date.now() - 3600e3).toISOString());
  if ((count ?? 0) >= 200) return resp(c ? c.dados : { proventos: [], aviso: "tente de novo em alguns minutos" });
  // 12/12/2026: código que nunca foi negociado (não está no histórico de preços nem nas cotações) não vai à B3: ninguém gasta o limite com código inventado
  if (!c && !debug) {
    const [{ data: h1 }, { data: h2 }] = await Promise.all([sb.from("precos_hist").select("ticker").eq("ticker", t).limit(1), sb.from("cotacoes").select("ticker").eq("ticker", t).limit(1)]);
    if (!(h1 ?? []).length && !(h2 ?? []).length) return resp({ proventos: [], nome: "" });
  }
  const guardar = async () => {
    const dados = await buscar(t, c?.dados ?? null);
    if (dados && !debug) await sb.from("proventos_b3").upsert({ ticker: t, dados, em: new Date().toISOString() });
    return dados;
  };
  // 16/12/2026: quem já tem resposta guardada (mesmo velha) recebe ela na hora; as fontes são consultadas por trás
  // (a B3 às vezes leva 20 s e a pessoa ficava olhando "Buscando proventos"). "velho" avisa o app para perguntar de novo logo depois.
  try {
    // deno-lint-ignore no-explicit-any
    const er = (globalThis as any).EdgeRuntime;
    if (c && !debug && er && typeof er.waitUntil === "function") { er.waitUntil(guardar().catch(() => null)); return resp({ ...c.dados, velho: true }); }
    const dados = await guardar();
    if (debug) return resp({ ...dados, log });
    return resp(dados ?? c?.dados ?? { erro: "não deu para buscar agora", falhou: true, proventos: [] });
  } catch (_e) {
    return resp(c ? c.dados : { erro: "não deu para buscar agora", falhou: true, proventos: [] });
  }
});
