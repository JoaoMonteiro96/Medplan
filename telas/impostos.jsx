// ContabTab: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { CampoNum, avisar, ultimoDiaUtil, MONTHS_PT, EXP_CAT_MAP, numOf, dateStr, monthKeyOf, todayStr, fmtBRL, fmtDatePt, uid, IconPlus, IconReceipt, IconDownload, comCentavos, abrirAnexo, apagarAnexo, AnexosField, DGv, DKpi, GrupoSeg, IconCalc, IC_TOM, ProIc, MoneyInput, FORMA_CURTA, FATOR_R_MIN, INSS_TETO_2026, SALARIO_MINIMO_2026, r2, socioRetencoes, calcSimples, calcPresumido, proLaboreParaFatorR, ehDedutivel, IR_DEP_ANUAL, IR_EDU_LIMITE, irAnual, contabParams, contabGuias, baixarCsv, IconCheck } from "../app.jsx";

const ANO_TABELAS = 2026; // ano das tabelas de imposto do app (INSS, IR, Simples, presumido). Ao atualizar as tabelas, mude aqui.
// 27/12/2026: o que a pessoa escreve no "IR do ano" fica guardado por ano. Antes era um valor só para todos os anos (o informe de 2026
// aparecia também em 2027). O que já estava escrito (contab.ir e contab.proLabore) é de 2026 e continua no mesmo lugar; os outros anos
// ficam em contab.irAno = { "2027": { rend, retido, inss, pgbl, dependentes, pl } }. NÃO mude este número quando trocar as tabelas.
const IR_ANO_BASE = 2026;
// ================= Contabilidade (aba opcional): agenda de impostos, caixinha, notas e o ano =================

