// ContabTab: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { ultimoDiaUtil, MONTHS_PT, EXP_CAT_MAP, numOf, dateStr, monthKeyOf, todayStr, fmtBRL, fmtDatePt, uid, IconPlus, IconReceipt, IconDownload, comCentavos, abrirAnexo, apagarAnexo, AnexosField, DGv, DKpi, GrupoSeg, IconCalc, IC_TOM, ProIc, MoneyInput, FORMA_CURTA, FATOR_R_MIN, INSS_TETO_2026, SALARIO_MINIMO_2026, r2, socioRetencoes, calcSimples, calcPresumido, proLaboreParaFatorR, ehDedutivel, IR_DEP_ANUAL, IR_EDU_LIMITE, irAnual, contabParams, contabGuias, baixarCsv, IconCheck } from "../app.jsx";

const ANO_TABELAS = 2026; // ano das tabelas de imposto do app (INSS, IR, Simples, presumido). Ao atualizar as tabelas, mude aqui.
// ================= Contabilidade (aba opcional): agenda de impostos, caixinha, notas e o ano =================

function ContabTab({ vinculos = [], onTaxaTodos = null, onAddDed, contab, setContab, app, taxRateGeral, setTaxRateGeral, desk, viewYear, viewMonth, monthIncomeItems = [], prevIncomeItems = [], yearIncomeItems = [], yearExpenseItems = [], pagarGuia, desfazerGuia }) {
  const [dedVerTodas, setDedVerTodas] = useState(false);
  const [avForm, setAvForm] = useState(false), [avDesc, setAvDesc] = useState(""), [avValor, setAvValor] = useState(""), [avData, setAvData] = useState(todayStr()), [avCat, setAvCat] = useState("saude"), [avAnexos, setAvAnexos] = useState([]);
  const salvarAvulsa = () => {
    const novo = { id: uid(), descricao: avDesc.trim(), valor: Number(avValor) || 0, data: avData, categoria: avCat, anexos: avAnexos };
    setContab((p) => ({ ...p, dedAvulsas: [...(p.dedAvulsas || []), novo] }));
    setAvForm(false); setAvDesc(""); setAvValor(""); setAvAnexos([]); setAvCat("saude"); setAvData(todayStr());
  };
  const removerAvulsa = (id) => {
    const x = (contab.dedAvulsas || []).find((a) => a.id === id); if (!x || !window.confirm(`Remover "${x.descricao}" do registro do IR?`)) return;
    (x.anexos || []).forEach((a) => apagarAnexo(a));
    setContab((p) => ({ ...p, dedAvulsas: (p.dedAvulsas || []).filter((a) => a.id !== id) }));
  };
  const set = (k, v) => setContab((p) => ({ ...p, [k]: v }));
  const mk = monthKeyOf(viewYear, viewMonth);
  const mes = MONTHS_PT[viewMonth].toLowerCase(), mesAnt = MONTHS_PT[(viewMonth + 11) % 12].toLowerCase();
  const hoje = todayStr();
  const boleto = contab.pagamento === "boleto";
  // agenda
  const prevPJ = prevIncomeItems.filter((i) => i.forma === "pj");
  const prevGross = prevPJ.reduce((a, i) => a + (Number(i.gross) || 0), 0);
  const prevTax = prevPJ.reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0);
  const prevPFtax = prevIncomeItems.filter((i) => i.forma === "aluguel").reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0);
  const guias = contabGuias(contab, viewYear, viewMonth, prevGross, prevTax);
  const mesPJ = monthIncomeItems.filter((i) => i.forma === "pj");
  const estMes = { mes, bruto: mesPJ.reduce((a, i) => a + (Number(i.gross) || 0), 0), imp: mesPJ.reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0) };
  if (prevPFtax > 0.004) { const dtUlt = ultimoDiaUtil(viewYear, viewMonth), dUlt = Number(dtUlt.slice(8)); /* vence no último dia útil do mês */ guias.push({ id: "carneleao", nome: "Carnê-leão do aluguel", dia: dUlt, data: dtUlt, valor: prevPFtax, sub: "imposto do aluguel recebido no mês anterior, pago no site da Receita", estimado: true }); }
  const pagos = (contab.pagos && contab.pagos[mk]) || {};
  const totGuias = guias.reduce((a, g) => a + g.valor, 0);
  const totPago = guias.filter((g) => pagos[g.id]).reduce((a, g) => a + g.valor, 0);
  // caixinha: a parte de imposto de cada recebimento
  const recebidos = monthIncomeItems.filter((i) => (i.forma === "pj" || i.forma === "aluguel") && i.recebido && (Number(i.gross) || 0) - (Number(i.net) || 0) > 0.004);
  const sep = contab.separado || {};
  const alvo = recebidos.reduce((a, i) => a + (i.gross - i.net), 0);
  const guardado = recebidos.filter((i) => sep[i.key]).reduce((a, i) => a + (i.gross - i.net), 0);
  const pctCx = alvo > 0 ? Math.round((guardado / alvo) * 100) : 0;
  const gruposCx = Object.values(recebidos.reduce((acc, i) => { const g = acc[i.nome] || (acc[i.nome] = { nome: i.nome, keys: [], imp: 0, bruto: 0, n: 0, ult: "" }); g.keys.push(i.key); g.imp += i.gross - i.net; g.bruto += i.gross; g.n += 1; if (i.dateIso > g.ult) g.ult = i.dateIso; return acc; }, {}));
  const grupoSep = (g) => g.keys.every((k) => sep[k]);
  const toggleGrupo = (g) => { const v = !grupoSep(g); setContab((p) => { const n = { ...(p.separado || {}) }; g.keys.forEach((k) => { n[k] = v; }); return { ...p, separado: n }; }); };
  // notas por tomador
  const notasMap = contab.notas || {};
  const semNotaPorForma = monthIncomeItems.filter((i) => i.forma === "socio" || i.forma === "clt");
  const tomadores = Object.values(monthIncomeItems.filter((i) => i.forma === "pj").reduce((acc, i) => {
    const k = i.nome || "Outros"; const t = acc[k] || (acc[k] = { nome: k, cor: i.cor, bruto: 0, n: 0, pend: 0, atras: false, data: null });
    t.bruto += Number(i.gross) || 0; t.n += 1;
    if (!i.recebido) { t.pend += 1; if (i.dateIso < hoje) t.atras = true; if (!t.data || i.dateIso < t.data) t.data = i.dateIso; }
    return acc;
  }, {})).sort((a, b) => b.bruto - a.bruto);
  const notaKey = (n) => mk + "|" + n;
  const toggleNota = (n) => setContab((p) => ({ ...p, notas: { ...(p.notas || {}), [notaKey(n)]: !(p.notas || {})[notaKey(n)] } }));
  const semPag = tomadores.filter((t) => notasMap[notaKey(t.nome)] && t.pend > 0);
  const semNota = tomadores.filter((t) => !notasMap[notaKey(t.nome)]);
  // o ano
  const ir = contab.ir || {};
  const setIr = (k, v) => setContab((p) => ({ ...p, ir: { ...(p.ir || {}), [k]: v } }));
  const pl = numOf(contab.proLabore);
  const calcPl = contab.modo === "contab" && pl > 0 ? (contab.regime === "presumido" ? calcPresumido(contabParams(contab, numOf(contab.receitaMes) || app.mesBruto || 0)) : calcSimples(contabParams(contab, numOf(contab.receitaMes) || app.mesBruto || 0))) : null;
  const retPl = pl > 0 ? socioRetencoes(pl) : { inss: 0, irrf: 0 };
  const vItem = (id) => (calcPl ? (calcPl.itens.find((i) => i.id === id) || { valor: 0 }).valor : (id === "inss" ? retPl.inss : id === "irrf" ? retPl.irrf : 0));
  const anoNaoPJ = yearIncomeItems.filter((i) => i.forma === "clt" || i.forma === "aluguel");
  const anoIsento = yearIncomeItems.filter((i) => i.forma === "socio" || i.forma === "div");
  const anoClt = yearIncomeItems.filter((i) => i.forma === "clt");
  const somaG = (l) => l.reduce((a, i) => a + (Number(i.gross) || 0), 0), somaT = (l) => l.reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0);
  const anoAluguel = yearIncomeItems.filter((i) => i.forma === "aluguel");
  // valores automáticos do IR, montados com o que já está no app (cada um diz de onde veio)
  const irAuto = ir.auto !== false; // "Preencher com os dados do app" (pode desligar)
  const sug = irAuto ? { rend: pl * 12 + somaG(anoNaoPJ), inss: vItem("inss") * 12, retido: vItem("irrf") * 12 + somaT(anoClt) + somaT(anoAluguel), pgbl: Number(app.pgblAno) || 0 } : {};
  const fontes = {
    rend: [pl > 0 && `pró-labore 12 × ${fmtBRL(pl)}`, somaG(anoClt) > 0 && `carteira assinada ${fmtBRL(somaG(anoClt))}`, somaG(anoAluguel) > 0 && `aluguel ${fmtBRL(somaG(anoAluguel))}`].filter(Boolean),
    retido: [vItem("irrf") > 0 && `imposto do pró-labore 12 × ${fmtBRL(vItem("irrf"))}`, somaT(anoClt) > 0 && `descontado na carteira ${fmtBRL(somaT(anoClt))}`, somaT(anoAluguel) > 0 && `carnê-leão do aluguel ${fmtBRL(somaT(anoAluguel))}`].filter(Boolean),
    inss: [vItem("inss") > 0 && `INSS do pró-labore 12 × ${fmtBRL(vItem("inss"))}`].filter(Boolean),
    pgbl: [sug.pgbl > 0 && `aportes em PGBL lançados em Investimentos`].filter(Boolean),
  };
  const val = (k) => (ir[k] === undefined || ir[k] === "" || ir[k] === null ? sug[k] || 0 : numOf(ir[k]));
  // gastos registrados só para o IR (não entram em ganhos e custos do app)
  const avulsas = (contab.dedAvulsas || []).filter((x) => String(x.data || "").slice(0, 4) === String(viewYear))
    .map((x) => ({ key: "av-" + x.id, avId: x.id, soIR: true, description: x.descricao || "Gasto dedutível", amount: Number(x.valor) || 0, category: x.categoria || "saude", dateIso: x.data, anexos: x.anexos || [], dedutivel: true }));
  const dedAno = [...yearExpenseItems.filter(ehDedutivel), ...avulsas];
  const somaCat = (c) => dedAno.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0);
  const dep = Math.max(0, Math.round(numOf(ir.dependentes)));
  const rend = val("rend");
  const saude = somaCat("saude"), educ = Math.min(somaCat("educacao"), IR_EDU_LIMITE * (1 + dep));
  const pgbl = Math.min(val("pgbl"), rend * 0.12);
  const deducoes = val("inss") + saude + educ + dep * IR_DEP_ANUAL + pgbl;
  const irr = irAnual(rend, deducoes);
  const irSemGastos = irAnual(rend, deducoes - saude - educ);
  const devolucaoDed = rend > 0 ? Math.max(0, irSemGastos.devido - irr.devido) : 0;
  const retido = val("retido");
  const saldoIr = retido - irr.devido;
  const outrosDed = dedAno.filter((e) => !["saude", "educacao"].includes(e.category));
  const porCat = Object.values(dedAno.reduce((m, e) => { const c = EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros; (m[c.id] = m[c.id] || { nome: c.label, cor: c.color, v: 0, n: 0 }).v += e.amount; m[c.id].n += 1; return m; }, {})).sort((a, b) => b.v - a.v);
  // relatório
  const relatorio = (ano) => {
    const inc = ano ? yearIncomeItems : monthIncomeItems, exps = ano ? dedAno : yearExpenseItems.filter((e) => e.dateIso && e.dateIso.slice(0, 7) === mk && ehDedutivel(e));
    const L = [["Sallos · relatório para o contador", ano ? "ano de " + viewYear : mes + " de " + viewYear], [], ["RECEITAS"], ["Data", "Tomador", "Valor bruto", "Imposto estimado", "Líquido", "Recebido", "Nota emitida"]];
    inc.forEach((i) => L.push([fmtDatePt(i.dateIso), i.nome, Number(i.gross) || 0, (Number(i.gross) || 0) - (Number(i.net) || 0), Number(i.net) || 0, i.recebido ? "sim" : "não", notasMap[(i.dateIso || "").slice(0, 7) + "|" + i.nome] ? "sim" : "não"]));
    L.push([], ["Total bruto", "", inc.reduce((a, i) => a + (Number(i.gross) || 0), 0)]);
    if (!ano) { L.push([], ["GUIAS DO MÊS"], ["Guia", "Vencimento", "Valor", "Pago"]); guias.forEach((g) => L.push([g.nome, fmtDatePt(g.data), g.valor, pagos[g.id] ? "sim" : "não"])); }
    L.push([], ["DESPESAS DEDUTÍVEIS"], ["Data", "Descrição", "Categoria", "Valor", "Nota anexada"]);
    exps.forEach((e) => L.push([fmtDatePt(e.dateIso), e.description + (e.soIR ? " (registrado só para o IR)" : ""), (EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros).label, e.amount, (e.anexos || []).length ? (e.anexos || []).map((a) => a.nome).join(", ") : "não"]));
    baixarCsv(`mediplan-contador-${ano ? viewYear : mk}.csv`, L);
  };
  const tag = (t, c) => <span className={`ctg ${c}`}>{t}</span>;
  const stGuia = (g) => pagos[g.id] ? tag("pago", "ok") : g.data < hoje ? tag("vencida", "bad") : g.data === hoje ? tag("vence hoje", "bad") : null; // 09/12/2026: selo só quando pede atenção (vencida, vence hoje) ou paga

  const kpis = (
    <div className={desk ? "dkpis" : "ct-kpis"}>
      <DKpi label={"Impostos de " + mes} value={fmtBRL(totGuias)} sub={guias.length ? `${guias.length} ${guias.length === 1 ? "guia" : "guias"} · ${guias.filter((g) => pagos[g.id]).length} paga(s)` : "nada a pagar"} />
      <DKpi label="Caixinha do imposto" value={fmtBRL(guardado)} sub={alvo - guardado > 0.004 ? "falta separar " + fmtBRL(alvo - guardado) : "tudo separado"} subTone={alvo - guardado > 0.004 ? "#B45309" : "#15803D"} />
      <DKpi label="Notas sem pagamento" value={String(semPag.length)} sub={semPag.length ? fmtBRL(semPag.reduce((a, t) => a + t.bruto, 0)) + " a receber" : semNota.length ? semNota.length + " sem nota marcada" : "tudo em dia"} subTone={semPag.some((t) => t.atras) ? "#B91C1C" : "#64748B"} />
      <DKpi label={"IR de " + viewYear + " (estimativa)"} value={rend > 0 ? (saldoIr >= 0 ? "+ " : "− ") + fmtBRL(Math.abs(saldoIr)) : "—"} tone={rend > 0 ? (saldoIr >= 0 ? "#15803D" : "#B91C1C") : null} sub={rend > 0 ? (saldoIr >= 0 ? "você recebe de volta" : "você ainda paga") : "preencha quanto recebeu"} />
    </div>
  );
  const GRUPOS = [
    ["pj", "Nota da minha empresa", "nota", "#DBEAFE", (v) => "Imposto estimado: " + fmtBRL(v.imp) + ". As guias estão na agenda abaixo."],
    ["socio", "Pix de empresa em que sou sócio", "socio", "#EDE9FE", () => "Nada a pagar. Entra como rendimento isento na declaração."],
    ["clt", "Carteira assinada", "clt", "#DCFCE7", () => "Nada a pagar. O imposto já vem descontado no holerite."],
    ["div", "Dividendos", "div", "#FEF3C7", () => "Isentos até R$ 50 mil por mês da mesma empresa; acima disso, 10% retidos na fonte."],
    ["aluguel", "Aluguel", "aluguel", "#FCE7F3", (v) => "Carnê-leão estimado: " + fmtBRL(v.imp) + ", pago até o último dia útil do mês seguinte."],
    ["outro", "Outras receitas", "outro", "#F1F5F9", () => "Processo, Pix devolvido e restituição não têm imposto a pagar."],
  ];
  const resumoFormas = GRUPOS.map(([k, nome, ic, bg, oque]) => {
    const l = monthIncomeItems.filter((i) => i.forma === k);
    if (!l.length) return null;
    const v = { tot: l.reduce((a, i) => a + (Number(i.gross) || 0), 0), imp: l.reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0) };
    return { k, nome, ic, bg, v, oque: oque(v), quem: [...new Set(l.map((i) => i.nome.split(" · ")[0]))].slice(0, 3).join(", ") };
  }).filter(Boolean);
  const quadro = (
    <div className="ct-formas-in">
      {resumoFormas.length === 0 ? <div className="empty-state" style={{ padding: "12px 0" }}>Nenhuma receita em {mes}.</div> : resumoFormas.map((g) => (
        <div key={g.k} className="ct-fm" data-forma={g.k}>
          <i style={{ background: g.bg }} aria-hidden="true"><ProIc n={g.ic} size={19} color={IC_TOM[g.bg]} /></i>
          <span className="ct-l"><b>{g.nome}</b><small>{g.quem}</small></span>
          <b className="mono ct-v">{fmtBRL(g.v.tot)}</b>
          <div className="ct-fm-o">{g.oque}</div>
        </div>
      ))}
    </div>
  );
  const agenda = (
    <div className="card" id="ct-agenda">
      <div className="card-head"><h3 className="card-title">Guias para pagar</h3><span className="card-note">referente a {mesAnt}</span></div>
      {guias.length === 0 ? <div className="empty-state" style={{ padding: "12px 0" }}>{prevGross > 0 ? "Nenhuma guia neste mês." : `Sem receitas em ${mesAnt}, então não há imposto a pagar em ${mes}.`}</div> : (
        <div className="ct-list">
          {guias.map((g) => (
            <div key={g.id} className={`ct-row ${pagos[g.id] ? "pago" : ""}`} data-guia={g.id}>
              <span className="ct-l"><b>{g.nome}</b>{stGuia(g)}<small>vence {fmtDatePt(g.data).slice(0, 5)}{g.sub ? " · " + g.sub : ""}</small></span>
              <b className="mono ct-v">{fmtBRL(g.valor)}</b>
              <button type="button" className={`btn ${pagos[g.id] ? "btn-ghost" : "btn-primary"} sm`} onClick={() => pagos[g.id] ? desfazerGuia(mk, g.id) : pagarGuia(mk, g)}>{pagos[g.id] ? "Desfazer" : "Paguei"}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
  const caixinha = (
    <div className="card" id="ct-caixa">
      <div className="card-head"><h3 className="card-title">Separe do que recebeu</h3></div>
      {recebidos.length === 0 ? <div className="empty-state" style={{ padding: "12px 0" }}>Quando um pagamento cair, aparece aqui quanto dele é imposto para você separar.</div> : (<>
        <div className="ct-list">
          {gruposCx.map((g) => { const ok = grupoSep(g); return (
            <label key={g.nome} className="ct-row ct-chk">
              <input type="checkbox" checked={ok} onChange={() => toggleGrupo(g)} />
              <span className="ct-l"><b>{g.nome}{g.n > 1 ? <small style={{ display: "inline", marginLeft: 6 }}>({g.n})</small> : null}</b><small>{g.n > 1 ? "último em " : "recebido "}{fmtDatePt(g.ult).slice(0, 5)} · {fmtBRL(g.bruto)}</small></span>
              <b className="mono ct-v" style={{ color: ok ? "#15803D" : null }}>{ok ? "✓ " : "separe "}{fmtBRL(g.imp)}</b>
            </label>
          ); })}
        </div>
        
      </>)}
    </div>
  );
  const notas = (
    <div className="card" id="ct-notas">
      <div className="card-head"><h3 className="card-title">Notas do mês</h3><span className="card-note">{mes}</span></div>
      {semNotaPorForma.length > 0 && <div className="field-hint" style={{ marginTop: 0, marginBottom: 6 }}>Não precisam de nota: {[...new Set(semNotaPorForma.map((i) => i.nome.split(" · ")[0] + " (" + FORMA_CURTA[i.forma] + ")"))].join(", ")}.</div>}
      {tomadores.length === 0 ? <div className="empty-state" style={{ padding: "12px 0" }}>{semNotaPorForma.length ? "Nenhuma receita com nota em " + mes + "." : "Nenhuma receita em " + mes + "."}</div> : (
        <div className="ct-list">
          {tomadores.map((t) => { const emit = !!notasMap[notaKey(t.nome)]; return (
            <div key={t.nome} className="ct-row" data-tomador={t.nome}>
              <span className="ct-l"><b><span className="legend-dot" style={{ background: t.cor, marginRight: 7 }} />{t.nome}{t.n > 1 ? <small style={{ display: "inline", marginLeft: 6 }}>({t.n})</small> : null}</b>
                <small>{emit ? "nota emitida" : <b style={{ color: "#B45309" }}>falta emitir a nota</b>} · {t.pend === 0 ? <b style={{ color: "#15803D" }}>recebido</b> : t.atras ? <b style={{ color: "#B91C1C" }}>pagamento atrasado</b> : "previsto " + fmtDatePt(t.data)}</small></span>
              <b className="mono ct-v">{fmtBRL(t.bruto)}</b>
              <button type="button" className={`btn ${emit ? "btn-ghost" : "btn-primary"} sm`} onClick={() => toggleNota(t.nome)}>{emit ? "Desfazer" : "Emiti"}</button>
            </div>
          ); })}
        </div>
      )}
    </div>
  );
  // campo do IR: mostra o valor automático (do app) já preenchido; ao digitar, vale o seu número, com "Voltar ao automático"
  const irCampo = (k, rotulo) => {
    const manual = !(ir[k] === undefined || ir[k] === "" || ir[k] === null);
    const auto = sug[k] || 0;
    return (
      <div className="field ir-campo" key={k} data-ir={k}>
        <label>{rotulo} {manual ? <span className="ir-tag eu">você alterou</span> : auto > 0 ? <span className="ir-tag">automático</span> : null}</label>
        <MoneyInput value={manual ? ir[k] : (auto > 0 ? Math.round(auto * 100) / 100 : "")} onChange={(v) => setIr(k, v)} />
        {manual && auto > 0 && Math.abs(numOf(ir[k]) - auto) > 0.5
          ? <button type="button" className="link-btn ir-volta" onClick={() => setIr(k, "")}>Voltar ao automático ({fmtBRL(auto)})</button>
          : !manual && auto > 0 && fontes[k] && fontes[k].length > 0 && <div className="field-hint">{fontes[k].join(" + ")}</div>}
      </div>
    );
  };
  const irBody = (
    <div className="ct-ir">
      <div className="form-grid">
        <label className="vib-op ir-auto" htmlFor="ir-auto" style={{ gridColumn: "1 / -1", marginTop: 0 }}>
          <span>Preencher com os dados do app</span>
          <input id="ir-auto" type="checkbox" checked={irAuto} onChange={(e) => setIr("auto", e.target.checked)} />
        </label>
        {irAuto && <div className="field ir-campo" data-ir="pl">
          <label htmlFor="ir-pl">Seu pró-labore por mês (R$)</label>
          <MoneyInput id="ir-pl" value={contab.proLabore || ""} onChange={(v) => setContab((p) => ({ ...p, proLabore: v === "" ? "" : String(v) }))} />
          <div className="field-hint">{pl > 0 ? "O mesmo de Impostos › Ajustar o imposto." : "O “salário” que a sua empresa paga a você. Com ele, o app calcula o resto."}</div>
        </div>}
        {irCampo("rend", "Quanto você recebeu no ano (R$)")}
        {irCampo("retido", "Imposto já pago no ano (R$)")}
        {irCampo("inss", "INSS pago no ano (R$)")}
        {irCampo("pgbl", "Previdência privada PGBL (R$)")}
        {irAuto && anoIsento.length > 0 && (
          <div className="field ir-campo" data-ir="isento">
            <label>Recebido sem imposto no ano <span className="ir-tag">automático</span></label>
            <div className="ir-fixo mono">{fmtBRL(anoIsento.reduce((a, i) => a + (Number(i.forma === "socio" ? i.net : i.gross) || 0), 0))}</div>
            <div className="field-hint">Pix como sócio e dividendos. Vai na ficha de rendimentos isentos.</div>
          </div>
        )}
        <div className="field"><label>Dependentes</label><input type="number" inputMode="numeric" min="0" value={ir.dependentes || ""} placeholder="0" onChange={(e) => setIr("dependentes", e.target.value)} /></div>
      </div>
      <div className="ct-ir-res">
        <div className="kv-line"><span>Imposto do ano</span><b className="mono">{fmtBRL(irr.devido)}</b></div>
        <div className="kv-line"><span>Declaração mais vantajosa</span><b>{irr.usaSimp ? "Simplificada" : "Completa"}</b></div>
        {rend > 600000 && <div className="field-hint" id="ir-minimo">Renda acima de R$ 600 mil no ano tem imposto mínimo, que o app não calcula. Confirme com seu contador.</div>}
        <div className={`ct-ir-box ${saldoIr >= 0 ? "ok" : "bad"}`}><small>Declaração de {viewYear + 1}</small><b className="mono">{rend <= 0 ? "Preencha quanto você recebeu" : Math.abs(saldoIr) < 0.5 ? "Nada a pagar nem a receber" : (saldoIr >= 0 ? "Você recebe de volta " : "Você ainda paga ") + fmtBRL(Math.abs(saldoIr))}</b></div>
      </div>
    </div>
  );
  const dedAteHoje = [...dedAno].filter((e) => String(e.dateIso).slice(0, 7) <= todayStr().slice(0, 7)).sort((x, y) => String(y.dateIso).localeCompare(String(x.dateIso)));
  const dedSemNota = dedAteHoje.filter((e) => !(e.anexos || []).length).length;
  const dedLista = dedVerTodas ? dedAteHoje : dedAteHoje.slice(0, 6);
  const somaSaude = dedAno.filter((e) => e.category === "saude").reduce((t, e) => t + e.amount, 0);
  const somaEscola = dedAno.filter((e) => e.category === "educacao").reduce((t, e) => t + e.amount, 0);
  const dedBody = (
    <div>
      <div className={`ded-dev ${devolucaoDed > 0 ? "ok" : ""}`}>
        {rend <= 0 ? (<><small>Economia no imposto de renda</small><b className="mono">—</b><span>Preencha “Quanto você recebeu no ano” no quadro do imposto de renda.</span></>)
          : devolucaoDed > 0 ? (<><small>Economia no imposto de renda</small><b className="mono">{fmtBRL(devolucaoDed)}</b><span>É quanto você deixa de pagar em {viewYear} por causa dos gastos com saúde e escola.</span></>)
          : (<><small>Economia no imposto de renda</small><b className="mono">R$ 0,00</b><span>Por enquanto seus gastos ainda não diminuem o imposto. Continue guardando as notas.</span></>)}
      </div>
      <div className="ded-tot"><span>Saúde <b className="mono">{fmtBRL(somaSaude)}</b></span><span>Escola <b className="mono">{fmtBRL(somaEscola)}</b></span></div>
      {somaEscola > IR_EDU_LIMITE * (1 + dep) && <div className="field-hint" style={{ margin: "-6px 2px 12px" }}>Escola desconta no máximo {fmtBRL(IR_EDU_LIMITE)} por pessoa no ano. O cálculo acima já considera isso.</div>}
      <button type="button" className={`btn btn-primary sm ded-add ${avForm ? "on" : ""}`} onClick={() => setAvForm(!avForm)}><IconPlus size={14} color="#fff" /> Adicionar gasto com nota</button>
      {avForm && (
        <div className="ded-av">
          <p className="line-sub" style={{ margin: "0 0 10px" }}>Use para gastos de saúde ou escola que você quer guardar para o imposto de renda, inclusive de meses antes de usar o app. Não muda o seu saldo.</p>
          <div className="form-grid">
            <div className="field" style={{ gridColumn: "1 / -1" }}><label>O que foi</label><input value={avDesc} onChange={(e) => setAvDesc(e.target.value)} placeholder="Ex: consulta, exame, dentista, escola" /></div>
            <div className="field"><label>Valor (R$)</label><MoneyInput value={avValor} onChange={setAvValor} /></div>
            <div className="field"><label>Data</label><input type="date" value={avData} max={todayStr()} onChange={(e) => setAvData(e.target.value)} /></div>
          </div>
          <div className="field"><label>É de</label><div className="chip-row">{[["saude", "Saúde"], ["educacao", "Escola"]].map(([k, l]) => <button key={k} type="button" className={`chip sm ${avCat === k ? "active" : ""}`} aria-pressed={avCat === k} onClick={() => setAvCat(k)}>{l}</button>)}</div></div>
          <div className="field"><label>Foto ou PDF da nota</label><AnexosField value={avAnexos} onChange={setAvAnexos} /></div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-primary sm" disabled={!avDesc.trim() || !(Number(avValor) > 0) || !avData} onClick={salvarAvulsa}>Salvar</button>
            <button type="button" className="btn btn-ghost sm" onClick={() => setAvForm(false)}>Cancelar</button>
          </div>
        </div>
      )}
      {dedAteHoje.length === 0 ? <div className="empty-state">Nenhum gasto de saúde ou escola em {viewYear}. Plano de saúde e escola lançados em Despesas aparecem aqui sozinhos.</div> : (<>
        <div className="ded-lista">
          {dedLista.map((e) => (
            <div key={e.key} className="ded-it"><span><b>{e.description}</b><small>{fmtDatePt(e.dateIso)} · {e.category === "educacao" ? "Escola" : e.category === "saude" ? "Saúde" : (EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros).label}</small></span>
              <span className="ded-r"><b className="mono">{fmtBRL(e.amount)}</b>{(e.anexos || []).length ? e.anexos.map((a) => <button key={a.id} type="button" className="link-btn" onClick={() => abrirAnexo(a)}><ProIc n="clipe" size={13} /> ver nota</button>) : <small className="ded-sem">falta a nota</small>}{e.soIR && <button type="button" className="link-btn ded-rm" onClick={() => removerAvulsa(e.avId)}>remover</button>}</span></div>
          ))}
        </div>
        {dedAteHoje.length > 6 && <button type="button" className="link-btn" style={{ marginTop: 8 }} onClick={() => setDedVerTodas(!dedVerTodas)}>{dedVerTodas ? "Ver menos" : `Ver todos (${dedAteHoje.length})`}</button>}
        
        
      </>)}
    </div>
  );
  const relBody = (
    <div>
      <p className="line-sub" style={{ marginTop: 0 }}>Planilha com receitas por tomador, notas, guias e despesas dedutíveis. Abre no Excel ou no Google Planilhas.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={() => relatorio(false)}><IconDownload size={15} /> Planilha de {mes}</button>
        <button className="btn btn-ghost" onClick={() => relatorio(true)}><IconDownload size={15} /> Ano de {viewYear}</button>
      </div>
    </div>
  );
  const calcSub = contab.modo === "contab" ? (contab.regime === "presumido" ? "Lucro Presumido" : "Simples Nacional") + " · imposto por imposto" : (Number(taxRateGeral) || 0).toLocaleString("pt-BR") + "% de imposto";
  const proxGuia = guias.filter((x) => !pagos[x.id]).sort((x, y) => String(x.data).localeCompare(String(y.data)))[0];
  const nPagas = guias.filter((x) => pagos[x.id]).length;
  // 12/12/2026: a porcentagem do imposto vem de um faturamento digitado; se o mês real fugir mais de 20% dele, avisa e oferece trocar
  const difFat = contab.modo === "contab" && numOf(contab.receitaMes) > 0 && app.mesBruto > 0 && Math.abs(app.mesBruto - numOf(contab.receitaMes)) / numOf(contab.receitaMes) > 0.2;
  const heroCt = (
    <div className="ct-hero" id="ct-resumo">
      {viewYear > ANO_TABELAS && <span className="ct-hero-ano" id="ct-ano-tabela">Conta feita com as tabelas de {ANO_TABELAS}. As de {viewYear} ainda não entraram no app.</span>}
      {difFat && <span className="ct-hero-ano" id="ct-dif-fat">A conta usa {fmtBRL(numOf(contab.receitaMes))} por mês; {app.mesLabel} tem {fmtBRL(app.mesBruto)}. <button type="button" className="link-btn" onClick={() => set("receitaMes", String(Math.round(app.mesBruto * 100) / 100))}>Usar {fmtBRL(app.mesBruto)}</button></span>}
      <div className={`ct-hero-2 ${alvo > 0.004 ? "dois" : ""}`}>
        <div><span className="ct-hero-l">Guias para pagar</span><b className="mono ct-hero-v">{comCentavos(fmtBRL(totGuias))}</b></div>
        {alvo > 0.004 && <div id="ct-separar"><span className="ct-hero-l">Separar do que recebeu</span><b className="mono ct-hero-v">{comCentavos(fmtBRL(Math.max(0, alvo - guardado)))}</b></div>}
      </div>
      {(() => { const t = (() => { if (guias.length === 0) return "nada a pagar neste mês"; if (nPagas === guias.length) return "tudo pago"; const venc = guias.filter((x) => !pagos[x.id] && x.data < hoje).length; if (venc) return ""; return `${guias.length - nPagas} ${guias.length - nPagas === 1 ? "guia a pagar" : "guias a pagar"} · próxima vence ${fmtDatePt(proxGuia.data).slice(0, 5)}`; })(); return t ? <span className="ct-hero-s">{t}</span> : null; })()}
      {alvo > 0.004 && (
        <div className="ct-hero-cx">
          <div className="ct-hero-cx-t"><span>Já separou</span><b className="mono">{fmtBRL(guardado)} <small>de {fmtBRL(alvo)}</small></b></div>
          <div className="ct-hero-bar"><i style={{ width: Math.min(100, (guardado / alvo) * 100) + "%" }} /></div>
        </div>
      )}
    </div>
  );
  const gFormas = <DGv id="ct-formas" icon={<IconReceipt size={18} />} tone="#0F766E" title="De onde vem o imposto" sub="cada forma de receber, explicada" val="">{quadro}</DGv>;
  const gIr = <DGv id="ct-ir" open icon={<IconCalc size={18} />} tone="#15803D" title={"Imposto de renda de " + viewYear} sub="valor aproximado" val={rend > 0 && Math.abs(saldoIr) < 0.5 ? "nada a pagar" : rend > 0 ? (saldoIr >= 0 ? "recebe " : "paga ") + fmtBRL(Math.abs(saldoIr)) : ""}>{irBody}</DGv>;
  const gDed = <DGv id="ct-ded" open icon={<IconReceipt size={18} />} tone="#6D28D9" title="Gastos que descontam no IR" sub="saúde e escola, com as notas" val={fmtBRL(somaSaude + somaEscola)}>{dedBody}</DGv>;
  const gRel = <DGv id="ct-rel" open icon={<IconDownload size={18} />} tone="#1D4ED8" title="Relatório para o contador" sub="planilha do mês ou do ano" val="">{relBody}</DGv>;
  const gCalc = <DGv id="ct-calc" icon={<IconCalc size={18} />} tone="#334155" title="Ajustar o imposto" sub={calcSub + (boleto ? " · boleto do contador" : " · guias")} val="">
          <ContabCalc contab={contab} setContab={setContab} app={app} taxRateGeral={taxRateGeral} setTaxRateGeral={setTaxRateGeral} vinculos={vinculos} onTaxaTodos={onTaxaTodos} estMes={estMes} />
          <div className="ct-pag-t">Como você paga</div>
          <div className="ct-pag-w">
      <div className="ct-pag" role="group" aria-label="Como você paga os impostos">
          <button type="button" className={`chip sm ${!boleto ? "active" : ""}`} aria-pressed={!boleto} onClick={() => set("pagamento", "guias")}>Pago as guias</button>
          <button type="button" className={`chip sm ${boleto ? "active" : ""}`} aria-pressed={boleto} onClick={() => set("pagamento", "boleto")}>Boleto único do contador</button>
        </div>
        {boleto && (
          <div className="ct-bol">
            <div className="field"><label htmlFor="ct-bol-v">Valor do boleto (R$)</label><MoneyInput id="ct-bol-v" value={contab.boletoValor === undefined ? "" : contab.boletoValor} onChange={(v) => set("boletoValor", v)} placeholder="em branco: o app estima" /></div>
            <div className="field"><label htmlFor="ct-bol-d">Vence todo dia</label><input id="ct-bol-d" type="number" inputMode="numeric" min="1" max="31" value={contab.boletoDia || 20} onChange={(e) => set("boletoDia", e.target.value)} /></div>
          </div>
        )}
  </div>
        </DGv>;
  const [abaCt, setAbaCt] = useState("mes");
  return (
    <div className={`ct ${desk ? "desk" : ""}`}>
      <GrupoSeg itens={[["mes", "Este mês"], ["notas", "Notas"], ["ir", "IR do ano"]]} ativo={abaCt} onPick={setAbaCt} />
      {abaCt === "mes" && <>
        {heroCt}
        {desk ? <div className="dgrid" style={{ gridTemplateColumns: "1.3fr 1fr", alignItems: "start" }}>{agenda}{caixinha}</div> : <>{agenda}{caixinha}</>}
        <div className="dgvs">{gFormas}{gCalc}</div>
      </>}
      {abaCt === "notas" && <>{notas}<div className="dgvs">{gRel}</div></>}
      {abaCt === "ir" && <div className={desk ? "dgrid" : "dgvs"} style={desk ? { gridTemplateColumns: "1.3fr 1fr", alignItems: "start" } : null}>{gIr}{gDed}</div>}
    </div>
  );
}

// Contabilidade: porcentagem fixa ou cálculo simples dos impostos da PJ, com a conta detalhada à parte
function ContabCalc({ contab, setContab, app, taxRateGeral, setTaxRateGeral, vinculos = [], onTaxaTodos = null, estMes = null }) {
  const set = (k, v) => setContab((p) => ({ ...p, [k]: v }));
  const usaContab = contab.modo === "contab";
  const recAuto = !(numOf(contab.receitaMes) > 0) && estMes && estMes.bruto > 0;
  const p = { receitaMes: numOf(contab.receitaMes) || (recAuto ? r2(estMes.bruto) : 0), rbt12: numOf(contab.rbt12), proLabore: numOf(contab.proLabore), folha: numOf(contab.folha), issPct: numOf(contab.issPct), hospitalar: !!contab.hospitalar, contador: numOf(contab.contador) };
  const simples = calcSimples(p), presumido = calcPresumido(p);
  const isS = contab.regime !== "presumido";
  const res = isS ? simples : presumido, outro = isS ? presumido : simples;
  const has = p.receitaMes > 0;
  const pct = (n, d = 2) => (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%";
  const plAlvo = proLaboreParaFatorR(p);
  const alt = simples.anexo === "V" ? calcSimples({ ...p, proLabore: Math.max(plAlvo, p.proLabore) }) : calcSimples(p, "V");
  const ganhoFatorR = simples.anexo === "V" ? simples.total - alt.total : alt.total - simples.total;
  const dif = Math.abs(simples.total - presumido.total);
  const menor = simples.total <= presumido.total ? "simples" : "presumido";
  const val = (id) => (res.itens.find((i) => i.id === id) || { valor: 0 }).valor;
  const num = (k, label, hint, extra) => (
    <div className="field">
      <label htmlFor={"ct-" + k}>{label}</label>
      <MoneyInput id={"ct-" + k} value={contab[k] === undefined || contab[k] === null ? "" : contab[k]} onChange={(v) => set(k, v)} />
      {extra}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  );
  // lista em linguagem simples: o que é pago, quando e quanto
  const simplesLista = (isS
    ? [["DAS", "A guia única da empresa no Simples. Vence todo dia 20.", val("das")]]
    : [["Imposto sobre o lucro (IRPJ e CSLL)", "Pago a cada 3 meses. Aqui aparece a parte de um mês, para você reservar.", val("irpj") + val("adicional") + val("csll")],
       ["PIS e Cofins", "Pagos todo mês, até o dia 25.", val("pis") + val("cofins")],
       ["ISS", "Imposto da prefeitura sobre o serviço.", val("iss")],
       ["INSS da empresa", "20% sobre o seu pró-labore e os salários.", val("cpp")]]
  ).concat([
    ["FGTS dos funcionários", "8% sobre os salários.", val("fgts")],
    ["INSS do sócio", "Conta para a sua aposentadoria. Sai do seu pró-labore.", val("inss")],
    ["Imposto de renda do pró-labore", "Também sai do seu pró-labore.", val("irrf")],
  ]).filter((x) => x[2] > 0.004);
  const outros = res.folha + res.contador;
  const fica = Math.max(0, res.liquidoSocio);
  const partes = [["Impostos", res.total, "var(--brick)"], ["Funcionários e contador", outros, "#94A3B8"], ["Fica com você", fica, "var(--teal)"]].filter((x) => x[1] > 0.004);
  const somaPartes = partes.reduce((a, x) => a + x[1], 0) || 1;
  const linha = (i) => (
    <div key={i.id} className="tax-row" data-tax={i.id}>
      <div className="tax-l">
        <b>{i.nome}</b>
        <small className="mono">{fmtBRL(i.base)} × {pct(i.aliq)}</small>
        {i.obs ? <small>{i.obs}</small> : null}
        <small className="tax-pay">{i.guia} · {i.venc}</small>
      </div>
      <div className="tax-r"><b className="mono">{fmtBRL(i.valor)}</b><small>{pct(res.receita > 0 ? (i.valor / res.receita) * 100 : 0)} do faturamento</small></div>
    </div>
  );
  const col = (r, nome, id) => (
    <div className={`cmp-col ${menor === id ? "best" : ""} ${(id === "simples") === isS ? "sel" : ""}`} data-regime={id}>
      <div className="cmp-head"><b>{nome}</b>{menor === id && dif >= 0.01 ? <span className="badge badge-paid" style={{ cursor: "default" }}>menor nesta simulação</span> : null}</div>
      <div className="kv-line"><span>Tributos da empresa</span><b className="mono">{fmtBRL(r.empresa)}</b></div>
      <div className="kv-line"><span>Descontos do sócio</span><b className="mono">{fmtBRL(r.socio)}</b></div>
      <div className="kv-line total"><span>Total no mês</span><b className="mono">{fmtBRL(r.total)}</b></div>
      <div className="kv-line"><span>Carga sobre o faturamento</span><b className="mono">{pct(r.carga)}</b></div>
      <div className="kv-line"><span>Sobra para o sócio</span><b className="mono">{fmtBRL(r.liquidoSocio)}</b></div>
    </div>
  );
  // 16/12/2026 (pedido do João): uma porcentagem só para a empresa. Hospital com porcentagem própria não seguia a da tela Impostos;
  // aqui aparece quem usa outra e um botão para todos usarem a da empresa
  const taxaEmp = usaContab ? (has ? Math.round(res.carga * 100) / 100 : null) : (Number(taxRateGeral) || 0);
  const pjs = vinculos.filter((v) => !v.arquivado && (v.forma || "pj") === "pj");
  const difs = taxaEmp === null ? [] : pjs.filter((v) => v.taxOverride !== null && v.taxOverride !== undefined && v.taxOverride !== "" && Math.abs(Number(v.taxOverride) - taxaEmp) > 0.005);
  const fmtP = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";
  // 16/12/2026 (3ª versão, pedido do João): primeiro a pessoa diz como a empresa paga (Simples, Presumido ou só uma porcentagem).
  // Com o regime, a tela abre cada imposto; a porcentagem de cada plantão continua sendo a estimativa
  const ex = taxaEmp === null ? null : { imp: 10000 * taxaEmp / 100, fica: 10000 * (1 - taxaEmp / 100) };
  const hospBloco = taxaEmp === null || !difs.length ? null : (
    <div className="ct-hosp" id="ct-hosp-dif">
      <b>{difs.length === 1 ? "Este hospital está com outro número:" : "Estes hospitais estão com outro número:"}</b>
      <div className="ct-hosp-l">{difs.map((v) => <span key={v.id} className="ct-hosp-i"><i style={{ background: v.cor }} />{v.nome}<b className="mono">{fmtP(v.taxOverride)}</b></span>)}</div>
      {onTaxaTodos && <button type="button" className="btn btn-primary sm" id="ct-usar-todos" onClick={() => onTaxaTodos(difs.map((v) => v.id), taxaEmp)}>Trocar para {fmtP(taxaEmp)}</button>}
    </div>
  );
  const okHosp = taxaEmp !== null && pjs.length > 0 && !difs.length ? <div className="ct-hosp-ok" id="ct-hosp-ok"><IconCheck size={14} /> Vale para {pjs.length === 1 ? "o seu hospital" : `os ${pjs.length} hospitais`}</div> : null;
  const exBloco = ex ? <div className="ct-ex" id="ct-exemplo">A cada <b className="mono">{fmtBRL(10000)}</b> recebidos: <b className="mono neg">{fmtBRL(ex.imp)}</b> de imposto e <b className="mono pos">{fmtBRL(ex.fica)}</b> para você. Só os {fmtBRL(ex.fica)} entram no saldo.</div> : null;
  const regAtual = !usaContab ? "fixa" : isS ? "simples" : "presumido";
  const escolher = (r) => setContab((p0) => {
    if (r === "fixa") return { ...p0, modo: "fixa" };
    return { ...p0, modo: "contab", regime: r };
  });
  const REGS = [["simples", "Simples Nacional", "uma guia por mês"], ["presumido", "Lucro Presumido", "várias guias"], ["fixa", "Não sei", "uso só uma porcentagem"]];
  const modoCard = (
    <div className="card" id="contab-modo">
      <div className="card-head"><h3 className="card-title">Como a sua empresa paga imposto?</h3></div>
      <div className="ct-reg" role="radiogroup" aria-label="Como a sua empresa paga imposto">
        {REGS.map(([id, t, sub]) => <button key={id} type="button" role="radio" aria-checked={regAtual === id} className={"ct-reg-b" + (regAtual === id ? " on" : "")} data-reg={id} onClick={() => escolher(id)}><b>{t}</b><small>{sub}</small></button>)}
      </div>
      {usaContab && !isS && (
        <div className="ct-pres">
          <label className="ct-check ct-equip" id="ct-equip">
            <input type="checkbox" id="ct-hospitalar" checked={!!contab.hospitalar} onChange={(e) => set("hospitalar", e.target.checked)} />
            <span>Minha empresa tem equiparação hospitalar<small>Paga menos IRPJ e CSLL. Confirme com o contador.</small></span>
          </label>
          <label className="ct-iss" htmlFor="ct-issPct"><span>ISS da sua cidade<small>de 2% a 5%</small></span>
            <span className="ct-iss-in"><input id="ct-issPct" type="number" inputMode="decimal" step="0.1" min="0" max="5" value={contab.issPct === undefined || contab.issPct === null ? "" : contab.issPct} onChange={(e) => set("issPct", e.target.value)} /><i>%</i></span>
          </label>
        </div>
      )}
      {!usaContab && (
        <div className="ct-taxa" style={{ marginTop: 16 }}>
          <label htmlFor="ct-fixa" className="ct-taxa-p">De tudo que você recebe, quanto vai para o imposto?</label>
          <div className="ct-taxa-in"><input id="ct-fixa" type="number" inputMode="decimal" step="0.1" min="0" max="100" value={taxRateGeral} onChange={(e) => setTaxRateGeral(e.target.value === "" ? "" : Math.min(100, Math.max(0, Number(e.target.value))))} /><span>%</span></div>
        </div>
      )}
      {!usaContab && exBloco}
      {!usaContab && okHosp}
      {!usaContab && hospBloco}
    </div>
  );
  // 16/12/2026 (4ª versão, "os usuários não são contadores"): poucas linhas, com o nome que vem na guia e o valor. Sem alíquota nem data
  const linhasSimples = (isS
    ? [["das", "DAS (guia do Simples)", val("das")]]
    : [["piscofins", "PIS e Cofins", val("pis") + val("cofins")], ["iss", "ISS (prefeitura)", val("iss")], ["lucro", "IRPJ e CSLL", val("irpj") + val("adicional") + val("csll")]]
  ).concat([["inss", "INSS do pró-labore", val("cpp") + val("inss")], ["irrf", "Imposto de renda do pró-labore", val("irrf")], ["fgts", "FGTS dos funcionários", val("fgts")]]).filter((x) => x[2] > 0.004);
  // a porcentagem que o médico conhece ("8% no presumido com equiparação") é a dos impostos sobre as notas; o INSS vem do pró-labore, à parte
  const inssTot = val("cpp") + val("inss") + val("irrf");
  const pctNotas = res.receita > 0 ? ((res.total - inssTot - val("fgts")) / res.receita) * 100 : 0;
  const listaCard = (
    <div className="card" id="contab-lista">
      <div className="card-head"><h3 className="card-title">Seus impostos de um mês</h3></div>
      {!has ? <div className="ct-taxa-vazio">Lance um plantão para ver os valores.</div> : (
        <>
          <div className="ct-sobre">Para <b className="mono">{fmtBRL(res.receita)}</b> {recAuto ? `de plantões em ${estMes.mes}` : "recebidos no mês"}</div>
          {linhasSimples.map((x) => <div key={x[0]} className="ct-item" data-tax={x[0]}><div><b>{x[1]}</b></div><b className="mono">{fmtBRL(x[2])}</b></div>)}
          <div className="tax-total" id="ct-total"><span>Total<small id="ct-total-pct">{pct(pctNotas, 1)} das notas{inssTot > 0.004 ? " + INSS do pró-labore" : ""}</small></span><b className="mono">{fmtBRL(res.total)}</b></div>
          {hospBloco}
        </>
      )}
      <div className="field ct-pl">
        <label htmlFor="ct-proLabore">Seu pró-labore por mês (R$)</label>
        <MoneyInput id="ct-proLabore" value={contab.proLabore === undefined || contab.proLabore === null ? "" : contab.proLabore} onChange={(v) => set("proLabore", v)} />
        <div className="field-hint">É o seu “salário” na empresa. O INSS sai dele. Não sabe? Pergunte ao contador.</div>
      </div>
    </div>
  );
  if (!usaContab) return <div>{modoCard}</div>;
  return (
    <div>
      {modoCard}
      {listaCard}

        <details className="card ct-details" id="contab-form">
          <summary>Ajustar a conta</summary>
          <div className="ct-details-body"><div className="form-grid" style={{ marginTop: 10 }}>
            {num("receitaMes", "Quanto a empresa recebe por mês (R$)", recAuto ? `Em branco, usa os plantões de ${estMes.mes}.` : null)}
            {num("rbt12", "Faturamento dos últimos 12 meses (R$)", "Em branco, o app usa 12 vezes o valor do mês.",
              app.rbt12 > 0 ? <button type="button" className="link-btn" onClick={() => set("rbt12", String(r2(app.rbt12)))}>Usar {fmtBRL(app.rbt12)} do app ({app.meses} de 12 meses com dados)</button> : null)}
            {num("folha", "Salários de funcionários (R$ por mês)", "Deixe em branco se não tiver funcionários.")}
            {num("contador", "Mensalidade do contador (R$)", "Não é imposto, mas reduz o que sobra.")}
          </div>
          </div>
        </details>


      {has && (
        <>
          {p.proLabore > 0 && p.proLabore < SALARIO_MINIMO_2026 && <div className="note-warn">O pró-labore informado está abaixo do salário mínimo, de {fmtBRL(SALARIO_MINIMO_2026)}.</div>}
          {isS && simples.faixa.acimaDoLimite && <div className="note-warn">O faturamento de 12 meses passa de R$ 4,8 milhões, o limite do Simples Nacional.</div>}

          {res.retencaoLucros > 0 && <div className="note-warn">O lucro do mês passa de R$ 50 mil. Desde 2026, retiradas de lucro acima desse valor podem ter 10% de imposto de renda retido, cerca de {fmtBRL(res.retencaoLucros)} neste caso. Esse valor não está somado acima. Fale com o contador.</div>}

          <details className="card ct-details" id="contab-extras">
            <summary>Para quem quer ver a conta inteira</summary>
            <div className="ct-details-body">
          {isS && (
            <div className="card" id="contab-dica">
              <div className="card-head"><h3 className="card-title">Dá para pagar menos?</h3></div>
              {simples.anexo === "V" ? (
                ganhoFatorR > 0
                  ? <p className="regime-desc" style={{ margin: 0 }}>Talvez. Hoje a empresa cai na tabela mais cara do Simples, porque o pró-labore é baixo perto do faturamento. Com pró-labore de <b className="mono">{fmtBRL(Math.max(plAlvo, p.proLabore))}</b>, ela passaria para a tabela mais barata, e o total de impostos cairia cerca de <b className="mono" style={{ color: "var(--verde-t)" }}>{fmtBRL(ganhoFatorR)}</b> por mês. Leve esse número ao seu contador antes de mudar.</p>
                  : <p className="regime-desc" style={{ margin: 0 }}>Nesta simulação, não. A empresa está na tabela mais cara do Simples, mas subir o pró-labore para mudar de tabela custaria mais em INSS e imposto de renda do que a economia.</p>
              ) : (
                <p className="regime-desc" style={{ margin: 0 }}>A empresa já está na tabela mais barata do Simples. Para continuar nela, o pró-labore precisa ficar em pelo menos <b className="mono">{fmtBRL(plAlvo)}</b> por mês. Abaixo disso, o DAS subiria de {fmtBRL(simples.itens[0].valor)} para {fmtBRL(alt.itens[0].valor)}.</p>
              )}
            </div>
          )}

          <div className="card" id="contab-outro">
            <div className="card-head"><h3 className="card-title">E no outro regime?</h3></div>
            <p className="regime-desc" style={{ margin: 0 }}>
              No {isS ? "Lucro Presumido" : "Simples Nacional"}, com os mesmos dados, os impostos seriam de <b className="mono">{fmtBRL(outro.total)}</b> por mês{dif < 0.01 ? ", o mesmo valor." : <>: <b className="mono" style={{ color: outro.total > res.total ? "var(--brick)" : "var(--verde-t)" }}>{fmtBRL(dif)} {outro.total > res.total ? "a mais" : "a menos"}</b>.</>} A troca de regime só costuma ser possível na virada do ano e depende de outros fatores, então decida com o contador.
            </p>
          </div>

          <details className="card ct-details" id="contab-detalhe">
            <summary>Ver a conta detalhada</summary>
            <div className="ct-details-body">
              {isS && (
                <div id="contab-passos">
                  <div className="wr-sub" style={{ marginTop: 6 }}>Como o DAS é calculado (Anexo {simples.anexo})</div>
                  <ol className="ct-steps">
                    <li>
                      <b>Fator R: {pct(simples.fatorR * 100)}</b>
                      <span className="mono">{fmtBRL(simples.folha12)} de folha em 12 meses ÷ {fmtBRL(simples.rbt12)} de faturamento{numOf(contab.rbt12) > 0 ? "" : " (supondo todo mês igual a este)"}</span>
                      <div className="fr-track"><i style={{ width: `${Math.min(100, (simples.fatorR / 0.5) * 100)}%`, background: simples.fatorR >= FATOR_R_MIN ? "var(--teal)" : "var(--gold)" }} /><em style={{ left: "56%" }}>28%</em></div>
                      <span>{simples.fatorR >= FATOR_R_MIN ? "Com 28% ou mais, serviços médicos são tributados pelo Anexo III, de alíquotas menores." : "Abaixo de 28%, serviços médicos são tributados pelo Anexo V, de alíquotas maiores."}</span>
                    </li>
                    <li><b>{simples.faixa.faixa}ª faixa do Anexo {simples.anexo}</b><span>Faturamento de 12 meses de até {fmtBRL(simples.faixa.limite)}: alíquota nominal de {pct(simples.faixa.nominal, 1)} e parcela a deduzir de {fmtBRL(simples.faixa.deduz)}.</span></li>
                    <li><b>Alíquota efetiva: {pct(simples.faixa.efetiva)}</b><span className="mono">({fmtBRL(simples.rbt12)} × {pct(simples.faixa.nominal, 1)} − {fmtBRL(simples.faixa.deduz)}) ÷ {fmtBRL(simples.rbt12)}</span></li>
                    <li><b>DAS do mês: {fmtBRL(simples.itens[0].valor)}</b><span className="mono">{fmtBRL(simples.receita)} × {pct(simples.faixa.efetiva)}</span></li>
                  </ol>
                </div>
              )}
              <div id="contab-tributos">
                <div className="wr-sub">Tributo por tributo ({isS ? "Simples Nacional" : "Lucro Presumido"})</div>
                <div className="tax-group">Pagos pela empresa<b className="mono">{fmtBRL(res.empresa)}</b></div>
                {res.itens.filter((i) => i.quem === "empresa").map(linha)}
                <div className="tax-group">Descontados do pró-labore do sócio<b className="mono">{fmtBRL(res.socio)}</b></div>
                {res.itens.filter((i) => i.quem === "socio").map(linha)}
                <div className="tax-total"><span>Total no mês</span><b className="mono">{fmtBRL(res.total)}</b></div>
                {!isS && presumido.excedente > 0 && <div className="field-hint">Como o faturamento anual passa de R$ 5 milhões, a conta aplica o acréscimo de 10% no lucro presumido sobre o excedente (LC 224/2025), regra em discussão na Justiça.</div>}
              </div>
              <div id="contab-comparar">
                <div className="wr-sub">Comparação entre os regimes</div>
                <div className="cmp-grid">{col(simples, "Simples Nacional", "simples")}{col(presumido, "Lucro Presumido", "presumido")}</div>
              </div>
              <div id="contab-notas">
                <div className="wr-sub">O que a conta considera</div>
                <ul className="notes">
                  <li>Regras de 2026: tabelas dos Anexos III e V do Simples, tabela mensal do IRRF e teto do INSS de {fmtBRL(INSS_TETO_2026)}.</li>
                  <li>O Fator R é estimado com o pró-labore e os salários atuais multiplicados por 12. O cálculo oficial usa os 12 meses anteriores.</li>
                  <li>No Lucro Presumido, IRPJ e CSLL são trimestrais e aparecem divididos por mês. O lucro presumido acima de R$ 20 mil por mês paga adicional de 10% de IRPJ.</li>
                  <li>Ficam de fora: ISS fixo de sociedade de profissionais, retenções feitas na nota fiscal, encargos de terceiros sobre salários, dependentes no IRRF, o Lucro Real e os novos tributos da reforma tributária (CBS e IBS).</li>
                </ul>
              </div>
            </div>
          </details>
            </div>
          </details>
        </>
      )}
    </div>
  );
}

export default ContabTab;
