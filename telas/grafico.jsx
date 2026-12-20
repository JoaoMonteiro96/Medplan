// Gráfico técnico da Análise completa (20/12/2026): linha, velas ou Heikin-Ashi, médias, Bollinger, suporte e resistência,
// Fibonacci, canal, HiLo, linhas da pessoa e os indicadores de baixo (volume, IFR, MACD, estocástico, ADX, ATR, OBV).
// Só desenha e mostra números: não diz "compre" nem "venda" (regras da CVM). As contas ficam em tecnica.mjs.
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { MONTHS_ABBR_PT, DISCRETO, fmtBRL, comCentavos, useVoltar, useArrasto, saiuDoGrafico, lsGet, lsSet, vibrar } from "../app.jsx";
import * as T from "./tecnica.mjs";

const CHAVE = "mediplan-grafico", CHAVE_LINHAS = "mediplan-grafico-linhas";
const PADRAO = {
  tipo: "linha", cada: "auto", log: false, visto: false,
  mm: [{ on: false, n: 9, e: false }, { on: false, n: 21, e: false }, { on: false, n: 50, e: false }, { on: false, n: 200, e: false }],
  boll: { on: false, n: 20, k: 2 }, sr: { on: false, q: 2 }, fibo: { on: false }, canal: { on: false }, hilo: { on: false, n: 8 }, m52: { on: false }, pm: { on: true },
  vol: { on: false, n: 20 }, ifr: { on: false, n: 14 }, macd: { on: false, r: 12, l: 26, s: 9 }, est: { on: false, n: 14, k: 3, d: 3 }, adx: { on: false, n: 14 }, atr: { on: false, n: 14 }, obv: { on: false },
};
const SOBRE = ["boll", "sr", "fibo", "canal", "hilo", "m52"], BAIXO = ["vol", "ifr", "macd", "est", "adx", "atr", "obv"];
// os mais usados (20/12/2026, pedido do João: "os mais usados para tomada de decisão e que não deixe poluído"):
// duas médias (9 e 21), suporte e resistência, volume e IFR. O resto fica a um toque, na janela Indicadores.
const essencial = (c) => ({ ...c, mm: c.mm.map((m, i) => ({ ...m, on: i < 2 })), sr: { ...c.sr, on: true }, vol: { ...c.vol, on: true }, ifr: { ...c.ifr, on: true } });
const temAvancado = (c) => c.mm[2].on || ["fibo", "canal", "hilo", "m52", "est", "adx", "atr", "obv"].some((k) => c[k].on) || c.tipo === "heikin" || c.cada !== "auto" || !!c.log;
// Gráfico simples (só a linha, como era) ou com análise gráfica: escolhido em Configurações › Aparência.
// Sem escolha: quem já usou as velas neste aparelho fica na análise; os outros, no simples.
const SEM_LINHAS = { h: [], t: [] };
const CHAVE_MODO = "mediplan-grafico-modo";
export function modoGrafico() {
  const m = lsGet(CHAVE_MODO); if (m === "simples" || m === "analise") return m;
  try { const g = JSON.parse(lsGet(CHAVE) || "null"); if (g && (g.visto || (g.tipo && g.tipo !== "linha"))) return "analise"; } catch (e) {}
  return "simples";
}
function lerCfg() {
  let g = null; try { g = JSON.parse(lsGet(CHAVE) || "null"); } catch (e) {}
  const c = JSON.parse(JSON.stringify(PADRAO));
  if (!g || typeof g !== "object") return c;
  ["tipo", "cada", "log", "visto"].forEach((k) => { if (typeof g[k] === typeof c[k]) c[k] = g[k]; });
  if (Array.isArray(g.mm)) c.mm = c.mm.map((m, i) => ({ ...m, ...(g.mm[i] && typeof g.mm[i] === "object" ? g.mm[i] : {}) }));
  [...SOBRE, ...BAIXO, "pm"].forEach((k) => { if (g[k] && typeof g[k] === "object") c[k] = { ...c[k], ...g[k] }; });
  if (!["linha", "velas", "heikin"].includes(c.tipo)) c.tipo = "linha";
  // 20/12/2026 (pedido do João: "só o que é mais usado"): a gaveta de extras saiu; o que estava ligado nela desliga
  if (c.tipo === "heikin") c.tipo = "velas";
  c.cada = "auto"; c.log = false; c.mm[2].on = false;
  ["fibo", "canal", "hilo", "m52", "est", "adx", "atr", "obv"].forEach((k) => { c[k].on = false; });
  return c;
}
function lerLinhas(t) {
  try { const g = JSON.parse(lsGet(CHAVE_LINHAS) || "{}")[t]; return { h: Array.isArray(g && g.h) ? g.h.filter((x) => x > 0) : [], t: Array.isArray(g && g.t) ? g.t.filter((x) => x && x.d1 && x.d2) : [] }; } catch (e) { return { h: [], t: [] }; }
}
function gravarLinhas(t, l) {
  try { const g = JSON.parse(lsGet(CHAVE_LINHAS) || "{}"); if (l.h.length || l.t.length) g[t] = l; else delete g[t]; lsSet(CHAVE_LINHAS, JSON.stringify(g)); } catch (e) {}
}

// o que cada coisa é (aparece ao tocar no nome). Só explica a conta; não diz o que fazer com ela.
const EXPLICA = {
  mm: "Média do fechamento das últimas barras. A simples dá o mesmo peso a todas; a exponencial dá mais peso às mais novas.",
  boll: "Uma média com duas faixas, a alguns desvios-padrão dela. As faixas abrem quando o preço oscila mais e fecham quando oscila menos.",
  sr: "Topos e fundos do período: preços em que o papel bateu e voltou. Abaixo do preço de hoje chama suporte; acima, resistência. É uma conta sobre o que já aconteceu, não uma previsão.",
  fibo: "Divide a distância entre o fundo e o topo do período em 23,6%, 38,2%, 50%, 61,8% e 78,6%.",
  canal: "A reta que melhor acompanha os fechamentos do período e duas paralelas, a 2 desvios dela.",
  hilo: "Média das máximas e das mínimas das últimas barras. A linha fica abaixo do preço enquanto ele fecha acima da média das máximas, e acima quando fecha abaixo da média das mínimas.",
  m52: "O preço mais alto e o mais baixo dos últimos 12 meses.",
  pm: "O preço médio que você pagou, pelos seus lançamentos.",
  vol: "Quantas ações ou cotas foram negociadas em cada barra, com a média das últimas.",
  ifr: "Índice de força relativa (RSI): compara as altas e as quedas das últimas barras, de 0 a 100. As linhas marcam 30 e 70.",
  macd: "Diferença entre duas médias exponenciais (rápida e lenta), a média dessa diferença (sinal) e as barras da distância entre as duas.",
  est: "Onde o fechamento está entre a mínima e a máxima das últimas barras, de 0 a 100. As linhas marcam 20 e 80.",
  adx: "Mede a força do movimento, sem dizer a direção, de 0 a 100. +DI e −DI mostram o lado das altas e o das quedas.",
  atr: "Quanto o preço costuma andar por barra, em reais, na média das últimas.",
  obv: "Soma o volume das barras de alta e tira o das barras de queda.",
  heikin: "Velas calculadas pela média de cada barra com a anterior. O desenho fica mais liso; o preço de verdade aparece na leitura.",
  log: "Na escala logarítmica, a mesma distância no gráfico é a mesma variação em %.",
};

