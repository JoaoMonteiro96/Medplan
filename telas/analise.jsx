// AnaliseAtivo: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { MONTHS_ABBR_PT, diaBahia, rfGet, todayStr, fmtBRL, fmtDatePt, fmtEixo, saiuDoGrafico, useArrasto, SvgBarChart, fmtQty, comCentavos, DISCRETO, _sb, useVoltar, FII_SEG, FII_GRUPO, anlVal, provUnicos } from "../app.jsx";

// ---- Análise completa de uma ação ou FII: preço (12 meses, B3), mínima/máxima, proventos (B3) ----
const ANL_CACHE = {};

const anlTipo = (t) => ({ RENDIMENTO: "Rendimento", DIVIDENDO: "Dividendo", "JRS CAP PROPRIO": "JCP", AMORTIZACAO: "Amortização", "AMORTIZAÇÃO": "Amortização" }[String(t || "").toUpperCase().trim()] || (String(t || "").charAt(0) + String(t || "").slice(1).toLowerCase()));

const anlPct = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(2).replace(".", ",") + "%";

// indicadores do ativo (plano Pro da brapi): só os números, sem dizer se está caro ou barato (regras da CVM)
const anlNum = (v, d = 2) => (v === null || v === undefined || !isFinite(v) ? "—" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }));

const anlPc = (v) => (v === null || v === undefined || !isFinite(v) ? "—" : anlNum(v * 100, 1) + "%");

const anlGrande = (v) => { if (v === null || v === undefined || !isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "− " : "") + "R$ " + (a >= 1e9 ? anlNum(a / 1e9, 1) + " bi" : a >= 1e6 ? anlNum(a / 1e6, 1) + " mi" : anlNum(a, 0)); };

// o que cada indicador quer dizer (aparece ao tocar no quadrinho); só explica, não diz se está caro ou barato
const ANL_EXPLICA = {
  pl: "Quantos anos de lucro, no ritmo de hoje, pagariam o preço da ação.",
  pvp: "Preço dividido pelo patrimônio. 1 quer dizer que o preço é igual ao patrimônio por ação (ou por cota).",
  evebitda: "Valor da empresa (mercado + dívida − caixa) dividido pela geração de caixa das operações em 12 meses.",
  psr: "Valor de mercado dividido pela receita de 12 meses.",
  dy: "Proventos pagos em 12 meses divididos pelo preço de hoje.",
  payout: "Quanto do lucro por ação virou proventos nos últimos 12 meses.",
  roe: "Lucro de 12 meses dividido pelo patrimônio: quanto a empresa ganha com o dinheiro dos sócios.",
  roa: "Lucro de 12 meses dividido por tudo o que a empresa tem (ativos).",
  mbruta: "Quanto sobra da receita depois do custo direto do que a empresa vende.",
  mebitda: "Quanto sobra da receita antes de juros, impostos e depreciação.",
  mliq: "Quanto da receita vira lucro no fim.",
  divliq: "Dívida total menos o dinheiro em caixa.",
  divebitda: "Quantos anos de geração de caixa (EBITDA) pagariam a dívida líquida.",
  divpl: "Dívida total dividida pelo patrimônio.",
  liq: "Dinheiro e contas a receber no curto prazo divididos pelas dívidas do curto prazo. Acima de 1, cobre as contas do ano.",
  mercado: "Preço da ação × número de ações.",
  receita: "Tudo o que a empresa vendeu nos últimos 12 meses.",
  lucro: "Lucro dos últimos 12 meses.",
  fcl: "Dinheiro que sobrou das operações depois dos investimentos da empresa, em 12 meses.",
  lpa: "Lucro de 12 meses dividido pelo número de ações.",
  vpa: "Patrimônio dividido pelo número de ações.",
  beta: "Quanto a ação costuma oscilar em relação à bolsa. 1 = igual à bolsa; abaixo de 1, oscila menos.",
  vpcota: "Patrimônio do fundo dividido pelo número de cotas.",
  mercfii: "Preço da cota × número de cotas.",
  dy12: "Rendimentos de 12 meses divididos pelo preço da cota.",
  dy1: "Rendimento do último mês dividido pelo preço da cota.",
  media: "Média do que cada cota recebeu por mês nos últimos 12 meses.",
  retorno: "Quanto o patrimônio do fundo variou no último mês, somando o rendimento pago.",
  patrimonio: "Valor de tudo o que o fundo tem, menos o que ele deve.",
  ativos: "Valor de tudo o que o fundo tem (imóveis, títulos, caixa).",
  cotistas: "Quantas pessoas têm cotas do fundo.",
  cotas: "Número de cotas que o fundo emitiu.",
};