function ContabTab({ vinculos = [], onTaxaHosp = null, onAddDed, contab, setContab, app, taxRateGeral, impostoPadrao, setTaxRateGeral, desk, viewYear, viewMonth, monthIncomeItems = [], prevIncomeItems = [], dadosAno, pagarGuia, desfazerGuia }) {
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
  // o ano. 25/12/2026: de janeiro a maio (até o fim do prazo da declaração), "IR do ano" abre no ano que a pessoa vai declarar; os dois botões trocam
  const anoHoje = Number(hoje.slice(0, 4)), declarando = viewYear === anoHoje && Number(hoje.slice(5, 7)) <= 5;
  const [anoPick, setAnoPick] = useState(null);
  const anoIr = anoPick === viewYear || anoPick === viewYear - 1 ? anoPick : declarando ? viewYear - 1 : viewYear;
  const dAno = dadosAno ? dadosAno(anoIr) : { inc: [], exp: [], pgbl: 0 }, yearIncomeItems = dAno.inc, yearExpenseItems = dAno.exp;
  const irBase = contab.ir || {}, irAnos = contab.irAno || {}, noBase = anoIr === IR_ANO_BASE;
  const ir = noBase ? irBase : irAnos[anoIr] || {}; // os quatro valores do informe são só do ano escolhido
  const setIrAno = (k, v) => setContab((p) => (noBase ? { ...p, ir: { ...(p.ir || {}), [k]: v } } : { ...p, irAno: { ...(p.irAno || {}), [anoIr]: { ...((p.irAno || {})[anoIr] || {}), [k]: v } } }));
  const setIr = (k, v) => (k === "auto" ? setContab((p) => ({ ...p, ir: { ...(p.ir || {}), auto: v } })) : setIrAno(k, v)); // "Preencher com os dados do app" vale para todos os anos
  // pró-labore e dependentes seguem de um ano para o outro até a pessoa mudar: vale o do ano; sem ele, o do ano anterior mais perto; por fim, o de 2026
  const segue = (k, base) => {
    const tem = (v) => v !== undefined && v !== null;
    if (anoIr > IR_ANO_BASE) { for (let a = anoIr; a > IR_ANO_BASE; a--) { const v = (irAnos[a] || {})[k]; if (tem(v)) return v; } }
    else if (anoIr < IR_ANO_BASE) { const v = (irAnos[anoIr] || {})[k]; if (tem(v)) return v; }
    return base;
  };
  const plTxt = segue("pl", contab.proLabore), depTxt = segue("dependentes", irBase.dependentes);
  const setPl = (v) => { const t = v === "" ? "" : String(v); if (noBase) setContab((p) => ({ ...p, proLabore: t })); else setIrAno("pl", t); };
  const pl = numOf(plTxt);
  const contabAno = noBase ? contab : { ...contab, proLabore: plTxt };
  const calcPl = contab.modo === "contab" && pl > 0 ? (contab.regime === "presumido" ? calcPresumido(contabParams(contabAno, numOf(contab.receitaMes) || app.mesBruto || 0)) : calcSimples(contabParams(contabAno, numOf(contab.receitaMes) || app.mesBruto || 0))) : null;
  const retPl = pl > 0 ? socioRetencoes(pl) : { inss: 0, irrf: 0 };
  const vItem = (id) => (calcPl ? (calcPl.itens.find((i) => i.id === id) || { valor: 0 }).valor : (id === "inss" ? retPl.inss : id === "irrf" ? retPl.irrf : 0));
  const anoNaoPJ = yearIncomeItems.filter((i) => i.forma === "clt" || i.forma === "aluguel");
  const anoIsento = yearIncomeItems.filter((i) => i.forma === "socio" || i.forma === "div");
  const anoClt = yearIncomeItems.filter((i) => i.forma === "clt");
  const somaG = (l) => l.reduce((a, i) => a + (Number(i.gross) || 0), 0), somaT = (l) => l.reduce((a, i) => a + Math.max(0, (Number(i.gross) || 0) - (Number(i.net) || 0)), 0);
  const anoAluguel = yearIncomeItems.filter((i) => i.forma === "aluguel");
  // valores automáticos do IR, montados com o que já está no app (cada um diz de onde veio)
  const irAuto = irBase.auto !== false; // "Preencher com os dados do app" (pode desligar)
  const sug = irAuto ? { rend: pl * 12 + somaG(anoNaoPJ), inss: vItem("inss") * 12, retido: vItem("irrf") * 12 + somaT(anoClt) + somaT(anoAluguel), pgbl: Number(dAno.pgbl) || 0 } : {};
  const fontes = {
    rend: [pl > 0 && `pró-labore 12 × ${fmtBRL(pl)}`, somaG(anoClt) > 0 && `carteira assinada ${fmtBRL(somaG(anoClt))}`, somaG(anoAluguel) > 0 && `aluguel ${fmtBRL(somaG(anoAluguel))}`].filter(Boolean),
    retido: [vItem("irrf") > 0 && `imposto do pró-labore 12 × ${fmtBRL(vItem("irrf"))}`, somaT(anoClt) > 0 && `descontado na carteira ${fmtBRL(somaT(anoClt))}`, somaT(anoAluguel) > 0 && `carnê-leão do aluguel ${fmtBRL(somaT(anoAluguel))}`].filter(Boolean),
    inss: [vItem("inss") > 0 && `INSS do pró-labore 12 × ${fmtBRL(vItem("inss"))}`].filter(Boolean),
    pgbl: [sug.pgbl > 0 && `aportes em PGBL lançados em Investimentos`].filter(Boolean),
  };
  const val = (k) => (ir[k] === undefined || ir[k] === "" || ir[k] === null ? sug[k] || 0 : numOf(ir[k]));
  // gastos registrados só para o IR (não entram em ganhos e custos do app)
  const avulsasDe = (ano) => (contab.dedAvulsas || []).filter((x) => String(x.data || "").slice(0, 4) === String(ano))
    .map((x) => ({ key: "av-" + x.id, avId: x.id, soIR: true, description: x.descricao || "Gasto dedutível", amount: Number(x.valor) || 0, category: x.categoria || "saude", dateIso: x.data, anexos: x.anexos || [], dedutivel: true }));
  const dedAno = [...yearExpenseItems.filter(ehDedutivel), ...avulsasDe(anoIr)];
  const somaCat = (c) => dedAno.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0);
  const dep = Math.max(0, Math.round(numOf(depTxt)));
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
  // 27/12/2026: relatorio(2026) baixa o ano pedido; relatorio() baixa o mês. De janeiro a maio a tela oferece também o ano que passou
  // (antes, em janeiro, só dava para baixar o ano novo, ainda vazio)
  const relatorio = (ano) => {
    const anoRel = ano || viewYear, dV = anoRel === anoIr || !dadosAno ? dAno : dadosAno(anoRel);
    const inc = ano ? dV.inc : monthIncomeItems, exps = ano ? [...dV.exp.filter(ehDedutivel), ...avulsasDe(anoRel)] : dV.exp.filter((e) => e.dateIso && e.dateIso.slice(0, 7) === mk && ehDedutivel(e));
    const L = [["Sallos · relatório para o contador", ano ? "ano de " + anoRel : mes + " de " + viewYear], [], ["RECEITAS"], ["Data", "Tomador", "Valor bruto", "Imposto estimado", "Líquido", "Recebido", "Nota emitida"]];
    inc.forEach((i) => L.push([fmtDatePt(i.dateIso), i.nome, Number(i.gross) || 0, (Number(i.gross) || 0) - (Number(i.net) || 0), Number(i.net) || 0, i.recebido ? "sim" : "não", notasMap[(i.dateIso || "").slice(0, 7) + "|" + i.nome] ? "sim" : "não"]));
    L.push([], ["Total bruto", "", inc.reduce((a, i) => a + (Number(i.gross) || 0), 0)]);
    if (!ano) { L.push([], ["GUIAS DO MÊS"], ["Guia", "Vencimento", "Valor", "Pago"]); guias.forEach((g) => L.push([g.nome, fmtDatePt(g.data), g.valor, pagos[g.id] ? "sim" : "não"])); }
    L.push([], ["DESPESAS DEDUTÍVEIS"], ["Data", "Descrição", "Categoria", "Valor", "Nota anexada"]);
    exps.forEach((e) => L.push([fmtDatePt(e.dateIso), e.description + (e.soIR ? " (registrado só para o IR)" : ""), (EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros).label, e.amount, (e.anexos || []).length ? (e.anexos || []).map((a) => a.nome).join(", ") : "não"]));
    baixarCsv(`mediplan-contador-${ano ? anoRel : mk}.csv`, L);
  };
  const tag = (t, c) => <span className={`ctg ${c}`}>{t}</span>;
  const stGuia = (g) => pagos[g.id] ? tag("pago", "ok") : g.data < hoje ? tag("vencida", "bad") : g.data === hoje ? tag("vence hoje", "bad") : null; // 09/12/2026: selo só quando pede atenção (vencida, vence hoje) ou paga

  const kpis = (
    <div className={desk ? "dkpis" : "ct-kpis"}>
      <DKpi label={"Impostos de " + mes} value={fmtBRL(totGuias)} sub={guias.length ? `${guias.length} ${guias.length === 1 ? "guia" : "guias"} · ${guias.filter((g) => pagos[g.id]).length} paga(s)` : "nada a pagar"} />
      <DKpi label="Caixinha do imposto" value={fmtBRL(guardado)} sub={alvo - guardado > 0.004 ? "falta separar " + fmtBRL(alvo - guardado) : "tudo separado"} subTone={alvo - guardado > 0.004 ? "#B45309" : "#15803D"} />
      <DKpi label="Notas sem pagamento" value={String(semPag.length)} sub={semPag.length ? fmtBRL(semPag.reduce((a, t) => a + t.bruto, 0)) + " a receber" : semNota.length ? semNota.length + " sem nota marcada" : "tudo em dia"} subTone={semPag.some((t) => t.atras) ? "#B91C1C" : "#64748B"} />
      <DKpi label={"IR de " + anoIr + " (estimativa)"} value={rend > 0 ? (saldoIr >= 0 ? "+ " : "− ") + fmtBRL(Math.abs(saldoIr)) : "—"} tone={rend > 0 ? (saldoIr >= 0 ? "#15803D" : "#B91C1C") : null} sub={rend > 0 ? (saldoIr >= 0 ? "você recebe de volta" : "você ainda paga") : "preencha quanto recebeu"} />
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
      {anoIr > ANO_TABELAS && <span className="ct-hero-ano" id="ct-ano-tabela">Conta feita com as tabelas de {ANO_TABELAS}. As de {anoIr} ainda não entraram no app.</span>}
      <div className="form-grid">
        <label className="vib-op ir-auto" htmlFor="ir-auto" style={{ gridColumn: "1 / -1", marginTop: 0 }}>
          <span>Preencher com os dados do app</span>
          <input id="ir-auto" type="checkbox" checked={irAuto} onChange={(e) => setIr("auto", e.target.checked)} />
        </label>
        {irAuto && <div className="field ir-campo" data-ir="pl">
          <label htmlFor="ir-pl">Seu pró-labore por mês (R$)</label>
          <MoneyInput id="ir-pl" value={plTxt || ""} onChange={setPl} />
          {!(pl > 0) && <div className="field-hint">O “salário” que a sua empresa paga a você. Com ele, o app calcula o resto.</div>}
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
        <div className="field"><label>Dependentes</label><input id="ir-dep" type="number" inputMode="numeric" min="0" value={depTxt || ""} placeholder="0" onChange={(e) => setIr("dependentes", e.target.value)} /></div>
      </div>
      <div className="ct-ir-res">
        <div className="kv-line"><span>Imposto do ano</span><b className="mono">{fmtBRL(irr.devido)}</b></div>
        <div className="kv-line"><span>Declaração mais vantajosa</span><b>{irr.usaSimp ? "Simplificada" : "Completa"}</b></div>
        {rend > 600000 && <div className="field-hint" id="ir-minimo">Renda acima de R$ 600 mil no ano tem imposto mínimo, que o app não calcula. Confirme com seu contador.</div>}
        <div className={`ct-ir-box ${saldoIr >= 0 ? "ok" : "bad"}`}><small>Declaração de {anoIr + 1}</small><b className="mono">{rend <= 0 ? "Preencha quanto você recebeu" : Math.abs(saldoIr) < 0.5 ? "Nada a pagar nem a receber" : (saldoIr >= 0 ? "Você recebe de volta " : "Você ainda paga ") + fmtBRL(Math.abs(saldoIr))}</b></div>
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
          : devolucaoDed > 0 ? (<><small>Economia no imposto de renda</small><b className="mono">{fmtBRL(devolucaoDed)}</b><span>É quanto você deixa de pagar em {anoIr} por causa dos gastos com saúde e escola.</span></>)
          : (<><small>Economia no imposto de renda</small><b className="mono">R$ 0,00</b><span>Por enquanto seus gastos ainda não diminuem o imposto. Continue guardando as notas.</span></>)}
      </div>
      <div className="ded-tot"><span>Saúde <b className="mono">{fmtBRL(somaSaude)}</b></span><span>Escola <b className="mono">{fmtBRL(somaEscola)}</b></span></div>
      {somaEscola > IR_EDU_LIMITE * (1 + dep) && <div className="field-hint" style={{ margin: "-6px 2px 12px" }}>Escola desconta no máximo {fmtBRL(IR_EDU_LIMITE)} por pessoa no ano. O cálculo acima já considera isso.</div>}
      <button type="button" className={`btn btn-primary sm ded-add ${avForm ? "on" : ""}`} onClick={() => { if (!avForm) setAvData(anoIr < anoHoje ? anoIr + "-12-31" : todayStr()); setAvForm(!avForm); }}><IconPlus size={14} color="#fff" /> Adicionar gasto com nota</button>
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
      {dedAteHoje.length === 0 ? <div className="empty-state">Nenhum gasto de saúde ou escola em {anoIr}. Plano de saúde e escola lançados em Despesas aparecem aqui sozinhos.</div> : (<>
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
      <div className={"ct-rel-bts" + (declarando ? " tres" : "")}>
        <button className="btn btn-primary" data-rel="mes" onClick={() => relatorio()}><IconDownload size={15} /> Planilha de {mes}</button>
        {(declarando ? [viewYear - 1, viewYear] : [viewYear]).map((a) => <button key={a} className="btn btn-ghost" data-rel={a} onClick={() => relatorio(a)}><IconDownload size={15} /> Ano de {a}</button>)}
      </div>
    </div>
  );
  const proxGuia = guias.filter((x) => !pagos[x.id]).sort((x, y) => String(x.data).localeCompare(String(y.data)))[0];
  const nPagas = guias.filter((x) => pagos[x.id]).length;
  const heroCt = (
    <div className="ct-hero" id="ct-resumo">
      <div className={`ct-hero-2 ${alvo > 0.004 ? "dois" : ""}`}>
        <div><span className="ct-hero-l">Guias para pagar</span><b className="mono ct-hero-v">{comCentavos(fmtBRL(totGuias))}</b></div>
        {alvo > 0.004 && <div id="ct-separar"><span className="ct-hero-l">Separe do que recebeu</span><b className="mono ct-hero-v">{comCentavos(fmtBRL(Math.max(0, alvo - guardado)))}</b></div>}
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
  const gIr = <DGv id="ct-ir" open icon={<IconCalc size={18} />} tone="#15803D" title={"Imposto de renda de " + anoIr} sub="valor aproximado" val={rend > 0 && Math.abs(saldoIr) < 0.5 ? "nada a pagar" : rend > 0 ? (saldoIr >= 0 ? "recebe " : "paga ") + fmtBRL(Math.abs(saldoIr)) : ""}>{irBody}</DGv>;
  const gDed = <DGv id="ct-ded" open icon={<IconReceipt size={18} />} tone="#6D28D9" title="Gastos que descontam no IR" sub="saúde e escola, com as notas" val={fmtBRL(somaSaude + somaEscola)}>{dedBody}</DGv>;
  const gRel = <DGv id="ct-rel" open icon={<IconDownload size={18} />} tone="#1D4ED8" title="Relatório para o contador" sub="planilha do mês ou do ano" val="">{relBody}</DGv>;
  const gCalc = <DGv id="ct-calc" icon={<IconCalc size={18} />} tone="#334155" title="Ajustar o imposto" sub="a porcentagem de cada hospital" val="">
          <ImpostoAjuste contab={contab} setContab={setContab} taxRateGeral={taxRateGeral} impostoPadrao={impostoPadrao} setTaxRateGeral={setTaxRateGeral} vinculos={vinculos} onTaxaHosp={onTaxaHosp} />
        </DGv>;
  const [abaCt, setAbaCt] = useState("mes");
  return (
    <div className={`ct ${desk ? "desk" : ""}`}>
      <GrupoSeg itens={[["mes", "Este mês"], ["notas", "Notas"], ["ir", "IR do ano"]]} ativo={abaCt} onPick={setAbaCt} />
      {abaCt === "mes" && <>
        {heroCt}
        {desk ? <div className="dgrid" style={{ gridTemplateColumns: "1.3fr 1fr", alignItems: "start" }}>{agenda}{caixinha}</div> : <>{agenda}{caixinha}</>}
        <div className="dgvs">{gCalc}{gFormas}</div>
      </>}
      {abaCt === "notas" && <>{notas}<div className="dgvs">{gRel}</div></>}
      {abaCt === "ir" && <>
        <div className="ir-anos" id="ir-anos"><span>Ano</span><div className="segmented sm" role="group" aria-label="Ano do imposto de renda">{[viewYear - 1, viewYear].map((a) => <button key={a} type="button" className={`seg-btn ${anoIr === a ? "active" : ""}`} aria-pressed={anoIr === a} data-ir-ano={a} onClick={() => setAnoPick(a)}>{a}</button>)}</div></div>
        <div className={desk ? "dgrid" : "dgvs"} style={desk ? { gridTemplateColumns: "1.3fr 1fr", alignItems: "start" } : null}>{gIr}{gDed}</div>
      </>}
    </div>
  );
}

// Contabilidade: porcentagem fixa ou cálculo simples dos impostos da PJ, com a conta detalhada à parte
// 16/12/2026 (pedido do João, depois de 4 versões "complexas"): Impostos só lembra de pagar e mostra o valor estimado.
// A estimativa nasce da porcentagem de cada hospital, posta quando a pessoa lança a receita. Aqui dá só para conferir e trocar esse número.
function ImpostoAjuste({ contab, setContab, taxRateGeral, impostoPadrao = taxRateGeral, setTaxRateGeral, vinculos = [], onTaxaHosp = null }) {
  const set = (k, v) => setContab((p) => ({ ...p, [k]: v }));
  const pjs = vinculos.filter((v) => !v.arquivado && (v.forma || "pj") === "pj");
  const geral = Number(taxRateGeral) || 0;
  const boleto = contab.pagamento === "boleto";
  const taxaRef = useRef({}); // a porcentagem de agora de cada hospital, para o aviso com Desfazer quando a pessoa sai do campo
  pjs.forEach((v) => { taxaRef.current[v.id] = v.taxOverride !== null && v.taxOverride !== undefined && v.taxOverride !== "" ? v.taxOverride : geral; });
  return (
    <div className="card" id="imp-ajuste">
      <div className="card-head"><h3 className="card-title">Imposto de cada hospital</h3></div>
      <div className="imp-hl">
        {pjs.map((v) => { const proprio = v.taxOverride !== null && v.taxOverride !== undefined && v.taxOverride !== ""; return (
          <label key={v.id} className="imp-h" data-imp-hosp={v.nome}>
            <span className="imp-h-n"><i style={{ background: v.cor }} />{v.nome}</span>
            <span className="imp-h-in"><CampoNum inputMode="decimal" step="0.1" aria-label={"Imposto de " + v.nome + " (%)"} value={proprio ? v.taxOverride : geral} onGrava={(n) => onTaxaHosp && onTaxaHosp(v.id, n)}
              aoSair={(antes) => { const agora = taxaRef.current[v.id]; if (Number(antes) !== Number(agora)) avisar("Imposto de " + v.nome + ": " + String(agora).replace(".", ",") + "% daqui em diante", () => onTaxaHosp && onTaxaHosp(v.id, antes)); }} /><i>%</i></span>
          </label>
        ); })}
        <label className="imp-h novo" htmlFor="ct-fixa">
          <span className="imp-h-n">Hospital novo começa com</span>
          <span className="imp-h-in"><CampoNum id="ct-fixa" inputMode="decimal" step="0.1" value={impostoPadrao} onGrava={(n) => setTaxRateGeral(n)} /><i>%</i></span>
        </label>
      </div>
      <div className="imp-lemb">
        <label className="imp-h" htmlFor="ct-guia-dia">
          <span className="imp-h-n">Lembrar de pagar todo dia</span>
          <span className="imp-h-in"><CampoNum id="ct-guia-dia" inputMode="numeric" min={1} max={31} value={boleto ? (contab.boletoDia || 20) : (contab.guiaDia || 20)} onGrava={(n) => set(boleto ? "boletoDia" : "guiaDia", String(Math.round(n)))} /></span>
        </label>
        <label className="imp-h" htmlFor="ct-contador">
          <span className="imp-h-n">Contador, por mês</span>
          <span className="imp-h-in din"><MoneyInput id="ct-contador" value={contab.contador === undefined || contab.contador === null ? "" : contab.contador} onChange={(v) => set("contador", v)} placeholder="opcional" /></span>
        </label>
      </div>
    </div>
  );
}

export default ContabTab;