const n2 = (v, d = 2) => (DISCRETO ? "••" : v === null || v === undefined || !isFinite(v) ? "—" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }));
const fmtVol = (v) => { if (v === null || v === undefined || !isFinite(v)) return "—"; const a = Math.abs(v), s = v < 0 ? "−" : ""; return s + (a >= 1e9 ? n2(a / 1e9, 1) + " bi" : a >= 1e6 ? n2(a / 1e6, 1) + " mi" : a >= 1e3 ? n2(a / 1e3, 0) + " mil" : n2(a, 0)); };
const fmtVolC = (v) => { if (v === null || v === undefined || !isFinite(v)) return "—"; const a = Math.abs(v), s = v < 0 ? "−" : "", c = (x) => n2(x, x < 10 ? 1 : 0); return s + (a >= 1e9 ? c(a / 1e9) + " bi" : a >= 1e6 ? c(a / 1e6) + " mi" : a >= 1e3 ? c(a / 1e3) + " mil" : n2(a, 0)); };
const pct = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2).replace(".", ",") + "%";
const FAIXAS = { "1M": 31, "3M": 92, "6M": 183, "12M": 366, "2A": 731, "5A": 1830 };
const TXT_FAIXA = { "1M": "no último mês", "3M": "nos últimos 3 meses", "6M": "nos últimos 6 meses", "12M": "nos últimos 12 meses", "2A": "nos últimos 2 anos", "5A": "nos últimos 5 anos" };

function useLarguraDe(ini = 300) {
  const ref = useRef(null); const [w, setW] = useState(ini);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const mede = () => { const x = Math.round(el.getBoundingClientRect().width); if (x > 0) setW((o) => (Math.abs(x - o) > 1 ? x : o)); };
    mede();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(mede); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// campo de número pequeno (período de uma média, por exemplo): só grava quando o valor é válido
function Num({ rot, valor, min, max, passo = 1, onChange, id }) {
  const [txt, setTxt] = useState(String(valor).replace(".", ","));
  useEffect(() => { setTxt(String(valor).replace(".", ",")); }, [valor]);
  const muda = (s) => { setTxt(s); const v = Number(String(s).replace(",", ".")); if (isFinite(v) && v >= min && v <= max && (passo < 1 || Number.isInteger(v))) onChange(v); };
  return <label className="gt-num"><span>{rot}</span><input type="text" inputMode={passo < 1 ? "decimal" : "numeric"} data-gt-num={id} value={txt} onChange={(e) => muda(e.target.value)} onBlur={() => setTxt(String(valor).replace(".", ","))} aria-label={rot} /></label>;
}

const ExpCtx = React.createContext([null, () => {}]);
function Op({ id, chave = id, nome, on, liga, cor, children }) {
  const [exp, setExp] = React.useContext(ExpCtx);
  const ab = exp === id;
  return (
    <div className={"gt-op" + (on ? " on" : "") + (ab ? " ab" : "")} data-gt-op={id}>
      <div className="gt-op-l">
        <button type="button" className="gt-op-n" aria-expanded={ab} onClick={() => setExp(ab ? null : id)}>{cor && <i className={"gt-cor " + cor} aria-hidden="true" />}<span>{nome}</span><svg className="gt-seta" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
        <button type="button" role="switch" aria-checked={!!on} aria-label={nome} className="gt-sw" onClick={liga}><i /></button>
      </div>
      {ab && <p className="gt-op-x">{EXPLICA[chave]}</p>}
      {ab && children && <div className="gt-op-p">{children}</div>}
    </div>);
}

function IndicadoresSheet({ cfg, muda, onClose, temPm, temVol, linhas, apagarLinha, apagarTodas, padrao }) {
  useVoltar(true, onClose);
  const [exp, setExp] = useState(null);
  useEffect(() => { const k = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); }, []);
  const seg = (itens, ativo, pick, id) => <div className="gt-seg" role="tablist" data-gt-seg={id}>{itens.map(([k, r]) => <button key={String(k)} type="button" role="tab" aria-selected={ativo === k} className={ativo === k ? "on" : ""} data-v={String(k)} onClick={() => pick(k)}>{r}</button>)}</div>;
  const obj = (k, p) => muda({ [k]: { ...cfg[k], ...p } });
  const mm = (i, p) => muda({ mm: cfg.mm.map((m, j) => (j === i ? { ...m, ...p } : m)) });
  const nLinhas = linhas.h.length + linhas.t.length;
  const opMM = (i) => { const m = cfg.mm[i]; return (
    <Op key={i} id={"mm" + i} chave="mm" nome={"Média de " + m.n + (m.e ? " (exponencial)" : "")} cor={"gc-" + (i + 1)} on={m.on} liga={() => mm(i, { on: !m.on })}>
      <Num rot="Barras" id={"mm" + i} valor={m.n} min={2} max={400} onChange={(v) => mm(i, { n: v })} />
      {seg([[false, "Simples"], [true, "Exponencial"]], !!m.e, (v) => mm(i, { e: v }), "mm" + i)}
    </Op>); };
  return (
    <div className="sheet-backdrop gt-fundo" onClick={onClose}>
      <div className="sheet gt-sheet" role="dialog" aria-modal="true" aria-label="Indicadores do gráfico" id="gt-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="gt-sh-top"><div className="sheet-title" style={{ margin: 0, padding: 0 }}>Indicadores</div><button type="button" className="link-btn" id="gt-padrao" onClick={() => { padrao(); setExp(null); }}>Só os mais usados</button><button type="button" className="btn sm" id="gt-pronto" onClick={onClose}>Pronto</button></div>
        <ExpCtx.Provider value={[exp, setExp]}><div className="gt-sh-rol">
          <h4 className="gt-sec">Mais usados</h4>
          <div className="gt-cx" id="gt-usados">
            {[0, 1, 3].map(opMM)}
            <Op id="sr" nome="Suporte e resistência" cor="gc-s" on={cfg.sr.on} liga={() => obj("sr", { on: !cfg.sr.on })}>
              <span className="gt-rot">De cada lado</span>{seg([[1, "1"], [2, "2"], [3, "3"]], cfg.sr.q, (v) => obj("sr", { q: v }), "sr")}
            </Op>
            {temVol && <Op id="vol" nome="Volume" on={cfg.vol.on} liga={() => obj("vol", { on: !cfg.vol.on })}>
              <Num rot="Média de" id="vol-n" valor={cfg.vol.n} min={2} max={200} onChange={(v) => obj("vol", { n: v })} />
            </Op>}
            <Op id="ifr" nome="IFR (força relativa)" on={cfg.ifr.on} liga={() => obj("ifr", { on: !cfg.ifr.on })}>
              <Num rot="Barras" id="ifr-n" valor={cfg.ifr.n} min={2} max={100} onChange={(v) => obj("ifr", { n: v })} />
            </Op>
            <Op id="macd" nome="MACD" on={cfg.macd.on} liga={() => obj("macd", { on: !cfg.macd.on })}>
              <Num rot="Rápida" id="macd-r" valor={cfg.macd.r} min={2} max={100} onChange={(v) => obj("macd", { r: v })} />
              <Num rot="Lenta" id="macd-l" valor={cfg.macd.l} min={3} max={200} onChange={(v) => obj("macd", { l: v })} />
              <Num rot="Sinal" id="macd-s" valor={cfg.macd.s} min={2} max={100} onChange={(v) => obj("macd", { s: v })} />
            </Op>
            <Op id="boll" nome="Bandas de Bollinger" cor="gc-b" on={cfg.boll.on} liga={() => obj("boll", { on: !cfg.boll.on })}>
              <Num rot="Barras" id="boll-n" valor={cfg.boll.n} min={5} max={200} onChange={(v) => obj("boll", { n: v })} />
              <Num rot="Desvios" id="boll-k" valor={cfg.boll.k} min={0.5} max={4} passo={0.1} onChange={(v) => obj("boll", { k: v })} />
            </Op>
            {temPm && <Op id="pm" nome="Seu preço médio" cor="gc-p" on={cfg.pm.on} liga={() => obj("pm", { on: !cfg.pm.on })} />}
          </div>
          {nLinhas > 0 && <>
            <h4 className="gt-sec">Suas linhas</h4>
            <div className="gt-cx" id="gt-linhas">
              {linhas.h.map((v, i) => <div key={"h" + i} className="gt-lin"><span>Preço {n2(v)}</span><button type="button" className="link-btn" data-gt-apaga={"h" + i} onClick={() => apagarLinha("h", i)}>Apagar</button></div>)}
              {linhas.t.map((x, i) => <div key={"t" + i} className="gt-lin"><span>Tendência · {x.d1.slice(8)}/{x.d1.slice(5, 7)} a {x.d2.slice(8)}/{x.d2.slice(5, 7)}</span><button type="button" className="link-btn" data-gt-apaga={"t" + i} onClick={() => apagarLinha("t", i)}>Apagar</button></div>)}
              {nLinhas > 1 && <div className="gt-lin"><span /><button type="button" className="link-btn" id="gt-apaga-todas" onClick={apagarTodas}>Apagar todas</button></div>}
            </div>
          </>}
        </div></ExpCtx.Provider>
      </div>
    </div>);
}

