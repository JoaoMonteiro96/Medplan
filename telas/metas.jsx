// GoalsTab: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { GOLD, PALETTE, MONTHS_ABBR_PT, EXP_CATS, EXP_CAT_MAP, fmtBRL, fmtDatePt, IconPlus, IconChevronRight, IconCheck, fmtEixo, saiuDoGrafico, useArrasto, GradeEixo, ChartTip, Ring, ExpIcon, LimitRow, registrarUso, ProIc, MoneyInput, FormBtns, lsGet, lsSet, MONTHS_PT } from "../app.jsx";

// ---- teto de gastos do mês (antes ficava em Despesas): geral no topo, por categoria em gaveta ----
function TetoGastos({ monthExpenseItems = [], limits = {}, setLimit, viewYear, viewMonth }) {
  const [editGeral, setEditGeral] = useState(false);
  const [valor, setValor] = useState("");
  const [catAberta, setCatAberta] = useState(false);
  const [editing, setEditing] = useState(null);
  const [addCat, setAddCat] = useState("");
  const [extraCats, setExtraCats] = useState([]);
  const total = monthExpenseItems.reduce((a, e) => a + (Number(e.amount) || 0), 0);
  const spentBy = {}; monthExpenseItems.forEach((e) => { spentBy[e.category] = (spentBy[e.category] || 0) + (Number(e.amount) || 0); });
  const catIds = [...new Set(Object.keys(spentBy).concat(Object.keys(limits).filter((c) => c !== "__total"), extraCats))]
    .sort((a, b) => ((spentBy[b] || 0) / (limits[b] || 1e9)) - ((spentBy[a] || 0) / (limits[a] || 1e9)) || (spentBy[b] || 0) - (spentBy[a] || 0));
  const freeCats = EXP_CATS.filter((c) => !catIds.includes(c.id));
  const lim = Number(limits.__total) || 0, pct = lim ? total / lim : 0, falta = lim - total;
  const agora = new Date(), N = new Date(viewYear, viewMonth + 1, 0).getDate();
  const rel = viewYear * 12 + viewMonth - (agora.getFullYear() * 12 + agora.getMonth());
  const diasRest = rel === 0 ? N - agora.getDate() + 1 : rel > 0 ? N : 0;
  const cor = pct >= 1 ? "#DC2626" : pct >= 0.8 ? "#F59E0B" : "#16A34A";
  const comLimite = catIds.filter((c) => limits[c]);
  const passou = comLimite.filter((c) => (spentBy[c] || 0) > limits[c]);
  return (
    <div className="card tt" id="teto-card">
      <div className="card-head"><h3 className="card-title">Teto de gastos do mês</h3>{lim > 0 && !editGeral && <button className="link-btn" onClick={() => { setValor(lim); setEditGeral(true); }}>editar</button>}</div>
      {editGeral ? (
        <div>
          <div className="field"><label htmlFor="tt-valor">Quanto você quer gastar no mês (R$)</label><MoneyInput id="tt-valor" value={valor} onChange={setValor} /></div>
          <FormBtns label="Salvar teto" onSubmit={() => { setLimit("__total", Number(valor) || 0); setEditGeral(false); }} onCancel={() => setEditGeral(false)} onDelete={lim ? () => { setLimit("__total", 0); setEditGeral(false); } : null} />
        </div>
      ) : !lim ? (
        <div>
          <p className="line-sub" style={{ marginTop: 0 }}>Defina quanto quer gastar por mês. O app avisa quando você passar de 80% e de 100%.</p>
          <button className="btn btn-primary" onClick={() => { setValor(""); setEditGeral(true); }}>Definir teto</button>
        </div>
      ) : (
        <div>
          <div className="tt-big"><b className="mono">{fmtBRL(total)}</b><span className="mono">de {fmtBRL(lim)}</span></div>
          <div className="tt-bar"><i style={{ width: Math.min(100, pct * 100) + "%", background: cor }} /></div>
          <div className="tt-sub">{Math.round(pct * 100)}% usado · {falta >= 0
            ? <>faltam <b>{fmtBRL(falta)}</b>{diasRest > 0 && falta > 0 ? <>, cerca de {fmtBRL(falta / diasRest)} por dia</> : null}</>
            : <>passou <b className="tt-neg">{fmtBRL(-falta)}</b> do teto</>}</div>
          
        </div>
      )}
      <button type="button" className="fz-add tt-cat" aria-expanded={catAberta} onClick={() => setCatAberta(!catAberta)}>
        <i aria-hidden="true">≡</i><span>Teto por categoria<small>{comLimite.length ? `${comLimite.length} ${comLimite.length === 1 ? "categoria" : "categorias"}${passou.length ? ` · ${passou.length} ${passou.length === 1 ? "passou" : "passaram"} do teto` : ""}` : "nenhuma definida"}</small></span><em aria-hidden="true">›</em>
      </button>
      {catAberta && (
        <div className="tt-cats">
          {catIds.length === 0 && <div className="field-hint">Ainda não há despesas neste mês.</div>}
          {catIds.map((c) => { const m = EXP_CAT_MAP[c] || EXP_CAT_MAP.outros; return (
            <LimitRow key={c} catId={c} label={m.label} spent={spentBy[c] || 0} limit={limits[c] || 0} color={m.color} icon={<ExpIcon id={c} size={17} color={m.color} />}
              editing={editing === c} onEdit={() => setEditing(c)} onCancel={() => setEditing(null)} onSave={(v) => { setLimit(c, v); setEditing(null); }} />
          ); })}
          {freeCats.length > 0 && (
            <div className="lim-add">
              <select value={addCat} onChange={(e) => setAddCat(e.target.value)}>
                <option value="">Teto para outra categoria…</option>
                {freeCats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <button className="btn btn-ghost sm" disabled={!addCat} onClick={() => { setExtraCats((p) => [...p, addCat]); setEditing(addCat); setAddCat(""); }}>Adicionar</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function GoalEditForm({ g, onSave, onCancel, onDelete }) {
  const [nome, setNome] = useState(g.nome || "");
  const [valorAlvo, setValorAlvo] = useState(Number(g.valorAlvo) || 0);
  const [valorAtual, setValorAtual] = useState(Number(g.valorAtual) || 0);
  const [prazo, setPrazo] = useState(g.prazo || "");
  const [cor, setCor] = useState(g.cor || GOLD);
  const manual = (g.fonte || "manual") === "manual";
  return (
    <div className="mini-form">
      <div className="form-grid">
        <div className="field"><label>Nome da meta</label><input value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div className="field"><label>Valor alvo (R$)</label><MoneyInput value={valorAlvo} onChange={setValorAlvo} /></div>
        {manual && <div className="field"><label>Valor já acumulado (R$)</label><MoneyInput value={valorAtual} onChange={setValorAtual} /></div>}
        <div className="field"><label>Prazo</label><input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} /></div>
        <div className="field color-field"><label>Cor</label><div className="color-input-wrap"><input type="color" value={cor} onChange={(e) => setCor(e.target.value)} /></div></div>
      </div>
      <FormBtns label="Salvar alterações" onSubmit={() => { if (!nome.trim() || !(Number(valorAlvo) > 0)) return; onSave({ nome: nome.trim(), valorAlvo: Number(valorAlvo), ...(manual ? { valorAtual: Number(valorAtual) || 0 } : {}), prazo: prazo || null, cor }); }} onCancel={onCancel} onDelete={onDelete} />
    </div>
  );
}

// em quantos meses a meta chega, com o aporte e o rendimento escolhidos (mesma conta da projeção)
const mesesAteMeta = (g, atual, aporteSugerido) => {
  const alvo = Number(g.valorAlvo) || 0;
  const manualAp = g.aporteMensal !== null && g.aporteMensal !== undefined && g.aporteMensal !== "";
  const aporte = manualAp ? Math.max(0, Number(g.aporteMensal) || 0) : Math.max(0, Math.round(aporteSugerido || 0));
  const rAno = Number(g.rendimentoAno) || 0, r = rAno > 0 ? Math.pow(1 + rAno / 100, 1 / 12) - 1 : 0;
  let v = Math.max(0, atual); if (v >= alvo) return 0;
  for (let k = 1; k <= 600; k++) { v = v * (1 + r) + aporte; if (v >= alvo) return k; }
  return null;
};

// ---- projeção da meta: com o aporte mensal (e um rendimento opcional), em que mês a meta é alcançada ----
const MES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// a meta contada em plantões: quantos plantões de cada hospital pagam o que falta
function MetaEmPlantoes({ falta, porMes, porMesTxt, hospitais }) {
  useEffect(() => { registrarUso("metaplantoes"); }, []);
  if (!hospitais.length || falta <= 0) return null;
  return (
    <div className="gpl">
      <div className="gpl-h"><span className="gp-tit">Em plantões</span><span className="gpl-falta">faltam <b className="mono">{fmtBRL(falta)}</b></span></div>
      {hospitais.map((h) => { const tot = Math.ceil(falta / h.liq - 1e-9), mes = porMes > 0 ? Math.ceil(porMes / h.liq - 1e-9) : 0; return (
        <div key={h.id} className="gpl-it">
          <i style={{ background: h.cor }} />
          <span className="gpl-n"><b>{h.nome}</b><small><span className="mono">{fmtBRL(h.liq)}</span> cada</small></span>
          <span className="gpl-v"><b className="mono">{tot}</b> {tot === 1 ? "plantão" : "plantões"}{mes > 0 && <small><b className="mono">{mes}</b> por mês {porMesTxt}</small>}</span>
        </div>
      ); })}
    </div>
  );
}

function GoalProjection({ g, atual, aporteSugerido, onPatch, hospitais = [] }) {
  const alvo = Number(g.valorAlvo) || 0;
  const manual = g.aporteMensal !== null && g.aporteMensal !== undefined && g.aporteMensal !== "";
  const aporte = manual ? Math.max(0, Number(g.aporteMensal) || 0) : Math.max(0, Math.round(aporteSugerido || 0));
  const rAno = Number(g.rendimentoAno) || 0;
  const r = rAno > 0 ? Math.pow(1 + rAno / 100, 1 / 12) - 1 : 0;
  const [txt, setTxt] = useState(manual ? Number(g.aporteMensal) || 0 : "");
  const salvar = () => { onPatch({ aporteMensal: txt === "" ? null : Math.max(0, Number(txt) || 0) }); };
  const [outroRend, setOutroRend] = useState(![0, 6, 10, 12].includes(Number(g.rendimentoAno) || 0));
  const [rendTxt, setRendTxt] = useState(Number(g.rendimentoAno) ? String(g.rendimentoAno).replace(".", ",") : "");
  const salvarRend = () => { const v = Math.min(100, Math.max(0, parseFloat(String(rendTxt).replace(",", ".")) || 0)); onPatch({ rendimentoAno: Math.round(v * 100) / 100 }); };

  const serie = [Math.max(0, atual)]; let n = serie[0] >= alvo ? 0 : null;
  for (let k = 1; k <= 600 && n === null; k++) { const v = serie[k - 1] * (1 + r) + aporte; serie.push(v); if (v >= alvo) n = k; }
  const hoje = new Date();
  const dataK = (k) => new Date(hoje.getFullYear(), hoje.getMonth() + k, 1);
  const horiz = n === null ? Math.min(serie.length - 1, 24) : Math.max(n, 6);
  while (serie.length <= horiz) serie.push(serie[serie.length - 1] * (1 + r) + aporte);
  // gráfico: o que você guarda + o que rende, com a linha da meta; arrastar o dedo mostra cada mês
  const W = 600, H = 230, pt = 26, pb = 30, pl = 74, pr = 14, iw = W - pl - pr, ih = H - pt - pb;
  const guardado = (k) => Math.max(0, atual) + aporte * k;
  const maxV = Math.max(alvo, serie[horiz], 1) * 1.08;
  const X = (k) => pl + (iw * k) / horiz, Y = (v) => pt + ih * (1 - Math.max(0, v) / maxV);
  const liso = (pts) => { let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`; } return d; };
  const ks = Array.from({ length: horiz + 1 }, (_, k) => k);
  const ptsT = ks.map((k) => [X(k), Y(serie[k])]), ptsG = ks.map((k) => [X(k), Y(Math.min(serie[k], guardado(k)))]);
  const curva = liso(ptsT), curvaG = liso(ptsG);
  const base = `L${X(horiz).toFixed(1)},${pt + ih} L${X(0).toFixed(1)},${pt + ih} Z`;
  const areaG = `${curvaG} ${base}`;
  const areaR = `${curva} L${ptsG[horiz][0].toFixed(1)},${ptsG[horiz][1].toFixed(1)} ${ptsG.slice().reverse().map((q) => `L${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ")} Z`;
  const [ativo, setAtivo] = useState(null);
  const arr = useArrasto(horiz + 1, (x) => Math.max(0, Math.min(horiz, Math.round(((x - pl) / iw) * horiz))), setAtivo, ativo);
  const marcas = Array.from(new Set([0, Math.round(horiz / 3), Math.round((2 * horiz) / 3), horiz]));
  const curto = (k) => { const d = dataK(k); return `${(MONTHS_ABBR_PT[d.getMonth()] || "").toLowerCase()}/${String(d.getFullYear()).slice(2)}`; };
  const gid = "gpg-" + g.id;
  const tempo = (m) => { const a = Math.floor(m / 12), mm = m % 12; return [a ? `${a} ${a === 1 ? "ano" : "anos"}` : "", mm ? `${mm} ${mm === 1 ? "mês" : "meses"}` : ""].filter(Boolean).join(" e "); };
  const dN = n !== null ? dataK(n) : null;
  let precisa = null, mPrazo = null;
  if (g.prazo && n !== 0) {
    const t = new Date(g.prazo + "T12:00:00");
    mPrazo = Math.max(1, (t.getFullYear() - hoje.getFullYear()) * 12 + (t.getMonth() - hoje.getMonth()));
    const f = Math.pow(1 + r, mPrazo);
    precisa = Math.max(0, r > 0 ? ((alvo - atual * f) * r) / (f - 1) : (alvo - atual) / mPrazo);
  }
  return (
    <div className="gp">
      <div className="gp-tit">Projeção</div>
      <div className="gp-res">
        {n === 0 && <><b>Você já alcançou esta meta.</b></>}
        {n !== null && n > 0 && <>Você alcança em <b>{MES_LONGO[dN.getMonth()]} de {dN.getFullYear()}</b>, daqui a {tempo(n)}.</>}
        {n === null && (aporte === 0 && r === 0 ? <>Sem aporte por mês, a meta não sai do lugar. Diga quanto você investe por mês.</> : <>Com esse ritmo, leva mais de 50 anos.</>)}
      </div>
      {precisa !== null && (
        <div className={`gp-prazo ${precisa <= aporte + 0.5 ? "ok" : "falta"}`}>
          {precisa <= aporte + 0.5 ? <>Dá para chegar até o prazo ({fmtDatePt(g.prazo)}).</> : <>Para chegar até {fmtDatePt(g.prazo)}, você precisaria de <b>{fmtBRL(precisa)} por mês</b>.</>}
        </div>
      )}
      <div className="chart-box gp-chart" onMouseLeave={saiuDoGrafico(() => setAtivo(null))}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Projeção da meta ${g.nome}`} {...arr}>
          <GradeEixo W={W} top={pt} h={ih} min={0} max={maxV} padX={pr} padL={pl} ticks={3} />
          <path d={areaG} fill={g.cor} fillOpacity=".16" />
          {r > 0 && <path d={areaR} fill={g.cor} fillOpacity=".38" />}
          <line className="gp-alvo" x1={pl} x2={W - pr} y1={Y(alvo)} y2={Y(alvo)} />
          <text className="gp-alvo-t" x={pl + 6} y={Y(alvo) - 7}>Meta {fmtEixo(alvo)}</text>
          <path d={curva} fill="none" stroke={g.cor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {n !== null && n > 0 && <circle className="gp-fim" cx={X(n)} cy={Y(serie[n])} r="7" stroke={g.cor} />}
          <circle cx={X(0)} cy={Y(serie[0])} r="5" fill={g.cor} />
          {marcas.map((k) => <text key={k} className="gp-x" x={X(k)} y={H - 8} textAnchor={k === 0 ? "start" : k === horiz ? "end" : "middle"}>{k === 0 ? "hoje" : curto(k)}</text>)}
          {ativo !== null && <line x1={X(ativo)} x2={X(ativo)} y1={pt} y2={pt + ih} stroke={g.cor} strokeOpacity=".5" strokeWidth="1.5" />}
          {ativo !== null && <circle cx={X(ativo)} cy={Y(serie[ativo])} r="7" fill="#fff" stroke={g.cor} strokeWidth="3" />}
        </svg>
        {ativo !== null && (
          <ChartTip x={(X(ativo) / W) * 100}>
            <b>{ativo === 0 ? "Hoje" : `${MES_LONGO[dataK(ativo).getMonth()]} de ${dataK(ativo).getFullYear()}`}</b>
            <span className="mono">{fmtBRL(serie[ativo])}</span>
            {r > 0 && ativo > 0 && <em>rendeu {fmtBRL(Math.max(0, serie[ativo] - guardado(ativo)))}</em>}
          </ChartTip>
        )}
      </div>
      {r > 0 && <div className="gp-leg"><span><i style={{ background: g.cor, opacity: 0.3 }} />Você guarda</span><span><i style={{ background: g.cor, opacity: 0.6 }} />Rendimento</span></div>}
      <MetaEmPlantoes falta={Math.max(0, alvo - atual)} hospitais={hospitais}
        porMes={precisa !== null ? precisa : aporte} porMesTxt={precisa !== null ? "até o prazo" : "no ritmo de hoje"} />
      <div className="gp-campos">
        <div className="field">
          <label htmlFor={"gp-ap-" + g.id}>Aporte por mês (R$)</label>
          <MoneyInput id={"gp-ap-" + g.id} value={txt} placeholder={Math.round(aporteSugerido || 0).toLocaleString("pt-BR")} onChange={setTxt} onBlur={salvar} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          <div className="field-hint">{manual ? "Valor que você definiu." : `Em branco: média dos seus investimentos nos últimos 6 meses (${fmtBRL(aporteSugerido || 0)}).`}</div>
        </div>
        <div className="field">
          <label>Rendimento estimado</label>
          <div className="chip-row" role="group" aria-label="Rendimento estimado ao ano">
            {[[0, "Sem rendimento"], [6, "6% ao ano"], [10, "10% ao ano"], [12, "12% ao ano"]].map(([v, l]) => <button key={v} type="button" className={`chip sm ${!outroRend && rAno === v ? "active" : ""}`} aria-pressed={!outroRend && rAno === v} onClick={() => { setOutroRend(false); onPatch({ rendimentoAno: v }); }}>{l}</button>)}
            <button type="button" className={`chip sm ${outroRend ? "active" : ""}`} aria-pressed={outroRend} onClick={() => { setOutroRend(true); setRendTxt(rAno ? String(rAno).replace(".", ",") : ""); }}>Outro valor</button>
          </div>
          {outroRend && (
            <div className="gp-rend">
              <input id={"gp-rend-" + g.id} inputMode="decimal" value={rendTxt} placeholder="Ex.: 8,5" aria-label="Rendimento ao ano, em %"
                onChange={(e) => setRendTxt(e.target.value.replace(/[^0-9,.]/g, ""))}
                onBlur={salvarRend} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              <span>% ao ano</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// marcos da meta: 25%, 50%, 75% e 100%, e quanto falta para o próximo (sem contagem que pune)
function MetaMarcos({ atual, alvo, cor }) {
  if (!(alvo > 0)) return null;
  const pct = (Math.max(0, atual) / alvo) * 100;
  const prox = [25, 50, 75, 100].find((m) => pct < m);
  return (
    <div className="mt-marcos" aria-label="Marcos da meta">
      <div className="mt-mc-l">
        {[25, 50, 75, 100].map((m) => <span key={m} className={`mt-mc ${pct >= m ? "ok" : ""}`} style={pct >= m ? { background: cor || "#0E5640" } : null}>{pct >= m && <IconCheck size={12} color="#fff" />}{m === 100 ? "Meta" : m + "%"}</span>)}
      </div>
      <small>{prox ? <>Faltam <b className="mono">{fmtBRL(Math.max(0, (alvo * prox) / 100 - atual))}</b> para {prox === 100 ? "completar a meta" : `chegar a ${prox}%`}</> : "Meta completa"}</small>
    </div>
  );
}

// "Quando posso dar menos plantões?" (07/12/2026, refeito a pedido do João): quanto o patrimônio rende por mês, em plantões.
// Hoje: o que a carteira rendeu de verdade (rendaCarteira no App) ou o patrimônio × a taxa escolhida. Com o tempo (investindo
// o mesmo por mês): quantos plantões a menos em 1, 3, 5 e 10 anos e quando o rendimento paga todas as contas (parar de vez).
// É só uma conta, não é recomendação. Escolhas guardadas no aparelho em mediplan-menos-plantoes
// ({ taxa: "real" | número, aporte, gasto, patrimonio, plantao, qtd }).
const MP_TAXAS = [10, 12, 13, 15]; // rendimento bruto ao ano, perto da Selic (a pessoa entende melhor que "acima da inflação")
const MP_ANOS = [1, 3, 5, 10];
const MP_TETO = 15; // a taxa da carteira nunca entra na conta acima disto
const mpNum = (v) => (v !== "" && v !== null && v !== undefined && Number(v) > 0 ? Number(v) : null);
const mpPlant = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
const mpPlantTxt = (n) => { const x = mpPlant(n); return x.toLocaleString("pt-BR") + (x > 0 && x < 2 ? " plantão" : " plantões"); };
function MenosPlantoes({ carteira = 0, gastoMedio = 0, aporteMedio = 0, hospital = null, renda = null, plantoesMes = 0 }) {
  const salvo = (() => { try { return JSON.parse(lsGet("mediplan-menos-plantoes") || "{}") || {}; } catch (e) { return {}; } })();
  const [cfg, setCfg] = useState({ taxa: MP_TAXAS.includes(salvo.taxa) ? salvo.taxa : "real", aporte: salvo.aporte ?? "", gasto: salvo.gasto ?? "", patrimonio: salvo.patrimonio ?? "", plantao: salvo.plantao ?? "", qtd: salvo.qtd ?? "" });
  const [opcoes, setOpcoes] = useState(false);
  useEffect(() => { registrarUso("menosplantoes"); }, []);
  const muda = (p) => setCfg((c) => { const n = { ...c, ...p }; lsSet("mediplan-menos-plantoes", JSON.stringify(n)); return n; });
  const gasto = mpNum(cfg.gasto) || gastoMedio;
  const aporte = cfg.aporte !== "" && cfg.aporte !== null ? Math.max(0, Number(cfg.aporte) || 0) : aporteMedio;
  const patrimonio = mpNum(cfg.patrimonio) || carteira;
  const plantao = mpNum(cfg.plantao) || (hospital ? hospital.liq : 0);
  const qtd = mpNum(cfg.qtd) || plantoesMes;
  if (!(plantao > 0) && !(gasto > 0)) return null;
  // 09/12/2026 (avaliação de finanças): "como rendeu" só com 1 ano de histórico, e a conta nunca passa de 15% ao ano
  const realOk = !mpNum(cfg.patrimonio) && !!(renda && !renda.pouco && renda.dias >= 330 && renda.ganho > 0 && renda.taxaAno > 0);
  const usaReal = cfg.taxa === "real" && realOk;
  const taxaAno = usaReal ? Math.min(MP_TETO, renda.taxaAno) : cfg.taxa === "real" ? 12 : cfg.taxa;
  const r = Math.pow(1 + taxaAno / 100, 1 / 12) - 1;
  const rendeHoje = patrimonio * r;
  // patrimônio daqui a m meses, investindo o mesmo todo mês; o rendimento cresce junto com ele
  const patEm = (m) => patrimonio * Math.pow(1 + r, m) + (r > 0 ? aporte * (Math.pow(1 + r, m) - 1) / r : aporte * m);
  const rendeEm = (m) => (patrimonio > 0 ? rendeHoje * patEm(m) / patrimonio : patEm(m) * r);
  const plantoesEm = (m) => (plantao > 0 ? rendeEm(m) / plantao : 0);
  let parar = null; if (gasto > 0) for (let m = 0; m <= 600; m++) if (rendeEm(m) >= gasto) { parar = m; break; }
  const pararData = parar !== null && parar > 0 ? (() => { const d = new Date(); d.setMonth(d.getMonth() + parar); return { ano: d.getFullYear(), anos: Math.round(parar / 12) }; })() : null;
  const linhas = [{ rot: "Hoje", m: 0 }, ...MP_ANOS.map((a) => ({ rot: `Em ${a} ${a === 1 ? "ano" : "anos"}`, m: a * 12 }))].map((l) => ({ ...l, n: plantoesEm(l.m) }));
  const topo = qtd > 0 ? qtd : Math.max(1, ...linhas.map((l) => l.n));
  const pctTxt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  const brl0 = (v) => fmtBRL(Math.round(v)).replace(/,00$/, "");
  const hoje = linhas[0].n;
  return (
    <section className="card mp3" data-menos-plantoes>
      <div className="mp2-h"><i aria-hidden="true"><ProIc n="calculo" size={20} /></i><b>Quando posso dar menos plantões?</b></div>
      {plantao > 0 ? (
        <div className="mp3-hero">
          <small>Hoje, seus investimentos já pagam</small>
          <b className="mono">{mpPlantTxt(hoje)}<em> por mês</em></b>
          <span>Rendem <b className="mono">{brl0(rendeHoje)}</b> por mês ({pctTxt(taxaAno)} ao ano) · plantão de <b className="mono">{brl0(plantao)}</b></span>
        </div>
      ) : (
        <div className="mp3-hero"><small>Hoje, seus investimentos rendem</small><b className="mono">{brl0(rendeHoje)}<em> por mês</em></b><span>{pctTxt(taxaAno)} ao ano</span></div>
      )}
      {plantao > 0 && <>
        <div className="mp3-sub">Quantos plantões a menos você pode dar{aporte > 0 ? <>, investindo <b className="mono">{brl0(aporte)}</b> por mês</> : ""}</div>
        <div className="mp3-linhas" role="list">
          {linhas.map((l) => {
            const tudo = qtd > 0 && l.n >= qtd;
            return (
              <div key={l.m} className={`mp3-lin ${l.m === 0 ? "mp3-hj" : ""}`} role="listitem">
                <span className="mp3-rot">{l.rot}</span>
                <span className="mp3-bar" aria-hidden="true"><i style={{ width: Math.max(l.n > 0 ? 2 : 0, Math.min(100, (l.n / topo) * 100)) + "%" }} /></span>
                <span className="mp3-val mono">{tudo ? "todos" : <>{mpPlant(l.n).toLocaleString("pt-BR")}{qtd > 0 && <small> de {qtd}</small>}</>}</span>
              </div>
            );
          })}
        </div>
      </>}
      {gasto > 0 && (
        <div className={`mp3-parar ${parar === 0 ? "ja" : ""}`}>
          <span>Rendimento paga suas contas</span>
          <b>{parar === 0 ? "Já pode" : pararData ? <>em {pararData.ano}<small> · {pararData.anos < 1 ? "menos de 1 ano" : `${pararData.anos} ${pararData.anos === 1 ? "ano" : "anos"}`}</small></> : "—"}</b>
          <small>contas de <span className="mono">{brl0(gasto)}</span> por mês, nesta simulação</small>
        </div>
      )}
      <p className="mp3-nota">Simulação com os seus números. Rendimento antes do imposto e sem descontar a inflação. Não é promessa nem recomendação.</p>
      <button type="button" className="link-btn mp2-mais" aria-expanded={opcoes} onClick={() => setOpcoes((v) => !v)}>{opcoes ? "Fechar" : "Ajustar a conta"}</button>
      {opcoes && (
        <div className="mp2-op">
          <div className="mp2-campos">
            <div className="field"><label htmlFor="mp3-pat">Patrimônio investido</label><MoneyInput id="mp3-pat" value={cfg.patrimonio} placeholder={String(Math.round(carteira))} onChange={(v) => muda({ patrimonio: v })} /></div>
            <div className="field"><label htmlFor="mp2-aporte">Vou investir por mês</label><MoneyInput id="mp2-aporte" value={cfg.aporte} placeholder={String(Math.round(aporteMedio))} onChange={(v) => muda({ aporte: v })} /></div>
            <div className="field"><label htmlFor="mp3-plantao">Valor de um plantão</label><MoneyInput id="mp3-plantao" value={cfg.plantao} placeholder={String(Math.round(hospital ? hospital.liq : 0))} onChange={(v) => muda({ plantao: v })} /></div>
            <div className="field"><label htmlFor="mp3-qtd">Plantões por mês</label><input id="mp3-qtd" type="number" inputMode="numeric" min="0" value={cfg.qtd} placeholder={String(plantoesMes || "")} onChange={(e) => muda({ qtd: e.target.value })} /></div>
            <div className="field"><label htmlFor="mp2-gasto">Gasto por mês</label><MoneyInput id="mp2-gasto" value={cfg.gasto} placeholder={String(Math.round(gastoMedio))} onChange={(v) => muda({ gasto: v })} /></div>
          </div>
          <div className="field"><label>Quanto rende ao ano</label><div className="chip-row" role="group" aria-label="Rendimento por ano">
            {realOk && <button type="button" className={`chip sm ${cfg.taxa === "real" ? "active" : ""}`} aria-pressed={cfg.taxa === "real"} onClick={() => muda({ taxa: "real" })}>Como rendeu ({pctTxt(Math.min(MP_TETO, renda.taxaAno))})</button>}
            {MP_TAXAS.map((x) => <button key={x} type="button" className={`chip sm ${taxaAno === x && !usaReal ? "active" : ""}`} aria-pressed={taxaAno === x && !usaReal} onClick={() => muda({ taxa: x })}>{x}%</button>)}
          </div></div>
          <div className="field-hint">Em branco, o app usa os seus números. O que rendeu antes não garante o que vai render.</div>
        </div>
      )}
    </section>
  );
}

function GoalsTab({ menosPlantoes = null, onVale = null, valoresPlantao = [], goals, addGoal, removeGoal, contributeGoal, valorDaMeta, setGoalFonte, setGoalPatch, aporteMedio = 0, monthExpenseItems = [], limits = {}, setLimit, viewYear, viewMonth }) {
  const FONTES = [["manual", "Eu informo"], ["carteira", "Meus investimentos"], ["patrimonio", "Meu patrimônio"]];
  const [showForm, setShowForm] = useState(goals.length === 0);
  const [nome, setNome] = useState("");
  const [valorAlvo, setValorAlvo] = useState("");
  const [valorAtual, setValorAtual] = useState("");
  const [fonte, setFonte] = useState("manual");
  const [prazo, setPrazo] = useState("");
  const [cor, setCor] = useState(PALETTE[0]);
  const [contributions, setContributions] = useState({});
  const [aberta, setAberta] = useState(null);
  const [editando, setEditando] = useState(null);
  const [erro, setErro] = useState("");
  const submit = () => {
    if (!nome.trim()) { setErro("Dê um nome para a meta."); return; }
    if (!(Number(valorAlvo) > 0)) { setErro("Informe o valor alvo."); return; }
    addGoal({ nome: nome.trim(), valorAlvo, valorAtual, fonte, prazo, cor });
    setNome(""); setValorAlvo(""); setValorAtual(""); setFonte("manual"); setPrazo(""); setShowForm(false); setErro("");
  };
  const quando = (g, atual) => {
    const n = mesesAteMeta(g, atual, aporteMedio);
    if (n === 0) return "meta alcançada";
    if (n === null) return "defina o aporte mensal";
    const d = new Date(); const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
    return `alcança em ${(MONTHS_ABBR_PT[t.getMonth()] || "").toLowerCase()}/${String(t.getFullYear()).slice(2)}`;
  };
  return (
    <div className="mt">
      {onVale && <button type="button" className="card mt-vale" id="mt-vale" onClick={onVale}><i aria-hidden="true"><ProIc n="calculo" size={20} /></i><span><b>Vale a pena esse plantão?</b><small>Veja quanto entra, quanto dá por hora e quanto ajuda nas metas</small></span><IconChevronRight size={18} /></button>}
      <TetoGastos monthExpenseItems={monthExpenseItems} limits={limits} setLimit={setLimit} viewYear={viewYear} viewMonth={viewMonth} />
      {menosPlantoes && <MenosPlantoes {...menosPlantoes} />}

      <div className="mt-head"><h3>Metas</h3><button type="button" className="link-btn" onClick={() => setShowForm((v) => !v)}>{showForm ? "Fechar" : "+ Nova meta"}</button></div>
      {showForm && (
        <div className="card">
          <div className="form-grid">
            <div className="field"><label>Nome da meta</label><input value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} placeholder="Ex: Reserva de emergência" /></div>
            <div className="field"><label>Valor alvo (R$)</label><MoneyInput value={valorAlvo} onChange={(v) => { setValorAlvo(v); setErro(""); }} /></div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>De onde vem o valor?</label>
              <div className="chip-row">
                {FONTES.map(([k, l]) => <button key={k} type="button" className={`chip sm ${fonte === k ? "active" : ""}`} aria-pressed={fonte === k} onClick={() => setFonte(k)}>{l}</button>)}
              </div>
            </div>
            {fonte === "manual" && <div className="field"><label>Valor já acumulado (R$)</label><MoneyInput value={valorAtual} onChange={setValorAtual} /></div>}
            <div className="field"><label>Prazo</label><input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} /></div>
            <div className="field color-field"><label>Cor</label><div className="color-input-wrap"><input type="color" value={cor} onChange={(e) => setCor(e.target.value)} /></div></div>
          </div>
          {erro && <div className="note-bad" style={{ marginTop: 8 }}>{erro}</div>}
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={submit}><IconPlus size={15} /> Criar meta</button>
        </div>
      )}
      {goals.length === 0 && !showForm && <div className="empty-state">Nenhuma meta cadastrada ainda. Toque em “Nova meta”.</div>}

      {goals.map((g) => {
        const atual = valorDaMeta(g);
        const pct = Math.min(100, (atual / Math.max(g.valorAlvo, 1)) * 100);
        const ab = aberta === g.id;
        return (
          <div key={g.id} className={`card mt-meta ${ab ? "open" : ""}`}>
            <button type="button" className="mt-row" aria-expanded={ab} onClick={() => { setAberta(ab ? null : g.id); setEditando(null); }}>
              <Ring pct={pct} size={48} stroke={6} color={g.cor}><b style={{ fontSize: 11 }}>{pct.toFixed(0)}%</b></Ring>
              <span className="mt-txt"><b>{g.nome}</b><small><span className="mono">{fmtBRL(atual)}</span> de <span className="mono">{fmtBRL(g.valorAlvo)}</span> · {quando(g, atual)}</small></span>
              <span className="mt-chev" aria-hidden="true">›</span>
            </button>
            {ab && (
              <div className="mt-body">
                {editando === g.id ? (
                  <GoalEditForm g={g} onSave={(p) => { setGoalPatch(g.id, p); setEditando(null); }} onCancel={() => setEditando(null)}
                    onDelete={() => { if (window.confirm(`Excluir a meta "${g.nome}"?`)) { removeGoal(g.id); setAberta(null); setEditando(null); } }} />
                ) : (
                  <>
                    <MetaMarcos atual={atual} alvo={Number(g.valorAlvo) || 0} cor={g.cor} />
                    {g.prazo && <div className="mt-prazo">Prazo: {fmtDatePt(g.prazo)}</div>}
                    <GoalProjection g={g} atual={atual} aporteSugerido={aporteMedio} hospitais={valoresPlantao} onPatch={(p) => setGoalPatch(g.id, p)} />
                    <div className="field" style={{ marginTop: 12 }}>
                      <label>De onde vem o valor</label>
                      <div className="chip-row" role="group" aria-label={"Origem do valor de " + g.nome}>
                        {FONTES.map(([k, l]) => <button key={k} type="button" className={`chip sm ${(g.fonte || "manual") === k ? "active" : ""}`} aria-pressed={(g.fonte || "manual") === k} onClick={() => setGoalFonte(g.id, k)}>{l}</button>)}
                      </div>
                    </div>
                    {(g.fonte || "manual") === "manual" && (
                      <div className="mt-aporte">
                        <div className="field"><label>Adicionar aporte (R$)</label><MoneyInput value={contributions[g.id] || ""} onChange={(v) => setContributions((p) => ({ ...p, [g.id]: v }))} /></div>
                        <button className="btn btn-ghost" onClick={() => { const v = Number(contributions[g.id]) || 0; if (v > 0) { contributeGoal(g.id, v); setContributions((p) => ({ ...p, [g.id]: "" })); } }}><IconPlus size={14} /> Adicionar</button>
                      </div>
                    )}
                    <div className="fz-btns"><button type="button" className="btn btn-ghost" onClick={() => setEditando(g.id)}>Editar meta</button></div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default GoalsTab;