function AnlIndicadores({ f, fii, preco, prov = [] }) {
  const [aberto, setAberto] = useState(null);
  const ok = (v) => v !== null && v !== undefined && isFinite(v);
  const umAno = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10), hoje = todayStr();
  const prov12 = prov.filter((x) => x.data_com >= umAno && x.data_com <= hoje).reduce((a, x) => a + Number(x.valor || 0), 0);
  const pcCresc = (v) => (ok(v) ? (v >= 0 ? "+" : "") + anlPc(v) : "");
  const margem = (v) => (ok(v) && Math.abs(v) <= 1.5 ? anlPc(v) : "—");
  let grupos;
  if (fii && f.tipo === "fii") {
    const merc = ok(f.cotas) && preco ? f.cotas * preco : null;
    grupos = [
      ["Preço", [["pvp", "P/VP", anlNum(f.pvp), ""], ["vpcota", "Valor patrimonial por cota", f.vpCota ? fmtBRL(f.vpCota) : "—", preco && f.vpCota ? "cota hoje " + fmtBRL(preco) : ""], ["mercfii", "Valor de mercado", anlGrande(merc), ""]]],
      ["Rendimento", [["dy12", "Rendimento 12 meses", anlPc(f.dy12), ""], ["dy1", "Rendimento do mês", anlPc(f.dy1), ""], ["media", "Média por cota ao mês", prov12 > 0 ? anlVal(prov12 / 12) : "—", prov12 > 0 ? anlVal(prov12) + " em 12 meses" : ""], ["retorno", "Retorno patrimonial do mês", ok(f.retornoMes) ? pcCresc(f.retornoMes) : "—", ""]]],
      ["Tamanho", [["patrimonio", "Patrimônio do fundo", anlGrande(f.patrimonio), ""], ["ativos", "Ativos totais", anlGrande(f.ativos), ""], ["cotistas", "Cotistas", ok(f.cotistas) ? Number(f.cotistas).toLocaleString("pt-BR") : "—", ""], ["cotas", "Cotas emitidas", ok(f.cotas) ? Number(f.cotas).toLocaleString("pt-BR") : "—", ""]]],
    ];
  } else {
    const divLiq = ok(f.divida) && ok(f.caixa) ? f.divida - f.caixa : null;
    const psr = ok(f.valorMercado) && f.receita > 0 ? f.valorMercado / f.receita : null;
    const payout = prov12 > 0 && f.lpa > 0 ? prov12 / f.lpa : null;
    grupos = [
      ["Preço", [["pl", "P/L", anlNum(f.pl), ""], ["pvp", "P/VP", anlNum(f.pvp), ""], ["evebitda", "EV/EBITDA", anlNum(f.evEbitda), ""], ["psr", "Preço ÷ receita (PSR)", anlNum(psr), ""], ["dy", "Dividend yield", anlPc(f.dy), "últimos 12 meses"], ["payout", "Payout", ok(payout) && payout < 5 ? anlPc(payout) : "—", ""]]],
      ["Rentabilidade", [["roe", "ROE", anlPc(f.roe), ""], ["roa", "ROA", anlPc(f.roa), ""], ["mbruta", "Margem bruta", margem(f.margemBruta), ""], ["mebitda", "Margem EBITDA", margem(f.margemEbitda), ""], ["mliq", "Margem líquida", margem(f.margemLiq), ""]]],
      ["Dívida", [["divliq", "Dívida líquida", anlGrande(divLiq), ok(f.caixa) ? "caixa " + anlGrande(f.caixa) : ""], ["divebitda", "Dívida líquida ÷ EBITDA", ok(divLiq) && f.ebitda > 0 ? anlNum(divLiq / f.ebitda) : "—", ""], ["divpl", "Dívida ÷ patrimônio", anlNum(f.dividaPl), ""], ["liq", "Liquidez corrente", anlNum(f.liqCorrente), ""]]],
      ["Tamanho e crescimento", [["mercado", "Valor de mercado", anlGrande(f.valorMercado), ""], ["receita", "Receita 12 meses", anlGrande(f.receita), pcCresc(f.crescReceita) && pcCresc(f.crescReceita) + " no trimestre"], ["lucro", "Lucro 12 meses", anlGrande(f.lucro), pcCresc(f.crescLucro) && pcCresc(f.crescLucro) + " no trimestre"], ["fcl", "Fluxo de caixa livre", anlGrande(f.fcl), ""]]],
      ["Por ação e risco", [["lpa", "Lucro por ação (LPA)", ok(f.lpa) ? fmtBRL(f.lpa) : "—", ""], ["vpa", "Valor patrimonial por ação", ok(f.vpa) ? fmtBRL(f.vpa) : "—", ""], ["beta", "Beta", anlNum(f.beta), ""]]],
    ];
  }
  // tira o que veio vazio (dados mais antigos ou que a empresa não informa)
  grupos = grupos.map(([g, its]) => [g, its.filter((x) => x[2] !== "—")]).filter(([, its]) => its.length);
  const quando = f.tipo === "fii" && f.data ? "dados de " + fmtDatePt(f.data).slice(3) : f.trimestre ? "balanço de " + fmtDatePt(f.trimestre).slice(3) : "";
  const tags = fii && f.tipo === "fii"
    ? [f.tipoFii && String(f.tipoFii).replace(/^./, (c) => c.toUpperCase()), f.segmento, f.gestao && "Gestão " + String(f.gestao).toLowerCase(), f.administrador && "Adm. " + String(f.administrador).split(/\s+/).slice(0, 2).join(" ")]
    : [f.setor, f.industria && f.industria !== f.setor && f.industria, f.listagem && ({ NM: "Novo Mercado", N1: "Nível 1", N2: "Nível 2" }[f.listagem] || null), ok(f.funcionarios) && Number(f.funcionarios).toLocaleString("pt-BR") + " funcionários"];
  const rolo = useRef(null);
  const [pag, setPag] = useState(0);
  const aoRolar = () => { const el = rolo.current; if (el && el.clientWidth) setPag(Math.round(el.scrollLeft / el.clientWidth)); };
  const irPag = (k) => { const el = rolo.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" }); };
  const abertoGrupo = grupos.find(([, its]) => its.some((x) => x[0] === aberto));
  return (
    <section className="card anl-ind" data-anl="indicadores">
      <div className="anl-ind-h"><h3>Indicadores</h3><small>{["toque para entender", quando].filter(Boolean).join(" · ")}</small></div>
      {tags.some(Boolean) && <div className="anl-ind-tags">{tags.filter(Boolean).map((x) => <span key={x}>{x}</span>)}</div>}
      <div className="anl-ind-rolo" ref={rolo} onScroll={aoRolar}>
      {grupos.map(([g, its]) => (
        <div key={g} className="anl-ind-grupo" data-grupo={g}>
          <h4>{g}</h4>
          <div className="anl-ind-g">{its.map(([k, n, v, sub]) => (
            <button type="button" key={k} data-ind={k} className={aberto === k ? "aberto" : ""} aria-expanded={aberto === k} onClick={() => setAberto(aberto === k ? null : k)}>
              <span>{n}</span><b className="mono">{v}</b>{sub && <small>{sub}</small>}
            </button>))}
          </div>
        </div>))}
      </div>
      {grupos.length > 1 && <div className="anl-ind-pontos" role="tablist" aria-label="Grupos de indicadores">{grupos.map(([g], k) => <button key={g} type="button" role="tab" aria-selected={pag === k} aria-label={g} className={pag === k ? "on" : ""} onClick={() => irPag(k)} />)}</div>}
      {abertoGrupo && ANL_EXPLICA[aberto] && <p className="anl-ind-exp" data-explica={aberto}><b>{abertoGrupo[1].find((x) => x[0] === aberto)[1]}:</b> {ANL_EXPLICA[aberto]}</p>}
    </section>
  );
}