const Ic = ({ d, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const IC_IND = <><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>;
const IC_DES = <><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" /><path d="M14 7l3 3" /></>;
const IC_CHEIA = <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />;
const IC_SAIR = <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />;

// painel de baixo (volume, IFR, MACD...): usa a mesma régua de datas do gráfico de cima (g)
function Painel({ g, id, titulo, valor, min, max, refs = [], linhasP = [], barras = null, fmt = (v) => n2(v, 0) }) {
  const { w, altP, ini, fim, X, larg, arr, mira } = g;
  const f = max - min || 1, Yp = (v) => 4 + (altP - 8) * (1 - (v - min) / f);
  const path = (a) => { let d = "", on = false; for (let i = ini; i < fim; i++) { const v = a[i]; if (v === null || v === undefined) { on = false; continue; } d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Yp(v).toFixed(1); on = true; } return d; };
  const bs = []; if (barras) for (let i = ini; i < fim; i++) { const v = barras.v[i]; if (v === null || v === undefined) continue; const y0 = Yp(Math.max(0, min)), y1 = Yp(v); bs.push(<rect key={i} x={X(i) - larg / 2} y={Math.min(y0, y1)} width={larg} height={Math.max(0.5, Math.abs(y1 - y0))} className={barras.cls(i)} />); }
  return (
    <div className="gt-painel" data-gt-painel={id}>
      <div className="gt-p-plot">
        <svg viewBox={`0 0 ${w} ${altP}`} width={w} height={altP} {...arr} style={{ ...arr.style, height: altP }}>
          {refs.map((r) => <line key={r} x1="0" x2={w} y1={Yp(r)} y2={Yp(r)} className="gt-ref" />)}
          {bs}
          {linhasP.map((l, k) => <path key={k} d={path(l.a)} className={"gt-l " + l.cls} fill="none" />)}
          {mira !== null && <line x1={X(mira)} x2={X(mira)} y1="0" y2={altP} className="gt-mira" />}
        </svg>
        <span className="gt-p-tit">{titulo}{valor && <b className="mono">{valor}</b>}</span>
      </div>
      <div className="gt-p-eixo" aria-hidden="true">{(refs.length ? refs : [max, min]).map((r, k) => <span key={k} className="mono" style={{ top: Math.max(7, Math.min(altP - 7, Yp(r))) }}>{fmt(r)}</span>)}</div>
    </div>);
}

function GraficoTecnico({ t, serie, faixa, setFaixa, temLongo, pm = 0, vivo, horaViva, temLogin, hoje }) {
  const [cfg0, setCfg] = useState(lerCfg);
  const simples = useMemo(() => modoGrafico() === "simples", []);
  const cfg = useMemo(() => (simples ? { ...JSON.parse(JSON.stringify(PADRAO)), pm: { on: false } } : cfg0), [simples, cfg0]);
  const [ativo, setAtivo] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState(false);
  const [modo, setModo] = useState(null); // null | "h" (linha de preço) | "t" (tendência)
  const [p1, setP1] = useState(null);
  const [cheia, setCheia] = useState(false);
  const [linhas0, setLinhas] = useState(() => lerLinhas(t));
  const linhas = simples ? SEM_LINHAS : linhas0;
  const [altJ, setAltJ] = useState(typeof window !== "undefined" ? window.innerHeight : 800);
  const [refPlot, w] = useLarguraDe(300);
  const refSec = useRef(null); const [resto, setResto] = useState(300);
  useEffect(() => { setLinhas(lerLinhas(t)); setAtivo(null); setModo(null); setP1(null); }, [t]);
  useVoltar(cheia, () => setCheia(false));
  useEffect(() => {
    const el = refPlot.current; if (!el) return;
    let d0 = 0, z0 = 0;
    const dist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const ini = (e) => { if (e.touches.length === 2) { d0 = dist(e); z0 = zoomRef.current.diasVis; e.preventDefault(); } };
    const mov = (e) => { if (e.touches.length === 2 && d0 > 0) { e.preventDefault(); const d = dist(e); if (d > 8) porZoom(z0 * (d0 / d)); } };
    const fim = (e) => { if (e.touches.length < 2 && d0) { d0 = 0; setTimeout(() => setAtivo(null), 60); } };
    const roda = (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); porZoom(zoomRef.current.diasVis * (e.deltaY > 0 ? 1.15 : 0.87)); };
    el.addEventListener("touchstart", ini, { passive: false }); el.addEventListener("touchmove", mov, { passive: false });
    el.addEventListener("touchend", fim); el.addEventListener("touchcancel", fim); el.addEventListener("wheel", roda, { passive: false });
    return () => { el.removeEventListener("touchstart", ini); el.removeEventListener("touchmove", mov); el.removeEventListener("touchend", fim); el.removeEventListener("touchcancel", fim); el.removeEventListener("wheel", roda); };
  }, [refPlot.current]);
  useEffect(() => {
    if (!cheia) return;
    const k = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); setCheia(false); } }, r = () => setAltJ(window.innerHeight);
    window.addEventListener("keydown", k, true); window.addEventListener("resize", r); r();
    return () => { window.removeEventListener("keydown", k, true); window.removeEventListener("resize", r); };
  }, [cheia]);
  const muda = (p) => setCfg((c) => {
    let n = { ...c, ...p };
    // primeira vez nas velas: já liga os mais usados, para o gráfico não abrir "pelado"
    if (p.tipo && p.tipo !== "linha" && !c.visto) n = essencial({ ...n, visto: true });
    lsSet(CHAVE, JSON.stringify(n)); return n;
  });
  // "Voltar ao padrão": na linha, o gráfico limpo; nas velas, só os mais usados
  const padrao = () => { let n = { ...JSON.parse(JSON.stringify(PADRAO)), tipo: cfg.tipo === "linha" ? "linha" : "velas", visto: true }; if (n.tipo !== "linha") n = essencial(n); lsSet(CHAVE, JSON.stringify(n)); setCfg(n); };
  const mudaLinhas = (l) => { setLinhas(l); gravarLinhas(t, l); };

  // barras do dia: sem abertura guardada, a barra começa no fechamento anterior (e não conta como vela de verdade)
  const dia = useMemo(() => serie.map((x, i) => {
    const temAb = x.ab > 0, o = temAb ? x.ab : i ? serie[i - 1].v : x.v;
    return { d: x.d, o, c: x.v, h: Math.max(x.mx || x.v, o, x.v), l: Math.min(x.mn || x.v, o, x.v), v: x.vol > 0 ? x.vol : null, semAb: !temAb, vivo: !!x.vivo, em: x.em };
  }), [serie]);
  // zoom com dois dedos (ou Ctrl + rodinha): muda quantos dias aparecem; o botão de período acompanha
  const [zoom, setZoom] = useState(null);
  useEffect(() => { setZoom(null); }, [t]);
  const maxDias = serie.length ? Math.max(31, Math.ceil((Date.now() - new Date(serie[0].d).getTime()) / 864e5) + 1) : 366;
  const diasVis = zoom || FAIXAS[faixa];
  const zoomRef = useRef({}); zoomRef.current = { diasVis, maxDias, faixas: ["1M", "3M", "6M", "12M", ...(temLongo ? ["2A", "5A"] : [])] };
  const porZoom = (d) => {
    const z = zoomRef.current, v = Math.round(Math.max(15, Math.min(Math.min(z.maxDias, 1830), d)));
    const f = z.faixas.find((k) => FAIXAS[k] >= v * 0.9) || z.faixas[z.faixas.length - 1];
    setZoom(v); setFaixa(f); setAtivo(null);
  };
  const corte = useMemo(() => new Date(Date.now() - diasVis * 864e5).toISOString().slice(0, 10), [diasVis]);
  const nDia = dia.filter((b) => b.d >= corte).length;
  const temVol = dia.some((b) => b.v !== null);
  const visDia = dia.filter((b) => b.d >= corte);
  const semVelas = visDia.length > 0 && visDia.filter((b) => !b.semAb).length < visDia.length * 0.5;
  const tipo = cfg.tipo !== "linha" && semVelas ? "linha" : cfg.tipo;
  const cada = cfg.cada !== "auto" ? cfg.cada : tipo === "linha" ? "D" : nDia <= Math.floor(w / 2.2) ? "D" : nDia / 5 <= Math.floor(w / 2.2) ? "S" : "M";
  const base = useMemo(() => T.agrupar(dia.map((b) => ({ ...b })), cada), [dia, cada]);
  const des = useMemo(() => (tipo === "heikin" ? T.heikin(base) : base), [base, tipo]);
  const ini = Math.max(0, Math.min(base.length - 1, (() => { const k = base.findIndex((b) => b.d >= corte); return k < 0 ? base.length - 1 : k; })()));
  const n = Math.max(1, base.length - ini);
  const cl = useMemo(() => base.map((b) => b.c), [base]);

  // contas (na série inteira, para a média de 200 existir no começo do período)
  // No "Auto", as médias são sempre em dias (média de 200 = 200 dias), mesmo quando cada vela vira semana ou mês:
  // a conta é feita dia a dia e cada vela mostra o valor do seu último dia. Semana/Mês escolhidos à mão contam em velas.
  const mmDias = cfg.cada === "auto" && cada !== "D";
  const mms = useMemo(() => {
    if (!mmDias) return cfg.mm.map((m) => (m.on ? (m.e ? T.mediaExp : T.media)(cl, m.n) : null));
    const cd = dia.map((b) => b.c), pos = new Map(dia.map((b, i) => [b.d, i]));
    return cfg.mm.map((m) => { if (!m.on) return null; const r = (m.e ? T.mediaExp : T.media)(cd, m.n); return base.map((b) => { const k = pos.get(b.d); return k == null ? null : r[k]; }); });
  }, [cl, cfg.mm, mmDias, dia, base]);
  const boll = useMemo(() => (cfg.boll.on ? T.bollinger(cl, cfg.boll.n, cfg.boll.k) : null), [cl, cfg.boll]);
  const hl = useMemo(() => (cfg.hilo.on ? T.hilo(base, cfg.hilo.n) : null), [base, cfg.hilo]);
  const vis = useMemo(() => base.slice(ini), [base, ini]);
  const nv = useMemo(() => (cfg.sr.on ? T.niveis(base.slice(Math.max(0, base.length - Math.max(n, 120))), { q: cfg.sr.q }) : []), [base, n, cfg.sr]);
  const fib = useMemo(() => (cfg.fibo.on ? T.fibonacci(vis) : null), [vis, cfg.fibo.on]);
  const can = useMemo(() => (cfg.canal.on ? T.canal(vis.map((b) => b.c)) : null), [vis, cfg.canal.on]);
  const m52 = useMemo(() => { if (!cfg.m52.on) return null; const c = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10), a = dia.filter((b) => b.d >= c); return a.length ? { mx: Math.max(...a.map((b) => b.h)), mn: Math.min(...a.map((b) => b.l)) } : null; }, [dia, cfg.m52.on]);
  const ind = useMemo(() => ({
    vol: cfg.vol.on && temVol ? { v: base.map((b) => b.v), m: T.media(base.map((b) => b.v || 0), cfg.vol.n) } : null,
    ifr: cfg.ifr.on ? T.ifr(cl, cfg.ifr.n) : null,
    macd: cfg.macd.on ? T.macd(cl, cfg.macd.r, cfg.macd.l, cfg.macd.s) : null,
    est: cfg.est.on ? T.estocastico(base, cfg.est.n, cfg.est.k, cfg.est.d) : null,
    adx: cfg.adx.on ? T.adx(base, cfg.adx.n) : null,
    atr: cfg.atr.on ? T.atr(base, cfg.atr.n) : null,
    obv: cfg.obv.on && temVol ? T.obv(base) : null,
  }), [base, cl, temVol, cfg.vol, cfg.ifr, cfg.macd, cfg.est, cfg.adx, cfg.atr, cfg.obv]);
  const paineis = BAIXO.filter((k) => ind[k]);
  const temSobre = cfg.mm.some((m) => m.on) || SOBRE.some((k) => cfg[k].on) || linhas.h.length + linhas.t.length > 0;
  const ligados = cfg.mm.filter((m) => m.on).length + SOBRE.filter((k) => cfg[k].on).length + paineis.length;

  // tamanho e escalas
  const largo = w >= 560, altP = largo ? 84 : 64;
  const alt = cheia ? Math.max(200, altJ - resto) : tipo === "linha" && !temSobre ? (largo ? 220 : 170) : largo ? 340 : 250;
  const pt = 10, pb = 10;
  const passo = w / n, X = (i) => passo * (i - ini + 0.5);
  const larg = Math.max(1, Math.min(14, passo * 0.7));
  const mostraPm = cfg.pm.on && pm > 0;
  let lo = Infinity, hi = -Infinity;
  const cabe = (v) => { if (v !== null && v !== undefined && isFinite(v) && v > 0) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
  for (let i = ini; i < des.length; i++) { if (tipo === "linha") cabe(base[i].c); else { cabe(des[i].h); cabe(des[i].l); } mms.forEach((m) => m && cabe(m[i])); if (boll) { cabe(boll.sup[i]); cabe(boll.inf[i]); } if (hl && hl[i]) cabe(hl[i].v); }
  if (!isFinite(lo)) { lo = 0; hi = 1; }
  // linhas fixas só esticam a escala se estiverem perto do que já aparece (senão achatam o gráfico)
  const folga = (hi - lo) * 0.35 || hi * 0.05, lo0 = lo, hi0 = hi;
  const perto = (v) => { if (v > lo0 - folga && v < hi0 + folga) cabe(v); };
  nv.forEach((g) => perto(g.v)); linhas.h.forEach(perto); if (mostraPm) perto(pm); if (m52) { perto(m52.mx); perto(m52.mn); }
  if (can) { cabe(can.a - can.dp); cabe(can.a + can.b * (n - 1) + can.dp); cabe(can.a + can.dp); cabe(can.a + can.b * (n - 1) - can.dp); }
  if (hi - lo < 1e-9) { hi = lo * 1.01 + 0.01; lo = lo * 0.99; }
  const usaLog = cfg.log && lo > 0, esc = usaLog ? Math.log : (x) => x;
  { const f = (esc(hi) - esc(lo)) * 0.06; if (usaLog) { lo = Math.exp(esc(lo) - f); hi = Math.exp(esc(hi) + f); } else { lo -= f; hi += f; } }
  const Y = (v) => pt + (alt - pt - pb) * (1 - (esc(Math.max(v, usaLog ? 1e-9 : -Infinity)) - esc(lo)) / (esc(hi) - esc(lo)));
  const Yinv = (y) => { const e = esc(lo) + (1 - (y - pt) / (alt - pt - pb)) * (esc(hi) - esc(lo)); return usaLog ? Math.exp(e) : e; };
  const mk = T.marcas(lo, hi, alt > 300 ? 6 : 4);
  const dec = mk.passo >= 1 && Number.isInteger(mk.passo) ? 0 : mk.passo >= 0.1 ? 1 : 2;
  const ticks = mk.vals.filter((v) => Y(v) > 6 && Y(v) < alt - 6);

  const ult = base[base.length - 1], ia = ativo !== null && ativo >= ini && ativo < base.length ? ativo : base.length - 1, sel = base[ia], selD = des[ia];
  const idx = (x) => Math.max(ini, Math.min(base.length - 1, ini + Math.floor(x / passo)));
  const arr = useArrasto(base.length, idx, setAtivo, ativo);
  const p0 = base[ini], dif = sel && p0 ? sel.c - p0.c : 0, difPct = p0 && p0.c > 0 ? (dif / p0.c) * 100 : 0, sobe = dif >= 0;
  const cor = sobe ? "#16A34A" : "#DC2626";
  const caminho = (a, f = (v) => v) => { let d = "", on = false; for (let i = ini; i < base.length; i++) { const v = a[i]; if (v === null || v === undefined) { on = false; continue; } d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Y(f(v)).toFixed(1); on = true; } return d; };
  const idxDe = (d) => { const k = base.findIndex((b) => b.d >= d); return k < 0 ? base.length - 1 : k; };

  // desenhar: toque marca um preço (gruda na máxima, mínima ou fechamento da barra se estiver perto)
  const tocar = (ev) => {
    if (!modo) return arr.onPointerDown(ev);
    const r = ev.currentTarget.getBoundingClientRect(), i = idx(ev.clientX - r.left), y = ev.clientY - r.top, b = des[i];
    let v = Yinv(y); const gruda = [b.h, b.l, b.c, b.o].map((q) => [Math.abs(Y(q) - y), q]).sort((a, c) => a[0] - c[0])[0];
    if (gruda[0] <= 9) v = gruda[1];
    v = Math.round(v * 100) / 100; if (!(v > 0)) return;
    vibrar(6);
    if (modo === "h") { mudaLinhas({ ...linhas, h: [...linhas.h, v].slice(-12) }); setModo(null); }
    else if (!p1) setP1({ d: base[i].d, v });
    else if (p1.d !== base[i].d) { const a = p1.d < base[i].d ? [p1, { d: base[i].d, v }] : [{ d: base[i].d, v }, p1]; mudaLinhas({ ...linhas, t: [...linhas.t, { d1: a[0].d, v1: a[0].v, d2: a[1].d, v2: a[1].v }].slice(-8) }); setP1(null); setModo(null); }
  };
  const tend = linhas.t.map((x) => { const i1 = idxDe(x.d1), i2 = idxDe(x.d2); if (i2 <= i1) return null; const x1 = X(i1), y1 = Y(x.v1), x2 = X(i2), y2 = Y(x.v2), k = (y2 - y1) / (x2 - x1); return { x1, y1, x2: w, y2: y1 + k * (w - x1) }; }).filter(Boolean);

  // etiquetas do eixo: preço de agora, suas linhas, suporte/resistência e os valores redondos (sem um em cima do outro)
  const etq = [];
  const poe = (v, txt, cls, fixo) => { const y = Y(v); if (y >= 2 && y <= alt - 2) etq.push({ y, txt, cls, fixo: !!fixo }); };
  if (ult) poe(ult.c, n2(ult.c), "ag " + (ult.c >= (base[base.length - 2] ? base[base.length - 2].c : ult.o) ? "up" : "down"), true);
  linhas.h.forEach((v) => poe(v, n2(v), "sua"));
  if (mostraPm) poe(pm, "PM " + n2(pm), "pm");
  nv.forEach((g) => poe(g.v, n2(g.v), "sr " + g.tipo));
  // de cima para baixo, na ordem dos preços: quem encosta desce; a etiqueta do preço de agora não sai do lugar
  etq.sort((a, c) => a.y - c.y);
  for (let i = 1; i < etq.length; i++) {
    if (etq[i].y - etq[i - 1].y >= 17) continue;
    if (!etq[i].fixo) etq[i].y = etq[i - 1].y + 17;
    else { let j = i - 1; etq[j].y = etq[i].y - 17; while (j > 0 && etq[j].y - etq[j - 1].y < 17) { etq[j - 1].y = etq[j].y - 17; j--; } }
  }
  for (let i = etq.length - 1; i >= 0; i--) if (!etq[i].fixo && (etq[i].y < 8 || etq[i].y > alt - 8)) etq.splice(i, 1);
  const tk = ticks.filter((v) => !etq.some((e) => Math.abs(e.y - Y(v)) < 15));
  const nX = largo ? 6 : 4, datasX = n > 2 ? [...Array(nX)].map((_, k) => ini + Math.round((k / (nX - 1)) * (n - 1))).filter((k, i, a) => a.indexOf(k) === i) : [];
  const anos = base.length && base[ini] ? (new Date(ult.d) - new Date(base[ini].d)) / 864e5 / 365 : 0;
  const dataX = (d) => { const [yy, mm, dd] = d.split("-").map(Number), mes = MONTHS_ABBR_PT[mm - 1].toLowerCase(); return anos > 2.5 ? String(yy) : anos < 0.3 && cada === "D" ? `${dd} ${mes}` : `${mes}/${String(yy).slice(2)}`; };
  const dataX2 = (d) => { const [yy, mm, dd] = d.split("-").map(Number); return `${dd} de ${MONTHS_ABBR_PT[mm - 1].toLowerCase()}. de ${yy}`; };
  const dataTxt = (b) => { const [yy, mm, dd] = b.d.split("-").map(Number), mes = MONTHS_ABBR_PT[mm - 1].toLowerCase(); return cada === "M" ? `${mes}. de ${yy}` : cada === "S" ? `semana até ${dd} de ${mes}.` : b.d === hoje ? "hoje" : `${dd} de ${mes}. de ${yy}`; };
  const rotCada = { D: "dia", S: "semana", M: "mês" }[cada];
  const antSel = base[ia - 1], varSel = sel && antSel && antSel.c > 0 ? (sel.c / antSel.c - 1) * 100 : null;

  const faixaDe = (arrs, simetrico) => { let a = Infinity, b = -Infinity; arrs.forEach((s) => { for (let i = ini; i < base.length; i++) { const v = s[i]; if (v !== null && v !== undefined && isFinite(v)) { a = Math.min(a, v); b = Math.max(b, v); } } }); if (!isFinite(a)) return [0, 1]; if (simetrico) { const m = Math.max(Math.abs(a), Math.abs(b)) || 1; return [-m, m]; } if (b - a < 1e-9) return [a - 1, b + 1]; return [a, b]; };
  const sobeB = (i) => des[i].c >= des[i].o;
  const g = { w, altP, ini, fim: base.length, X, larg, arr, mira: ativo !== null ? ia : null };
  useLayoutEffect(() => { if (!cheia || !refSec.current) return; const r = Math.round(refSec.current.scrollHeight - alt); setResto((o) => (Math.abs(o - r) > 2 ? r : o)); });

  const aviso = cfg.tipo !== "linha" && semVelas;
  return (
    <section ref={refSec} className={"card pat-card anl-graf gt" + (cheia ? " gt-cheia" : "") + (modo ? " gt-desenhando" : "")} data-gt-tipo={tipo} data-gt-cada={cada} data-gt-modo={simples ? "simples" : "analise"} onPointerLeave={saiuDoGrafico(() => setAtivo(null))}>
      <div className="pat-top">
        <span className="pat-l">{sel && sel.vivo ? "Preço agora" : "Preço de fechamento"}{vivo && <em className="anl-vivo"><i />atualizado às {horaViva}</em>}</span>
        <div className="pat-v mono">{comCentavos(fmtBRL(sel ? sel.c : 0))}</div>
        <div className={`pat-d ${sobe ? "up" : "down"}`}><b className="mono">{(sobe ? "+ " : "− ") + fmtBRL(Math.abs(dif))} ({pct(difPct)})</b><span>{ativo !== null && sel ? dataTxt(sel) : faixa === "5A" && serie[0] && serie[0].d > new Date(Date.now() - 1800 * 864e5).toISOString().slice(0, 10) ? "desde " + serie[0].d.slice(5, 7) + "/" + serie[0].d.slice(0, 4) : zoom && base[ini] ? "desde " + dataX2(base[ini].d) : TXT_FAIXA[faixa]}</span></div>
      </div>
      {!simples && <div className="gt-barra">
        <div className="gt-seg gt-tipo" role="tablist" aria-label="Tipo de gráfico">
          <button type="button" role="tab" aria-selected={cfg.tipo === "linha"} className={cfg.tipo === "linha" ? "on" : ""} data-gt-tipo="linha" onClick={() => muda({ tipo: "linha" })}>Linha</button>
          <button type="button" role="tab" aria-selected={cfg.tipo !== "linha"} className={cfg.tipo !== "linha" ? "on" : ""} data-gt-tipo="velas" onClick={() => cfg.tipo === "linha" && muda({ tipo: "velas" })}>Velas</button>
        </div>
        <div className="gt-bts">
          <button type="button" className={"gt-bt" + (ligados ? " tem" : "")} id="gt-ind" onClick={() => { setMenu(false); setSheet(true); }}><Ic d={IC_IND} size={18} /><span>Indicadores</span></button>
          <button type="button" className={"gt-bt ic" + (menu || modo ? " on" : "")} id="gt-des" aria-label="Desenhar no gráfico" title="Desenhar no gráfico" aria-expanded={menu} onClick={() => { if (modo) { setModo(null); setP1(null); } else setMenu(!menu); }}><Ic d={IC_DES} size={18} /></button>
          <button type="button" className="gt-bt ic" id="gt-cheia" aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"} title={cheia ? "Sair da tela cheia" : "Tela cheia"} onClick={() => setCheia(!cheia)}><Ic d={cheia ? IC_SAIR : IC_CHEIA} size={18} /></button>
        </div>
        {menu && <div className="gt-menu" role="menu" id="gt-menu">
          <button type="button" role="menuitem" data-gt-des="h" onClick={() => { setMenu(false); setModo("h"); setAtivo(null); }}>Linha de preço</button>
          <button type="button" role="menuitem" data-gt-des="t" onClick={() => { setMenu(false); setModo("t"); setP1(null); setAtivo(null); }}>Linha de tendência</button>
          {linhas.h.length + linhas.t.length > 0 && <button type="button" role="menuitem" className="perigo" data-gt-des="apagar" onClick={() => { setMenu(false); mudaLinhas({ h: [], t: [] }); }}>Apagar minhas linhas ({linhas.h.length + linhas.t.length})</button>}
        </div>}
      </div>}
      {modo && <div className="gt-modo" role="status">{modo === "h" ? "Toque no gráfico, no preço da linha." : p1 ? "Agora toque no segundo ponto." : "Toque no primeiro ponto da linha."}<button type="button" className="link-btn" onClick={() => { setModo(null); setP1(null); }}>Cancelar</button></div>}
      {aviso && <div className="gt-aviso" data-gt="sem-velas">{temLogin ? `Ainda sem abertura e volume de ${t}. Abra de novo daqui a pouco.` : `Entre na sua conta para ver as velas de ${t}.`}</div>}
      {/* 20/12/2026: topo enxuto (o João achou poluído): em cima do gráfico só os nomes das linhas; os números aparecem ao tocar */}
      {(temSobre || cada !== "D" || tipo === "heikin") && <div className="gt-leg" data-gt="legenda">
        {tipo !== "linha" && (cada !== "D" || tipo === "heikin") && <span className="gt-leg-c">{cada !== "D" ? "1 vela = 1 " + rotCada : ""}{tipo === "heikin" ? (cada !== "D" ? " · " : "") + "Heikin-Ashi" : ""}</span>}
        {cfg.mm.map((m, i) => m.on && <span key={i}><i className={"gt-cor gc-" + (i + 1)} />{m.e ? "MME" : "MM"}{m.n}{ativo !== null && <b className="mono">{n2(mms[i][ia])}</b>}</span>)}
        {boll && <span><i className="gt-cor gc-b" />Bollinger{ativo !== null && <b className="mono">{n2(boll.inf[ia])} a {n2(boll.sup[ia])}</b>}</span>}
        {hl && hl[ia] && <span><i className="gt-cor gc-h" />HiLo{ativo !== null && <b className="mono">{n2(hl[ia].v)}</b>}</span>}
        {m52 && <span><i className="gt-cor gc-52" />52 sem.{ativo !== null && <b className="mono">{n2(m52.mn)} a {n2(m52.mx)}</b>}</span>}
        {fib && <span><i className="gt-cor gc-f" />Fibonacci</span>}
        {can && <span><i className="gt-cor gc-c" />Canal</span>}
      </div>}
      <div className="chart-box pat-ch anl-ch gt-ch">
        <div className="anl-plot" ref={refPlot} style={{ height: alt }}>
          {tipo !== "linha" && selD && ativo !== null && <div className={"gt-ohlc mono" + (ativo - ini < (base.length - ini) / 2 ? " dir" : "")} data-gt="ohlc">
            <em>{dataTxt(sel)}</em>
            <span>Abert. <b>{n2(sel.o)}</b></span><span>Máx. <b>{n2(sel.h)}</b></span><span>Mín. <b>{n2(sel.l)}</b></span><span>Fech. <b>{n2(sel.c)}</b></span>
            {varSel !== null && <span className={varSel >= 0 ? "up" : "down"}><b>{pct(varSel)}</b></span>}
            {sel.v !== null && <span>Vol. <b>{fmtVol(sel.v)}</b></span>}
          </div>}
          <svg viewBox={`0 0 ${w} ${alt}`} width={w} height={alt} {...arr} style={{ ...arr.style, height: alt }} onPointerDown={tocar} data-gt="plot">
            <defs><linearGradient id={"gt-" + faixa} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={cor} stopOpacity="0.22" /><stop offset="100%" stopColor={cor} stopOpacity="0" /></linearGradient></defs>
            {ticks.map((v) => <line key={v} x1="0" x2={w} y1={Y(v)} y2={Y(v)} className="anl-grade" />)}
            {boll && <><path d={caminho(boll.sup) + " " + [...Array(base.length - ini)].map((_, k) => { const i = base.length - 1 - k; return boll.inf[i] === null ? "" : "L" + X(i).toFixed(1) + " " + Y(boll.inf[i]).toFixed(1); }).join(" ") + " Z"} className="gt-boll-a" /><path d={caminho(boll.sup)} className="gt-l gc-b" fill="none" /><path d={caminho(boll.inf)} className="gt-l gc-b" fill="none" /><path d={caminho(boll.meio)} className="gt-l gc-b trac" fill="none" /></>}
            {fib && fib.niveis.map((f) => <g key={f.p}><line x1="0" x2={w} y1={Y(f.v)} y2={Y(f.v)} className="gt-fib" /><text x="4" y={Y(f.v) - 3} className="gt-fib-t">{(f.p * 100).toFixed(1).replace(".", ",").replace(",0", "")}% · {n2(f.v)}</text></g>)}
            {m52 && [m52.mx, m52.mn].map((v, k) => <line key={k} x1="0" x2={w} y1={Y(v)} y2={Y(v)} className="gt-52" />)}
            {nv.map((g, k) => <g key={k}><line x1="0" x2={w} y1={Y(g.v)} y2={Y(g.v)} className={"gt-sr " + g.tipo} data-gt-sr={g.tipo} /></g>)}
            {mostraPm && <line x1="0" x2={w} y1={Y(pm)} y2={Y(pm)} className="gt-pm" />}
            {can && [0, 1, -1].map((k) => <line key={k} x1={X(ini)} x2={X(base.length - 1)} y1={Y(can.a + k * can.dp)} y2={Y(can.a + can.b * (n - 1) + k * can.dp)} className={"gt-canal" + (k ? " lado" : "")} />)}
            {tipo === "linha" ? (<>
              <line x1="0" x2={w} y1={Y(p0.c)} y2={Y(p0.c)} className="pat-base" />
              <g className="revela" key={faixa}><path d={caminho(cl) + ` L${X(base.length - 1).toFixed(1)} ${alt} L${X(ini).toFixed(1)} ${alt} Z`} fill={`url(#gt-${faixa})`} /><path d={caminho(cl)} fill="none" stroke={cor} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" /></g>
            </>) : des.slice(ini).map((b, k) => { const i = ini + k, up = b.c >= b.o, cx = X(i), y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c)); return <g key={b.d} className={up ? "gt-up" : "gt-dn"}><line x1={cx} x2={cx} y1={Y(b.h)} y2={Y(b.l)} /><rect x={cx - larg / 2} y={y1} width={larg} height={Math.max(1, y2 - y1)} rx={larg > 5 ? 1 : 0} /></g>; })}
            {hl && base.slice(ini).map((b, k) => { const i = ini + k, x = hl[i]; return x ? <line key={i} x1={X(i) - passo / 2} x2={X(i) + passo / 2} y1={Y(x.v)} y2={Y(x.v)} className={"gt-hilo " + (x.alta ? "up" : "down")} /> : null; })}
            {mms.map((m, i) => m && <path key={i} d={caminho(m)} className={"gt-l gc-" + (i + 1)} fill="none" />)}
            {nv.map((g, k) => <React.Fragment key={"t" + k}>{/* o nome não repete em linhas do mesmo tipo coladas (ficava um por cima do outro) */}{!nv.some((o, j) => o.tipo === g.tipo && j !== k && Math.abs(Y(o.v) - Y(g.v)) < 14 && (Y(o.v) < Y(g.v) || (Y(o.v) === Y(g.v) && j < k))) && <text x="4" y={Y(g.v) - 3} className={"gt-sr-t " + g.tipo}>{g.tipo === "res" ? "Resistência" : "Suporte"}</text>}</React.Fragment>)}
            {linhas.h.map((v, k) => <line key={k} x1="0" x2={w} y1={Y(v)} y2={Y(v)} className="gt-sua" />)}
            {tend.map((l, k) => <line key={k} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className="gt-sua" data-gt="tendencia" />)}
            {p1 && <circle cx={X(idxDe(p1.d))} cy={Y(p1.v)} r="4" className="gt-p1" />}
            {ult && <line x1="0" x2={w} y1={Y(ult.c)} y2={Y(ult.c)} className={"gt-agora " + (tipo === "linha" ? "some" : "")} />}
            {ativo !== null && <line x1={X(ia)} x2={X(ia)} y1="0" y2={alt} className="gt-mira" />}
          </svg>
          {tipo === "linha" && sel && <span className={"pat-pt" + (vivo && ia === base.length - 1 ? " anl-vivo-pt" : "")} style={{ left: X(ia), top: Y(sel.c), background: cor, color: cor }} />}
        </div>
        <div className="anl-eixo-y gt-eixo" aria-hidden="true" style={{ height: alt }}>
          {tk.map((v) => <span key={v} className="mono" style={{ top: Y(v) }}>{n2(v, dec)}</span>)}
          {etq.map((e, k) => <span key={"e" + k} className={"mono gt-etq " + e.cls} style={{ top: e.y }}>{e.txt}</span>)}
        </div>
        {paineis.map((k) => {
          if (k === "vol") { const [, mx] = faixaDe([ind.vol.v]); return <Painel key={k} g={g} id="vol" titulo="Volume" valor={fmtVol(ind.vol.v[ia])} min={0} max={mx} barras={{ v: ind.vol.v, cls: (i) => "gt-vb " + (sobeB(i) ? "up" : "down") }} linhasP={[{ a: ind.vol.m, cls: "gc-2" }]} fmt={fmtVolC} />; }
          if (k === "ifr") return <Painel key={k} g={g} id="ifr" titulo={"IFR " + cfg.ifr.n} valor={n2(ind.ifr[ia], 1)} min={0} max={100} refs={[70, 30]} linhasP={[{ a: ind.ifr, cls: "gc-1" }]} />;
          if (k === "macd") { const [mn, mx] = faixaDe([ind.macd.linha, ind.macd.sinal, ind.macd.hist], true); return <Painel key={k} g={g} id="macd" titulo={`MACD ${cfg.macd.r}, ${cfg.macd.l}, ${cfg.macd.s}`} valor={n2(ind.macd.linha[ia]) + " · sinal " + n2(ind.macd.sinal[ia])} min={mn} max={mx} refs={[0]} barras={{ v: ind.macd.hist, cls: (i) => "gt-vb " + (ind.macd.hist[i] >= 0 ? "up" : "down") }} linhasP={[{ a: ind.macd.linha, cls: "gc-1" }, { a: ind.macd.sinal, cls: "gc-2" }]} fmt={(v) => n2(v, 1)} />; }
          if (k === "est") return <Painel key={k} g={g} id="est" titulo={`Estocástico ${cfg.est.n}`} valor={"%K " + n2(ind.est.k[ia], 1) + " · %D " + n2(ind.est.d[ia], 1)} min={0} max={100} refs={[80, 20]} linhasP={[{ a: ind.est.k, cls: "gc-1" }, { a: ind.est.d, cls: "gc-2" }]} />;
          if (k === "adx") { const [, mx] = faixaDe([ind.adx.adx, ind.adx.mais, ind.adx.menos]); return <Painel key={k} g={g} id="adx" titulo={"ADX " + cfg.adx.n} valor={n2(ind.adx.adx[ia], 1) + " · +DI " + n2(ind.adx.mais[ia], 1) + " · −DI " + n2(ind.adx.menos[ia], 1)} min={0} max={Math.max(50, mx)} refs={[25]} linhasP={[{ a: ind.adx.mais, cls: "gc-up" }, { a: ind.adx.menos, cls: "gc-dn" }, { a: ind.adx.adx, cls: "gc-4" }]} />; }
          if (k === "atr") { const [mn, mx] = faixaDe([ind.atr]); return <Painel key={k} g={g} id="atr" titulo={"ATR " + cfg.atr.n} valor={n2(ind.atr[ia])} min={mn} max={mx} linhasP={[{ a: ind.atr, cls: "gc-1" }]} fmt={(v) => n2(v, 2)} />; }
          const [mn, mx] = faixaDe([ind.obv]); return <Painel key={k} g={g} id="obv" titulo="OBV" valor={fmtVol(ind.obv[ia])} min={mn} max={mx} linhasP={[{ a: ind.obv, cls: "gc-1" }]} fmt={fmtVolC} />;
        })}
        {datasX.length > 0 && <div className="anl-eixo-x" aria-hidden="true">{datasX.map((k, i) => <span key={k} className={i === 0 ? "ini" : i === datasX.length - 1 ? "fim" : ""} style={{ left: `${(X(k) / w) * 100}%` }}>{dataX(base[k].d)}</span>)}</div>}
      </div>
      {nv.length > 0 && <div className="gt-niveis" data-gt="niveis">{[["res", "Resistência"], ["sup", "Suporte"]].map(([tp, rot]) => { const l = nv.filter((g) => g.tipo === tp).sort((a, c) => Math.abs(a.v - ult.c) - Math.abs(c.v - ult.c)); return l.length > 0 && <div key={tp} className={"gt-niv " + tp}><small><i className={"gt-cor gc-" + tp} />{rot}</small>{l.map((g, k) => <span key={k} data-gt-nivel={tp} title={g.toques + (g.toques === 1 ? " toque" : " toques")}><b className="mono">{n2(g.v)}</b><i>{(g.v >= ult.c ? "+" : "−") + Math.abs((g.v / ult.c - 1) * 100).toFixed(1).replace(".", ",") + "%"}</i></span>)}</div>; })}</div>}
      <div className="pat-f" role="tablist">{["1M", "3M", "6M", "12M", ...(temLongo ? ["2A", "5A"] : [])].map((f) => <button key={f} type="button" role="tab" aria-selected={faixa === f} className={faixa === f ? "on" : ""} onClick={() => { setZoom(null); setFaixa(f); setAtivo(null); }}>{f}</button>)}</div>
      {sheet && <IndicadoresSheet cfg={cfg} muda={muda} onClose={() => setSheet(false)} temPm={pm > 0} temVol={temVol} linhas={linhas} apagarLinha={(q, i) => mudaLinhas({ ...linhas, [q]: linhas[q].filter((_, j) => j !== i) })} apagarTodas={() => mudaLinhas({ h: [], t: [] })} padrao={padrao} />}
    </section>
  );
}

export default GraficoTecnico;
