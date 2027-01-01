// InvestmentsTab: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { ehCodigo, diasAntigos, prontoEntre, rendeOk, rendeTxt, rendeCurto, baixarCsv, registrarUso, IconDownload, AnaliseAtivo, GOLD, BRICK, MONTHS_PT, MONTHS_ABBR_PT, addDaysIso, INV_CATEGORIES, invCatMeta, CRIPTO_MOEDAS, CRIPTO_MAP, tdFamilia, tdNome, ehRendaFixa, rfGet, FIXED_INCOME_OPTIONS, RESERVE_OPTIONS, numOf, numQtd, valorInvBRL, dolarHoje, fmtUSD, ASSET_DB, ASSET_NAME, normTxt, pad, todayStr, DISCRETO, fmtBRL, fmtDatePt, IconTrash, IconChevronDown, RangeTabs, useArrasto, SvgBarChart, DonutAtivos, InteractiveDonut, PerfBars, IconRefresh, prefersReducedMotion, fmtQty, avisar, vibrar, comCentavos, useGv, useVoltar, _sb, MoneyInput, EyeBtn, iniciais, pctTxt, PROV_CATS, resultadoVendas, LIMITE_ISENCAO_ACOES, impostoVendas, anlVal, diaBahia, minBRT } from "../app.jsx";
let BENCH_MEM = null; // índices (CDI, IPCA, Ibovespa) guardados enquanto o app está aberto