// tudo ao mesmo tempo (antes era um pedido depois do outro, 3 a 5 s): indicadores guardados, preços e proventos;
// a tela aparece assim que os preços chegam (onParte) e os proventos e indicadores entram em seguida.
// Indicador com mais de 24 h aparece na hora e é atualizado por trás; na 1ª vez de um ativo a função grava 10 anos de preços,
// então os preços são lidos de novo depois dela.
const ANL_PEDIDOS = {};
const PROV_GUARDA = "mediplan-anl-prov";
function provGuardado(t) {
  try { const g = JSON.parse(localStorage.getItem(PROV_GUARDA) || "{}")[t]; if (g && Array.isArray(g.proventos) && g.proventos.length) return g; } catch (e) {}
  try { const c = JSON.parse(localStorage.getItem("mediplan-prov") || "null"); const l = c && c.dados && c.dados[t]; if (Array.isArray(l) && l.length) return { proventos: l, nome: "" }; } catch (e) {}
  return null;
}
function provGuardar(t, j) {
  try {
    const g = JSON.parse(localStorage.getItem(PROV_GUARDA) || "{}");
    g[t] = { em: Date.now(), proventos: j.proventos, nome: j.nome || "" };
    const ks = Object.keys(g).sort((a, b) => (g[b].em || 0) - (g[a].em || 0)).slice(0, 25), o = {};
    ks.forEach((k) => { o[k] = g[k]; });
    localStorage.setItem(PROV_GUARDA, JSON.stringify(o));
  } catch (e) {}
}
function carregarAnalise(t, onParte) {
  const c = ANL_CACHE[t];
  if (c && c.provOk && Date.now() - c.em < 30 * 60e3) return Promise.resolve(c);
  if (ANL_PEDIDOS[t]) { if (onParte && ANL_PEDIDOS[t].parte) onParte(ANL_PEDIDOS[t].parte); else if (onParte) ANL_PEDIDOS[t].ouvintes.push(onParte); return ANL_PEDIDOS[t].p; }
  const ped = { ouvintes: onParte ? [onParte] : [], parte: null };
  ANL_PEDIDOS[t] = ped;
  ped.p = (async () => {
    const desde = new Date(Date.now() - 1840 * 864e5).toISOString().slice(0, 10); // 5 anos (o banco entrega 1.000 linhas por vez)
    const q = `precos_hist?ticker=eq.${encodeURIComponent(t)}&data=gte.${desde}&select=data,fechamento,maxima,minima&order=data.asc`;
    const lerHist = () => Promise.all([rfGet(q + "&limit=1000&offset=0"), rfGet(q + "&limit=1000&offset=1000")]).then(([h1, h2]) => [...(Array.isArray(h1) ? h1 : []), ...(Array.isArray(h2) ? h2 : [])].map((h) => ({ d: h.data, v: Number(h.fechamento), mx: Number(h.maxima) || Number(h.fechamento), mn: Number(h.minima) || Number(h.fechamento) })));
    const fundP = rfGet(`fundamentos?ticker=eq.${encodeURIComponent(t)}&select=dados,atualizado,hist_em`).then((g) => { const x = Array.isArray(g) && g[0]; if (!x) return { fund: null, semHist: true }; const novo = x.hist_em && x.dados && x.dados.versao >= 2 && Date.now() - new Date(x.atualizado).getTime() < 24 * 3600e3; return { fund: x.dados ? { ticker: t, ...x.dados } : null, velho: !novo, semHist: !x.hist_em }; }).catch(() => ({ fund: null }));
    const tokenP = (async () => { try { const sb = _sb; if (sb) { const { data } = await sb.auth.getSession(); return (data && data.session && data.session.access_token) || ""; } } catch (e) {} return ""; })();
    const histP = lerHist().catch(() => []);
    // proventos já vistos neste aparelho aparecem na hora; a busca nova entra por trás (a B3 às vezes leva 20 s)
    const guard = provGuardado(t);
    const provP = fetch("https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/proventos?t=" + encodeURIComponent(t)).then((r) => r.json()).then((j) => { if (j && Array.isArray(j.proventos) && j.proventos.length) { provGuardar(t, j); return j; } return guard || j; }).catch(() => guard || { proventos: [] });
    const [f0, token] = await Promise.all([fundP, tokenP]);
    const funcP = (!f0.fund || f0.velho) && token ? fetch("https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/fundamentos?t=" + encodeURIComponent(t), { headers: { Authorization: "Bearer " + token } }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null);
    const montar = (fund, hist, prov, provOk) => ({ em: Date.now(), fund: fund && !fund.erro ? fund : null, hist, prov: provUnicos((prov && prov.proventos) || []).sort((a, b) => String(b.data_com).localeCompare(String(a.data_com))), nome: String((prov && prov.nome) || "").trim(), temLogin: !!token || !!f0.fund, provOk });
    let hist = await histP;
    // proventos que chegaram antes dos preços vão juntos; senão a tela abre e eles entram depois
    const provJa = await Promise.race([provP, new Promise((r) => setTimeout(() => r(null), 40))]);
    const avisa = (parte) => { ped.parte = parte; ped.ouvintes.forEach((f) => f(parte)); };
    if (!provJa) avisa(montar(f0.fund, hist, guard, !!guard));
    // os proventos não esperam os indicadores (nem o contrário)
    const prov = await provP;
    avisa(montar(f0.fund, hist, prov, true));
    const f2 = await funcP;
    let fund = f0.fund;
    if (f2 && !f2.erro) { fund = f2; if (f0.semHist) hist = await lerHist().catch(() => hist); }
    const out = montar(fund, hist, prov, true);
    ANL_CACHE[t] = out;
    return out;
  })().finally(() => { delete ANL_PEDIDOS[t]; });
  return ped.p;
}
// a busca chama ao tocar num papel (antes de a tela abrir), para ganhar tempo
const anlAdiantar = (t) => { if (t && !ANL_CACHE[t] && !ANL_PEDIDOS[t]) carregarAnalise(t).catch(() => {}); };