function AssetInput({ value, onChange, onPick, options, placeholder, showAllOnEmpty }) {
  const [open, setOpen] = useState(false);
  const q = normTxt(value).trim();
  const results = useMemo(() => {
    if (!q) return showAllOnEmpty ? options.slice(0, 8) : [];
    const scored = [];
    options.forEach((o) => {
      const t = normTxt(o.t), n = normTxt(o.n);
      let sc = -1;
      if (t.startsWith(q)) sc = 0;
      else if (n.split(/[\s\-\/&]+/).some((w) => w.startsWith(q))) sc = 1;
      else if (t.includes(q)) sc = 2;
      else if (n.includes(q)) sc = 3;
      if (sc >= 0) scored.push([sc, o]);
    });
    scored.sort((x, y) => x[0] - y[0] || x[1].t.localeCompare(y[1].t));
    return scored.slice(0, 8).map((x) => x[1]);
  }, [q, options, showAllOnEmpty]);

  return (
    <div className="asset-wrap">
      <input value={value} autoComplete="off" autoCapitalize="characters" spellCheck={false}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 180)} placeholder={placeholder} />
      {open && results.length > 0 && (
        <div className="asset-list">
          {results.map((o) => (
            <div key={o.t} className="asset-item" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(o); setOpen(false); }}>
              <span className="asset-tk">{o.t}</span>
              {o.n && <span className="asset-nm">{o.n}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Rentabilidade: dois minigráficos (12 meses e total) ----
function MiniLinha({ serie, cor, id }) {
  const W = 200, H = 64, P = 6;
  if (!serie || serie.length < 2) return <svg className="rt-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><line x1={P} x2={W - P} y1={H / 2} y2={H / 2} stroke={cor} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" opacity=".5" /><circle cx={W - P - 2} cy={H / 2} r="5" fill="var(--surface)" stroke={cor} strokeWidth="2.5" /></svg>;
  const t0 = serie[0].t, t1 = serie[serie.length - 1].t || t0 + 1;
  const ys = serie.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), amp = hi - lo || 1;
  const X = (t) => P + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * P - 4), Y = (y) => H - P - ((y - lo) / amp) * (H - 2 * P);
  const pts = serie.map((p) => [X(p.t), Y(p.y)]);
  const d = pts.map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg className="rt-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs><linearGradient id={"rtg-" + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cor} stopOpacity=".22" /><stop offset="1" stopColor={cor} stopOpacity="0" /></linearGradient></defs>
      <path d={d + ` L ${last[0].toFixed(1)} ${H} L ${pts[0][0].toFixed(1)} ${H} Z`} fill={`url(#rtg-${id})`} />
      <path d={d} fill="none" stroke={cor} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="5" fill="var(--surface)" stroke={cor} strokeWidth="2.5" />
    </svg>
  );
}

// patrimônio no estilo de corretora: valor grande, períodos e o dedo percorrendo o gráfico
// ---- comparar a carteira com CDI, IPCA e Ibovespa (dados públicos guardados no Supabase) ----
const BENCHS = [["cdi", "CDI", "#64748B"], ["ipca", "IPCA", "#D97706"], ["ibov", "Ibovespa (BOVA11)", "#2563EB"]];

async function rfTodos(path) { const out = []; for (let o = 0; o < 20000; o += 1000) { const r = await rfGet(path + `&limit=1000&offset=${o}`); out.push(...r); if (r.length < 1000) break; } return out; }

async function carregarBench(desde) {
  const dia = todayStr(), d0 = !desde || desde < "2017-01-02" ? "2017-01-02" : desde;
  let c = BENCH_MEM; if (!c) { try { c = JSON.parse(localStorage.getItem("mediplan-bench") || "null"); } catch (e) { c = null; } }
  // usa o que já baixou hoje, a menos que algum índice tenha vindo vazio (aí tenta de novo, no máximo a cada 10 minutos)
  const completo = c && c.cdi && c.cdi.length && c.ipca && c.ipca.length && c.ibov && c.ibov.length;
  if (c && c.dia === dia && c.desde <= d0 && (completo || Date.now() - (c.em || 0) < 6e5)) return (BENCH_MEM = c);
  const pega = (p) => p.catch(() => null);
  const [cdi, ipca, ibov] = await Promise.all([
    pega(rfTodos(`cdi_diario?select=data,taxa&data=gte.${d0}&order=data.asc`)),
    pega(rfGet(`ipca_mensal?select=mes,taxa&mes=gte.${d0.slice(0, 7)}-01&order=mes.asc`)),
    pega(rfTodos(`precos_hist?select=data,fechamento&ticker=eq.BOVA11&data=gte.${d0}&order=data.asc`)),
  ]);
  const b = { dia, em: Date.now(), desde: d0, cdi: (cdi || []).map((x) => [x.data, Number(x.taxa)]), ipca: (ipca || []).map((x) => [String(x.mes).slice(0, 7), Number(x.taxa)]), ibov: (ibov || []).map((x) => [x.data, Number(x.fechamento)]) };
  if (cdi || ipca || ibov) { try { localStorage.setItem("mediplan-bench", JSON.stringify(b)); } catch (e) {} }
  return (BENCH_MEM = b);
}

// índice acumulado numa data. CDI: juros de cada dia; IPCA: a taxa do mês espalhada pelos dias; Ibovespa: fechamento do BOVA11
function benchIndice(b, k) {
  if (!b) return null;
  const busca = (ds, d) => { let lo = 0, hi = ds.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ds[m] <= d) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
  if (k === "cdi" || k === "ibov") {
    const lista = k === "cdi" ? b.cdi : b.ibov; if (!lista || lista.length < 2) return null;
    const ds = lista.map((x) => x[0]); let f = 1; const ac = lista.map((x) => (k === "cdi" ? (f *= 1 + x[1] / 100) : x[1]));
    return { ini: ds[0], em: (d) => { const r = busca(ds, d); return r < 0 ? (k === "cdi" ? 1 : ac[0]) : ac[r]; } };
  }
  if (!b.ipca || b.ipca.length < 1) return null;
  const ms = b.ipca.map((x) => x[0]); let f = 1; const antes = b.ipca.map((x) => { const a = f; f *= 1 + x[1] / 100; return a; });
  return { ini: ms[0] + "-01", em: (d) => { const m = d.slice(0, 7), r = busca(ms, m); if (r < 0) return 1; if (ms[r] < m) return antes[r] * (1 + b.ipca[r][1] / 100);
    const y = Number(m.slice(0, 4)), mm = Number(m.slice(5, 7)), dim = new Date(y, mm, 0).getDate(); return antes[r] * Math.pow(1 + b.ipca[r][1] / 100, Number(d.slice(8, 10)) / dim); } };
}

// ===== só no computador (13/12/2026): rentabilidade da carteira mês a mês, ao lado do CDI =====
// mesma conta da curva da Evolução: rendimento de cada dia sem o dinheiro novo, encadeado dentro de cada mês
function RentMensal({ hist = [], investments = [], totalValue = 0, totalBought = null, totalSold = 0 }) {
  const hoje = todayStr();
  const pts = useMemo(() => [...hist.filter((h) => h.d < hoje && h.v > 0), { d: hoje, v: Number(totalValue) || 0, b: totalBought, s: totalSold, g: (hist.find((h) => h.d === hoje) || {}).g }].map((h) => ({ d: h.d, v: h.v, b: h.b, s: h.s, g: h.g })), [hist, totalValue, totalBought, totalSold, hoje]);
  const [bench, setBench] = useState(BENCH_MEM);
  const d0 = pts.length ? pts[0].d : hoje;
  useEffect(() => { let vivo = true; carregarBench(d0).then((b) => { if (vivo) setBench(b); }).catch(() => {}); return () => { vivo = false; }; }, [d0]);
  if (pts.length < 2) return null;
  const custo = (x) => (x.b != null ? x.b - (x.s || 0) : x.v);
  const velhos = diasAntigos(investments); // dias em que a pessoa lançou o que já tinha
  const mes = {}; // "AAAA-MM" -> fator do mês
  pts.forEach((x, k) => { if (k === 0) return; const a = pts[k - 1]; const r = a.v > 0 ? (x.v - (custo(x) - custo(a)) - prontoEntre(a, x, velhos, custo)) / a.v : 1; const mk = x.d.slice(0, 7); mes[mk] = (mes[mk] || 1) * (isFinite(r) && r > 0 ? r : 1); });
  const cdi = benchIndice(bench, "cdi");
  // CDI no mesmo pedaço de cada mês em que a carteira tem histórico
  const cdiMes = (mk) => { if (!cdi) return null; const dias = pts.filter((x) => x.d.slice(0, 7) === mk); if (!dias.length) return null; const k0 = pts.indexOf(dias[0]); const ini = k0 > 0 ? pts[k0 - 1].d : dias[0].d, fim = dias[dias.length - 1].d; if (cdi.ini > addDaysIso(ini, 7)) return null; return cdi.em(fim) / cdi.em(ini); };
  const anos = [...new Set(Object.keys(mes).map((k) => k.slice(0, 4)))].sort().reverse();
  const pct = (f) => (f - 1) * 100;
  const txt = (f) => (f === null || f === undefined ? "" : (pct(f) >= 0 ? "+" : "−") + Math.abs(pct(f)).toFixed(2).replace(".", ",") + "%");
  const tom = (f) => (f === null || f === undefined || Math.abs(pct(f)) < 0.005 ? "" : pct(f) > 0 ? " pos" : " neg");
  const linhas = anos.map((y) => { const c = [...Array(12).keys()].map((m) => { const mk = y + "-" + String(m + 1).padStart(2, "0"); return { mk, f: mes[mk] === undefined ? null : mes[mk], c: mes[mk] === undefined ? null : cdiMes(mk) }; }); const com = c.filter((x) => x.f !== null); return { y, c, ano: com.reduce((a, x) => a * x.f, 1), cdiAno: com.every((x) => x.c !== null) ? com.reduce((a, x) => a * x.c, 1) : null }; });
  const baixar = () => { registrarUso("_a:planilha"); const P = [["Sallos · rentabilidade da carteira, mês a mês (%)"], [], ["Ano", "", ...MONTHS_ABBR_PT, "No ano"]]; const n = (f) => (f === null ? "" : Math.round(pct(f) * 100) / 100); linhas.forEach((l) => { P.push([l.y, "Carteira", ...l.c.map((x) => n(x.f)), n(l.ano)]); if (cdi) P.push([l.y, "CDI", ...l.c.map((x) => n(x.c)), n(l.cdiAno)]); }); baixarCsv("sallos-rentabilidade.csv", P); };
  return (
    <section className="card rm-pc" id="rent-mensal">
      <div className="card-head rc-cab"><div><h3 className="card-title">Rentabilidade mês a mês</h3><span className="card-note">Sem dinheiro novo e sem dividendos</span></div>
        <button type="button" className="btn btn-ghost sm an-baixar" id="rm-baixar" onClick={baixar}><IconDownload size={15} /> Baixar planilha</button></div>
      <div className="an-rolo"><table className="an-tb rm-tb">
        <thead><tr><th scope="col" className="an-n">Ano</th>{MONTHS_ABBR_PT.map((m) => <th key={m} scope="col">{m}</th>)}<th scope="col" className="an-tot">No ano</th></tr></thead>
        <tbody>{linhas.map((l) => (
          <React.Fragment key={l.y}>
            <tr className="forte"><th scope="row" className="an-n"><b>{l.y}</b><span className="rm-r">Carteira</span></th>{l.c.map((x) => <td key={x.mk} className={tom(x.f).trim()}>{x.f === null ? "–" : txt(x.f)}</td>)}<td className={"an-tot" + tom(l.ano)}>{txt(l.ano)}</td></tr>
            {cdi && <tr className="rm-cdi"><th scope="row" className="an-n"><span className="rm-r">CDI</span></th>{l.c.map((x) => <td key={x.mk}>{x.c === null ? "–" : txt(x.c)}</td>)}<td className="an-tot">{l.cdiAno === null ? "–" : txt(l.cdiAno)}</td></tr>}
          </React.Fragment>
        ))}</tbody>
      </table></div>
    </section>
  );
}

// ===== só no computador: dividendos de cada papel, mês a mês (12 meses) =====
function DvPapelMes({ lista = [], meses = [], hoje, abrir }) {
  const ms = meses.slice(-13);
  const mapa = {};
  lista.forEach((x) => { const mk = x.pag.slice(0, 7); if (!ms.includes(mk)) return; const o = (mapa[x.ticker] = mapa[x.ticker] || { t: x.ticker, cat: x.cat, v: {}, tot: 0 }); o.v[mk] = (o.v[mk] || 0) + x.liquido; o.tot += x.liquido; });
  const L = Object.values(mapa).sort((a, b) => b.tot - a.tot);
  if (!L.length) return null;
  const r0 = (v) => (DISCRETO ? "••" : v >= 100 ? Math.round(v).toLocaleString("pt-BR") : v.toFixed(2).replace(".", ","));
  const totMes = (mk) => L.reduce((a, o) => a + (o.v[mk] || 0), 0), total = L.reduce((a, o) => a + o.tot, 0);
  const baixar = () => { if (DISCRETO) { avisar("Mostre os valores (olho) para baixar a planilha"); return; } registrarUso("_a:planilha"); const n = (v) => Math.round((v || 0) * 100) / 100; baixarCsv("sallos-dividendos.csv", [["Sallos · dividendos por papel (líquido, em R$)"], [], ["Papel", ...ms.map((mk) => MONTHS_ABBR_PT[Number(mk.slice(5, 7)) - 1] + "/" + mk.slice(2, 4)), "Total"], ...L.map((o) => [o.t, ...ms.map((mk) => n(o.v[mk])), n(o.tot)]), ["Total", ...ms.map((mk) => n(totMes(mk))), n(total)]]); };
  return (
    <section className="card rm-pc dvp-pc" id="dv-papel-mes">
      <div className="card-head rc-cab"><div><h3 className="card-title">Por papel, mês a mês</h3><span className="card-note">Líquido</span></div>
        <button type="button" className="btn btn-ghost sm an-baixar" id="dvp-baixar" onClick={baixar}><IconDownload size={15} /> Baixar planilha</button></div>
      <div className="an-rolo"><table className="an-tb">
        <thead><tr><th scope="col" className="an-n">em R$</th>{ms.map((mk) => <th key={mk} scope="col" className={mk === hoje.slice(0, 7) ? "atual" : mk > hoje.slice(0, 7) ? "fut" : ""}>{MONTHS_ABBR_PT[Number(mk.slice(5, 7)) - 1]}{mk.slice(5, 7) === "01" || mk === ms[0] ? "/" + mk.slice(2, 4) : ""}</th>)}<th scope="col" className="an-tot">Total</th></tr></thead>
        <tbody>{L.map((o) => (
          <tr key={o.t}><th scope="row" className="an-n"><span className="legend-dot" style={{ background: invCatMeta(o.cat).color }} /><span className="an-nm">{o.t}</span></th>
            {ms.map((mk) => <td key={mk} className={mk === hoje.slice(0, 7) ? "atual" : mk > hoje.slice(0, 7) ? "fut" : ""}>{o.v[mk] ? r0(o.v[mk]) : "–"}</td>)}
            <td className="an-tot">{r0(o.tot)}</td></tr>
        ))}</tbody>
        {L.length > 1 && <tfoot><tr><th scope="row" className="an-n">Total</th>{ms.map((mk) => <td key={mk} className={mk === hoje.slice(0, 7) ? "atual" : mk > hoje.slice(0, 7) ? "fut" : ""}>{totMes(mk) ? r0(totMes(mk)) : "–"}</td>)}<td className="an-tot">{r0(total)}</td></tr></tfoot>}
      </table></div>
    </section>
  );
}

// 01/01/2027 (pedido do João): tocar num mês do patrimônio mostra como foi aquele mês: com quanto começou, o que entrou e saiu,
// quanto rendeu (sem contar o dinheiro novo, mesma conta da tabela da Evolução) e com quanto terminou.
// "ini" e "fim" são o primeiro dia do pedaço e o do último retrato dele; no 1M cada barra é um dia.
function contaDoMes(serie, investments, ini, fim, cot) {
  const no = serie.filter((x) => x.d >= ini && x.d <= fim); if (!no.length) return null;
  const b = no[no.length - 1], ant = [...serie].reverse().find((x) => x.d < ini) || null;
  const custo = (x) => (x.b != null ? x.b - (x.s || 0) : x.v), velhos = diasAntigos(investments);
  const reais = no.filter((x) => !x.est), a = ant && !ant.est ? ant : reais[0];
  const seq = a === ant ? [ant, ...reais] : reais;
  let rendeu = null, pct = null, pronto = 0;
  if (seq.length > 1) {
    let f = 1; rendeu = 0;
    seq.forEach((x, k) => { if (!k) return; const q = seq[k - 1], pr = prontoEntre(q, x, velhos, custo), g = x.v - q.v - (custo(x) - custo(q)) - pr; pronto += pr; rendeu += g; const r = q.v > 0 ? 1 + g / q.v : 1; if (r > 0) f *= r; });
    pct = (f - 1) * 100; if (pct * rendeu < 0) pct = a.v > 0 ? (rendeu / a.v) * 100 : 0; // R$ e % nunca com sinais trocados
  }
  let entrou, saiu;
  if (a === ant && b.b != null && a.b != null) { entrou = b.b - a.b + pronto; saiu = (b.s || 0) - (a.s || 0); if (entrou < 0) { saiu -= entrou; entrou = 0; } }
  else { entrou = 0; saiu = 0; investments.forEach((i) => { if (!i.date || i.tipo === "ajuste" || i.date < ini || i.date > fim) return; const v = valorInvBRL(i, cot); if (v < 0 || i.tipo === "venda") saiu += Math.abs(v); else entrou += v; }); }
  return { comeco: ant ? ant.v : null, entrou, saiu, rendeu, pct, fim: b.v, est: !!b.est, desde: rendeu !== null && a !== ant ? a.d : "" };
}
function PatrimonioCard({ hist = [], investments = [], totalValue = 0, totalBought = null, totalSold = 0, resumo = null, modo = "", cot = null, dia = null, proventos = [] }) {
  const comparar = modo === "comparar"; // aba Evolução: curvas da carteira e dos índices que a pessoa tocar
  const [faixa, setFaixa] = useState("6M");
  const [ativo, setAtivo] = useState(null);
  const hoje = todayStr();
  const serie = useMemo(() => {
    const real = [...hist.filter((h) => h.d < hoje && h.v > 0), { d: hoje, v: Number(totalValue) || 0, b: totalBought, s: totalSold, g: (hist.find((h) => h.d === hoje) || {}).g }].map((h) => ({ d: h.d, v: h.v, b: h.b, s: h.s, g: h.g }));
    const ini = real[0].d;
    // antes do primeiro registro diário: o valor aplicado no fim de cada mês (estimativa)
    const invs = investments.filter((i) => i.date && i.tipo !== "ajuste").sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const est = [];
    if (invs.length && invs[0].date < ini) {
      let y = Number(invs[0].date.slice(0, 4)), m = Number(invs[0].date.slice(5, 7)) - 1;
      const fimIni = ini.slice(0, 7);
      while (true) {
        const ultimo = new Date(y, m + 1, 0).getDate(); const dfim = `${y}-${String(m + 1).padStart(2, "0")}-${String(ultimo).padStart(2, "0")}`;
        if (dfim.slice(0, 7) >= fimIni) break;
        const cum = invs.filter((i) => i.date <= dfim).reduce((a, i) => a + valorInvBRL(i, cot), 0);
        if (cum > 0) est.push({ d: dfim, v: cum, est: true });
        m++; if (m > 11) { m = 0; y++; } if (est.length > 240) break;
      }
    }
    return [...est, ...real];
  }, [hist, investments, totalValue, totalBought, totalSold, hoje, cot]);
  const [bench, setBench] = useState(BENCH_MEM);
  const [cmp, setCmpL] = useState([]); // índices escolhidos para comparar (vários ao mesmo tempo)
  const alternaCmp = (k) => { setCmpL((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k])); setAtivo(null); };
  const d0Serie = serie.length ? serie[0].d : hoje;
  useEffect(() => { let vivo = true; carregarBench(d0Serie).then((b) => { if (vivo) setBench(b); }).catch(() => {}); return () => { vivo = false; }; }, [d0Serie]);
  const dias = { "1M": 31, "6M": 183, "1A": 366, Tudo: 99999 }[faixa];
  const corte = new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10);
  let pts = serie.filter((x) => x.d >= corte);
  const antes = [...serie].reverse().find((x) => x.d < corte);
  if (antes && faixa !== "Tudo") pts = [antes, ...pts];
  if (pts.length === 1) pts = [{ ...pts[0], d: corte }, pts[0]];
  // quanto a carteira rendeu sem contar o dinheiro novo (rendimento de cada dia, encadeado) e quanto rendeu cada índice
  const custo = (x) => (x.b != null ? x.b - (x.s || 0) : x.v);
  const velhos = diasAntigos(investments);
  const rent = pts.reduce((acc, x, k) => { if (k === 0) return [0]; const a = pts[k - 1]; const r = a.v > 0 && !a.est ? (x.v - (custo(x) - custo(a)) - prontoEntre(a, x, velhos, custo)) / a.v - 1 : 0; acc.push((1 + acc[k - 1] / 100) * (1 + (isFinite(r) ? r : 0)) * 100 - 100); return acc; }, []);
  const idx = useMemo(() => Object.fromEntries(BENCHS.map(([k]) => [k, benchIndice(bench, k)])), [bench]);
  // comparação: tudo começa onde começa o histórico de verdade da carteira (os meses antes dele são só estimativa)
  const kReal0 = comparar ? Math.max(0, pts.findIndex((x) => !x.est)) : 0;
  const pIni = pts[kReal0], pFim = pts[pts.length - 1];
  const benchPct = Object.fromEntries(BENCHS.map(([k]) => { const ix = idx[k]; if (!ix || ix.ini > addDaysIso(pIni.d, 7)) return [k, null]; return [k, (ix.em(pFim.d) / ix.em(pIni.d) - 1) * 100]; }));
  // comparação: a curva da carteira (rendimento sem contar dinheiro novo) e a de cada índice escolhido, em %
  const sel = cmp.filter((k) => benchPct[k] !== null && idx[k]);
  const pctMode = comparar; // no Resumo ficam só as barras e os números (pedido do João, 28/11/2026); as curvas ficam na aba Evolução
  const series = sel.map((k) => { const ix = idx[k], b = BENCHS.find((x) => x[0] === k) || []; return { k, nome: b[1], cor: b[2], v: pts.map((x) => (ix.em(x.d) / ix.em(pIni.d) - 1) * 100),
    sim: pts.reduce((acc, x, j) => { if (j === 0) return [x.v]; const a = pts[j - 1]; acc.push(acc[j - 1] * (ix.em(x.d) / ix.em(a.d)) + (custo(x) - custo(a))); return acc; }, []) }; });
  const W = 600, H = 190, pt = 14, pb = 4;
  // barras: uma por mês (por dia no 1M), com o que foi aplicado embaixo e o ganho (ou a perda) em cima
  const buckets = (() => {
    if (faixa === "1M") return pts.map((x, k) => k).filter((k) => k === pts.length - 1 || pts[k].d >= corte);
    const m = {}; pts.forEach((x, k) => { if (faixa === "Tudo" || x.d >= corte || k === pts.length - 1) m[x.d.slice(0, 7)] = k; });
    return Object.values(m);
  })();
  const nB = Math.max(1, buckets.length);
  const n = comparar ? pts.length : nB;
  const vTopo = Math.max(1, ...buckets.map((k) => Math.max(pts[k].v, custo(pts[k]))));
  // linhas de referência em valores redondos (100 mil, 200 mil...); o topo do gráfico fica numa delas, como no Investidor10
  const passoY = (() => { const alvo = vTopo / 4, p = Math.pow(10, Math.floor(Math.log10(Math.max(1, alvo)))); return [1, 2, 2.5, 5, 10].map((f) => f * p).find((x) => x >= alvo) || 10 * p; })();
  const vmax = comparar ? vTopo * 1.08 : Math.ceil((vTopo * 1.04) / passoY) * passoY;
  const Y = (v) => pt + (H - pt - pb) * (1 - Math.max(0, v) / vmax);
  const bw = W / nB, larg = Math.min(comparar ? 28 : 46, bw * (comparar ? 0.62 : 0.58));
  const cx = (j) => j * bw + bw / 2;
  // linhas (modo comparação): eixo do tempo e escala em %
  const ts = pts.map((x) => new Date(x.d + "T12:00:00").getTime()), t0 = ts[kReal0], t1 = ts[ts.length - 1] || t0 + 1;
  const XL = (k) => ((ts[k] - t0) / Math.max(1, t1 - t0)) * W;
  // 10/12/2026 (pedido do João, "pouco intuitivo"): a carteira começa onde começa o histórico de verdade (sem a reta
  // dos meses estimados), o desenho usa um ponto por semana (sem serrilhado de um dia para o outro) e a escala em %
  // fica em valores redondos, escritos ao lado, como no gráfico do patrimônio
  const kDes = (() => { if (faixa === "1M") return pts.map((x, k) => k).filter((k) => k >= kReal0); const out = []; let ult = -1e15; const gap = (faixa === "6M" ? 6.5 : 13.5) * 864e5; pts.forEach((x, k) => { if (k < kReal0) return; if (k === kReal0 || k === pts.length - 1 || ts[k] - ult >= gap) { out.push(k); ult = ts[k]; } }); return out; })();
  const kCart = kDes.filter((k) => k >= kReal0);
  const todasP = kCart.map((k) => rent[k]).concat(...series.map((x) => kDes.map((k) => x.v[k])), [rent[rent.length - 1]]);
  const pMin0 = Math.min(0, ...todasP), pMax0 = Math.max(0, ...todasP);
  const passoP = (() => { const alvo = Math.max(0.5, pMax0 - pMin0) / 4, b = Math.pow(10, Math.floor(Math.log10(alvo))); return [1, 2, 2.5, 5, 10].map((f) => f * b).find((x) => x >= alvo) || 10 * b; })();
  const pMin = Math.floor(pMin0 / passoP - 0.0001) * passoP, pMax = Math.max(pMin + passoP, Math.ceil(pMax0 / passoP + 0.0001) * passoP), pFx = pMax - pMin;
  const YP = (v) => pt + (H - pt - pb) * (1 - (v - pMin) / pFx);
  const guiasP = []; for (let g = pMin; g <= pMax + passoP / 1000 && guiasP.length < 9; g += passoP) guiasP.push(Math.round(g * 1000) / 1000);
  const caminho = (vals, ks = kDes) => ks.map((k, j) => (j ? "L" : "M") + XL(k).toFixed(1) + "," + YP(vals[k]).toFixed(1)).join(" ");
  const pctEixo = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  const datasX = (() => { const q = 4, out = []; for (let j = 0; j < q; j++) { const t = t0 + ((t1 - t0) * (j + 0.5)) / q; const d = new Date(t); out.push({ l: ((j + 0.5) / q) * 100, t: t1 - t0 < 130 * 864e5 ? d.getDate() + " " + (MONTHS_ABBR_PT[d.getMonth()] || "").slice(0, 3).toLowerCase() : (MONTHS_ABBR_PT[d.getMonth()] || "").slice(0, 3) + "/" + String(d.getFullYear()).slice(2) }); } return out; })();
  const jAt = ativo !== null && ativo < n ? ativo : n - 1;
  const i = comparar ? Math.min(jAt, pts.length - 1) : buckets[nB - 1]; // no patrimônio o topo é sempre o de hoje; o mês tocado aparece embaixo do gráfico
  const j0 = comparar ? -1 : Math.min(jAt, nB - 1);
  const primeiro = pts[0].v, atual = pts[i];
  const fluxoI = custo(atual) - custo(pIni), dif = (atual.v - primeiro) - fluxoI, sobe = dif >= 0;
  // o % do topo sai do mesmo ganho em reais (sobre o que estava aplicado no período), para nunca ter sinais trocados
  const baseDif = primeiro + Math.max(0, fluxoI), pct = baseDif > 0 ? (dif / baseDif) * 100 : rent[i];
  const cor = sobe ? "#16A34A" : "#DC2626";
  const arr = useArrasto(n, comparar ? (x) => { let best = 0, bd = 1e9; for (let k = 0; k < pts.length; k++) { const dd = Math.abs(XL(k) - x); if (dd < bd) { bd = dd; best = k; } } return best; } : (x) => Math.max(0, Math.min(nB - 1, Math.floor(x / bw))), setAtivo, ativo);
  // curvas associadas às barras: rendimento em % no fim de cada mês (carteira e índices escolhidos), na escala da direita
  const pB = buckets.map((k) => rent[k]).concat(...series.map((x) => buckets.map((k) => x.v[k])));
  const qMin = Math.min(0, ...pB), qMax = Math.max(0.5, ...pB), qFx = Math.max(0.5, qMax - qMin);
  const YQ = (v) => pt + 6 + (H - pt - pb - 12) * (1 - (v - qMin) / qFx);
  const curvaB = (vals) => buckets.map((k, j) => (j ? "L" : "M") + cx(j).toFixed(1) + "," + YQ(vals[k]).toFixed(1)).join(" ");
  const curto = (v) => DISCRETO ? "••" : v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",") + " mi" : v >= 1e3 ? Math.round(v / 1e3) + " mil" : String(Math.round(v));
  const guias = []; for (let g = passoY; g <= vmax * 1.001 && guias.length < 6; g += passoY) guias.push(g);
  const rotX = (d) => faixa === "1M" ? String(Number(d.slice(8, 10))) : (MONTHS_ABBR_PT[Number(d.slice(5, 7)) - 1] || "").slice(0, 3) + (nB > 8 || apertoX >= 1 ? "" : "/" + d.slice(2, 4));
  // 09/12/2026: se os meses não cabem (tela estreita ou letra aumentada), tira o "/26" e, se ainda não couber, mostra um sim, um não
  const [apertoX, setApertoX] = useState(0);
  const xlRef = useRef(null);
  useLayoutEffect(() => {
    const e = xlRef.current; if (!e) return undefined;
    const medir = () => { const sp = [...e.children].filter((x) => x.textContent); if (sp.length < 2) return; const larg = e.clientWidth / e.children.length; const maior = Math.max(...sp.map((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect().width; })); setApertoX((a) => (a < 2 && maior > larg - 4 ? a + 1 : a)); };
    medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir);
  });
  const passoBase = nB > 14 ? Math.ceil(nB / 7) : nB > 8 ? 2 : 1;
  const passo = apertoX >= 2 && passoBase === 1 ? 2 : passoBase;
  const temPerda = buckets.some((k) => pts[k].v < custo(pts[k]) - 0.5);
  const dataTxt = (d) => { const [yy, mm, dd] = d.split("-").map(Number); return d === hoje ? "hoje" : `${dd} de ${MONTHS_ABBR_PT[mm - 1].toLowerCase()}. de ${yy}`; };
  const mesTxt = (d) => MONTHS_PT[Number(d.slice(5, 7)) - 1] + " de " + d.slice(0, 4);
  const mesD = !comparar && ativo !== null ? pts[buckets[j0]].d : "";
  const doMes = mesD ? contaDoMes(serie, investments, faixa === "1M" ? mesD : mesD.slice(0, 7) + "-01", mesD, cot) : null;
  const divMes = mesD ? proventos.filter((x) => x && !x.estimado && x.pag <= hoje && (faixa === "1M" ? x.pag === mesD : x.pag.slice(0, 7) === mesD.slice(0, 7))).reduce((a, x) => a + x.liquido, 0) : 0;
  const corCart = rent[rent.length - 1] >= 0 ? "#16A34A" : "#DC2626";
  const rotPct = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + "%";
  return (
    <div className={`card pat-card ${comparar ? "" : "pat-estatico"}`}>
      {comparar ? (
        <div className="pat-top">
          <span className="pat-l pat-l-tit">Sua carteira x índices <small className="pat-l-s">sem dividendos, antes do imposto</small></span>
          <div className={`pat-d ${rent[i] >= 0 ? "up" : "down"}`}><b className="mono">Carteira {rotPct(rent[i])}</b><span>{ativo !== null ? "até " + dataTxt(atual.d) : kReal0 > 0 ? "desde " + dataTxt(pIni.d) : { "1M": "no último mês", "6M": "nos últimos 6 meses", "1A": "no último ano", Tudo: "desde o começo" }[faixa]}</span></div>
        </div>
      ) : (<>
        <div className="pat-top">
        <span className="pat-l">Patrimônio investido</span>
        <div className="pat-v mono">{comCentavos(fmtBRL(atual.v))}</div>
        {!resumo ? <div className={`pat-d ${Math.abs(pct) < 0.05 ? "zero" : sobe ? "up" : "down"}`}><b className="mono">{(sobe ? "+" : "−") + fmtBRL(Math.abs(dif))} ({(pct >= 0 ? "+" : "−") + Math.abs(pct).toFixed(2).replace(".", ",")}%)</b><span>{{ "1M": "de variação no último mês", "6M": "de variação em 6 meses", "1A": "de variação em 12 meses", Tudo: "de variação desde o começo" }[faixa]}</span></div>
        : <div className="pat-um" id="pat-um">
            <div className={`pat-d ${resumo.ganho >= 0 ? "up" : "down"}`}><b className="mono">{(resumo.ganho >= 0 ? "+" : "−") + fmtBRL(Math.abs(resumo.ganho))} ({(resumo.pct >= 0 ? "+" : "−") + Math.abs(resumo.pct).toFixed(2).replace(".", ",")}%)</b><span>Ganho desde a compra</span></div>
            {dia && <div className={`pat-d pat-dia ${Math.abs(dia.pct) < 0.005 ? "zero" : dia.v >= 0 ? "up" : "down"}`} id="pat-dia"><b className="mono">{(dia.v >= 0 ? "+" : "−") + fmtBRL(Math.abs(dia.v))} ({(dia.pct >= 0 ? "+" : "−") + Math.abs(dia.pct).toFixed(2).replace(".", ",")}%)</b><span>{dia.rot}</span></div>}
          </div>}
        {resumo && <div className="pat-res"><span><i className="ap" />Aplicado <b className="mono">{fmtBRL(resumo.custo)}</b></span><span><i className={resumo.ganho >= 0 ? "gn" : "pd"} />{resumo.ganho >= 0 ? "Ganho" : "Perda"}</span></div>}
      </div>
      </>)}
      {comparar ? (
        <div className="chart-box pat-ch pat-bars pat-cmpch com-eixo">
          <div className="pat-yl" aria-hidden="true">{guiasP.map((g) => <span key={g} className={g === 0 ? "zero" : ""} style={{ top: (YP(g) / H) * 170 + "px" }}>{pctEixo(g)}</span>)}</div>
          <div className="pat-plot">
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="none" height="170" style={{ display: "block" }} role="img" aria-label="Rendimento da carteira comparado aos índices">
            {guiasP.map((g) => <line key={g} x1="0" x2={W} y1={YP(g)} y2={YP(g)} className={g === 0 ? "pat-zero" : "pat-guia"} vectorEffect="non-scaling-stroke" />)}
            <g className="revela" key={faixa + sel.join()}>
              {kCart.length > 1 && <path d={caminho(rent, kCart) + `L${XL(kCart[kCart.length - 1]).toFixed(1)},${YP(0).toFixed(1)}L${XL(kCart[0]).toFixed(1)},${YP(0).toFixed(1)}Z`} fill={corCart} fillOpacity=".1" stroke="none" />}
              {series.map((x) => <path key={x.k} d={caminho(x.v)} fill="none" stroke={x.cor} strokeWidth="2" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" data-bench-linha={x.k} />)}
              <path d={caminho(rent, kCart.length > 1 ? kCart : kDes)} fill="none" stroke={corCart} strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" data-carteira-linha />
            </g>
          </svg>
          <i className="pat-fim-pt" style={{ left: `${(XL(pts.length - 1) / W) * 100}%`, top: (YP(rent[rent.length - 1]) / H) * 170 + "px", background: corCart }} />
          <div className="pat-xl pat-xl-d" aria-hidden="true">{datasX.map((x) => <span key={x.l} style={{ left: x.l + "%" }}>{x.t}</span>)}</div>
          </div>
        </div>
      ) : (
      <div className={`chart-box pat-ch pat-bars com-eixo ${pctMode ? "com-curvas" : ""}`}>
        <div className="pat-yl" aria-hidden="true"><span style={{ top: (Y(0) / H) * 170 + "px" }}>0</span>{guias.map((g) => <span key={g} style={{ top: (Y(g) / H) * 170 + "px" }}>{curto(g)}</span>)}</div>
        <div className="pat-plot">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="none" height="170" style={{ display: "block" }} role="img" aria-label={pctMode ? "Patrimônio mês a mês com o rendimento da carteira e dos índices" : "Patrimônio mês a mês: aplicado e ganho"}>
          {guias.map((g, k) => <line key={k} x1="0" x2={W} y1={Y(g)} y2={Y(g)} className="pat-guia" vectorEffect="non-scaling-stroke" />)}
          {pctMode && <g className="revela" key={"c" + faixa + sel.join()}>
            <line x1="0" x2={W} y1={YQ(0)} y2={YQ(0)} stroke="var(--text-dim)" strokeOpacity=".35" vectorEffect="non-scaling-stroke" />
            {series.map((x) => <path key={x.k} d={curvaB(x.v)} fill="none" stroke={x.cor} strokeWidth="2.2" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" data-bench-linha={x.k} />)}
            <path d={curvaB(rent)} fill="none" stroke={corCart} strokeWidth="2.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" data-carteira-linha />
          </g>}
        </svg>
        <div className="pat-cols" aria-hidden="true" key={faixa}>{buckets.map((k, j) => {
          // barras em HTML (10/12/2026, opção B, estilo Investidor10): cantos redondos de verdade, sem esticar com a largura da tela
          const x = pts[k], ap = Math.max(0, custo(x)), v = Math.max(0, x.v), topo = Math.max(ap, v), base = Math.min(ap, v);
          const px = (val) => ((H - pb - Y(val)) / H) * 170, alto = Math.max(4, px(topo)), baixo = Math.min(alto, Math.max(4, px(base)));
          const temG = v > ap + 0.5, temP = v < ap - 0.5;
          return (
            <div key={x.d} className={"pc" + (j === nB - 1 ? " fim" : "") + (ativo !== null && j !== j0 ? " apaga" : "")} data-barra={x.d} style={{ left: `${(j * bw / W) * 100}%`, width: `${(bw / W) * 100}%`, "--bl": `${(larg / bw) * 100}%`, "--fundo": `${(pb / H) * 170}px`, "--trilho": `${((H - pb - pt) / H) * 170}px` }}>
              <span className="pc-b" style={{ height: alto + "px" }}>
                {(temG || temP) && <i className={temG ? "pc-g" : "pc-p"} style={{ height: Math.max(2, alto - baixo) + "px" }} />}
                <i className="pc-a" style={{ height: baixo + "px" }} />
              </span>
            </div>
          );
        })}</div>
        {pctMode && <div className="pat-pontos" aria-hidden="true">{[{ k: "voce", cor: corCart, v: rent }, ...series].map((x) => buckets.map((k, j) => <i key={x.k + j} className={j === j0 ? "on" : ""} style={{ left: `${(cx(j) / W) * 100}%`, top: `${(YQ(x.v[k]) / H) * 170}px`, background: x.cor }} />))}</div>}
        <div className="pat-hit">{buckets.map((k, j) => <button key={pts[k].d} type="button" data-hit={pts[k].d} aria-pressed={ativo === j} aria-label={"Ver " + (faixa === "1M" ? dataTxt(pts[k].d) : mesTxt(pts[k].d))} onClick={() => setAtivo(ativo === j ? null : j)} />)}</div>
        <div className="pat-xl" aria-hidden="true" ref={xlRef}>{buckets.map((k, j) => <span key={k} className={j === j0 && ativo !== null ? "on" : j === j0 ? "fim" : ""}>{j % passo === (nB - 1) % passo ? rotX(pts[k].d) : ""}</span>)}</div>
        </div>
      </div>
      )}
      {doMes && <div className="pat-mes" id="pat-mes" key={mesD}>
        <div className="pm-h">
          <span><b>{faixa === "1M" ? (mesD === hoje ? "Hoje" : dataTxt(mesD)) : mesTxt(mesD)}</b>
            {doMes.rendeu === null ? <small>{doMes.est ? "Antes de o app acompanhar" : "Sem dias suficientes"}</small>
              : <small>{(doMes.rendeu < -0.005 ? "Perdeu" : "Rendeu") + (faixa === "1M" ? "" : doMes.desde ? " desde " + doMes.desde.slice(8, 10) + "/" + doMes.desde.slice(5, 7) : mesD === hoje ? " até hoje" : " no mês")}</small>}</span>
          {doMes.rendeu !== null && <strong className={`mono ${Math.abs(doMes.rendeu) < 0.005 ? "" : doMes.rendeu > 0 ? "up" : "down"}`}>{(doMes.rendeu < -0.005 ? "−" : "+") + fmtBRL(Math.abs(doMes.rendeu))}<small>{(doMes.pct < -0.005 ? "−" : "+") + Math.abs(doMes.pct).toFixed(2).replace(".", ",")}%</small></strong>}
          <button type="button" className="pm-x" aria-label="Fechar o mês" onClick={() => setAtivo(null)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <dl>
          {doMes.comeco !== null && <div><dt>Começou com</dt><dd className="mono">{fmtBRL(doMes.comeco)}</dd></div>}
          {doMes.entrou > 0.5 && <div><dt>Entrou na carteira</dt><dd className="mono">+ {fmtBRL(doMes.entrou)}</dd></div>}
          {doMes.saiu > 0.5 && <div><dt>Saiu da carteira</dt><dd className="mono">− {fmtBRL(doMes.saiu)}</dd></div>}
          <div><dt>{mesD === hoje ? "Hoje está com" : "Terminou com"}</dt><dd className="mono">{fmtBRL(doMes.fim)}</dd></div>
          {divMes > 0 && <div className="dv"><dt>Dividendos que caíram</dt><dd className="mono">{fmtBRL(divMes)}</dd></div>}
        </dl>
      </div>}
      {!pctMode && (!resumo || temPerda) && <div className="pat-leg"><span><i className="ap" />Aplicado</span><span><i className="gn" />Ganho</span>{temPerda && <span><i className="pd" />Perda</span>}</div>}
      <div className="pat-f" role="tablist">{["1M", "6M", "1A", "Tudo"].map((f) => <button key={f} type="button" role="tab" aria-selected={faixa === f} className={faixa === f ? "on" : ""} onClick={() => { setFaixa(f); setAtivo(null); }}>{f}</button>)}</div>
      {comparar && (
      <div className="pat-cmp" id="comparar-indices" aria-label="Comparar com índices">
          <div className={`pat-cmp-i voce ${(comparar ? rent[i] : pct) >= 0 ? "up" : "down"}`}><span>Sua carteira</span><b className="mono">{pctTxt(comparar ? rent[i] : pct)}</b></div>
          {BENCHS.map(([k, nome, c]) => (
            comparar ? (
              <button key={k} type="button" className={`pat-cmp-i ${cmp.includes(k) ? "on" : ""}`} aria-pressed={cmp.includes(k)} disabled={benchPct[k] === null} onClick={() => alternaCmp(k)} data-bench={k} style={{ "--c": c }}>
                <span><i />{nome}</span><b className="mono">{benchPct[k] === null ? "—" : pctTxt(cmp.includes(k) && series.find((x) => x.k === k) ? series.find((x) => x.k === k).v[i] : benchPct[k])}</b>
              </button>
            ) : (
              <div key={k} className={`pat-cmp-i ${benchPct[k] === null ? "off" : ""}`} data-bench={k} style={{ "--c": c }}>
                <span><i />{nome}</span><b className="mono">{benchPct[k] === null ? "—" : pctTxt(benchPct[k])}</b>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}

// Renda fixa no cartão do ativo: mostra de onde vem o valor de hoje, ou liga uma posição antiga ao Tesouro/CDI
// logos das ações, FIIs e ETFs guardadas no próprio app (pasta logos/): sem avisar a outro site quais papéis a pessoa tem
const LOGOS = new Set("AAPL34 ABCB4 ABEV3 ACWI11 AGRO3 ALOS3 ALPA3 ALPA4 ALUP11 ALUP3 ALUP4 AMER3 AMZO34 ANIM3 ASAI3 AURE3 AZUL3 AZUL4 AZZA3 B3SA3 B5P211 BBAS3 BBDC3 BBDC4 BBSD11 BBSE3 BEEF3 BERK34 BHIA3 BITH11 BLAU3 BMGB4 BOVA11 BOVV11 BPAC11 BPAC3 BPAC5 BPAN4 BRAP3 BRAP4 BRAV3 BRAX11 BRCR11 BRFS3 BRKM3 BRKM5 BRKM6 BRSR3 BRSR5 BRSR6 BTAL11 BTCI11 BTHF11 BTLG11 CAML3 CASH3 CCRO3 CEAB3 CMIG3 CMIG4 CMIN3 COCA34 COGN3 CPFE3 CPLE3 CPLE5 CPLE6 CPTS11 CRFB3 CSAN3 CSMG3 CSNA3 CURY3 CVCB3 CXSE3 CYRE3 CYRE4 DASA3 DIRR3 DISB34 DIVO11 DXCO3 ECOO11 ECOR3 EGIE3 ELET3 ELET6 EMBR3 ENEV3 ENGI11 ENGI3 ENGI4 EQTL3 ETHE11 EUCA4 EVEN3 EZTC3 FESA4 FIND11 FIXA11 FLRY3 FRAS3 GFSA3 GGBR3 GGBR4 GGRC11 GMAT3 GOAU3 GOAU4 GOGL34 GOLD11 GOLL4 GOVE11 GRND3 GUAR3 HABT11 HAPV3 HASH11 HBOR3 HBSA3 HFOF11 HGBS11 HGCR11 HGLG11 HGRE11 HYPE3 IGTI11 IGTI3 IGTI4 IMAB11 INTB3 IRBR3 IRFM11 ISAE3 ISAE4 ITSA3 ITSA4 ITUB3 ITUB4 IVVB11 JALL3 JBSS3 JHSF3 JPMC34 JSLG3 JSRE11 JURO11 KEPL3 KFOF11 KLBN11 KLBN3 KLBN4 KNCA11 KNCR11 KNHY11 KNIP11 KNRI11 KNSC11 LAVV3 LEVE3 LFTB11 LFTS11 LJQQ3 LOGG3 LOGN3 LREN3 LVBI11 LWSA3 MATB11 MATD3 MDIA3 MEAL3 MELI34 MGLU3 MLAS3 MOVI3 MRFG3 MRVE3 MSCD34 MSFT34 MTRE3 MULT3 MXRF11 MYPK3 NASD11 NEOE3 NFLX34 NTCO3 NTNS11 NVDC34 ODPV3 ONCO11 ONCO3 ORVR3 PCAR3 PETR3 PETR4 PETZ3 PGMN3 PIBB11 PINE4 PLPL3 POMO3 POMO4 PORT3 POSI3 PRIO3 PSSA3 PTBL3 PVBI11 QBTC11 QUAL3 RADL3 RAIL3 RAIZ4 RANI3 RAPT3 RAPT4 RBRP11 RBRR11 RBVA11 RCRB11 RDOR3 RECR11 RECV3 RENT3 RENT4 ROMI3 RURA11 RZAG11 RZTR11 SANB11 SANB3 SANB4 SAPR11 SAPR3 SAPR4 SARE11 SBFG3 SBSP3 SEER3 SHUL4 SIMH3 SLCE3 SMAC11 SMAL11 SMFT3 SMTO3 SNAG11 SOJA3 SPXI11 STBP3 SUZB3 TAEE11 TAEE3 TAEE4 TECK11 TEND3 TGAR11 TGMA3 TIMS3 TOTS3 TRIS3 TRPL11 TRXF11 TSLA34 TTEN3 TUPY3 UGPA3 UNIP3 UNIP5 UNIP6 USIM3 USIM5 USIM6 USTK11 VALE3 VAMO3 VBBR3 VCRA11 VCRI11 VGHF11 VGIA11 VGIR11 VILG11 VINO11 VISA34 VISC11 VIVA3 VIVT3 VRTA11 VULC3 WEGE3 WIZC3 WPLZ11 WRLD11 XFIX11 XINA11 XPCA11 XPCI11 XPLG11 XPML11 YDUQ3 ZAMP3".split(" "));

const TABELA_CATS = ["Ações", "FII", "ETF"];

const CORES_LOGO = { BTC: "#F7931A", ETH: "#627EEA" };

function AtivoLogo({ t, cor, ticker = true }) {
  const [erro, setErro] = useState(false);
  const tk = String(t || "").toUpperCase().trim();
  if (ticker && LOGOS.has(tk) && !erro) return <img className="atv-logo" src={"logos/" + tk + ".svg"} alt="" width="36" height="36" loading="lazy" onError={() => setErro(true)} />;
  // sem logo: letras do código (bolsa) ou iniciais do nome (renda fixa, reserva, cripto, exterior)
  const pal = tk.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^A-Z0-9+]+/).filter(Boolean);
  const txt = ticker ? tk.replace(/\d+$/, "").slice(0, 4) : (pal.length > 1 ? pal[0][0] + pal[1][0] : (pal[0] || "?").slice(0, 3));
  return <span className="atv-logo atv-mono" style={{ background: CORES_LOGO[tk] || cor }} aria-hidden="true">{txt || "?"}</span>;
}

// selo de ganho (verde) ou perda (vermelho); "dia" mostra o triângulo, o resto a seta
function PillVar({ v, dia }) {
  const up = v >= 0;
  return (
    <span className={"pvar " + (up ? "up" : "down") + (dia ? " dia" : "")}>
      {(up ? "" : "−") + Math.abs(v).toFixed(2).replace(".", ",") + "%"}
      {dia
        ? <svg width="9" height="7" viewBox="0 0 10 8" aria-hidden="true"><path d={up ? "M5 0l5 8H0z" : "M5 8L0 0h10z"} fill="currentColor" /></svg>
        : <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{up ? <path d="M7 17L17 7M9 7h8v8" /> : <path d="M7 7l10 10M17 9v8H9" />}</svg>}
    </span>
  );
}

// gaveta da aba Dividendos: título com um resumo; a lista só aparece ao tocar (para não poluir a tela)
function DvGaveta({ id, titulo, resumo, children, aberta: abertaIni = false, className = "" }) {
  const [aberta, setAberta] = useState(abertaIni);
  return (
    <div className={`card dv-gav ${aberta ? "on" : ""} ${className}`} id={id}>
      <button type="button" className="dv-gav-h" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
        <span className="card-title">{titulo}</span>
        <span className="dv-gav-r">{resumo}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></span>
      </button>
      {aberta && <div className="dv-gav-c">{children}</div>}
    </div>
  );
}

// selo da variação do valor por cota contra o pagamento anterior do mesmo papel
function DvVar({ x }) {
  if (!x || x.estimado || x.varAnt === undefined || x.cat !== "FII") return null; // só fundos imobiliários (pedido do João, 03/12/2026)
  const v = x.varAnt, igual = Math.abs(v) < 0.05;
  return <span className={`dv-var ${igual ? "eq" : v > 0 ? "up" : "dn"}`} title={"Antes: " + anlVal(x.antUnit) + " por " + (x.cat === "FII" ? "cota" : "ação")}>{igual ? "igual" : (v > 0 ? "▲ " : "▼ ") + Math.abs(v).toFixed(1).replace(".", ",") + "%"}</span>;
}

function ImpostoVendasCard({ vendas, viewYear, viewMonth }) {
  const r = impostoVendas(vendas, viewYear, viewMonth);
  if (!r || !r.temVenda) return null;
  const nomeMes = MONTHS_PT[viewMonth].toLowerCase();
  const usado = Math.min(1, r.vendasAcoes / LIMITE_ISENCAO_ACOES);
  const NOMES = { acoes: "Ações · swing trade", etf: "ETF · swing trade", day: "Day trade", fii: "Fundos imobiliários" };
  const lin = ["acoes", "etf", "day", "fii"].map((g) => [g, r.linhas[g]]).filter(([, x]) => x && x.n > 0);
  const ultComum = (lin.filter(([, x]) => x.comum).pop() || [])[0];
  return (
    <div className="card vd-ir" id="vendas-imposto">
      <div className="card-head"><h3 className="card-title">Imposto das vendas de {nomeMes}</h3></div>
      {r.linhas.acoes.n > 0 && (
        <div className="vd-ir-lim" data-limite>
          <div className="vd-ir-lim-t"><span>Vendas de ações no mês</span><b className="mono">{fmtBRL(r.vendasAcoes)} <small>de {fmtBRL(LIMITE_ISENCAO_ACOES)}</small></b></div>
          <div className="vd-ir-bar"><i className={r.isento ? "ok" : "over"} style={{ width: usado * 100 + "%" }} /></div>
          <small className={r.isento ? "ok" : "over"}>{r.isento ? <>Dentro do limite: o lucro de swing trade em ações é isento. Faltam {fmtBRL(LIMITE_ISENCAO_ACOES - r.vendasAcoes)} para chegar ao limite de {fmtBRL(LIMITE_ISENCAO_ACOES)} de vendas no mês.</> : <>Passou do limite: se houve lucro em swing trade de ações, ele paga 15%.</>}</small>
        </div>
      )}
      {r.semCompra > 0 && <div className="vd-falta" data-ir-falta>{r.semCompra === 1 ? "1 venda deste mês está" : r.semCompra + " vendas deste mês estão"} sem preço de compra: o imposto pode ser maior. Lance a compra para completar.</div>}
      {lin.map(([g, x]) => (
        <div key={g} className="vd-ir-l" data-ir-grupo={g}>
          <span><b>{NOMES[g]}</b><small>{x.lucro >= 0 ? "lucro" : "prejuízo"} {fmtBRL(Math.abs(x.lucro))}{x.abatido > 0 ? ` · abate ${fmtBRL(x.abatido)} de prejuízo anterior` : ""}{g === "acoes" && r.isento && x.lucro > 0 ? " · isento" : ""}{x.compensa > 0.004 ? ` · compensado com prejuízo de ${g === "acoes" ? "ETF" : "ações"} no mês: ${fmtBRL(x.compensa)}` : ""}{x.prejDepois > 0.004 && (!x.comum || g === ultComum) ? ` · prejuízo para abater depois${x.comum ? " (ações e ETF)" : ""}: ${fmtBRL(x.prejDepois)}` : ""}</small></span>
          <b className="mono">{x.imposto > 0.004 ? fmtBRL(x.imposto) : "R$ 0"}<small>{x.imposto > 0.004 ? `${Math.round(x.aliq * 100)}% de ${fmtBRL(x.base)}` : ""}</small></b>
        </div>
      ))}
      {r.deAntes > 0.004 && <div className="vd-ir-l"><span><b>De meses anteriores</b><small>imposto abaixo de R$ 10 que ficou para depois</small></span><b className="mono">{fmtBRL(r.deAntes)}</b></div>}
      <div className={`vd-ir-tot ${r.pagar > 0 ? "pagar" : ""}`} data-darf>
        {r.pagar > 0 ? (<>
          <span>DARF a pagar<small>código 6015 · até {fmtDatePt(r.vence)}</small></span><b className="mono">{fmtBRL(r.pagar)}</b>
        </>) : r.guardado > 0.004 ? (<>
          <span>Sem DARF este mês<small>{fmtBRL(r.guardado)} é menos de R$ 10: soma no próximo mês</small></span><b className="mono">R$ 0</b>
        </>) : (<>
          <span>Sem imposto este mês<small>{r.linhas.acoes.n && r.isento ? "vendas de ações dentro do limite de R$ 20 mil" : "não houve lucro tributável"}</small></span><b className="mono">R$ 0</b>
        </>)}
      </div>
      <small className="vd-ir-obs">Conta aproximada, antes do imposto retido na fonte pela corretora e sem custos da nota. Confira com seu contador.</small>
    </div>
  );
}

// aba Vendas: cada venda com lucro/prejuízo, valor e %; totais do mês e do ano, separados em day trade e swing trade
function VendasTab({ vendas = [], viewYear, viewMonth, onNovo }) {
  const [filtro, setFiltro] = useState("todos");
  const [periodo, setPeriodo] = useState("ano");
  const mk = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const noPer = vendas.filter((x) => (periodo === "mes" ? String(x.data).slice(0, 7) === mk : periodo === "ano" ? String(x.data).slice(0, 4) === String(viewYear) : true));
  const lista = noPer.filter((x) => filtro === "todos" || x.tipo === filtro);
  const brl = (x) => !x.usd; // totais só em reais (exterior aparece na lista em dólar)
  const soma = (l) => { const r = l.filter(brl); const lu = r.reduce((a, x) => a + x.lucro, 0), cu = r.reduce((a, x) => a + x.custo, 0), sc = l.filter((x) => x.semCompra).length; return { sc, lu, cu, pct: cu > 0 ? (lu / cu) * 100 : 0, n: l.length, ganhos: l.filter((x) => x.lucro > 0.004).length }; };
  const tot = soma(lista), day = soma(noPer.filter((x) => x.tipo === "day")), sw = soma(noPer.filter((x) => x.tipo === "swing"));
  const sinal = (v) => (v >= 0 ? "+ " : "− ");
  const pc = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2).replace(".", ",") + "%";
  const nomePer = periodo === "mes" ? MONTHS_PT[viewMonth].toLowerCase() + " de " + viewYear : periodo === "ano" ? String(viewYear) : "desde o começo";
  if (!vendas.length) return <div className="card"><div className="card-head"><h3 className="card-title">Vendas</h3></div><Vazio ic="venda" titulo="Nenhuma venda ainda" texto="Lucro ou prejuízo de cada venda aparece aqui." acao="Lançar uma venda" onAcao={onNovo} /></div>;
  return (
    <div className="vd" id="vendas">
      <div className="card vd-res">
        <div className="vd-per" role="group" aria-label="Período">{[["mes", "Mês"], ["ano", "Ano"], ["tudo", "Tudo"]].map(([k, n]) => <button key={k} type="button" className={periodo === k ? "on" : ""} aria-pressed={periodo === k} onClick={() => setPeriodo(k)}>{n}</button>)}</div>
        <span className="vd-l">Resultado das vendas · {nomePer}</span>
        <b className={`vd-big mono ${tot.lu >= 0 ? "up" : "down"}`}>{sinal(tot.lu)}{fmtBRL(Math.abs(tot.lu))}</b>
        <span className={`vd-pc ${tot.lu >= 0 ? "up" : "down"}`}>{pc(tot.pct)} sobre o custo · {tot.n} {tot.n === 1 ? "venda" : "vendas"}{tot.n ? ` · ${tot.ganhos} com lucro` : ""}</span>
        {tot.sc > 0 && <span className="vd-falta" data-vd-falta>{tot.sc === 1 ? "1 venda está" : tot.sc + " vendas estão"} sem preço de compra e fora desse resultado.</span>}
        <div className="vd-tipos">
          <button type="button" className={`vd-tp ${filtro === "day" ? "on" : ""}`} onClick={() => setFiltro(filtro === "day" ? "todos" : "day")} aria-pressed={filtro === "day"}><small>Day trade</small><b className={`mono ${day.lu >= 0 ? "up" : "down"}`}>{day.n ? sinal(day.lu) + fmtBRL(Math.abs(day.lu)) : "—"}</b><em>{day.n ? `${day.n} ${day.n === 1 ? "venda" : "vendas"} · ${pc(day.pct)}` : "nenhuma"}</em></button>
          <button type="button" className={`vd-tp ${filtro === "swing" ? "on" : ""}`} onClick={() => setFiltro(filtro === "swing" ? "todos" : "swing")} aria-pressed={filtro === "swing"}><small>Swing trade</small><b className={`mono ${sw.lu >= 0 ? "up" : "down"}`}>{sw.n ? sinal(sw.lu) + fmtBRL(Math.abs(sw.lu)) : "—"}</b><em>{sw.n ? `${sw.n} ${sw.n === 1 ? "venda" : "vendas"} · ${pc(sw.pct)}` : "nenhuma"}</em></button>
        </div>
      </div>
      <ImpostoVendasCard vendas={vendas} viewYear={viewYear} viewMonth={viewMonth} />
      <div className="card vd-lista">
        <div className="card-head"><h3 className="card-title">{filtro === "day" ? "Vendas em day trade" : filtro === "swing" ? "Vendas em swing trade" : "Todas as vendas"}</h3>{filtro !== "todos" && <button type="button" className="link-btn" onClick={() => setFiltro("todos")}>ver todas</button>}</div>
        {lista.length === 0 && <div className="empty-state">Nenhuma venda neste período.</div>}
        {lista.map((x) => { const fm = x.usd ? fmtUSD : fmtBRL; return (
          <div key={x.key} className="vd-it" data-venda={x.ativo}>
            <AtivoLogo t={x.ativo} ticker={invCatMeta(x.cat).kind === "ticker"} cor={invCatMeta(x.cat).color} />
            <span className="vd-it-n"><b>{x.ativo}<em className={`vd-tag ${x.tipo}`}>{x.tipo === "day" ? "Day trade" : "Swing"}</em></b><small>{fmtDatePt(x.data).slice(0, 5)} · {fmtQty(x.qtd)} × {fm(x.precoVenda)} {x.semCompra ? "" : <> (médio {fm(x.pm)})</>}</small><small>vendeu {fm(x.valor)}{x.semCompra ? "" : <> · custou {fm(x.custo)}</>}</small></span>
            {x.semCompra ? <span className="vd-it-r vd-sem"><em>Falta o preço de compra</em></span> : <span className="vd-it-r"><b className={`mono ${x.lucro >= 0 ? "up" : "down"}`}>{sinal(x.lucro)}{fm(Math.abs(x.lucro))}</b><em className={`vd-pill ${x.lucro >= 0 ? "up" : "down"}`}>{pc(x.pct)}</em></span>}
          </div>); })}
      </div>
    </div>
  );
}

// 09/12/2026: tela vazia com desenho, uma frase e um botão (no lugar de texto solto)
const VZ_IC = {
  carteira: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M16 13h2M3 10h18M7 6V4h10v2" /></>,
  venda: <path d="M3 17l6-6 4 4 8-8M14 7h7v7" />,
  dividendo: <><circle cx="12" cy="12" r="9" /><path d="M12 7v10M15 9.5c0-1.4-1.3-2-3-2s-3 .8-3 2 1.3 1.8 3 2.2 3 1 3 2.3-1.3 2-3 2-3-.7-3-2" /></>,
  lista: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
};
function Vazio({ ic = "carteira", titulo, texto, acao, onAcao, children }) {
  return (
    <div className="vz">
      <span className="vz-ic" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{VZ_IC[ic]}</svg></span>
      <b>{titulo}</b>
      {texto && <small>{texto}</small>}
      {acao && onAcao && <button type="button" className="btn btn-primary sm vz-b" onClick={onAcao}>{acao}</button>}
      {children}
    </div>
  );
}

// aba Dividendos (28/11/2026): média por mês com meta, mês a mês (pagos e a receber), quem mais pagou e os próximos pagamentos
// 08/12/2026: arrastar um dividendo para a esquerda mostra "Apagar"; tocar pede confirmação (para tirar o que não era da pessoa)
function DvArrasta({ x, tirar, abrir, children }) {
  const [dx, setDx] = useState(0); const [conf, setConf] = useState(false); const ini = useRef(null); const movido = useRef(false); const ABRE = 92;
  if (!tirar) return <div className="dv-arr" data-prov={x.ticker} onClick={() => abrir && abrir(x)}>{children}</div>;
  const down = (e) => { if (e.target.closest && e.target.closest("button")) return; ini.current = { x: e.clientX, y: e.clientY, h: null, d0: dx }; };
  const move = (e) => {
    const c = ini.current; if (!c) return; const mx = e.clientX - c.x, my = e.clientY - c.y;
    if (c.h === null) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; c.h = Math.abs(mx) > Math.abs(my); if (c.h) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} } }
    if (c.h) { movido.current = true; setDx(Math.max(-ABRE - 30, Math.min(0, c.d0 + mx))); }
  };
  const up = () => { const c = ini.current; ini.current = null; if (!c || !c.h) return; setDx(dx < -ABRE / 2 ? -ABRE : 0); };
  if (conf) return (
    <div className="dv-conf" role="alertdialog" aria-label={"Tirar " + x.ticker}>
      <span>Tirar <b>{x.ticker}</b> ({fmtDatePt(x.dataCom).slice(0, 5)}) dos seus dividendos?</span>
      <span className="dv-conf-b"><button type="button" className="btn ghost" onClick={() => { setConf(false); setDx(0); }}>Cancelar</button><button type="button" className="btn dv-conf-sim" onClick={() => tirar(x)}>Tirar</button></span>
    </div>
  );
  return (
    <div className="dv-arr" data-prov={x.ticker}>
      <button type="button" className="dv-arr-del" aria-label={"Apagar dividendo de " + x.ticker} tabIndex={dx ? 0 : -1} onClick={() => setConf(true)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>Apagar
      </button>
      <div className="dv-arr-f" onClick={() => { if (dx) setDx(0); else if (abrir && !movido.current) abrir(x); movido.current = false; }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { ini.current = null; setDx(0); }}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: ini.current ? "none" : "transform .2s" }}>{children}</div>
    </div>
  );
}
// 08/12/2026: tocar num dividendo abre o detalhe: data com, pagamento, quanto por cota/ação, o que a pessoa recebe e o
// rendimento (dividend yield) de cada ano dos últimos anos, da função "fundamentos" (dyAnos). Só números, sem recomendação.
const DY_CACHE = {};
async function carregarDyAnos(t) {
  if (DY_CACHE[t]) return DY_CACHE[t];
  let anos = null, temLogin = false;
  try { const g = await rfGet(`fundamentos?ticker=eq.${encodeURIComponent(t)}&select=dados,atualizado`); const x = Array.isArray(g) && g[0]; if (x && x.dados && Array.isArray(x.dados.dyAnos) && Date.now() - new Date(x.atualizado).getTime() < 7 * 864e5) anos = x.dados.dyAnos; } catch (e) {}
  if (!anos) {
    let token = ""; try { if (_sb) { const { data } = await _sb.auth.getSession(); token = (data && data.session && data.session.access_token) || ""; } } catch (e) {}
    temLogin = !!token;
    if (token) { const f = await fetch("https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/fundamentos?t=" + encodeURIComponent(t), { headers: { Authorization: "Bearer " + token } }).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (f && Array.isArray(f.dyAnos)) anos = f.dyAnos; }
  } else temLogin = true;
  const out = { anos: anos || [], temLogin };
  if (anos) DY_CACHE[t] = out;
  return out;
}
// variação do dia de cada ação, FII e ETF (toque no valor total da Carteira); acompanha as cotações a cada 5 minutos
// 10/12/2026: gráfico do dia de um papel (como nos apps de bolsa): pregão das 10h às 18h, linha tracejada no
// fechamento de ontem, verde acima e vermelho abaixo dele
const ID_INI = 600, ID_FIM = 1080;
function IntraLinha({ pts: pts0 = [], ant = 0, id }) {
  const W = 100, H = 40, pad = 4;
  // poucos preços guardados (app aberto só agora, central ainda sem o dia): começa às 10h no fechamento de ontem,
  // para não virar um tracinho solto no meio do gráfico
  const pts = pts0.length && ant > 0 && pts0[0][0] > ID_INI + 15 ? [[ID_INI, ant], ...pts0] : pts0;
  const vs = pts.map((q) => q[1]).concat(ant > 0 ? [ant] : []);
  if (!vs.length) return <span className="vdia-sp vazio" aria-hidden="true" />;
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const X = (m) => ((Math.max(ID_INI, Math.min(ID_FIM, m)) - ID_INI) / (ID_FIM - ID_INI)) * W;
  const Y = (v) => pad + (H - 2 * pad) * (1 - (v - lo) / (hi - lo));
  const yb = ant > 0 ? Y(ant) : H;
  const xy = pts.map((q) => [X(q[0]), Y(q[1])]);
  const linha = xy.map((q, k) => (k ? "L" : "M") + q[0].toFixed(2) + "," + q[1].toFixed(2)).join(" ");
  const area = xy.length > 1 ? linha + ` L${xy[xy.length - 1][0].toFixed(2)},${yb.toFixed(2)} L${xy[0][0].toFixed(2)},${yb.toFixed(2)} Z` : "";
  const fim = xy[xy.length - 1], ultimo = pts.length ? pts[pts.length - 1][1] : 0, cor = !ant || ultimo >= ant ? "#16A34A" : "#DC2626";
  return (
    <span className="vdia-sp" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <clipPath id={id + "-c"}><rect x="0" y="0" width={W} height={yb} /></clipPath>
          <clipPath id={id + "-b"}><rect x="0" y={yb} width={W} height={H - yb} /></clipPath>
        </defs>
        {ant > 0 && <line x1="0" x2={W} y1={yb} y2={yb} className="vdia-sp-base" vectorEffect="non-scaling-stroke" />}
        {xy.length > 1 && <>
          <g clipPath={`url(#${id}-c)`}><path d={area} fill="#16A34A" opacity=".16" /><path d={linha} fill="none" stroke="#16A34A" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></g>
          <g clipPath={`url(#${id}-b)`}><path d={area} fill="#DC2626" opacity=".16" /><path d={linha} fill="none" stroke="#DC2626" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></g>
        </>}
      </svg>
      {fim && <i style={{ left: fim[0] + "%", top: (fim[1] / H) * 100 + "%", background: cor }} />}
    </span>
  );
}
function lerIntradiaLocal(dia) { try { const g = JSON.parse(localStorage.getItem("mediplan-intradia") || "null"); return g && g.d === dia ? g.t || {} : {}; } catch (e) { return {}; } }

// 10/12/2026 (opção C escolhida pelo João): "Hoje" fica ao lado da Variação total e, embaixo, um cartão fino
// com as logos dos papéis abre o dia de cada papel
function DiaCarteira({ itens, ant, abrir }) {
  const sobe = itens.filter((p) => ant[p.description] && p.cotacao > ant[p.description].a + 1e-9).length, cai = itens.filter((p) => ant[p.description] && p.cotacao < ant[p.description].a - 1e-9).length;
  return (
    <button type="button" className="cd-c" id="cl-tot-dia" onClick={abrir} aria-label="Ver a variação de hoje de cada papel">
      <span className="cd-c-logos">{itens.slice(0, 4).map((p) => <AtivoLogo key={p.description} t={p.description} cor={invCatMeta(p.category).color} />)}{itens.length > 4 && <i>+{itens.length - 4}</i>}</span>
      <span className="cd-c-t"><b>Ver o dia de cada papel</b><small>{sobe} {sobe === 1 ? "subiu" : "subiram"} · {cai} {cai === 1 ? "caiu" : "caíram"}</small></span>
      <span className="cd-c-ir"><IconChevronDown size={18} /></span>
    </button>
  );
}

function VarDiaSheet({ itens = [], ant = {}, rot = "Hoje", em = "", onClose }) {
  useVoltar(true, onClose);
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const [filtro, setFiltro] = useState("tudo");
  const [ordem, setOrdem] = useState("mexeu");
  const grupo = (c) => (c === "FII" ? "fii" : c === "ETF" ? "etf" : "acoes");
  const linhas = itens.map((p) => { const a = ant[p.description].a; const v = p.qty * (p.cotacao - a); return { p, a, v, pct: a > 0 ? (p.cotacao / a - 1) * 100 : 0, g: grupo(p.category) }; });
  const grupos = [{ k: "tudo", n: "Tudo" }, { k: "acoes", n: "Ações" }, { k: "fii", n: "FIIs" }, { k: "etf", n: "ETFs" }].filter((o) => o.k === "tudo" || linhas.some((l) => l.g === o.k));
  const vis = linhas.filter((l) => filtro === "tudo" || l.g === filtro).sort((a, b) => (ordem === "alta" ? b.pct - a.pct : ordem === "baixa" ? a.pct - b.pct : Math.abs(b.v) - Math.abs(a.v)));
  const tot = vis.reduce((s, l) => s + l.v, 0), base = vis.reduce((s, l) => s + l.p.qty * l.a, 0), totPct = base > 0 ? (tot / base) * 100 : 0;
  const sobem = vis.filter((l) => l.pct > 0.005).length, caem = vis.filter((l) => l.pct < -0.005).length;
  const sg = (n) => (n >= 0 ? "+ " : "− ");
  const pc = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(2).replace(".", ",") + "%";
  const hora = em ? new Date(em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "";
  // preços do dia: os guardados no aparelho + os da central (tabela cotacoes_dia), juntos por minuto
  const dia = em ? diaBahia(em) : todayStr();
  const chaveT = itens.map((p) => p.description).join(",");
  const [intra, setIntra] = useState(() => lerIntradiaLocal(dia));
  useEffect(() => {
    let vivo = true; const local = lerIntradiaLocal(dia); setIntra(local);
    (async () => {
      if (!_sb) return;
      const desde = new Date(dia + "T09:50:00-03:00").toISOString(), ate = new Date(dia + "T18:30:00-03:00").toISOString();
      const { data, error } = await _sb.from("cotacoes_dia").select("ticker,em,preco").in("ticker", chaveT.split(",")).gte("em", desde).lte("em", ate).order("em").limit(5000);
      if (error || !data || !vivo) return;
      const m = {}; Object.keys(local).forEach((t) => { m[t] = new Map(local[t]); });
      data.forEach((r) => { const p = Number(r.preco); if (p > 0) (m[r.ticker] || (m[r.ticker] = new Map())).set(minBRT(r.em), p); });
      const out = {}; Object.keys(m).forEach((t) => { out[t] = [...m[t].entries()].sort((a, b) => a[0] - b[0]); });
      setIntra(out);
    })().catch(() => {});
    return () => { vivo = false; };
  }, [dia, em, chaveT]);
  const pontosDe = (l) => { const q = (intra[l.p.description] || []).slice(); const u = q[q.length - 1]; if (dia === todayStr() && l.p.cotacao > 0 && (!u || Math.abs(u[1] - l.p.cotacao) > 1e-9)) { const agora = minBRT(em || new Date().toISOString()); if (agora >= ID_INI) q.push([Math.min(agora, ID_FIM), l.p.cotacao]); } return q; };
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet vdia" role="dialog" aria-modal="true" aria-label="Variação do dia" id="var-dia" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="vdia-top">
          <span className="vdia-rot">{rot === "Hoje" ? "Variação de hoje" : "Variação do último pregão"}{hora && <small> · atualizado às {hora}</small>}</span>
          <b className={"mono vdia-tot " + (tot >= 0 ? "up" : "down")}>{sg(tot)}{fmtBRL(Math.abs(tot))}</b>
          <span className={"vdia-pct " + (tot >= 0 ? "up" : "down")}>{pc(totPct)}<em>{sobem} {sobem === 1 ? "subiu" : "subiram"} · {caem} {caem === 1 ? "caiu" : "caíram"}</em></span>
        </div>
        {grupos.length > 2 && <div className="dv-orig-f vdia-f" role="group" aria-label="Mostrar">{grupos.map((o) => <button key={o.k} type="button" className={filtro === o.k ? "on" : ""} aria-pressed={filtro === o.k} onClick={() => setFiltro(o.k)}>{o.n}</button>)}</div>}
        <div className="vdia-ord" role="group" aria-label="Ordenar">{[["mexeu", "Maior variação"], ["alta", "Maior alta"], ["baixa", "Maior queda"]].map(([k, n]) => <button key={k} type="button" className={ordem === k ? "on" : ""} onClick={() => setOrdem(k)}>{n}</button>)}</div>
        <div className="vdia-lista">
          {vis.map((l) => (
            <div key={l.p.id || l.p.description} className="vdia-it" data-vdia={l.p.description}>
              <AtivoLogo t={l.p.description} cor={invCatMeta(l.p.category).color} />
              <span className="vdia-n"><b>{l.p.description}</b><small className="mono">{fmtQty(l.p.qty)} × {fmtBRL(l.p.cotacao)}</small></span>
              <IntraLinha pts={pontosDe(l)} ant={l.a} id={"vdsp-" + l.p.description} />
              <span className={"vdia-v " + (l.v >= 0 ? "up" : "down")}><b className="mono">{sg(l.v)}{fmtBRL(Math.abs(l.v))}</b><em className="mono">{pc(l.pct)}</em></span>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-ghost vdia-fechar" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}

function DvDetalhe({ x, pm = 0, onClose }) {
  useVoltar(true, onClose);
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const [dy, setDy] = useState(null);
  const [base, setBase] = useState("bolsa"); // "bolsa": sobre o preço na bolsa · "seu": sobre o preço médio da pessoa
  useEffect(() => { let vivo = true; carregarDyAnos(x.ticker).then((r) => { if (vivo) setDy(r); }).catch(() => vivo && setDy({ anos: [], temLogin: true })); return () => { vivo = false; }; }, [x.ticker]);
  const hoje = todayStr(), fii = x.cat === "FII", un = fii ? "cota" : "ação"; // data de Brasília (em UTC, depois das 21h já era "amanhã")
  const dataLonga = (d) => (d ? fmtDatePt(d) : "—");
  const temPm = pm > 0 && dy && dy.anos.some((a) => a.porAcao > 0);
  const modo = temPm ? base : "bolsa";
  // 08/12/2026: o mesmo histórico, sobre o preço na bolsa (média do ano) ou sobre o preço médio da pessoa
  const anos = dy ? dy.anos.map((a) => ({ ...a, v: modo === "seu" ? (a.porAcao > 0 ? a.porAcao / pm : null) : a.dy })) : [];
  const fechados = anos.filter((a) => !a.parcial && a.v !== null);
  const media = fechados.length ? fechados.reduce((s2, b) => s2 + b.v, 0) / fechados.length : null;
  const maxV = Math.max(0.0001, ...anos.map((a) => a.v || 0));
  const pct = (v) => (v * 100).toFixed(1).replace(".", ",") + "%";
  const jcp = /JCP/i.test(x.tipo);
  const ir = jcp && x.bruto > 0 ? String(Math.round((1 - x.liquido / x.bruto) * 1000) / 10).replace(".", ",") : "";
  const caiu = !x.semData && x.pag <= hoje;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet dv-det" role="dialog" aria-modal="true" aria-label={"Dividendo de " + x.ticker} id="dv-detalhe" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="dv-det-h"><AtivoLogo t={x.ticker} cor={invCatMeta(x.cat).color} /><span><b>{x.ticker}</b><small>{x.tipo.replace(" (estimado)", "")}{x.estimado ? " · estimado" : ""}</small></span>
          <button type="button" className="dv-det-x" aria-label="Fechar" onClick={onClose}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
        <div className="dv-det-hero">
          <span className="dv-det-rot">{x.estimado ? "Estimativa pelo último pagamento" : caiu ? "Você recebeu" : "Você vai receber"}</span>
          <b className="mono">{fmtBRL(x.liquido)}</b>
          <span className={"dv-det-quando" + (caiu ? " ok" : "")}>{x.semData ? "Pagamento a definir" : (caiu ? "Caiu em " : "Cai em ") + dataLonga(x.pag)}</span>
          {jcp && <small>{fmtBRL(x.bruto)} bruto · −{ir}% de IR</small>}
        </div>
        <div className="dv-det-l">
          <div><span>Data com</span><b>{dataLonga(x.dataCom)}</b></div>
          <div><span>Valor por {un}</span><b className="mono">{fmtBRL(x.unit)}</b></div>
          <div><span>Você tinha</span><b className="mono">{fmtQty(x.qtd)} {fii ? "cotas" : "ações"}</b></div>
          {pm > 0 && <div><span>Seu preço médio</span><b className="mono">{fmtBRL(pm)}</b></div>}
        </div>
        <div className="dv-det-dy">
          <div className="dv-det-dyh"><b>Quanto pagou por ano</b>{media !== null && <span>média {fechados.length} {fechados.length === 1 ? "ano" : "anos"} <b className="mono">{pct(media)}</b></span>}</div>
          {temPm && (
            <div className="segmented sm dv-det-base" role="tablist">
              <button type="button" role="tab" aria-selected={modo === "bolsa"} className={"seg-btn" + (modo === "bolsa" ? " active" : "")} onClick={() => setBase("bolsa")}>Preço na bolsa</button>
              <button type="button" role="tab" aria-selected={modo === "seu"} className={"seg-btn" + (modo === "seu" ? " active" : "")} onClick={() => setBase("seu")} id="dv-det-seu">Seu preço médio</button>
            </div>
          )}
          {!dy && <div className="dv-vazio com-giro"><i className="giro" aria-hidden="true" />Buscando os anos anteriores</div>}
          {dy && !dy.anos.length && <div className="dv-vazio">{dy.temLogin ? "Sem histórico de anos anteriores para este papel." : "Entre na sua conta (Configurações › Nuvem e conta) para ver o histórico."}</div>}
          {anos.map((a) => (
            <div key={a.ano} className="dv-det-ano" data-ano={a.ano}><span>{a.ano}{a.parcial ? <small>até agora</small> : null}</span>
              <span className="dv-det-bar"><i style={{ width: Math.max(2, ((a.v || 0) / maxV) * 100) + "%" }} className={a.parcial ? "parc" : ""} /></span>
              <b className="mono">{a.v === null ? "—" : pct(a.v)}</b></div>
          ))}
          {anos.length > 0 && <div className="dv-det-nota">Antes do imposto. O que pagou antes não garante o que vai pagar.</div>}
        </div>
      </div>
    </div>
  );
}
function DividendosTab({ mesTopo = "", desk = false, inicio = "", lista: listaTodos = [], positions = [], nosRecebimentos = true, setNosRecebimentos, meta = 0, setMeta, carregando = false, tirar, foraN = 0, voltarFora, onNovo }) {
  const [det, setDet] = useState(null);
  const hoje = todayStr();
  // de onde vêm os dividendos: FIIs, ações e ETFs; o filtro vale para a aba toda
  const [origem, setOrigem] = useState("tudo");
  const grupoDe = (c) => (c === "FII" ? "fii" : c === "ETF" ? "etf" : "acoes");
  // meses grudados (Fold fechado, letra grande): mostra um mês sim, outro não
  const barrasRef = useRef(null);
  useLayoutEffect(() => { const el = barrasRef.current; if (!el) return; const ver = () => { el.classList.remove("alt"); const cols = el.querySelectorAll(".dv-col"); const aperta = [...cols].some((c) => { const sm = c.querySelector("small"); return sm && sm.getBoundingClientRect().width > c.getBoundingClientRect().width - 2; }); el.classList.toggle("alt", aperta); const lst = [...cols]; let k0 = lst.findIndex((c) => c.classList.contains("on")); if (k0 < 0) k0 = lst.length - 1; lst.forEach((c, i) => c.classList.toggle("oc", aperta && (i - k0) % 2 !== 0)); }; ver(); addEventListener("resize", ver); return () => removeEventListener("resize", ver); });
  const lista = origem === "tudo" ? listaTodos : listaTodos.filter((x) => grupoDe(x.cat) === origem);
  const [mesSel, setMesSel] = useState(mesTopo || hoje.slice(0, 7));
  useEffect(() => { if (mesTopo) setMesSel(mesTopo); }, [mesTopo]);
  const [todos, setTodos] = useState(false);
  const [cmpTodos, setCmpTodos] = useState(false);
  const [editMeta, setEditMeta] = useState(false);
  const [metaTxt, setMetaTxt] = useState(meta ? String(meta) : "");
  const ini12a = (() => { const d = new Date(hoje + "T12:00:00"); d.setMonth(d.getMonth() - 11, 1); return d.toISOString().slice(0, 7); })();
  const ini12 = inicio && inicio > ini12a ? inicio : ini12a; // começa no primeiro mês de uso, se for mais recente
  const nMeses = Math.max(1, (Number(hoje.slice(0, 4)) - Number(ini12.slice(0, 4))) * 12 + Number(hoje.slice(5, 7)) - Number(ini12.slice(5, 7)) + 1);
  const pagos12 = lista.filter((x) => x.pag <= hoje && x.pag.slice(0, 7) >= ini12);
  const aReceber = lista.filter((x) => x.pag > hoje).sort((a, b) => a.pag.localeCompare(b.pag));
  const tot12 = pagos12.reduce((a, x) => a + x.liquido, 0);
  const media = tot12 / nMeses;
  const totRec = aReceber.reduce((a, x) => a + x.liquido, 0);
  // compilado por origem (sempre de todos, para mostrar a fatia de cada um)
  const origens = [{ k: "fii", n: "FIIs", cor: "#0E5640" }, { k: "acoes", n: "Ações", cor: "#3B82C4" }, { k: "etf", n: "ETFs", cor: "#C58A1B" }]
    .map((o) => { const l = listaTodos.filter((x) => grupoDe(x.cat) === o.k); return { ...o, v: l.filter((x) => x.pag <= hoje && x.pag.slice(0, 7) >= ini12).reduce((s, x) => s + x.liquido, 0), tem: l.length > 0 || positions.some((p) => p.isQty && grupoDe(p.category) === o.k && PROV_CATS.includes(p.category)) }; })
    .filter((o) => o.tem);
  const totOrig = origens.reduce((s, o) => s + o.v, 0);
  const pctO = (v) => (totOrig > 0 ? (v / totOrig) * 100 : 0);
  const baseCart = positions.filter((p) => PROV_CATS.includes(p.category) && (origem === "tudo" || grupoDe(p.category) === origem)).reduce((a, p) => a + p.value, 0);
  const rendeAno = baseCart > 0 ? ((tot12 / nMeses) * 12 / baseCart) * 100 : 0; // no ritmo dos meses de uso, por ano
  // meses: 12 para trás e até 3 para frente quando há pagamento anunciado
  const meses = [];
  { const d = new Date(ini12 + "-15T12:00:00"); const comData = aReceber.filter((x) => !x.semData); const fimF = comData.length ? comData[comData.length - 1].pag.slice(0, 7) : hoje.slice(0, 7);
    for (let k = 0; k < 16; k++) { const mk = d.toISOString().slice(0, 7); if (mk > fimF && mk > hoje.slice(0, 7)) break; meses.push(mk); d.setMonth(d.getMonth() + 1); } }
  const porMes = meses.map((mk) => { const l = lista.filter((x) => x.pag.slice(0, 7) === mk); return { mk, pago: l.filter((x) => x.pag <= hoje).reduce((a, x) => a + x.liquido, 0), rec: l.filter((x) => x.pag > hoje).reduce((a, x) => a + x.liquido, 0), itens: l }; });
  // escala redonda (500, 1.000, 1.500...) com linhas finas ao lado, para ler quanto caiu em cada mês
  const vBruto = Math.max(1, ...porMes.map((m) => m.pago + m.rec), meta || 0) * 1.08;
  const vPasso = (() => { const p10 = Math.pow(10, Math.floor(Math.log10(vBruto / 3))); const f = vBruto / 3 / p10; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p10; })();
  const vmax = Math.ceil(vBruto / vPasso) * vPasso;
  const vMarcas = []; for (let v = vPasso; v <= vmax + 0.01 && vMarcas.length < 6; v += vPasso) vMarcas.push(v);
  const vRot = (v) => DISCRETO ? "••" : v >= 10000 ? Math.round(v / 1000) + " mil" : Math.round(v).toLocaleString("pt-BR");
  const sel = porMes.find((m) => m.mk === mesSel) || porMes[porMes.length - 1];
  // escolhe o mês pela posição exata do dedo (colunas estreitas no celular: o toque não pode cair na do lado); arrastar troca o mês
  const escolheMes = (ev) => { const cs = ev.currentTarget.querySelectorAll(".dv-col"); if (!cs.length) return; const l0 = cs[0].getBoundingClientRect().left, l1 = cs[cs.length - 1].getBoundingClientRect().right; if (l1 <= l0) return; const k = Math.max(0, Math.min(porMes.length - 1, Math.floor(((ev.clientX - l0) / (l1 - l0)) * porMes.length))); const mk = porMes[k] && porMes[k].mk; if (mk && mk !== mesSel) { setMesSel(mk); vibrar(4); } };
  const porAtivo = Object.values(pagos12.reduce((acc, x) => { const a = acc[x.ticker] || (acc[x.ticker] = { t: x.ticker, cat: x.cat, v: 0, n: 0 }); a.v += x.liquido; a.n++; return acc; }, {})).sort((a, b) => b.v - a.v);
  // último pagamento anunciado de cada papel (e tipo) com o anterior para comparar; FIIs primeiro, depois as maiores mudanças
  const comparar = Object.values(lista.filter((x) => x.cat === "FII" && !x.estimado && x.varAnt !== undefined).reduce((acc, x) => { const k = x.ticker + "|" + x.tipo; if (!acc[k] || x.dataCom > acc[k].dataCom) acc[k] = x; return acc; }, {}))
    .sort((a, b) => (a.cat === "FII" ? 0 : 1) - (b.cat === "FII" ? 0 : 1) || Math.abs(b.varAnt) - Math.abs(a.varAnt));
  const nomeMes = (mk, curto) => { const m = MONTHS_PT[Number(mk.slice(5, 7)) - 1] || ""; return curto ? m.slice(0, 3) : m.toLowerCase() + " de " + mk.slice(0, 4); };
  // 30/12/2026 (print do João): o número grande é o do mês (o do topo do app ou o tocado no gráfico); a média foi para os números de baixo
  const doMes = lista.filter((x) => x.pag.slice(0, 7) === mesSel), caiuMes = doMes.filter((x) => x.pag <= hoje).reduce((a, x) => a + x.liquido, 0), vaiMes = doMes.filter((x) => x.pag > hoje).reduce((a, x) => a + x.liquido, 0), totMes = caiuMes + vaiMes;
  const pctMeta = meta > 0 ? Math.min(100, (caiuMes / meta) * 100) : 0, pctFalta = meta > 0 ? Math.min(100 - pctMeta, (vaiMes / meta) * 100) : 0;
  // opção A, escolhida pelo João: o que já caiu no mês em destaque; embaixo o mês anterior, a média e o mês seguinte
  const mkAgora = hoje.slice(0, 7), outroMes = (n) => { const d = new Date(mesSel + "-15T12:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); }, somaMes = (mk) => lista.filter((x) => x.pag.slice(0, 7) === mk).reduce((a, x) => a + x.liquido, 0), soMes = (mk) => nomeMes(mk).replace(" de " + hoje.slice(0, 4), ""), mesAntes = outroMes(-1), mesDepois = outroMes(1);
  const temAtivos = positions.some((p) => PROV_CATS.includes(p.category) && p.isQty);
  if (!temAtivos) return <div className="card"><Vazio ic="dividendo" titulo="Sem ações, FIIs ou ETFs" texto="Os dividendos aparecem aqui sozinhos." acao="Lançar um ativo" onAcao={onNovo} /></div>;
  const detEl = det ? <DvDetalhe x={det} pm={(() => { const p = positions.find((q) => String(q.description || "").toUpperCase() === det.ticker && q.isQty && !q.usd); return p ? Number(p.avg) || 0 : 0; })()} onClose={() => setDet(null)} /> : null;
  if (!listaTodos.length) return <div className="card dv-vazio-card"><div className="card-head"><h3 className="card-title">Dividendos</h3></div><Vazio ic="dividendo" titulo="Nenhum dividendo ainda" texto="Aparecem aqui quando um papel seu anunciar." />{foraN > 0 && voltarFora && <button type="button" className="dv-link dv-fora" id="dv-voltar-fora" onClick={voltarFora}>{foraN === 1 ? "1 dividendo tirado por você" : `${foraN} dividendos tirados por você`} · Trazer de volta</button>}</div>;
  const salvarMeta = () => { const v = numQtd(metaTxt) || 0; setMeta && setMeta(v); setEditMeta(false); };
  return (
    <div className="dv dv-grid" id="dividendos">
        <div className="card dv-res">
          {origens.length > 1 && <div className="dv-orig-f" role="group" aria-label="Ver dividendos de">
            {[{ k: "tudo", n: "Tudo" }, ...origens].map((o) => <button key={o.k} type="button" id={"dv-f-" + o.k} className={origem === o.k ? "on" : ""} aria-pressed={origem === o.k} onClick={() => { setOrigem(o.k); vibrar(4); }}>{o.n}</button>)}
          </div>}
          <span className="dv-l" id="dv-mes">{mesSel > mkAgora ? "A receber em " : "Você recebeu em "}{soMes(mesSel)}</span>
          <div className="dv-big mono">{comCentavos(fmtBRL(mesSel > mkAgora ? vaiMes : caiuMes))}</div>
          {mesSel === mkAgora && vaiMes > 0.004 && <div className="dv-falta">+ {fmtBRL(vaiMes)} ainda cai este mês{doMes.some((x) => x.pag > hoje && x.estimado) ? " (estimado)" : ""}</div>}
          <div className="dv-kpis dv-3">
            {[mesAntes, null, mesDepois].map((mk, i) => mk ? <div key={i} data-dv-mes={mk}><small>{mk > mkAgora ? "Cai em " + soMes(mk).split(" ")[0] : soMes(mk).split(" ")[0].replace(/^./, (c) => c.toUpperCase())}</small><b className={"mono" + (mk > mkAgora ? " dv-rec" : "")}>{mk > mkAgora && somaMes(mk) < 0.005 ? "–" : fmtBRL(somaMes(mk))}</b></div> : <div key={i} id="dv-media"><small>Média por mês</small><b className="mono">{fmtBRL(media)}</b></div>)}
          </div>
          {meta > 0 && !editMeta && <>
            <div className="dv-meta"><span>Meta <b className="mono">{fmtBRL(meta)}</b> por mês</span><b className="mono">{Math.round(pctMeta)}%</b></div>
            <div className="dv-bar duas"><i style={{ width: pctMeta + "%" }} />{pctFalta > 0 && <i style={{ width: pctFalta + "%" }} />}</div>
          </>}
          {editMeta ? (
            <div className="dv-meta-ed"><label>Meta de dividendos por mês (R$)<input inputMode="decimal" value={metaTxt} onChange={(e) => setMetaTxt(e.target.value)} placeholder="ex.: 3000" autoFocus /></label><button type="button" className="btn btn-primary sm" onClick={salvarMeta}>Salvar</button></div>
          ) : <button type="button" className="dv-link" onClick={() => { setMetaTxt(meta ? String(Math.round(meta * 100) / 100).replace(".", ",") : ""); setEditMeta(true); }}>{meta > 0 ? "Mudar a meta" : "Definir uma meta por mês"}</button>}
          {origens.length > 1 && totOrig > 0 && <div className="dv-orig" id="dv-origem">
            <span className="dv-l">De onde veio <small>{nMeses >= 12 ? "últimos 12 meses" : "desde " + (MONTHS_ABBR_PT[Number(ini12.slice(5, 7)) - 1] || "").toLowerCase()}</small></span>
            <div className="dv-orig-bar" aria-hidden="true">{origens.filter((o) => o.v > 0).map((o) => <i key={o.k} className={origem !== "tudo" && origem !== o.k ? "apaga" : ""} style={{ width: pctO(o.v) + "%", background: o.cor }} />)}</div>
            {origens.map((o) => <button key={o.k} type="button" className={"dv-orig-l" + (origem === o.k ? " on" : "")} onClick={() => { setOrigem(origem === o.k ? "tudo" : o.k); vibrar(4); }}>
              <i style={{ background: o.cor }} /><span>{o.n}</span><b className="mono">{fmtBRL(o.v)}</b><em className="mono">{Math.round(pctO(o.v))}%</em>
            </button>)}
          </div>}
          <label className="dv-sw"><span>Somar aos recebimentos<small>os pagos entram sozinhos em Plantões › Recebimentos e no saldo</small></span><input type="checkbox" role="switch" checked={nosRecebimentos} onChange={(e) => setNosRecebimentos && setNosRecebimentos(e.target.checked)} /><i aria-hidden="true" /></label>
        </div>
        <div className="card dv-ch">
          <div className="card-head"><h3 className="card-title">Mês a mês</h3>{carregando && <span className="card-note com-giro"><i className="giro" aria-hidden="true" />atualizando</span>}</div>
          <div className="dv-barras" ref={barrasRef} role="group" aria-label="Dividendos por mês" style={{ touchAction: "pan-y" }}
            onPointerDown={(ev) => { escolheMes(ev); ev.currentTarget.dataset.arr = "1"; ev.currentTarget.dataset.x0 = String(ev.clientX); }} onPointerMove={(ev) => { const el = ev.currentTarget; if (el.dataset.arr === "1" && (ev.pointerType === "mouse" || el.dataset.arrasto === "1" || Math.abs(ev.clientX - Number(el.dataset.x0)) >= 10)) { el.dataset.arrasto = "1"; escolheMes(ev); } }}
            onPointerUp={(ev) => { ev.currentTarget.dataset.arr = ""; ev.currentTarget.dataset.arrasto = ""; }} onPointerCancel={(ev) => { ev.currentTarget.dataset.arr = ""; ev.currentTarget.dataset.arrasto = ""; }}>
            {vMarcas.map((v) => <div key={v} className="dv-gr" style={{ "--f": v / vmax }} aria-hidden="true"><span>{vRot(v)}</span></div>)}
            {meta > 0 && <div className="dv-linha-meta" style={{ "--f": meta / vmax }}><span>meta</span></div>}
            {porMes.map((m) => (
              <button key={m.mk} type="button" className={`dv-col ${m.mk === sel.mk ? "on" : ""} ${m.mk === hoje.slice(0, 7) ? "hj" : ""}`} onClick={(ev) => { if (ev.detail === 0) setMesSel(m.mk); }} aria-pressed={m.mk === sel.mk} aria-label={`${nomeMes(m.mk)}: ${fmtBRL(m.pago + m.rec)}`} data-mes={m.mk}>
                <span className="dv-pilha">
                  {m.rec > 0 && <i className="rec" style={{ height: `${(m.rec / vmax) * 100}%` }} />}
                  {m.pago > 0 && <i className="pg" style={{ height: `${(m.pago / vmax) * 100}%` }} />}
                </span>
                <small>{nomeMes(m.mk, true)}</small>
              </button>
            ))}
          </div>
          <div className="dv-leg"><span><i className="pg" />Recebido</span><span><i className="rec" />A receber</span></div>
          <div className="dv-sel">
            <div className="dv-sel-h"><b className="dv-sel-m">{nomeMes(sel.mk)}</b><b className="mono">{fmtBRL(sel.pago + sel.rec)}</b></div>
            {sel.itens.length === 0 && <div className="dv-vazio">Nenhum pagamento neste mês.</div>}
            {[...sel.itens].sort((a, b) => a.pag.localeCompare(b.pag)).map((x, k) => (
<DvArrasta key={x.ticker + x.dataCom + x.tipo + k} x={x} tirar={tirar} abrir={setDet}>              <div className="dv-it"><AtivoLogo t={x.ticker} cor={invCatMeta(x.cat).color} /><span className="dv-it-n"><b>{x.ticker}<DvVar x={x} /></b><small>{x.tipo} · {fmtQty(x.qtd)} × {fmtBRL(x.unit).replace(/(,\d\d)$/, "$1")} · {x.pag > hoje ? "cai " : "caiu "}{fmtDatePt(x.pag).slice(0, 5)}</small></span><b className={`mono ${x.pag > hoje ? "dv-rec" : ""}`}>{fmtBRL(x.liquido)}</b></div></DvArrasta>
            ))}
          </div>
        </div>
        <div className="dv-gavs">
        {comparar.length > 0 && <DvGaveta id="dv-comparar" className="dv-cmp" titulo="FIIs: último x anterior" resumo={(() => { const sub = comparar.filter((x) => x.varAnt >= 0.05).length, cai = comparar.filter((x) => x.varAnt <= -0.05).length; return <span className="dv-gav-s">{sub > 0 && <em className="up">▲ {sub}</em>}{cai > 0 && <em className="dn">▼ {cai}</em>}{!sub && !cai && <em>iguais</em>}</span>; })()}>
          {(cmpTodos ? comparar : comparar.slice(0, 6)).map((x) => (
            <div key={x.ticker + x.tipo} className="dv-it" data-cmp={x.ticker}><AtivoLogo t={x.ticker} cor={invCatMeta(x.cat).color} /><span className="dv-it-n"><b>{x.ticker}</b><small>{x.tipo === "JCP" ? "JCP · " : ""}{anlVal(x.unit)} · antes {anlVal(x.antUnit)}</small></span><DvVar x={x} /></div>
          ))}
          {comparar.length > 6 && <button type="button" className="dv-link" onClick={() => setCmpTodos(!cmpTodos)}>{cmpTodos ? "Mostrar menos" : `Ver os ${comparar.length}`}</button>}
        </DvGaveta>}
        <DvGaveta id="dv-quem" className="dv-rk" titulo="Quem mais pagou" resumo={<span className="dv-gav-s">{porAtivo[0] ? porAtivo[0].t : ""}</span>}>
          {porAtivo.length === 0 && <div className="dv-vazio">Nenhum pagamento nos últimos 12 meses.</div>}
          {(todos ? porAtivo : porAtivo.slice(0, 6)).map((a) => (
            <div key={a.t} className="dv-rank"><AtivoLogo t={a.t} cor={invCatMeta(a.cat).color} /><span className="dv-rank-n"><span><b>{a.t}</b><b className="mono">{fmtBRL(a.v)}</b></span><span className="dv-rank-bar"><i style={{ width: `${(a.v / porAtivo[0].v) * 100}%`, background: invCatMeta(a.cat).color }} /></span><small>{a.n} {a.n === 1 ? "pagamento" : "pagamentos"} · {tot12 > 0 ? Math.round((a.v / tot12) * 100) : 0}% do total</small></span></div>
          ))}
          {porAtivo.length > 6 && <button type="button" className="dv-link" onClick={() => setTodos(!todos)}>{todos ? "Mostrar menos" : `Ver os ${porAtivo.length}`}</button>}
        </DvGaveta>
        <DvGaveta id="dv-proximos" className="dv-px" titulo="Próximos pagamentos" resumo={<span className="dv-gav-s mono">{aReceber.length ? fmtBRL(totRec) : "nenhum"}</span>}>
          {aReceber.length === 0 && <div className="dv-vazio">Nenhum pagamento anunciado ainda.</div>}
          {aReceber.slice(0, 8).map((x, k) => (
            <DvArrasta key={x.ticker + x.dataCom + x.tipo + k} x={x} tirar={tirar} abrir={setDet}><div className="dv-it">{x.semData ? <span className="dv-dia"><b>—</b>a definir</span> : <span className="dv-dia"><b>{Number(x.pag.slice(8, 10))}</b>{(MONTHS_ABBR_PT[Number(x.pag.slice(5, 7)) - 1] || "").toLowerCase()}</span>}<span className="dv-it-n"><b>{x.ticker}{x.estimado && <em className="dv-est">estimado</em>}<DvVar x={x} /></b><small>{x.tipo.replace(" (estimado)", "")} · com {fmtQty(x.qtd)} {x.cat === "FII" ? "cotas" : "ações"}{x.semData ? " · data de pagamento a definir" : ""}</small></span><b className="mono dv-rec">{fmtBRL(x.liquido)}</b></div></DvArrasta>
          ))}
        </DvGaveta>
        </div>
        {desk && <DvPapelMes lista={lista} meses={meses} hoje={hoje} />}
        {foraN > 0 && voltarFora && <button type="button" className="dv-link dv-fora" id="dv-voltar-fora" onClick={voltarFora}>{foraN === 1 ? "1 dividendo tirado por você" : `${foraN} dividendos tirados por você`} · Trazer de volta</button>}
      {detEl}
    </div>
  );
}

// buscador de ações, FIIs e ETFs (lista pública da brapi, sem chave); sem internet, procura nos códigos que o app conhece
const BUSCA_TIPO = (x) => (x.subType === "fii" ? "FII" : x.subType === "etf" || /etf/i.test(x.subType || "") ? "ETF" : x.assetType === "bdr" || x.subType === "bdr" ? "BDR" : x.assetType === "fund" ? "Fundo" : "Ação");

// começa a buscar os dados assim que o dedo toca no papel (a tela da análise abre já com meio caminho andado)
const adiantarAnalise = (t) => { import("./analise.jsx").then((m) => m.anlAdiantar && m.anlAdiantar(t)).catch(() => {}); };
function BuscaPapel({ positions = [], onAbrir }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState(null); // null = nada buscado
  const [carregando, setCarregando] = useState(false);
  const [semNet, setSemNet] = useState(false);
  const minha = (t) => positions.find((p) => p.description === t && (p.category === "Ações" || p.category === "FII" || p.category === "ETF"));
  useEffect(() => {
    const termo = q.trim();
    if (termo.length < 2) { setRes(null); setCarregando(false); return; }
    let vivo = true; setCarregando(true);
    const id = setTimeout(() => {
      fetch("https://brapi.dev/api/v2/tickers?search=" + encodeURIComponent(termo) + "&limit=12")
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((j) => { if (!vivo) return; setSemNet(false); setRes((j.results || []).filter((x) => /^[A-Z0-9]{4}\d{1,2}B?$/.test(x.symbol || "") && x.assetType !== "index").slice(0, 10).map((x) => ({ t: x.symbol, nome: x.longName || x.name || "", tipo: BUSCA_TIPO(x), preco: x.quote && Number(x.quote.lastPrice) || 0, varia: x.quote && x.quote.changePercent != null ? Number(x.quote.changePercent) : null }))); })
        .catch(() => { if (!vivo) return; setSemNet(true); const T = termo.toUpperCase().replace(/\s+/g, ""); const loc = [...LOGOS].filter((t) => t.startsWith(T)).slice(0, 10); if ((/^[A-Z]{4}\d{1,2}B?$/.test(T) || ehCodigo(T)) && !loc.includes(T)) loc.unshift(T); setRes(loc.map((t) => ({ t, nome: "", tipo: /11B?$/.test(t) ? "" : /3[2-9]$/.test(t) ? "BDR" : "Ação", preco: 0, varia: null }))); })
        .finally(() => { if (vivo) setCarregando(false); });
    }, 350);
    return () => { vivo = false; clearTimeout(id); };
  }, [q]);
  const abrir = (r) => { const m = minha(r.t); onAbrir({ description: r.t, category: m ? m.category : r.tipo === "FII" ? "FII" : "Ações", qty: m ? m.qty : 0, preco: r.preco, nomeBusca: r.nome }); };
  return (
    <section className="card busca-papel" data-busca-papel>
      <label className="bp-campo">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar ação, FII ou ETF" aria-label="Pesquisar ação, FII ou ETF" autoComplete="off" autoCapitalize="characters" enterKeyHint="search" onKeyDown={(e) => { if (e.key === "Enter" && res && res[0]) abrir(res[0]); }} />
        {q && <button type="button" className="bp-limpar" aria-label="Limpar busca" onClick={() => setQ("")}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
      </label>
      {q.trim().length >= 2 && (
        <div className="bp-lista" role="listbox" aria-label="Resultados da busca">
          {carregando && !res && <div className="bp-msg com-giro"><i className="giro" aria-hidden="true" />Procurando</div>}
          {res && !res.length && !carregando && <div className="bp-msg">Nada encontrado para "{q.trim()}". Tente o código (ex.: PETR4, HGLG11).</div>}
          {res && res.map((r) => { const m = minha(r.t); return (
            <button key={r.t} type="button" role="option" className="bp-it" data-busca={r.t} onPointerDown={() => adiantarAnalise(r.t)} onClick={() => abrir(r)}>
              <AtivoLogo t={r.t} cor="#0E5640" />
              <span className="bp-nome"><b>{r.t}{r.tipo && <em>{r.tipo}</em>}{m && <em className="bp-tem">Na carteira</em>}</b>{r.nome && <small>{r.nome}</small>}</span>
              {r.preco > 0 && <span className="bp-preco"><b className="mono">{fmtBRL(r.preco)}</b>{r.varia != null && <small className={r.varia >= 0 ? "up" : "down"}>{(r.varia >= 0 ? "+" : "−") + Math.abs(r.varia).toFixed(2).replace(".", ",")}%</small>}</span>}
              <svg className="bp-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>); })}
          {semNet && res && res.length > 0 && <div className="bp-msg">Sem internet: mostrando os códigos que o app conhece.</div>}
        </div>
      )}
    </section>
  );
}

// renda fixa: a pessoa diz quanto o título rende e o app estima o valor de hoje (desligado até ela ligar; marcado "estimado")
const RENDE_TIPOS = [["cdi", "% do CDI", "Ex.: 110"], ["pre", "Prefixado", "Ex.: 12"], ["ipca", "IPCA +", "Ex.: 6"]];
function RfRende({ p, onEstimar }) {
  const r = p.rende; const [ab, setAb] = useState(false); const [t, setT] = useState("cdi"); const [v, setV] = useState("");
  const abrir = () => { setT(r ? r.t : "cdi"); setV(r ? String(r.v).replace(".", ",") : ""); setAb(true); };
  const n = numOf(v), ok = n > 0 && n <= (t === "cdi" ? 300 : 60);
  if (!ab && !r) return <button type="button" className="rf-est-bt" data-rf-est onClick={abrir}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>Estimar o rendimento</button>;
  if (!ab) return (
    <div className="rf-est" data-rf-est-on>
      <span className="rf-est-t"><b>Rende {rendeTxt(r)}</b><small>{p.estimado ? <>Valor estimado{r.t === "cdi" && p.estAte ? " pelo CDI até " + fmtDatePt(p.estAte).slice(0, 5) : ""}, antes do imposto{p.saldoInf && p.saldoEm ? ". Parte do saldo de " + fmtDatePt(p.saldoEm).slice(0, 5) : ""}.</> : "A estimativa aparece quando houver internet."}</small></span>
      <span className="rf-est-a"><button type="button" className="link-btn" data-rf-est-mudar onClick={abrir}>Mudar</button><button type="button" className="link-btn" data-rf-est-off onClick={() => onEstimar(p, { t: "", v: 0 })}>Desligar</button></span>
    </div>);
  return (
    <div className="rf-est form" data-rf-est-form>
      <b>Quanto esse título rende?</b>
      <div className="rf-est-tipos" role="group" aria-label="Tipo de rendimento">{RENDE_TIPOS.map(([k, nome]) => <button key={k} type="button" className={`plf-t ${t === k ? "on" : ""}`} aria-pressed={t === k} data-rf-tipo={k} onClick={() => setT(k)}>{nome}</button>)}</div>
      <label className="rf-est-campo">{t === "ipca" && <span>IPCA +</span>}<input type="text" inputMode="decimal" className="cell-input" data-rf-est-v aria-label="Quanto rende" value={v} placeholder={RENDE_TIPOS.find((x) => x[0] === t)[2]} onChange={(e) => setV(e.target.value.replace(/[^0-9.,]/g, ""))} /><span>{t === "cdi" ? "% do CDI" : "% ao ano"}</span></label>
      <div className="pm-btns"><button type="button" className="btn btn-primary sm" data-rf-est-usar disabled={!ok} onClick={() => { onEstimar(p, { t, v: Math.round(n * 100) / 100 }); setAb(false); }}>Usar</button><button type="button" className="btn btn-ghost sm" onClick={() => setAb(false)}>Cancelar</button></div>
      <small>O app calcula o valor de hoje todo dia. É uma estimativa, antes do imposto: o saldo da corretora pode ser um pouco diferente.</small>
    </div>);
}

// confirmação antes de excluir um lançamento de investimento (toque sem querer na lixeira)
function ApagarLancSheet({ i, onCancel, onOk }) {
  useVoltar(true, onCancel);
  const sell = i.tipo === "venda" || Number(i.amount) < 0, usd = i.moeda === "USD", fm = usd ? fmtUSD : fmtBRL;
  const tipo = i.saldoRF !== undefined ? "Saldo informado" : i.qtyAj ? "Ajuste de quantidade" : i.tipo === "ajuste" ? "Ajuste" : i.posicaoInicial ? "Carteira inicial" : sell ? "Venda" : "Compra";
  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <div className="sheet apg-inv" role="alertdialog" aria-modal="true" aria-label="Excluir lançamento" id="apagar-lancamento" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-title">Tem certeza que deseja excluir este lançamento?</div>
        <div className="apg-inv-box">
          <b>{i.description}</b>
          <span>{tipo} · {fmtDatePt(i.date)}</span>
          <span className="mono">{i.qty > 0 ? `${fmtQty(i.qty)} × ${fm(i.price)} = ` : ""}<b>{i.saldoRF !== undefined ? fmtBRL(i.saldoRF || 0) : i.tipo === "ajuste" ? (invCatMeta(i.category).moeda === "USD" ? fmtUSD : fmtBRL)(Math.abs(i.ajuste || 0)) : fm(Math.abs(Number(i.amount) || 0))}</b></span>
        </div>
        <div className="apg-inv-bts">
          <button type="button" className="btn btn-ghost" onClick={onCancel} autoFocus>Cancelar</button>
          <button type="button" className="btn apg-inv-ok" data-confirmar-excluir onClick={onOk}>Excluir</button>
        </div>
      </div>
    </div>
  );
}

// renda fixa: saldo de hoje e rendimento como a corretora mostra; o investido vira saldo − rendimento (o app não calcula sozinho: ficou ruim em 23/11/2026)
function RfSaldo({ p, cotacoes, registrarSaldoRF, configRF, ajustarInvestido }) {
  const atual = p.venc ? { venc: p.venc } : null;
  const [saldoD, setSaldoD] = useState(null);
  const [rendD, setRendD] = useState(null);
  const [venc, setVenc] = useState((atual && atual.venc) || "");
  const saldoV = saldoD !== null ? saldoD : p.saldoRF ? Math.round(p.value * 100) / 100 : "";
  const rendV = rendD !== null ? rendD : p.saldoRF ? Math.round(p.profit * 100) / 100 : "";
  const gravar = (saldo, investido, novoVenc) => registrarSaldoRF(p, saldo > 0 ? saldo : 0, Math.round(investido * 100) / 100, novoVenc);
  const editando = saldoD !== null || rendD !== null;
  const sN = Number(saldoV) || 0, rN = rendD !== null ? Number(rendD) || 0 : null;
  const invNovo = rN !== null ? sN - rN : p.cost; // com o rendimento da corretora, o investido fica igual ao dela
  const salvar = () => {
    if (!(sN > 0)) return;
    if (rN !== null && ajustarInvestido && Math.abs(invNovo - p.cost) >= 0.005) ajustarInvestido(p, Math.round(invNovo * 100) / 100);
    gravar(sN, invNovo, venc); setSaldoD(null); setRendD(null); avisar("Saldo atualizado");
  };
  return (<>
    <div className="ac-stat" data-rf-saldo><span>{p.estimado ? "Saldo hoje, estimado (R$)" : "Saldo hoje (R$)"}</span><MoneyInput className="cell-input ac-input pm-in" aria-label={"Saldo de hoje em " + p.description} value={saldoV} placeholder="como na corretora" onChange={(v) => setSaldoD(v)} /></div>
    <div className="ac-stat" data-rf-rend><span>Rendimento (R$)</span><MoneyInput className="cell-input ac-input pm-in" aria-label={"Rendimento de " + p.description} value={rendV} placeholder="como na corretora" onChange={(v) => setRendD(v)} />
      {p.saldoRF && !editando && <small className="mono" style={{ color: p.profit >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{(p.profitPct >= 0 ? "+" : "−") + Math.abs(p.profitPct).toFixed(2).replace(".", ",")}% desde a compra</small>}</div>
    {p.category !== "Fundos" && <div className="ac-stat"><span>Vencimento</span><input className="cell-input ac-input" type="date" aria-label={"Vencimento de " + p.description} value={venc} onChange={(e) => { setVenc(e.target.value); if (configRF) configRF(p, { venc: e.target.value }); else gravar(p.saldoInf ? p.value : 0, p.cost, e.target.value); }} /></div>}
    {editando && (
      <div className="pm-bar rf-bar" data-rf-bar>
        <p>{sN > 0 ? <>Saldo <b>{fmtBRL(sN)}</b>{rN !== null ? <>, rendimento <b>{fmtBRL(rN)}</b>: o valor investido fica <b>{fmtBRL(invNovo)}</b>, igual à corretora.</> : <>: rendimento desde a compra de <b>{(sN - p.cost >= 0 ? "+ " : "− ") + fmtBRL(Math.abs(sN - p.cost))}</b>.</>}</> : "Digite o saldo que a corretora mostra."}</p>
        <div className="pm-btns">
          <button type="button" className="btn btn-primary sm" data-rf-salvar disabled={!(sN > 0) || invNovo < 0} onClick={salvar}>Salvar</button>
          <button type="button" className="btn btn-ghost sm" onClick={() => { setSaldoD(null); setRendD(null); }}>Cancelar</button>
        </div>
      </div>
    )}
    {p.saldoRF && !p.estimado && p.saldoEm && !editando && <small className="rf-quando">Saldo informado em {fmtDatePt(p.saldoEm)}</small>}
  </>);
}

// ícone de cada classe (o mesmo da tabela de Ativos e do Novo investimento)
function ClasseIc({ cat, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{cat === "FII" ? <><path d="M3 21h18" /><path d="M5 21V8l7-5 7 5v13" /><path d="M10 21v-5h4v5" /></> : cat === "ETF" ? <><circle cx="12" cy="12" r="9" /><path d="M12 3v9l6.4 6.4" /></> : cat === "Renda Fixa" ? <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /><path d="M7 15h4" /></> : cat === "Fundos" ? <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12.5l9 5 9-5" /><path d="M3 17l9 5 9-5" /></> : cat === "Reserva de oportunidade" ? <><path d="M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7z" /></> : cat === "Cripto" ? <><circle cx="12" cy="12" r="9" /><path d="M9.5 8h4a2 2 0 0 1 0 4h-4h4.5a2 2 0 0 1 0 4h-4.5V8zM11 6v2M11 16v2" /></> : cat === "Exterior" ? <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></> : cat === "Ações" ? <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></> : <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>}</svg>;
}
// Novo investimento: nome, exemplo e grupo de cada classe
const CLASSE_INFO = {
  "Ações": ["Ações", "Ex.: PETR4, EGIE3"], "FII": ["Fundos imobiliários", "Ex.: MXRF11, HGLG11"], "ETF": ["ETFs", "Ex.: BOVA11, IVVB11"],
  "Exterior": ["Exterior (em dólar)", "Ex.: VOO, AAPL"], "Renda Fixa": ["Renda fixa", "Tesouro, CDB, LCI, LCA"], "Fundos": ["Fundos de investimento", "Multimercado, fundos de ações"],
  "Reserva de oportunidade": ["Reserva de oportunidade", "Para aproveitar oportunidades"], "Cripto": ["Cripto", "Bitcoin e Ethereum"], "Outro": ["Outro", "Qualquer outro investimento"],
};
const CLASSE_GRUPOS = [["Bolsa", ["Ações", "FII", "ETF", "Exterior"]], ["Renda fixa e fundos", ["Renda Fixa", "Fundos", "Reserva de oportunidade"]], ["Outros", ["Cripto", "Outro"]]];

function InvestmentsTab({ investments, portfolio, cotacoes, addInvestment, removeInvestment, adjustAvg, ajustarQtd, ajustarInvestido, registrarSaldoRF, removerAtivo,
  setCotacao, configRF, estimarRF, brapiToken, setBrapiToken, refreshQuotes, quoteStatus, quoteRun, usaCentral, viewYear, viewMonth, investmentsHistory12, chartMonths, setChartMonths, openSignal, abaPedida, discreto, setDiscreto, abrirPrint, onConta = null, desk, proventos = [], provInicio = "", provNosRec = true, setProvNosRec, provMeta = 0, setProvMeta, tirarProvento, provForaN = 0, voltarProventos }) {
  const gv = useGv();
  const [tab, setTab] = useState("resumo");
  const [showForm, setShowForm] = useState(false);
  useEffect(() => { if (openSignal) { setShowForm(true); setTab("resumo"); } }, [openSignal]);
  useEffect(() => { if (abaPedida && abaPedida.aba) setTab(abaPedida.aba); }, [abaPedida]);
  const [catFilter, setCatFilter] = useState("todas");
  // ordem dos papéis dentro de cada classe (Ações, FIIs...), escolhida em cada uma e lembrada no aparelho
  const [ordemCat, setOrdemCat] = useState(() => { try { const v = JSON.parse(localStorage.getItem("mediplan-inv-ordem") || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } });
  const ordemDe = (cat) => (["valor", "valorMin", "alta", "baixa", "qtd", "qtdMin", "dia", "diaMin", "az"].includes(ordemCat[cat]) ? ordemCat[cat] : "valor");
  const setOrdem = (cat, v) => setOrdemCat((prev) => { const n = { ...prev, [cat]: v }; try { localStorage.setItem("mediplan-inv-ordem", JSON.stringify(n)); } catch (e) {} return n; });
  const [openKey, setOpenKey] = useState(null);
  const [analise, setAnalise] = useState(null);
  const [apagarInv, setApagarInv] = useState(null);
  const vendasRes = useMemo(() => resultadoVendas(investments), [investments]);
  const vendaDe = useMemo(() => { const m = {}; vendasRes.forEach((v) => { const a = m[v.id] || (m[v.id] = { lucro: 0, custo: 0, usd: v.usd }); if (v.semCompra) a.sem = (a.sem || 0) + 1; a.lucro += v.lucro; a.custo += v.custo; }); return m; }, [vendasRes]); // lançamento com a confirmação de excluir aberta
  const [tirar, setTirar] = useState(null); // ativo com a confirmação de "Remover da carteira" aberta
  const [catsAbertas, setCatsAbertas] = useState(null); // null = só a maior classe aberta
  const [catsTodas, setCatsTodas] = useState({});
  const [pmDraft, setPmDraft] = useState({});
  const [qtdDraft, setQtdDraft] = useState({});
  const [pmEdit, setPmEdit] = useState(null); // { key, value, erro }
  const formRef = useRef(null);
  const todayIso = todayStr();

  // ----- formulário -----
  const [tipo, setTipo] = useState("compra");
  const [category, setCategory] = useState("Ações");
  const [scope, setScope] = useState("ativo");      // geral = valor total da categoria | ativo = por ação/fundo
  const [entry, setEntry] = useState("qtd");      // valor = só o valor gasto | qtd = quantidade x preço
  const [description, setDescription] = useState("");
  const [assetName, setAssetName] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso);
  const [catAberta, setCatAberta] = useState(false); // lista das classes aberta no Novo investimento
  const [inicial, setInicial] = useState(false); // já tinha antes de usar o app: entra na carteira inicial, não é aporte
  const [tdVenc, setTdVenc] = useState("");
  const [cdiPctF, setCdiPctF] = useState("");
  const meta = invCatMeta(category);
  const isTicker = meta.kind === "ticker";
  const isCripto = meta.kind === "cripto";
  const byAsset = (isTicker && scope === "ativo") || category === "Exterior"; // exterior também por quantidade e preço médio
  const needsDesc = !isTicker || byAsset;
  const useQty = byAsset && entry === "qtd";
  // quantidade digitada: em cripto e no exterior o ponto é decimal ("2.125" = 2 ações e pouco); na B3, "1.500" = mil e quinhentos
  const qtdF = numQtd(qty, isCripto || invCatMeta(category).moeda === "USD");
  const criptoPreco = isCripto && qtdF > 0 ? numOf(amount) / qtdF : 0;
  const rfCat = ehRendaFixa(category);
  const tdFam = null;
  const tdOpcoes = tdFam ? tdHoje.filter((t) => t.titulo === tdFam) : [];
  const tdSel = tdOpcoes.find((t) => t.vencimento === tdVenc) || null;
  useEffect(() => { setTdVenc(""); }, [tdFam]);
  const options = useMemo(() => {
    if (isTicker) return ASSET_DB.filter((a) => a.ty === meta.type);
    if (category === "Renda Fixa") return FIXED_INCOME_OPTIONS;
    if (category === "Cripto") return CRIPTO_MOEDAS;
    if (category === "Reserva de oportunidade") return RESERVE_OPTIONS;
    return [];
  }, [category]);
  const pickCategory = (id) => { setCatAberta(false); setCategory(id); if (id === "Cripto") { setDescription("BTC"); setAssetName("Bitcoin"); } else { setDescription(""); setAssetName(""); } };
  const formTotal = useQty ? qtdF * numOf(price) : numOf(amount);

  // 25/12/2026: Salvar com campo vazio não fazia nada. Agora diz o que falta, ao lado do botão
  const [erroInv, setErroInv] = useState("");
  useEffect(() => { setErroInv(""); }, [description, qty, price, amount, category, tipo, entry, scope]);
  const submit = () => {
    let desc = description.trim(), name = assetName;
    if (isTicker && !byAsset) { desc = `${category} (geral)`; name = "Lançamento geral da categoria"; }
    else if (isTicker) { desc = desc.toUpperCase(); name = name || ASSET_NAME[desc] || ""; }
    else if (category === "Exterior") desc = desc.toUpperCase().trim();
    if (!desc) { setErroInv(isTicker || isCripto || category === "Exterior" ? "Escolha o papel." : "Escreva o nome."); return; }
    if (useQty && qtdF <= 0) { setErroInv("Diga a quantidade."); return; }
    if (formTotal <= 0) { setErroInv(useQty ? "Diga o preço." : "Diga o valor."); return; }
    if (rfCat && !isTicker) {
      const extra = {};
      addInvestment({ description: desc, assetName: name, category, date, tipo, qty: 0, price: 0, amount: tipo === "venda" ? -formTotal : formTotal, ...(inicial && tipo === "compra" ? { posicaoInicial: true } : {}), ...extra });
      setDescription(""); setAssetName(""); setAmount(""); setTdVenc(""); setCdiPctF(""); setInicial(false); setShowForm(false); setTab("ativos");
      return;
    }
    // vendeu mais do que tem: entra só o que a pessoa tem (o aviso está na tela)
    const qV = qtdVende(), totV = qtdF > 0 && qV < qtdF ? Math.round(formTotal * (qV / qtdF) * 100) / 100 : formTotal;
    if (isCripto) {
      if (qtdF <= 0) return;
      desc = desc.toUpperCase(); name = (CRIPTO_MAP[desc] || {}).n || name;
      addInvestment({ description: desc, assetName: name, category, date, tipo, qty: qV, price: formTotal / qtdF, amount: tipo === "venda" ? -totV : totV, ...(inicial && tipo === "compra" ? { posicaoInicial: true } : {}) });
      setQty(""); setPrice(""); setAmount(""); setInicial(false); setShowForm(false); setTab("ativos");
      return;
    }
    addInvestment({ description: desc, assetName: name, category, date, tipo, qty: useQty ? qV : 0, price: useQty ? numOf(price) : 0, amount: tipo === "venda" ? -totV : totV, ...(emDolar ? { moeda: "USD" } : {}), ...(inicial && tipo === "compra" ? { posicaoInicial: true } : {}) });
    setDescription(""); setAssetName(""); setQty(""); setPrice(""); setAmount(""); setInicial(false); setShowForm(false); setTab("ativos");
  };

  // ----- derivados -----
  const { positions, totalCost, totalValue, totalBought, totalSold } = portfolio;
  const profit = totalValue - totalCost;
  const profitPct = totalCost > 0 ? (profit / totalCost) * 100 : 0;
  const totalReturn = totalValue + totalSold - totalBought;
  const returnPct = totalBought > 0 ? (totalReturn / totalBought) * 100 : 0;
  const sgn = (n) => (n >= 0 ? "+" : "−");
  const signPct = (n) => sgn(n) + Math.abs(n).toFixed(2).replace(".", ",") + "%";
  // variação do dia: preço de agora contra o fechamento do pregão anterior (bolsa) ou de 24 horas atrás (cripto)
  const antM = cotacoes.__ANT || {};
  const comAnt = positions.filter((p) => p.isQty && !p.usd && p.qty > 0 && p.cotacao > 0 && antM[p.description] && antM[p.description].a > 0);
  const diaData = comAnt.filter((p) => invCatMeta(p.category).kind === "ticker").reduce((m, p) => (antM[p.description].d > m ? antM[p.description].d : m), "");
  const diaItens = diaData ? comAnt.filter((p) => antM[p.description].d === (invCatMeta(p.category).kind === "ticker" ? diaData : todayStr())) : [];
  const diaVar = diaItens.reduce((a, p) => a + p.qty * (p.cotacao - antM[p.description].a), 0);
  const diaBase = diaItens.reduce((a, p) => a + p.qty * antM[p.description].a, 0);
  const diaPct = diaBase > 0 ? (diaVar / diaBase) * 100 : 0;
  const diaRot = diaData === todayStr() ? "Hoje" : "Último pregão";
  const diaBolsa = diaItens.filter((p) => ["Ações", "FII", "ETF"].includes(p.category));
  const [verDia, setVerDia] = useState(false);
  const pctOf = (v) => (totalValue > 0 ? ((v / totalValue) * 100).toFixed(1).replace(".", ",") : "0") + "%";

  const classes = useMemo(() => {
    const map = {};
    positions.forEach((p) => { map[p.category] = (map[p.category] || 0) + p.value; });
    return Object.entries(map).map(([cat, value]) => ({ nome: cat, value, cor: invCatMeta(cat).color })).sort((a, b) => b.value - a.value);
  }, [positions]);
  const presentCats = classes.map((c) => c.nome);
  const perfTodos = positions.filter((p) => p.cost > 0 && p.cotacao > 0);
  const perfCats = [["Ações", "Ações"], ["FII", "FIIs"], ["ETF", "ETFs"]].filter(([c]) => perfTodos.some((p) => p.category === c));
  const [perfCat, setPerfCat] = useState("todos");
  const perfAtual = perfCat !== "todos" && perfCats.some(([c]) => c === perfCat) ? perfCat : "todos";
  const perf = perfTodos.filter((p) => perfAtual === "todos" || p.category === perfAtual).map((p) => ({ label: p.description, pct: p.profitPct })).sort((a, b) => b.pct - a.pct);
  const topPos = positions.slice(0, 8).map((p) => ({ name: p.description, value: p.value }));
  const diaPctDe = (p) => (antM[p.description] && antM[p.description].a > 0 && p.cotacao > 0 && diaItens.includes(p) ? ((p.cotacao - antM[p.description].a) / antM[p.description].a) * 100 : null);
  const porDia = (s) => (a, b) => { const x = diaPctDe(a), y = diaPctDe(b); return x === null || y === null ? (x === null ? 1 : 0) - (y === null ? 1 : 0) || b.value - a.value : s * (y - x); }; // sem variação do dia: sempre no fim
  const sorters = {
    valor: (a, b) => b.value - a.value,
    valorMin: (a, b) => a.value - b.value,
    dia: porDia(1), diaMin: porDia(-1),
    qtdMin: (a, b) => (a.isQty ? a.qty : Infinity) - (b.isQty ? b.qty : Infinity) || a.value - b.value,
    alta: (a, b) => b.profitPct - a.profitPct,
    baixa: (a, b) => a.profitPct - b.profitPct,
    az: (a, b) => a.description.localeCompare(b.description),
    qtd: (a, b) => (b.isQty ? b.qty : -1) - (a.isQty ? a.qty : -1) || b.value - a.value,
  };
  const grouped = presentCats.filter((c) => catFilter === "todas" || c === catFilter).map((c) => ({ cat: c, items: positions.filter((p) => p.category === c).sort(sorters[ordemDe(c)] || sorters.valor) }));
  const somaG = (g) => g.items.reduce((a, p) => a + p.value, 0);
  const gruposOrd = [...grouped].sort((x, y) => somaG(y) - somaG(x));
  const maiorCat = gruposOrd.length ? gruposOrd[0].cat : null;
  const tickerCount = positions.filter((p) => p.isQty && p.meta.kind === "ticker").length;
  // posição que o lançamento em preenchimento vai alterar, para mostrar o efeito antes de salvar
  const held0 = needsDesc && description.trim() && !(tdFam && tdVenc) ? positions.find((p) => p.category === category && p.description.toUpperCase() === description.trim().toUpperCase()) : null;
  const held = held0 && held0.usd ? { ...held0, cost: held0.costUsd, value: held0.valueUsd, cotacao: held0.cotacaoUsd } : held0;
  const emDolar = invCatMeta(category).moeda === "USD", fmtM = emDolar ? fmtUSD : fmtBRL, simb = emDolar ? "US$" : "R$";
  const qtdVende = () => (tipo === "venda" && held && held.isQty && (useQty || isCripto) ? Math.min(qtdF, held.qty) : qtdF);
  // abas: quando não cabem (letra grande), rolam; o esmaecido na ponta mostra que há mais, e a aba escolhida vem para a vista
  const abasRef = useRef(null);
  const marcarRolagem = () => { const e = abasRef.current; if (!e) return; const rola = e.scrollWidth > e.clientWidth + 2; e.classList.toggle("rola", rola); e.classList.toggle("fim", rola && e.scrollLeft + e.clientWidth >= e.scrollWidth - 4); };
  useEffect(() => { marcarRolagem(); const e = abasRef.current; const at = e && e.querySelector(".subtab.active"); if (at && e.scrollWidth > e.clientWidth + 2) { try { at.scrollIntoView({ block: "nearest", inline: "center" }); } catch (er) {} } window.addEventListener("resize", marcarRolagem); return () => window.removeEventListener("resize", marcarRolagem); }, [tab]);
  const totalF = qtdF > 0 && qtdVende() < qtdF ? formTotal * (qtdVende() / qtdF) : formTotal; // total que vai ser gravado
  const abrirNovo = () => { setShowForm(true); setTimeout(() => { try { formRef.current.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }); } catch (e) {} }, 60); };
  const startTrade = (p, kind) => {
    setTipo(kind); setCategory(p.category); setScope("ativo"); setEntry(p.isQty ? "qtd" : "valor");
    setDescription(p.description); setAssetName(p.assetName || ""); setQty(""); setAmount("");
    setPrice(p.isQty && p.cotacao > 0 ? String(p.cotacao) : "");
    setShowForm(true);
    setTimeout(() => { try { formRef.current.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      const c = formRef.current.querySelector(p.isQty ? "#inv-qtd, #inv-cq" : ".inv-form input[inputmode=numeric]"); if (c) c.focus({ preventScroll: true }); } catch (e) {} }, 60); // 25/12/2026: papel e preço já vêm prontos; falta só a quantidade
  };

  // celular (30/12/2026, folhas aprovadas): as abas ficam no verde, logo abaixo do título; Ativos e Dividendos têm o próprio cartão de cima
  const [estreito, setEstreito] = useState(() => { try { return window.matchMedia("(max-width:720px)").matches; } catch (e) { return false; } });
  useEffect(() => { let mq; try { mq = window.matchMedia("(max-width:720px)"); } catch (e) { return; } const f = () => setEstreito(mq.matches); if (mq.addEventListener) mq.addEventListener("change", f); else mq.addListener(f); return () => { if (mq.removeEventListener) mq.removeEventListener("change", f); else mq.removeListener(f); }; }, []);
  const cel = !desk && estreito;
  const abasEl = (
        <div className="subtabs inv-tabs" role="tablist" ref={abasRef} onScroll={marcarRolagem}>
          {[["resumo", "Resumo", "M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z"], ["ativos", "Ativos", "M4 6h16M4 12h16M4 18h10"], ["evolucao", "Evolução", "M3 17l6-6 4 4 8-8M15 7h6v6"], ["dividendos", "Dividendos", "M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3"], ["vendas", "Vendas", "M3 7l6 6 4-4 8 8M21 11v6h-6"], ["lancamentos", "Lançamentos", "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"]].map(([k, l, d]) => (
            <button key={k} className={`subtab ${tab === k ? "active" : ""}`} data-aba={k} aria-pressed={tab === k} onClick={(e) => { setTab(k); const el = e.currentTarget.closest(".subtabs-row") || e.currentTarget.parentNode; if (cel) { try { window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" }); } catch (er) {} } else if (window.innerWidth < 721) setTimeout(() => { try { el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }); } catch (er) {} }, 60); }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>{l}</button>
          ))}
        </div>
  );
  const abasRow = (
    <div className="subtabs-row inv-abas-pc">
        {abasEl}
        <div className="inv-acoes">
          <button className="btn btn-primary" id="inv-novo" onClick={() => { if (showForm) setShowForm(false); else abrirNovo(); }}>{showForm ? "Fechar" : "Novo investimento"}</button>
        </div>
      </div>
  );
  return (
    <div>
      {analise && <AnaliseAtivo p={analise} cotacoes={cotacoes} onClose={() => setAnalise(null)} />}
      {apagarInv && <ApagarLancSheet i={apagarInv} onCancel={() => setApagarInv(null)} onOk={() => { removeInvestment(apagarInv.id); setApagarInv(null); }} />}
      {cel && <div className="subtabs-row inv-abas-topo">{abasEl}</div>}
      {desk && abasRow}
      <div className={"bp-linha" + (cel ? " com-novo" : "")}><BuscaPapel positions={positions} onAbrir={setAnalise} /><EyeBtn solto on={discreto} toggle={() => setDiscreto(!discreto)} />{cel && <button type="button" className="inv-novo-cel" id="inv-novo" aria-label={showForm ? "Fechar" : "Novo investimento"} onClick={() => { if (showForm) setShowForm(false); else abrirNovo(); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">{showForm ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M12 5v14M5 12h14" />}</svg><span>{showForm ? "Fechar" : <>Novo<i className="so-leitor"> investimento</i></>}</span></button>}</div>
      {positions.length > 0 && (!cel || (tab !== "ativos" && tab !== "dividendos")) && <PatrimonioCard cot={cotacoes} hist={Array.isArray(cotacoes.__hist) ? cotacoes.__hist : []} investments={investments} totalValue={totalValue} totalBought={totalBought} totalSold={totalSold} resumo={{ custo: totalCost, ganho: profit, pct: profitPct }} dia={diaItens.length ? { v: diaVar, pct: diaPct, rot: diaRot } : null} proventos={proventos} />}

      {!cel && !desk && abasRow}

      {showForm && (
        <div className="card inv-form" ref={formRef}>
          <div className="card-head"><h3 className="card-title">Novo investimento</h3></div>
          <div className="segmented inv-tipo" role="group" aria-label="Compra ou venda">
            <button type="button" className={`seg-btn ${tipo === "compra" ? "active" : ""}`} data-inv-tipo="compra" aria-pressed={tipo === "compra"} onClick={() => setTipo("compra")}>Compra</button>
            <button type="button" className={`seg-btn venda ${tipo === "venda" ? "active" : ""}`} data-inv-tipo="venda" aria-pressed={tipo === "venda"} onClick={() => setTipo("venda")}>Venda</button>
          </div>

          <div className="inv-rot">O que você {tipo === "venda" ? "vendeu" : "comprou"}?</div>
          <div className="cfg-group inv-cats">
            {!catAberta ? (
              <button type="button" className="cfg-row inv-cat" id="inv-cat" aria-expanded="false" onClick={() => setCatAberta(true)}>
                <i aria-hidden="true" style={{ background: `color-mix(in srgb, ${meta.color} 14%, var(--surface))`, color: meta.color }}><ClasseIc cat={category} size={20} /></i>
                <span className="cfg-txt"><b>{(CLASSE_INFO[category] || [category])[0]}</b><small>Trocar o tipo</small></span>
                <IconChevronDown size={18} />
              </button>
            ) : CLASSE_GRUPOS.map(([g, cats]) => (
              <div key={g} className="inv-cat-g">
                <div className="inv-cat-gt">{g}</div>
                {cats.map((c) => { const m = invCatMeta(c), on = c === category; return (
                  <button key={c} type="button" className={`cfg-row inv-cat ${on ? "on" : ""}`} data-inv-cat={c} aria-pressed={on} onClick={() => pickCategory(c)}>
                    <i aria-hidden="true" style={{ background: `color-mix(in srgb, ${m.color} 14%, var(--surface))`, color: m.color }}><ClasseIc cat={c} size={20} /></i>
                    <span className="cfg-txt"><b>{(CLASSE_INFO[c] || [c])[0]}</b><small>{(CLASSE_INFO[c] || [c, ""])[1]}</small></span>
                    {on ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="inv-cat-ok" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : <span />}
                  </button>
                ); })}
              </div>
            ))}
          </div>

          {!catAberta && (<>
          <div className="form-grid inv-campos">
            {needsDesc && (
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label>{isTicker || category === "Exterior" ? "Ativo" : "Descrição"}</label>
                {isCripto ? (
                  <div className="chip-row" id="inv-cripto">{CRIPTO_MOEDAS.map((c) => <button key={c.t} type="button" className={`chip ${description === c.t ? "active" : ""}`} aria-pressed={description === c.t} onClick={() => { setDescription(c.t); setAssetName(c.n); }}>{c.n} <span className="mono" style={{ opacity: 0.6 }}>{c.t}</span></button>)}</div>
                ) : meta.kind === "free" ? (
                  <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={meta.hint} />
                ) : (
                  <AssetInput value={description} options={options} showAllOnEmpty={meta.kind === "list"} placeholder={meta.hint}
                    onChange={(v) => { setDescription(v); setAssetName(""); }} onPick={(o) => { setDescription(o.t); setAssetName(o.n || ""); }} />
                )}
                {assetName && !isCripto && <div className="field-hint"><b>{description}</b> · {assetName}</div>}
                {tdFam && (
                  <div className="rf-box" id="inv-td">
                    <label htmlFor="inv-td-venc">Vencimento</label>
                    {tdOpcoes.length ? (
                      <select id="inv-td-venc" value={tdVenc} onChange={(e) => setTdVenc(e.target.value)}>
                        <option value="">Escolha o ano do título</option>
                        {tdOpcoes.map((t) => <option key={t.vencimento} value={t.vencimento}>{tdNome(t.titulo, t.vencimento)} · vence {fmtDatePt(t.vencimento)}</option>)}
                      </select>
                    ) : <div className="field-hint">Sem internet agora. Salve assim e escolha o vencimento depois, na carteira.</div>}
                    {tdSel && <div className="field-hint">Preço de hoje: <b className="mono">{fmtBRL(tdSel.pu_venda)}</b> por título (resgate). O valor da sua carteira se atualiza sozinho todo dia.</div>}
                  </div>
                )}
                {isTicker && !assetName && description && (ASSET_NAME[description.trim().toUpperCase()]
                  ? <div className="field-hint" id="inv-achou">{ASSET_NAME[description.trim().toUpperCase()]}</div>
                  : <div className="field-hint">Não achou na lista? Pode seguir digitando o código normalmente.</div>)}
              </div>
            )}
            {isCripto ? (
              <>
                <div className="field"><label htmlFor="inv-cq">Quantidade de {description || "moedas"}</label><input id="inv-cq" type="number" inputMode="decimal" step="any" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Ex.: 0,015" /></div>
                <div className="field"><label>{tipo === "venda" ? "Valor recebido (R$)" : "Valor pago no total (R$)"}</label><MoneyInput value={amount} onChange={setAmount} /></div>
                {criptoPreco > 0 && <div className="field-hint" style={{ gridColumn: "1 / -1", marginTop: -4 }}>Preço de 1 {description}: <b className="mono">{fmtBRL(criptoPreco)}</b>. A cotação se atualiza sozinha.</div>}
              </>
            ) : useQty ? (
              <>
                <div className="field"><label htmlFor="inv-qtd">Quantidade de {category === "FII" ? "cotas" : category === "ETF" ? "cotas" : "ações"}</label><input id="inv-qtd" type="number" inputMode="decimal" step="any" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" /></div>
                <div className="field" id="inv-pm"><label>{tipo === "venda" ? `Preço de venda (${simb})` : `Preço médio (${simb})`}</label><MoneyInput value={price} onChange={setPrice} /></div>
              </>
            ) : (
              <div className="field"><label>{tipo === "venda" ? `Valor resgatado / vendido (${simb})` : `Valor investido (${simb})`}</label><MoneyInput value={amount} onChange={setAmount} /></div>
            )}
            <div className="field"><label>Data</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          {held && (() => {
            const q = qtdF, pr = isCripto ? criptoPreco : numOf(price);
            const buying = tipo !== "venda";
            const newQty = held.qty + q, newAvg = newQty > 0 ? (held.cost + q * pr) / newQty : 0;
            const sellQty = Math.min(q, held.qty), sellResult = (pr - held.avg) * sellQty;
            return (
              <div className="pos-preview">
                <div className="pp-title">Sua posição em {held.description}</div>
                <div className="pp-grid">
                  {held.isQty ? (
                    <>
                      <div><span>Você tem</span><b className="mono">{fmtQty(held.qty)}</b></div>
                      <div><span>Preço médio</span><b className="mono">{fmtM(held.avg)}</b></div>
                      <div><span>Cotação</span><b className="mono">{held.cotacao > 0 ? fmtM(held.cotacao) : "—"}</b></div>
                    </>
                  ) : (
                    <>
                      <div><span>Investido</span><b className="mono">{fmtM(held.cost)}</b></div>
                      <div><span>Valor atual</span><b className="mono">{held.cotacao > 0 ? fmtM(held.value) : "—"}</b></div>
                    </>
                  )}
                </div>
                {useQty && held.isQty && held.cotacao > 0 && !price && (
                  <button type="button" className="btn btn-ghost sm" style={{ marginTop: 10 }} onClick={() => setPrice(String(held.cotacao))}>Usar a cotação atual ({fmtM(held.cotacao)})</button>
                )}
                {useQty && held.isQty && q > 0 && pr > 0 && buying && (
                  <div className="pp-after">Depois desta compra: <b className="mono">{fmtQty(newQty)}</b> no total, com preço médio de <b className="mono">{fmtM(newAvg)}</b>.</div>
                )}
                {useQty && held.isQty && q > 0 && pr > 0 && !buying && (
                  <div className="pp-after">
                    {q > held.qty + 0.0000001 ? `Você só tem ${fmtQty(held.qty)}. A venda será limitada a essa quantidade. ` : ""}
                    Resultado desta venda: <b className="mono" style={{ color: sellResult >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sellResult >= 0 ? "+" : "−"} {fmtM(Math.abs(sellResult))}</b>. Restam <b className="mono">{fmtQty(held.qty - sellQty)}</b>.
                  </div>
                )}
              </div>
            );
          })()}
          {(isTicker || category === "Exterior") && (
            <details className="inv-outras" open={(scope === "geral" && isTicker ? "geral" : entry === "valor" ? "valor" : "qtd") !== "qtd"}>
              <summary>Outras formas de lançar</summary>
              <div className="inv-modos" role="radiogroup">
                {[["qtd", "Quantidade e preço", "O app calcula o preço médio."], ["valor", "Só o valor", "Quando não lembra a quantidade."], ...(isTicker ? [["geral", `Valor total em ${(CLASSE_INFO[category] || [category])[0].toLowerCase()}`, "Sem dizer qual ativo. Dá para detalhar depois."]] : [])].map(([k, t, d]) => { const on = (scope === "geral" && isTicker ? "geral" : entry === "valor" ? "valor" : "qtd") === k; return (
                  <button key={k} type="button" role="radio" aria-checked={on} className={`inv-modo ${on ? "on" : ""}`} data-inv-modo={k} onClick={() => { if (k === "geral") setScope("geral"); else { setScope("ativo"); setEntry(k); } }}>
                    <span className="inv-radio" aria-hidden="true" /><span><b>{t}</b><small>{d}</small></span>
                  </button>
                ); })}
              </div>
            </details>
          )}
          {tipo === "compra" && (
            <label className={`inv-ini ${inicial ? "on" : ""}`} id="inv-inicial">
              <span><b>Já tinha antes de usar o app</b><small>Não conta como aporte do mês.</small></span>
              <input type="checkbox" role="switch" checked={inicial} onChange={(e) => setInicial(e.target.checked)} />
            </label>
          )}
          {formTotal > 0 && <div className="total-line">Total: <b className="mono">{fmtM(totalF)}</b>{emDolar && <span className="total-sub"> · cerca de {fmtBRL(totalF * dolarHoje(cotacoes))} pelo dólar de hoje</span>}</div>}
          {erroInv && <div className="note-bad" id="inv-erro" role="alert" style={{ marginBottom: 10 }}>{erroInv}</div>}
          <button className={`btn btn-primary inv-salvar ${tipo === "venda" ? "venda" : ""}`} id="inv-salvar" onClick={submit}>{tipo === "venda" ? "Salvar venda" : inicial ? "Salvar na carteira inicial" : "Salvar compra"}</button>
          </>)}
        </div>
      )}

      {/* ---------- RESUMO ---------- */}
      {tab === "resumo" && (
        <div>
          <div className="grid-2 inv-res-g">
            <DonutAtivos positions={positions} />
            <div className="card">
              <div className="card-head"><h3 className="card-title">Distribuição da carteira</h3></div>
              {classes.length === 0 ? <div className="empty-state">Registre seu primeiro lançamento para ver a distribuição.</div> : (
                <InteractiveDonut data={classes} size={160} stroke={22} centerLabel="total" redondo />
              )}
            </div>
          </div>
          <div className="card inv-desemp">
              <div className="card-head"><h3 className="card-title">Desempenho por ativo</h3></div>
              {perfCats.length > 0 && <div className="dn-at-tabs" role="tablist" id="perf-filtro">{[["todos", "Total"], ...perfCats].map(([c, n]) => <button key={c} type="button" role="tab" aria-selected={perfAtual === c} className={perfAtual === c ? "on" : ""} data-perf={c} onClick={() => setPerfCat(c)}>{n}</button>)}</div>}
              {perf.length === 0 ? <div className="empty-state">Informe a cotação (ou o valor atual) de cada ativo na aba “Ativos” para ver quem está subindo e quem está caindo.</div> : <PerfBars items={perf} />}
          </div>
        </div>
      )}

      {verDia && diaBolsa.length > 0 && <VarDiaSheet itens={diaBolsa} ant={antM} rot={diaRot} em={cotacoes.__centralEm} onClose={() => setVerDia(false)} />}
      {/* ---------- ATIVOS (cartões) ---------- */}
      {tab === "ativos" && (
        <div>
          <div className="card" id="quotes-card">
            <div className="card-head">
              <h3 className="card-title">Carteira</h3>
              <button className="btn btn-ghost quote-btn" disabled={quoteRun.busy} onClick={refreshQuotes}>
                <span className={quoteRun.busy ? "spin" : ""} style={{ display: "inline-flex" }}><IconRefresh size={15} /></span>
                {quoteRun.busy ? `Buscando ${quoteRun.done} de ${quoteRun.total}` : "Atualizar cotações"}
              </button>
            </div>
            {positions.length > 0 && (
              <div className="cl-tot">
                <b className="mono">{fmtBRL(totalValue)}</b>
                <div className="cl-var">
                  <div data-var="total"><span>Variação total</span><em className="mono" style={{ color: profit >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sgn(profit)} {fmtBRL(Math.abs(profit))} <i>({signPct(profitPct)})</i></em></div>
                  {diaItens.length > 0 && <div data-var="dia"><span>{diaRot}</span><em className="mono" style={{ color: diaVar >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sgn(diaVar)} {fmtBRL(Math.abs(diaVar))} <i>({signPct(diaPct)})</i></em></div>}
                </div>
                {diaBolsa.length > 0 && <DiaCarteira itens={diaBolsa} ant={antM} abrir={() => setVerDia(true)} />}
                <div className="cl-bar" role="img" aria-label="Divisão da carteira por classe">
                  {presentCats.map((c) => { const v = positions.filter((p) => p.category === c).reduce((a, p) => a + p.value, 0); return totalValue > 0 && v > 0 ? <i key={c} title={c + " " + pctOf(v)} style={{ width: (v / totalValue) * 100 + "%", background: invCatMeta(c).color }} /> : null; })}
                </div>
              </div>
            )}
            {quoteRun.busy && <div className="progress-track quote-track"><div className="quote-fill" style={{ width: `${quoteRun.total ? (quoteRun.done / quoteRun.total) * 100 : 0}%` }} /></div>}
            {quoteStatus && !quoteRun.busy && <div className={`quote-msg ${quoteRun.kind}`} role="status">{quoteStatus}</div>}
            {/* 27/12/2026: saiu a caixa que mandava criar conta em outro site e colar um "token" aqui (pedido do João) */}
            {!usaCentral && Object.values(quoteRun.marks || {}).includes("token") && (
              <div className="token-box" id="cot-entrar">
                <b>Entre na sua conta para as cotações atualizarem sozinhas.</b>
                {onConta && <button type="button" className="btn btn-ghost sm" style={{ marginTop: 8 }} onClick={onConta}>Entrar ou criar conta</button>}
              </div>
            )}
          </div>

          {positions.length === 0 ? <div className="card"><Vazio ic="carteira" titulo="Sua carteira está vazia" texto="Lance o que você já tem ou importe da corretora." acao="Novo investimento" onAcao={abrirNovo} /></div> : gruposOrd.map((g, gi) => {
            const sub = g.items.reduce((a, p) => a + p.value, 0);
            const subCost = g.items.reduce((a, p) => a + p.cost, 0);
            const subProfit = sub - subCost;
            const subCostUsd = g.items.reduce((a, p) => a + (p.costUsd || 0), 0), subValUsd = g.items.reduce((a, p) => a + (p.valueUsd || 0), 0);
            // exterior: rentabilidade em dólar, como na corretora (o efeito do dólar aparece no cartão de cada ativo)
            const subPct = g.cat === "Exterior" && subCostUsd > 0 ? ((subValUsd - subCostUsd) / subCostUsd) * 100 : subCost > 0 ? (subProfit / subCost) * 100 : 0;
            const aberta = catsAbertas === null ? gi === 0 : catsAbertas.includes(g.cat);
            const alternar = () => setCatsAbertas((prev) => { const atual = prev === null ? [maiorCat] : prev; return atual.includes(g.cat) ? atual.filter((c) => c !== g.cat) : [...atual, g.cat]; });
            const LIM = 5, todas = catsTodas[g.cat] || g.items.length <= LIM + 1;
            const tabela = true, rfG = ehRendaFixa(g.cat) && !g.items.some((x) => x.saldoRF); // renda fixa sem saldo informado: sem rentabilidade
            const diaCl = diaItens.filter((p) => p.category === g.cat);
            const diaClBase = diaCl.reduce((a, p) => a + p.qty * antM[p.description].a, 0);
            const diaClPct = diaClBase > 0 ? (diaCl.reduce((a, p) => a + p.qty * (p.cotacao - antM[p.description].a), 0) / diaClBase) * 100 : null;
            const diaDe = diaPctDe;
            const sortBy = ordemDe(g.cat), setSortBy = (v) => setOrdem(g.cat, v);
            // cabeçalho: um clique mostra o maior primeiro; outro clique, o menor
            const COLS = { qtd: ["qtd", "qtdMin"], dia: ["dia", "diaMin"], var: ["alta", "baixa"], valor: ["valor", "valorMin"] };
            const ordCol = (col) => setSortBy(col === "az" ? "az" : sortBy === COLS[col][0] ? COLS[col][1] : COLS[col][0]);
            const clCol = (col) => (sortBy === COLS[col][0] ? "on" : sortBy === COLS[col][1] ? "on sobe" : "");
            const temDia = g.items.some((x) => diaPctDe(x) !== null), temQtd = g.items.some((x) => x.isQty);
            const nQ = g.cat === "FII" || g.cat === "ETF" ? "cotas" : g.cat === "Cripto" ? "quantidade" : "ações";
            const itens = todas ? g.items : g.items.slice(0, LIM);
            return (
              <section key={g.cat} className={`cl-card ${aberta ? "open" : ""} ${tabela ? "cl-tab" : ""}`} data-classe={g.cat}>
                {tabela ? (
                <button type="button" className="cl-head tb-head" aria-expanded={aberta} onClick={alternar}>
                  <span className="tb-ic" style={{ color: invCatMeta(g.cat).color }} aria-hidden="true"><svg className="tb-anel" width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="3.5" /><circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${Math.max(0.5, totalValue > 0 ? (sub / totalValue) * 119.4 : 0)} 200`} transform="rotate(-90 22 22)" /></svg><ClasseIc cat={g.cat} /></span>
                  <span className="cl-name"><b>{g.cat === "FII" ? <><span className="tb-longo">Fundos imobiliários</span><span className="tb-curto">FIIs</span></> : g.cat === "ETF" ? "ETFs" : g.cat === "Reserva de oportunidade" ? <><span className="tb-longo">Reserva de oportunidade</span><span className="tb-curto">Reserva</span></> : g.cat === "Exterior" ? "Exterior (em dólar)" : g.cat === "Fundos" ? <><span className="tb-longo">Fundos de investimento</span><span className="tb-curto">Fundos</span></> : g.cat}</b><small>{g.items.length} {g.items.length === 1 ? "ativo" : "ativos"} · {pctOf(sub)}</small></span>
                  <span className="tb-kpi tb-k-n"><small>Ativos</small><b className="mono">{g.items.length}</b></span>
                  <span className="tb-kpi tb-k-v"><small>Valor total</small><b className="mono">{fmtBRL(sub)}</b>{subCost > 0 && !rfG && <span className="tb-r-cel"><PillVar v={subPct} /></span>}</span>
                  <span className="tb-kpi tb-k-d"><small>{diaRot}</small>{diaClPct === null ? <b className="mono tb-nd">—</b> : <PillVar v={diaClPct} dia />}</span>
                  <span className="tb-kpi tb-k-r"><small>Rentabilidade</small>{subCost > 0 && !rfG ? <PillVar v={subPct} /> : <b className="mono tb-nd">—</b>}</span>
                  <span className="tb-kpi tb-k-p"><small>% na carteira</small><b className="mono">{pctOf(sub)}</b></span>
                  <span className="cl-chev" aria-hidden="true"><IconChevronDown size={18} /></span>
                </button>
                ) : (
                <button type="button" className="cl-head" aria-expanded={aberta} onClick={alternar}>
                  <span className="cl-dot" style={{ background: invCatMeta(g.cat).color }} />
                  <span className="cl-name"><b>{g.cat === "Exterior" ? "Exterior (em dólar)" : g.cat === "Fundos" ? <><span className="tb-longo">Fundos de investimento</span><span className="tb-curto">Fundos</span></> : g.cat}</b><small>{g.items.length} {g.items.length === 1 ? "ativo" : "ativos"} · {pctOf(sub)}{g.cat === "Exterior" ? " · " + fmtUSD(g.items.reduce((a, p) => a + (p.valueUsd || 0), 0)) : ""}</small></span>
                  <span className="cl-val"><b className="mono">{fmtBRL(sub)}</b>{!ehRendaFixa(g.cat) && <small className="mono" style={{ color: subProfit >= 0 ? "var(--verde-t)" : "var(--brick)" }}><span>{sgn(subProfit)} {fmtBRL(Math.abs(subProfit))}</span><i className="cl-pct">({signPct(subPct)})</i></small>}</span>
                  <span className="cl-chev" aria-hidden="true"><IconChevronDown size={18} /></span>
                </button>
                )}
                {aberta && g.items.length > 1 && (
                  <div className="inv-ordem" role="group" aria-label={"Ordenar " + g.cat + " por"} data-ordem-classe={g.cat}>
                    <span>Ordenar por</span>
                    <select className="inv-ordem-sel" aria-label={"Ordenar " + g.cat + " por"} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                      {[["valor", "Maior patrimônio"], ["valorMin", "Menor patrimônio"], ["alta", "Maior valorização"], ["baixa", "Maior desvalorização"], ...(temDia ? [["dia", "Maior alta " + (diaRot === "Hoje" ? "hoje" : "no último pregão")], ["diaMin", "Maior queda " + (diaRot === "Hoje" ? "hoje" : "no último pregão")]] : []), ...(temQtd ? [["qtd", nQ === "quantidade" ? "Maior quantidade" : "Mais " + nQ], ["qtdMin", nQ === "quantidade" ? "Menor quantidade" : "Menos " + nQ]] : []), ...(sortBy === "az" ? [["az", "Nome (A a Z)"]] : [])].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </div>
                )}
                {aberta && tabela && (
                  <div className="tb-cols" role="presentation">
                    <button type="button" className={sortBy === "az" ? "on" : ""} onClick={() => ordCol("az")}>Ativo</button>
                    <button type="button" data-col="qtd" className={clCol("qtd")} onClick={() => ordCol("qtd")}>Quant.</button><span>Preço médio</span><span>Preço atual</span>
                    <button type="button" data-col="dia" className={clCol("dia")} onClick={() => ordCol("dia")}>{diaRot}</button>
                    <button type="button" data-col="var" className={clCol("var")} onClick={() => ordCol("var")}>Rentabilidade</button>
                    <button type="button" data-col="valor" className={clCol("valor")} onClick={() => ordCol("valor")}>Saldo</button>
                    <span>% Carteira</span>
                  </div>
                )}
                {aberta && g.cat === "Exterior" && (
                  <div className="cl-fx" data-fx>
                    <span>Dólar usado na conversão<small>{numOf(cotacoes.__USD) > 0 ? "valor digitado por você. Apague para usar o do dia" : numOf(cotacoes.__USDauto) > 0 ? "cotação do dia, automática" : "sem internet: usando um valor aproximado. Digite o do dia"}</small></span>
                    <label className="cl-fx-in">R$ <input type="number" inputMode="decimal" step="0.01" aria-label="Cotação do dólar" value={cotacoes.__USD ?? ""} placeholder={String(Math.round(dolarHoje({ __USDauto: cotacoes.__USDauto }) * 100) / 100).replace(".", ",")} onChange={(e) => setCotacao("__USD", e.target.value)} /></label>
                  </div>
                )}
                {aberta && (
                <div className="asset-grid">
                  {itens.map((p) => {
                    const open = openKey === p.key;
                    const hasQuote = p.cotacao > 0;
                    const mark = quoteRun.marks[p.description];
                    const weight = totalValue > 0 ? (p.value / totalValue) * 100 : 0;
                    const hist = open ? investments.filter((i) => i.description === p.description && (i.category || "Outro") === p.category).sort((a, b) => (b.date || "").localeCompare(a.date || "")) : [];
                    const quoteInput = (
                      <input className="cell-input ac-input" type="number" inputMode="decimal" aria-label={(p.isQty ? "Cotação de " : "Valor atual de ") + p.description}
                        value={cotacoes[p.description] ?? ""} placeholder={p.isQty ? p.avg.toFixed(2) : (p.usd ? p.costUsd : p.cost).toFixed(2)} onChange={(e) => setCotacao(p.description, e.target.value)} />
                    );
                    return (
                      <article key={p.key} className={`asset-card cl-row ${open ? "open" : ""}`} data-asset={p.description}>
                        {tabela ? (() => { const dp = diaDe(p), rfP = ehRendaFixa(p.category), m = p.usd ? fmtUSD : fmtBRL, temP = !rfP && hasQuote; const pill = rfP ? (p.saldoRF ? <PillVar v={p.profitPct} /> : null) : hasQuote ? <PillVar v={p.profitPct} /> : <small className="tb-nd">sem cotação</small>; return (
                        <button className="ac-top tb-row" aria-expanded={open} onClick={() => setOpenKey(open ? null : p.key)}>
                          <span className="tb-atv"><AtivoLogo t={p.description} ticker={invCatMeta(p.category).kind === "ticker"} cor={invCatMeta(p.category).color} /><span className="tb-id"><b>{p.description}</b><small className="mono">{p.isQty ? `${fmtQty(p.qty)} · PM ${m(p.usd ? p.avgUsd : p.avg)}` : rfP ? (p.estimado ? `${rendeCurto(p.rende)} · estimado` : p.saldoRF ? `investido ${fmtBRL(p.cost)}${p.venc ? " · vence " + p.venc.slice(0, 4) : ""}` : "valor investido") : `aplicado ${m(p.usd ? p.costUsd : p.cost)}`}</small></span></span>
                          <span className="tb-c tb-q mono">{p.isQty ? fmtQty(p.qty) : "—"}</span>
                          <span className="tb-c tb-pm mono">{p.isQty ? m(p.usd ? p.avgUsd : p.avg) : "—"}</span>
                          <span className="tb-c tb-pa mono">{p.isQty && temP ? m(p.usd ? p.cotacaoUsd : p.cotacao) : "—"}</span>
                          <span className="tb-c tb-d">{dp === null ? <span className="tb-nd">—</span> : <PillVar v={dp} dia />}</span>
                          <span className="tb-c tb-r">{rfP && !p.saldoRF ? <span className="tb-nd">—</span> : pill}</span>
                          <span className="tb-c tb-s"><b className="mono">{fmtBRL(p.value)}</b>{pill && <span className="tb-r-cel">{pill}</span>}</span>
                          <span className="tb-c tb-w mono"><i className="tb-barra" aria-hidden="true"><i style={{ width: Math.max(6, Math.min(100, (p.value / Math.max(1, ...g.items.map((x) => x.value))) * 100)) + "%", background: invCatMeta(p.category).color }} /></i>{pctOf(p.value)}</span>
                        </button>
                        ); })() : (
                        <button className="ac-top" aria-expanded={open} onClick={() => setOpenKey(open ? null : p.key)}>
                          <span className="ac-id"><b>{p.description}</b><span className="mono">{p.usd ? (p.isQty ? `${fmtQty(p.qty)} · PM ${fmtUSD(p.avgUsd)}${hasQuote ? " · hoje " + fmtUSD(p.cotacaoUsd) : ""}` : `aplicado ${fmtUSD(p.costUsd)}`) : p.isQty ? `${fmtQty(p.qty)} · PM ${fmtBRL(p.avg)}${hasQuote ? " · hoje " + fmtBRL(p.cotacao) : ""}` : ehRendaFixa(p.category) ? "valor investido" : `aplicado ${fmtBRL(p.cost)}`}</span></span>
                          <span className="ac-val">
                            <b className="mono">{fmtBRL(p.value)}</b>
                            {p.usd && <small className="mono">{fmtUSD(p.valueUsd)}</small>}
                            {ehRendaFixa(p.category) ? null : hasQuote ? <small className="mono" style={{ color: p.profit >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{signPct(p.profitPct)}</small> : <small>sem cotação</small>}
                          </span>
                        </button>
                        )}
                        {open && (<>
                        <div className={`ac-stats ${p.isQty ? "" : "three"}`}>
                          {p.isQty ? (
                            <>
                              {ajustarQtd ? <div className="ac-stat"><span>Quantidade</span><input className="cell-input ac-input qtd-in mono" type="text" inputMode="decimal" aria-label={"Quantidade de " + p.description} value={qtdDraft[p.key] !== undefined ? qtdDraft[p.key] : String(Math.round(p.qty * 1e8) / 1e8).replace(".", ",")} onChange={(e) => setQtdDraft((d) => ({ ...d, [p.key]: e.target.value.replace(/[^0-9.,]/g, "") }))} /></div>
                                : <div className="ac-stat"><span>Quantidade</span><b className="mono" title={fmtQty(p.qty)}>{fmtQty(p.qty)}</b></div>}
                              <div className="ac-stat"><span>Preço médio ({p.usd ? "US$" : "R$"})</span><MoneyInput className="cell-input ac-input pm-in" aria-label={"Preço médio de " + p.description} value={pmDraft[p.key] !== undefined ? pmDraft[p.key] : Math.round(p.avg * 100) / 100} onChange={(v) => setPmDraft((d) => ({ ...d, [p.key]: v }))} /></div>
                              <div className="ac-stat"><span>Cotação ({p.usd ? "US$" : "R$"})</span>{quoteInput}</div>
                            </>
                          ) : (
                            <>
                              {ehRendaFixa(p.category) && ajustarInvestido
                                ? <div className="ac-stat"><span>Valor investido (R$)</span><MoneyInput className="cell-input ac-input pm-in" aria-label={"Valor investido em " + p.description} value={pmDraft[p.key] !== undefined ? pmDraft[p.key] : Math.round(p.cost * 100) / 100} onChange={(v) => setPmDraft((d) => ({ ...d, [p.key]: v }))} /></div>
                                : <div className="ac-stat"><span>Investido</span><b className="mono">{fmtBRL(p.cost)}</b></div>}
                              {!ehRendaFixa(p.category) && <div className="ac-stat"><span>Valor atual ({p.usd ? "US$" : "R$"})</span>{quoteInput}</div>}
                              {ehRendaFixa(p.category) && <RfSaldo p={p} cotacoes={cotacoes} registrarSaldoRF={registrarSaldoRF} configRF={configRF} ajustarInvestido={ajustarInvestido} />}
                            </>
                          )}
                          {!ehRendaFixa(p.category) && <div className="ac-stat"><span>Resultado</span><b className="mono" style={hasQuote ? { color: p.profit >= 0 ? "var(--verde-t)" : "var(--brick)" } : null}>{hasQuote ? sgn(p.profit) + " " + fmtBRL(Math.abs(p.profit)) : "—"}</b></div>}
                        </div>
                        {ehRendaFixa(p.category) && ajustarInvestido && pmDraft[p.key] !== undefined && Math.abs((Number(pmDraft[p.key]) || 0) - Math.round(p.cost * 100) / 100) >= 0.005 && (
                          <div className="pm-bar" data-inv-bar>
                            <p>{Number(pmDraft[p.key]) >= 0 ? <>O valor investido passa de {fmtBRL(p.cost)} para <b>{fmtBRL(Number(pmDraft[p.key]))}</b>.</> : "Digite um valor."}</p>
                            <div className="pm-btns">
                              <button type="button" className="btn btn-primary sm" data-inv-salvar onClick={() => { if (ajustarInvestido(p, pmDraft[p.key])) { setPmDraft((d) => { const n = { ...d }; delete n[p.key]; return n; }); avisar("Valor investido atualizado"); } }}>Salvar valor</button>
                              <button type="button" className="btn btn-ghost sm" onClick={() => setPmDraft((d) => { const n = { ...d }; delete n[p.key]; return n; })}>Cancelar</button>
                            </div>
                            <small>Corrige a carteira inicial. Não conta como aporte nem mexe no seu caixa.</small>
                          </div>
                        )}
                        {p.isQty && ajustarQtd && qtdDraft[p.key] !== undefined && Math.abs(numQtd(qtdDraft[p.key], p.usd || p.category === "Cripto") - p.qty) > 1e-9 && (() => { const nq = numQtd(qtdDraft[p.key], p.usd || p.category === "Cripto"), mo = p.usd ? fmtUSD : fmtBRL, av = p.usd ? p.avgUsd : p.avg, limpa = () => setQtdDraft((d) => { const n = { ...d }; delete n[p.key]; return n; }); return (
                          <div className="pm-bar" data-qtd-bar>
                            <p>{String(qtdDraft[p.key]).trim() !== "" && nq >= 0 ? <>Quantidade passa de {fmtQty(p.qty)} para <b>{fmtQty(nq)}</b>. O preço médio continua {mo(av)}; total investido fica {mo(nq * av)}.</> : "Digite a quantidade."}</p>
                            <div className="pm-btns">
                              <button type="button" className="btn btn-primary sm" data-qtd-salvar disabled={String(qtdDraft[p.key]).trim() === ""} onClick={() => { if (ajustarQtd(p, qtdDraft[p.key])) limpa(); }}>Salvar quantidade</button>
                              <button type="button" className="btn btn-ghost sm" onClick={limpa}>Cancelar</button>
                            </div>
                            <small>Use para igualar à corretora. Não conta como compra ou venda e não mexe no seu caixa.</small>
                          </div>); })()}
                        {p.isQty && pmDraft[p.key] !== undefined && Math.abs((Number(pmDraft[p.key]) || 0) - Math.round(p.avg * 100) / 100) >= 0.005 && (
                          <div className="pm-bar" data-pm-bar>
                            <p>{Number(pmDraft[p.key]) > 0 ? <>Preço médio passa de {(p.usd ? fmtUSD : fmtBRL)(p.avg)} para <b>{(p.usd ? fmtUSD : fmtBRL)(Number(pmDraft[p.key]))}</b>. Total investido fica {(p.usd ? fmtUSD : fmtBRL)(Number(pmDraft[p.key]) * p.qty)}.</> : "Digite um preço maior que zero."}</p>
                            <div className="pm-btns">
                              <button type="button" className="btn btn-primary sm" data-pm-salvar disabled={!(Number(pmDraft[p.key]) > 0)} onClick={() => { if (adjustAvg(p, pmDraft[p.key])) setPmDraft((d) => { const n = { ...d }; delete n[p.key]; return n; }); }}>Salvar preço médio</button>
                              <button type="button" className="btn btn-ghost sm" onClick={() => setPmDraft((d) => { const n = { ...d }; delete n[p.key]; return n; })}>Cancelar</button>
                            </div>
                            <small>Use para igualar ao preço médio da corretora. Não mexe no seu caixa. Para desfazer, apague o ajuste em Lançamentos.</small>
                          </div>
                        )}
                        {(p.category === "Ações" || p.category === "FII") && !p.usd && p.isQty && <button type="button" className="btn anl-btn" data-analise={p.description} onClick={() => setAnalise(p)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></svg>Análise completa<svg className="anl-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg></button>}
                        {ehRendaFixa(p.category) && p.category !== "Fundos" && estimarRF && <RfRende p={p} onEstimar={estimarRF} />}
                        <div className="ac-foot">
                          <span>{pctOf(p.value)} da carteira</span>
                          {mark && <span className={`qmark ${mark}`}>{mark === "ok" ? "cotação atualizada" : mark === "token" ? "atualiza com a conta" : "sem retorno"}</span>}
                        </div>
                        </>)}
                        {open && (
                          <div className="ac-more">
                            {p.isQty && <div className="kv-line"><span>Quantidade</span><b className="mono">{fmtQty(p.qty)}</b></div>}
                            {p.usd ? <>
                              <div className="kv-line"><span>Investido em dólar</span><b className="mono">{fmtUSD(p.costUsd)}</b></div>
                              <div className="kv-line"><span>Custo em reais<small className="kv-sub">{p.semFx ? "buscando o dólar do dia da compra…" : "pelo dólar do dia de cada compra (média " + fmtBRL(p.fxMedio).replace("R$", "R$ ") + ")"}</small></span><b className="mono">{fmtBRL(p.cost)}</b></div>
                              <div className="kv-line"><span>Valor hoje<small className="kv-sub">dólar de hoje {fmtBRL(p.fx)}</small></span><b className="mono">{fmtBRL(p.value)}</b></div>
                              {p.cotacao > 0 && <div className="kv-line"><span>Ganho do ativo (em dólar)</span><b className="mono" style={{ color: p.profitUsd >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sgn(p.profitUsd)} {fmtUSD(Math.abs(p.profitUsd))}</b></div>}
                              <div className="kv-line"><span>Imposto sobre o ganho<small className="kv-sub">15% na declaração anual, sem a isenção de R$ 20 mil das ações brasileiras</small></span><b className="mono">15%</b></div>
                              {!p.semFx && <div className="kv-line"><span>Efeito do dólar</span><b className="mono" style={{ color: p.efeitoCambio >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sgn(p.efeitoCambio)} {fmtBRL(Math.abs(p.efeitoCambio))}</b></div>}
                            </> : <div className="kv-line"><span>Total investido</span><b className="mono">{fmtBRL(p.cost)}</b></div>}
                            {!ehRendaFixa(p.category) && <div className="kv-line"><span>Valor atual</span><b className="mono">{fmtBRL(p.value)}</b></div>}
                            {Math.abs(p.realized) > 0.005 && <div className="kv-line"><span>{ehRendaFixa(p.category) ? "Ganho já resgatado" : "Resultado de vendas"}</span><b className="mono" style={{ color: p.realized >= 0 ? "var(--verde-t)" : "var(--brick)" }}>{sgn(p.realized)} {fmtBRL(Math.abs(p.realized))}</b></div>}
                            <div className="ac-hist-title">{hist.length} {hist.length === 1 ? "lançamento" : "lançamentos"}</div>
                            {hist.map((i) => {
                              const sell = i.tipo === "venda" || Number(i.amount) < 0;
                              if (i.tipo === "ajuste" && i.saldoRF !== undefined) return (
                                <div key={i.id} className="ac-hist" data-saldo>
                                  <span className="ah-date">{fmtDatePt(i.date)}</span>
                                  <span className="ah-kind" style={{ color: "var(--text-dim)" }}>{Number(i.saldoRF) > 0 ? "Saldo informado" : i.rende !== undefined ? "Rendimento estimado" : "Vencimento"}</span>
                                  <span className="ah-qty mono">{Number(i.saldoRF) > 0 || i.rende === undefined ? (i.venc ? "vence " + fmtDatePt(i.venc) : "") : rendeOk(i.rende) ? rendeTxt(i.rende) : "desligado"}</span>
                                  <b className="mono">{Number(i.saldoRF) > 0 ? fmtBRL(i.saldoRF) : ""}</b>
                                </div>
                              );
                              if (i.tipo === "ajuste") return (
                                <div key={i.id} className="ac-hist" data-ajuste>
                                  <span className="ah-date">{fmtDatePt(i.date)}</span>
                                  <span className="ah-kind" style={{ color: "var(--text-dim)" }}>{i.qtyAj ? "Ajuste da quantidade" : ehRendaFixa(i.category) ? "Ajuste do valor investido" : "Ajuste do preço médio"}</span>
                                  <span className="ah-qty mono">{i.qtyAj ? (i.qtyAj > 0 ? "+" : "−") + fmtQty(Math.abs(i.qtyAj)) : "para " + (invCatMeta(i.category).moeda === "USD" ? fmtUSD : fmtBRL)(i.price)}</span>
                                  <b className="mono">{Number(i.ajuste) >= 0 ? "+" : "−"} {(invCatMeta(i.category).moeda === "USD" ? fmtUSD : fmtBRL)(Math.abs(i.ajuste))}</b>
                                </div>
                              );
                              return (
                                <div key={i.id} className="ac-hist">
                                  <span className="ah-date">{fmtDatePt(i.date)}</span>
                                  <span className="ah-kind" style={{ color: i.posicaoInicial ? "var(--text-dim)" : sell ? "var(--brick)" : "var(--verde-t)" }}>{i.posicaoInicial ? "Posição inicial" : sell ? "Venda" : "Compra"}</span>
                                  <span className="ah-qty mono">{i.qty > 0 ? `${fmtQty(i.qty)} × ${fmtBRL(i.price)}` : ""}</span>
                                  <b className="mono">{fmtBRL(Math.abs(i.amount))}</b>
                                </div>
                              );
                            })}
                            <div className="ac-actions">
                              <button className="btn btn-primary sm" onClick={() => startTrade(p, "compra")}>Comprar mais</button>
                              <button className="btn btn-ghost sm" onClick={() => startTrade(p, "venda")}>Vender</button>
                              {removerAtivo && <button type="button" className="btn btn-ghost sm ac-tirar" data-remover={p.description} onClick={() => setTirar(tirar === p.key ? null : p.key)}><IconTrash size={15} />Remover</button>}
                            </div>
                            {removerAtivo && tirar === p.key && (
                              <div className="pm-bar ac-tirar-bar" data-remover-bar>
                                <p>Tirar <b>{p.description}</b> da carteira? {hist.length === 1 ? "O lançamento dele é apagado" : `Os ${hist.length} lançamentos dele são apagados`}. Não conta como venda nem mexe no seu caixa.</p>
                                <div className="pm-btns">
                                  <button type="button" className="btn sm ac-tirar-ok" data-remover-ok onClick={() => { setTirar(null); setOpenKey(null); removerAtivo(p); }}>Remover da carteira</button>
                                  <button type="button" className="btn btn-ghost sm" onClick={() => setTirar(null)}>Cancelar</button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                  {!todas && <button type="button" className="cl-more" onClick={() => setCatsTodas((p) => ({ ...p, [g.cat]: true }))}>Ver os {g.items.length} ativos</button>}
                </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* ---------- LANÇAMENTOS ---------- */}
      {tab === "lancamentos" && (
        <div className="card flush">
          <div className="card-head pad"><h3 className="card-title">Histórico de lançamentos</h3><span className="card-note">{investments.length} {investments.length === 1 ? "lançamento" : "lançamentos"}</span></div>
          {investments.length === 0 ? <Vazio ic="lista" titulo="Nenhum lançamento ainda" acao="Novo investimento" onAcao={abrirNovo} /> : (
            <div className="table-wrap">
              <table className="tbl tbl-inv">
                <thead><tr><th>Data</th><th>Ativo</th><th>Tipo</th><th className="num hide-sm">Qtd.</th><th className="num hide-sm">Preço</th><th className="num">Total</th><th /></tr></thead>
                <tbody>
                  {[...investments].sort((a, b) => b.date.localeCompare(a.date)).map((i) => {
                    const sell = i.tipo === "venda" || Number(i.amount) < 0;
                    return (
                      <tr key={i.id}>
                        <td>{fmtDatePt(i.date).slice(0, 5)}<span className="cell-sub">{i.date.slice(0, 4)}</span></td>
                        <td className="grow"><b>{i.description}</b><span className="cell-sub">{i.category}</span></td>
                        <td><span className={`badge ${i.posicaoInicial || i.tipo === "ajuste" ? "" : sell ? "badge-pending" : "badge-paid"}`} style={{ cursor: "default" }}>{i.tipo === "ajuste" ? (i.saldoRF !== undefined ? (Number(i.saldoRF) > 0 ? "Saldo informado" : i.rende !== undefined ? "Rendimento estimado" : "Vencimento") : i.qtyAj ? "Ajuste de quantidade" : ehRendaFixa(i.category) ? "Ajuste do valor investido" : "Ajuste de preço médio") : i.posicaoInicial ? "Posição inicial" : sell ? "Venda" : "Compra"}</span></td>
                        <td className="num mono hide-sm">{i.qty > 0 ? Number(i.qty) : "—"}</td>
                        <td className="num mono hide-sm">{i.saldoRF !== undefined ? "—" : i.qty > 0 || i.tipo === "ajuste" ? (invCatMeta(i.category).moeda === "USD" ? fmtUSD(i.price) : fmtBRL(i.price)) : "—"}</td>
                        <td className="num mono" style={{ color: sell ? "var(--brick)" : "var(--text)" }}>{i.saldoRF !== undefined ? (Number(i.saldoRF) > 0 ? fmtBRL(i.saldoRF) : i.rende !== undefined ? (rendeOk(i.rende) ? rendeTxt(i.rende) : "desligado") : "—") : i.tipo === "ajuste" ? (Number(i.ajuste) >= 0 ? "+ " : "− ") + (invCatMeta(i.category).moeda === "USD" ? fmtUSD : fmtBRL)(Math.abs(i.ajuste)) : (invCatMeta(i.category).moeda === "USD" ? fmtUSD : fmtBRL)(Math.abs(i.amount))}{vendaDe[i.id] && (() => { const r = vendaDe[i.id]; if (r.sem && !(r.custo > 0)) return <span className="cell-sub vd-lanc">falta o preço de compra</span>; const pcv = r.custo > 0 ? (r.lucro / r.custo) * 100 : 0; return <span className={`cell-sub vd-lanc ${r.lucro >= 0 ? "up" : "down"}`}>{r.lucro >= 0 ? "lucro " : "prejuízo "}{(r.usd ? fmtUSD : fmtBRL)(Math.abs(r.lucro))} ({(pcv >= 0 ? "+" : "−") + Math.abs(pcv).toFixed(1).replace(".", ",")}%)</span>; })()}</td>
                        <td className="num"><button className="btn-icon" aria-label={"Apagar lançamento de " + i.description} onClick={() => setApagarInv(i)}><IconTrash size={15} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---------- EVOLUÇÃO ---------- */}
      {tab === "vendas" && <VendasTab vendas={vendasRes} viewYear={viewYear} viewMonth={viewMonth} onNovo={() => { setTipo("venda"); abrirNovo(); }} />}
      {tab === "dividendos" && <DividendosTab mesTopo={viewYear + "-" + String(viewMonth + 1).padStart(2, "0")} desk={desk} inicio={provInicio} lista={proventos} positions={positions} nosRecebimentos={provNosRec} setNosRecebimentos={setProvNosRec} meta={provMeta} setMeta={setProvMeta} tirar={tirarProvento} foraN={provForaN} voltarFora={voltarProventos} onNovo={abrirNovo} />}
      {tab === "evolucao" && positions.length > 0 && <PatrimonioCard modo="comparar" cot={cotacoes} hist={Array.isArray(cotacoes.__hist) ? cotacoes.__hist : []} investments={investments} totalValue={totalValue} totalBought={totalBought} totalSold={totalSold} />}
      {tab === "evolucao" && desk && positions.length > 0 && <RentMensal investments={investments} hist={Array.isArray(cotacoes.__hist) ? cotacoes.__hist : []} totalValue={totalValue} totalBought={totalBought} totalSold={totalSold} />}
      {tab === "evolucao" && (
        <div>
          <div className="card">
            <div className="card-head"><h3 className="card-title">Aportes líquidos</h3><RangeTabs value={chartMonths} onChange={setChartMonths} /></div>
            <SvgBarChart data={investmentsHistory12} height={200} color={GOLD} negativeColor={BRICK} signed valueKey="aporte" />
          </div>
        </div>
      )}
    </div>
  );
}

export default InvestmentsTab;