function AnaliseAtivo({ p, cotacoes = {}, onClose }) {
  useVoltar(true, onClose); // gesto voltar do celular fecha esta tela
  const t = p.description, fii = p.category === "FII";
  const [dados, setDados] = useState(ANL_CACHE[t] || null);
  const [erro, setErro] = useState(false);
  const [faixa, setFaixa] = useState("12M");
  const [ativo, setAtivo] = useState(null);
  const [todos, setTodos] = useState(false);
  const hoje = todayStr();
  const carregar = () => { setErro(false); carregarAnalise(t, setDados).then(setDados).catch(() => setErro(true)); };
  useEffect(() => { carregar(); const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); document.body.classList.add("anl-aberta"); return () => { window.removeEventListener("keydown", k); document.body.classList.remove("anl-aberta"); }; }, [t]);
  // série de preços: fechamentos da B3 + o preço de agora, se for mais novo
  const serie = useMemo(() => {
    const h = dados ? [...dados.hist] : [];
    // 14/12/2026: cada papel com a hora do próprio preço (__EM). Antes valia a hora do papel mais novo da carteira,
    // e um preço parado havia dias aparecia como "agora". Sem hora própria, vale o preço que a busca acabou de trazer.
    const ult = h[h.length - 1], emT = cotacoes.__EM && cotacoes.__EM[t];
    const central = Number(cotacoes[t]) > 0 && emT ? { v: Number(cotacoes[t]), em: emT } : null;
    const busca = Number(p.preco) > 0 ? { v: Number(p.preco), em: p.precoEm || new Date().toISOString() } : null;
    const pr = central && (!busca || diaBahia(central.em) >= diaBahia(busca.em)) ? central : busca;
    const diaAgora = pr ? diaBahia(pr.em) : "";
    if (pr && (!ult || diaAgora > ult.d)) h.push({ d: diaAgora, v: pr.v, mx: pr.v, mn: pr.v, vivo: diaAgora === hoje, em: pr.em });
    return h;
  }, [dados, cotacoes, t]);
  const ult = serie[serie.length - 1];
  const umAno = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const ano = serie.filter((x) => x.d >= umAno);
  const base12 = ano[0];
  const var12 = ult && base12 && base12.v > 0 ? (ult.v / base12.v - 1) * 100 : null;
  const min52 = ano.length ? Math.min(...ano.map((x) => x.mn)) : null, max52 = ano.length ? Math.max(...ano.map((x) => x.mx)) : null;
  const posFaixa = ult && max52 > min52 ? Math.max(0, Math.min(1, (ult.v - min52) / (max52 - min52))) : 0.5;
  // proventos
  const prov = (dados && dados.prov) || [];
  const precoEm = (d) => { let r = null; for (const x of serie) { if (x.d <= d) r = x.v; else break; } return r || (ult && ult.v) || 0; };
  const ultProv = prov[0];
  const dy12 = ult && ult.v > 0 ? (prov.filter((x) => x.data_com >= umAno && x.data_com <= hoje).reduce((a, x) => a + Number(x.valor || 0), 0) / ult.v) * 100 : 0;
  const meses = useMemo(() => {
    const fim = prov.reduce((m, x) => (x.pagamento && x.pagamento.slice(0, 7) > m ? x.pagamento.slice(0, 7) : m), hoje.slice(0, 7));
    const [fy, fm] = fim.split("-").map(Number); const out = [];
    for (let k = 11; k >= 0; k--) { const dt = new Date(fy, fm - 1 - k, 1); const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`; out.push({ key, label: MONTHS_ABBR_PT[dt.getMonth()], full: `${MONTHS_ABBR_PT[dt.getMonth()]} de ${dt.getFullYear()}`, value: prov.filter((x) => (x.pagamento || x.data_com || "").slice(0, 7) === key).reduce((a, x) => a + Number(x.valor || 0), 0), fut: key > hoje.slice(0, 7) }); }
    return out;
  }, [prov]);
  const temMeses = meses.some((m) => m.value > 0);
  // gráfico de preço
  const dias = { "1M": 31, "6M": 183, "12M": 366, "5A": 1830 }[faixa];
  const temLongo = serie.length > 0 && serie[0].d < new Date(Date.now() - 420 * 864e5).toISOString().slice(0, 10);
  const corte = new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10);
  const pts = serie.filter((x) => x.d >= corte);
  const W = 600, H = 190, pt = 10, pb = 10;
  const vs = pts.map((x) => x.v), vmin = vs.length ? Math.min(...vs) : 0, vmax = vs.length ? Math.max(...vs) : 1, fx = Math.max(0.01, vmax - vmin);
  const X = (k) => (pts.length > 1 ? (k / (pts.length - 1)) * W : W / 2);
  const Y = (v) => pt + (H - pt - pb) * (1 - (v - vmin) / fx) * 0.9 + (H - pt - pb) * 0.05;
  const xy = pts.map((x, k) => [X(k), Y(x.v)]);
  const linha = xy.map((q, k) => (k ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ");
  const area = linha + ` L${W},${H} L0,${H} Z`;
  // 10/12/2026: valores de referência ao lado (como o Google) e datas embaixo
  const ticks = (() => {
    if (!vs.length) return [];
    if (vmax - vmin < 1e-9) return [vmin];
    const bruto = (vmax - vmin) / 3, p10 = Math.pow(10, Math.floor(Math.log10(bruto))), m = bruto / p10;
    const passo = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p10;
    const out = []; for (let v = Math.ceil(vmin / passo - 1e-9) * passo; v <= vmax + 1e-9 && out.length < 8; v += passo) out.push(Math.round(v / passo) * passo);
    return out.map((v) => ({ v, dec: passo >= 1 && Number.isInteger(passo) ? 0 : passo >= 0.1 && Number.isInteger(Math.round(passo * 10 * 1e6) / 1e6) ? 1 : 2 }));
  })();
  const tickTxt = (x) => (DISCRETO ? "••" : x.v.toFixed(x.dec).replace(".", ","));
  const datasX = pts.length > 2 ? [0, 1, 2, 3].map((k) => Math.round((k / 3) * (pts.length - 1))).filter((k, i, a) => a.indexOf(k) === i) : [];
  const dataX = (d) => { const [yy, mm, dd] = d.split("-").map(Number); const mes = MONTHS_ABBR_PT[mm - 1].toLowerCase(); return faixa === "1M" ? `${dd} ${mes}` : faixa === "5A" ? String(yy) : `${mes}/${String(yy).slice(2)}`; };
  const vivo = ult && ult.vivo && ult.em;
  const horaViva = vivo ? new Date(ult.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "";
  const ia = ativo !== null && ativo < pts.length ? ativo : pts.length - 1, sel = pts[ia];
  const dif = sel && pts[0] ? sel.v - pts[0].v : 0, difPct = pts[0] && pts[0].v > 0 ? (dif / pts[0].v) * 100 : 0, sobe = dif >= 0;
  const cor = sobe ? "#16A34A" : "#DC2626";
  const arr = useArrasto(pts.length, (x) => Math.max(0, Math.min(pts.length - 1, Math.round((x / W) * (pts.length - 1)))), setAtivo, ativo);
  const dataTxt = (d) => { const [yy, mm, dd] = d.split("-").map(Number); return d === hoje ? "hoje" : `${dd} de ${MONTHS_ABBR_PT[mm - 1].toLowerCase()}. de ${yy}`; };
  const unid = fii ? (p.qty === 1 ? "cota" : "cotas") : p.qty === 1 ? "ação" : "ações";
  const vazio = dados && !serie.length;
  return (
    <div className="anl" role="dialog" aria-label={"Análise completa de " + t} id="analise-ativo">
      <div className="anl-in">
        <header className="anl-h">
          <button type="button" className="anl-voltar" aria-label="Voltar" onClick={onClose}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg></button>
          <div><b>{t}</b>{((dados && dados.nome) || p.nomeBusca) && <span>{(dados && dados.nome) || p.nomeBusca}</span>}</div>
        </header>
        {!dados && !erro && <div className="anl-roda" role="status" aria-label={"Carregando " + t}>
          <div className="anl-roda-c"><i aria-hidden="true" /><b>{t.replace(/\d+$/, "")}</b></div>
          <span>Buscando {t}</span>
          <div className="anl-esq" aria-hidden="true"><i /><i /><i /></div>
        </div>}
        {erro && !dados && <div className="anl-load">Não foi possível carregar agora. Confira a internet. <button type="button" className="btn btn-ghost sm" onClick={carregar}>Tentar de novo</button></div>}
        {vazio && <div className="anl-load">A B3 não tem cotações para {t} nos últimos 12 meses.</div>}
        {dados && ult && (<>
          <section className="anl-hero">
            <span>Último preço</span>
            <b className="mono">{comCentavos(fmtBRL(ult.v))}</b>
            {fii && FII_SEG[t] && <div className="anl-seg" data-anl="segmento"><span className={"anl-seg-g g-" + FII_SEG[t].g}>{FII_GRUPO[FII_SEG[t].g][0]}</span><span className="anl-seg-s">{FII_SEG[t].seg}</span><small>{FII_GRUPO[FII_SEG[t].g][1]}</small></div>}
            <small>{ult.vivo ? "agora" : "fechamento de " + fmtDatePt(ult.d)}{p.qty > 0 && <> · você tem {fmtQty(p.qty)} {unid} = <strong className="mono">{fmtBRL(p.qty * ult.v)}</strong></>}</small>
            <div className="anl-tiles">
              <div data-anl="var12"><span>Valorização 12 meses</span><b className={"mono " + (var12 === null ? "" : var12 >= 0 ? "up" : "down")}>{var12 === null ? "—" : anlPct(var12)}</b></div>
              <div data-anl="dy"><span>{fii ? "Rendimento 12 meses" : "Dividendos 12 meses"}</span><b className="mono">{prov.length ? dy12.toFixed(2).replace(".", ",") + "%" : dados.fund && (dados.fund.dy12 ?? dados.fund.dy) != null ? ((dados.fund.dy12 ?? dados.fund.dy) * 100).toFixed(2).replace(".", ",") + "%" : "—"}</b></div>
            </div>
          </section>
          <section className="card anl-faixa" data-anl="faixa">
            <div className="anl-mm"><div><span>Mínima 52 semanas</span><b className="mono">{fmtBRL(min52)}</b></div><div><span>Máxima 52 semanas</span><b className="mono">{fmtBRL(max52)}</b></div></div>
            <div className="anl-bar" aria-hidden="true"><i style={{ left: `${posFaixa * 100}%` }} /></div>
            <small>Hoje está {posFaixa < 0.2 ? "perto da mínima" : posFaixa > 0.8 ? "perto da máxima" : "no meio da faixa"} do último ano.</small>
          </section>
          {dados.fund && <AnlIndicadores f={dados.fund} fii={fii} preco={ult.v} prov={prov} />}
          {!dados.fund && !dados.temLogin && <section className="card anl-vazio" data-anl="sem-login">Entre na sua conta (Configurações › Nuvem e conta) para ver os indicadores de {t}, como P/L, P/VP e rendimento.</section>}
          <section className="card pat-card anl-graf" onPointerLeave={saiuDoGrafico(() => setAtivo(null))}>
            <div className="pat-top">
              <span className="pat-l">{sel && sel.vivo ? "Preço agora" : "Preço de fechamento"}{vivo && <em className="anl-vivo"><i />atualizado às {horaViva}</em>}</span>
              <div className="pat-v mono">{comCentavos(fmtBRL(sel ? sel.v : 0))}</div>
              <div className={`pat-d ${sobe ? "up" : "down"}`}><b className="mono">{(sobe ? "+ " : "− ") + fmtBRL(Math.abs(dif))} ({anlPct(difPct)})</b><span>{ativo !== null && sel ? dataTxt(sel.d) : { "1M": "no último mês", "6M": "nos últimos 6 meses", "12M": "nos últimos 12 meses", "5A": serie[0] && serie[0].d > new Date(Date.now() - 1800 * 864e5).toISOString().slice(0, 10) ? "desde " + fmtDatePt(serie[0].d).slice(3) : "nos últimos 5 anos" }[faixa]}</span></div>
            </div>
            <div className="chart-box pat-ch anl-ch">
              <div className="anl-plot">
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="none" height="170" {...arr}>
                  <defs><linearGradient id={"anl-" + faixa} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={cor} stopOpacity="0.22" /><stop offset="100%" stopColor={cor} stopOpacity="0" /></linearGradient></defs>
                  {ticks.map((x) => <line key={x.v} x1="0" x2={W} y1={Y(x.v)} y2={Y(x.v)} className="anl-grade" vectorEffect="non-scaling-stroke" />)}
                  {pts.length > 0 && <line x1="0" x2={W} y1={Y(pts[0].v)} y2={Y(pts[0].v)} className="pat-base" vectorEffect="non-scaling-stroke" />}
                  <g className="revela" key={faixa}><path d={area} fill={`url(#anl-${faixa})`} /><path d={linha} fill="none" stroke={cor} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" /></g>
                  {ativo !== null && xy[ia] && <line x1={xy[ia][0]} x2={xy[ia][0]} y1="0" y2={H} stroke="rgba(15,26,22,0.25)" vectorEffect="non-scaling-stroke" />}
                </svg>
                {xy[ia] && <span className={"pat-pt" + (vivo && ia === pts.length - 1 ? " anl-vivo-pt" : "")} style={{ left: `${(xy[ia][0] / W) * 100}%`, top: `${(xy[ia][1] / H) * 170}px`, background: cor, color: cor }} />}
              </div>
              <div className="anl-eixo-y" aria-hidden="true">{ticks.map((x) => <span key={x.v} className="mono" style={{ top: `${(Y(x.v) / H) * 170}px` }}>{tickTxt(x)}</span>)}</div>
              {datasX.length > 0 && <div className="anl-eixo-x" aria-hidden="true">{datasX.map((k, i) => <span key={k} className={i === 0 ? "ini" : i === datasX.length - 1 ? "fim" : ""} style={{ left: `${(X(k) / W) * 100}%` }}>{dataX(pts[k].d)}</span>)}</div>}
            </div>
            <div className="pat-f" role="tablist">{["1M", "6M", "12M", ...(temLongo ? ["5A"] : [])].map((f) => <button key={f} type="button" role="tab" aria-selected={faixa === f} className={faixa === f ? "on" : ""} onClick={() => { setFaixa(f); setAtivo(null); }}>{f}</button>)}</div>
          </section>
          <h3 className="anl-sec">Proventos</h3>
          {!dados.provOk ? <section className="card anl-vazio anl-mini" data-anl="prov-carregando"><i className="anl-giro" aria-hidden="true" />Buscando proventos</section> : !ultProv ? <section className="card anl-vazio">A B3 não mostra proventos de {t} no último ano.</section> : (<>
            <section className="card anl-prov" data-anl="ultimo">
              <div className="anl-prov-h"><span>Último provento</span><em className={ultProv.pagamento && ultProv.pagamento > hoje ? "rec" : "pago"}>{ultProv.pagamento && ultProv.pagamento > hoje ? "A receber" : "Pago"}</em></div>
              <div className="anl-prov-v"><b className="mono">{anlVal(ultProv.valor)}</b><span>{anlTipo(ultProv.tipo)} por {fii ? "cota" : "ação"}</span></div>
              <small>{(Number(ultProv.valor) / (precoEm(ultProv.data_com) || 1) * 100).toFixed(2).replace(".", ",")}% sobre o preço na data com</small>
              {p.qty > 0 && <div className="anl-voce">Com suas {fmtQty(p.qty)} {unid}: <b className="mono">{fmtBRL(p.qty * Number(ultProv.valor))}</b></div>}
              <div className="anl-datas"><div><span>Data com</span><b>{fmtDatePt(ultProv.data_com)}</b></div><div><span>Pagamento</span><b>{ultProv.pagamento ? fmtDatePt(ultProv.pagamento) : "a definir"}</b></div></div>
            </section>
            {temMeses && <section className="card anl-meses" data-anl="meses"><div className="anl-prov-h"><span>Proventos por mês, por {fii ? "cota" : "ação"}</span></div><SvgBarChart data={meses} height={170} color="#16A34A" fmt={anlVal} fmtTick={(v) => (v > 0 && v < 10 ? "R$ " + v.toFixed(2).replace(".", ",") : fmtEixo(v))} /></section>}
            <section className="card anl-lista" data-anl="lista">
              <div className="anl-li anl-li-h"><span>Data com</span><span>Pagamento</span><span>Tipo</span><span>Valor</span></div>
              {(todos ? prov : prov.slice(0, 6)).map((x, k) => <div key={k} className="anl-li"><span>{fmtDatePt(x.data_com)}</span><span>{x.pagamento ? fmtDatePt(x.pagamento) : "—"}</span><span>{anlTipo(x.tipo)}</span><b className="mono">{anlVal(x.valor)}</b></div>)}
              {prov.length > 6 && <button type="button" className="btn btn-ghost sm anl-mais" onClick={() => setTodos(!todos)}>{todos ? "Mostrar menos" : `Ver todos (${prov.length})`}</button>}
            </section>
          </>)}
          <p className="anl-fonte">Dados públicos da B3 e da brapi. Só números para você avaliar; não é recomendação de compra ou venda.</p>
        </>)}
      </div>
    </div>
  );
}

export { anlAdiantar };
export default AnaliseAtivo;
