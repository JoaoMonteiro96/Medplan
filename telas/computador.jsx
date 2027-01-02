// Só no computador (13/12/2026): a tela "Visão do ano" e a busca geral. Baixadas depois, como as outras telas de telas/. Edite aqui.
import React, { useState, useEffect, useMemo, useRef } from "react";
import { umaLinhaPorConta, Av, fmtRedondo, jaTrabalhado, emCalma, comCentavos, ehCodigo, juntarPag, MONTHS_PT, MONTHS_ABBR_PT, EXP_CAT_MAP, DISCRETO, fmtBRL, fmtDatePt, fmtInt, baixarCsv, tirarAcento, avisar, registrarUso, useVoltar, vibrar, Kpi, IconBusca, IconDownload, IconChevronRight, IconChevronDown, IconCheck, IconTrash, IconHome, IconReceipt, IconCalendar, IconWallet, IconTrending, IconTarget, IconCalc, IconUpload, IconGear, IconAjuda, IconAno, IconPlus, ProIc } from "../app.jsx";

// valor em reais sem centavos e sem "R$", para caber os 12 meses lado a lado; respeita "Ocultar valores"
const r0 = (v) => (DISCRETO ? "••••" : (Math.round(Number(v) || 0) || 0).toLocaleString("pt-BR").replace("-", "−"));
const vazio = (v) => Math.abs(Number(v) || 0) < 0.005;
const somar = (l) => l.reduce((a, v) => a + (Number(v) || 0), 0);

// ================= Visão do ano =================
// 13/12/2026 (pedido do João: "menos texto e mais objetividade"): um gráfico, poucas linhas e uma tabela por vez (abas).
const AN_ABAS = [["resumo", "Resumo"], ["hospitais", "Por hospital"], ["despesas", "Despesas"], ["plantoes", "Plantões"]];
function VisaoAno({ ano, mes, anoDe, simples = false, abrirMes, baixarPdf }) {
  const [aba, setAba] = useState("resumo");
  const [verDesp, setVerDesp] = useState("cat"); // despesas por categoria ou as contas fixas uma a uma
  const [mais, setMais] = useState(false); // linhas de detalhe do resumo (bruta, imposto, investido, livre)
  const hoje = new Date(), hojeY = hoje.getFullYear(), hojeM = hoje.getMonth();
  const L = anoDe(ano);
  const fut = (m) => ano > hojeY || (ano === hojeY && m > hojeM);
  const M = L.map((x) => {
    const bruto = somar(x.inc.map((i) => i.gross)), liq = somar(x.inc.map((i) => i.net)), desp = somar(x.exp.map((e) => e.amount)), inv = Number(x.st.invested) || 0;
    return { m: x.m, bruto, imp: bruto - liq, liq, desp, sobra: liq - desp, inv, livre: liq - desp - inv, plantoes: x.plantoes, horas: Number(x.st.hours) || 0, hTrab: Number(x.st.workHours) || 0, porHora: Number(x.st.workHourly) || 0 };
  });
  const temAlgo = M.some((x) => x.liq > 0 || x.desp > 0 || x.plantoes > 0 || x.inv > 0);
  // a última coluna soma só até o mês de hoje (os meses à frente aparecem mais claros: é o que já está lançado)
  const fim = ano === hojeY ? hojeM : 11, parcial = ano === hojeY && hojeM < 11;
  const ateFim = (l) => l.slice(0, fim + 1);
  const rotTot = parcial ? "Até " + MONTHS_ABBR_PT[hojeM].toLowerCase() : "Total";
  // média por mês: só meses fechados (o mês em andamento ainda está pela metade), a partir do primeiro mês com lançamento
  const ini = M.findIndex((x) => x.liq > 0 || x.desp > 0 || x.plantoes > 0);
  const ultFech = ano < hojeY ? 11 : ano === hojeY ? (hojeM - 1 >= ini ? hojeM - 1 : hojeM) : -1;
  const fechados = ini >= 0 && ultFech >= ini ? M.slice(ini, ultFech + 1) : [];
  const R = {
    bruto: { id: "bruto", nome: "Receita bruta", f: (x) => x.bruto, aba: "faturamento" },
    imp: { id: "imp", nome: "Impostos", f: (x) => x.imp, tom: "imp" },
    liq: { id: "liq", nome: simples ? "Entra" : "Receita líquida", f: (x) => x.liq, forte: true, aba: "faturamento", cor: "#22C55E" },
    desp: { id: "desp", nome: simples ? "Sai" : "Despesas", f: (x) => x.desp, forte: true, aba: "despesas", cor: "#94A3B8" },
    sobra: { id: "sobra", nome: "Sobra", f: (x) => x.sobra, forte: true, sinal: true },
    inv: { id: "inv", nome: "Investido", f: (x) => x.inv, aba: "investimentos" },
    livre: { id: "livre", nome: "Ainda livre", f: (x) => x.livre, sinal: true },
    pl: { id: "pl", nome: "Plantões", f: (x) => x.plantoes, conta: true, aba: "calendario" },
    hs: { id: "hs", nome: "Horas", f: (x) => x.horas, conta: true, suf: "h", aba: "calendario", cor: "#60A5FA" },
    ph: { id: "ph", nome: "Ganho por hora", f: (x) => x.porHora, soMedia: true },
  };
  const linhasResumo = simples || !mais ? [R.liq, R.desp, R.sobra] : [R.bruto, R.imp, R.liq, R.desp, R.sobra, R.inv, R.livre];
  const linhasPlant = [R.pl, R.hs, R.ph];
  const totalDe = (r, lista) => r.soMedia ? (() => { const h = somar(lista.map((x) => x.hTrab)); return h > 0 ? somar(lista.map((x) => x.porHora * x.hTrab)) / h : 0; })() : somar(lista.map(r.f));
  const txt = (r, v) => (v === null || v === undefined) ? "" : vazio(v) ? "–" : r.conta ? fmtInt(v) + (r.suf || "") : r0(v);
  const tomDe = (r, v) => DISCRETO ? "" : r.sinal && !vazio(v) ? (v < 0 ? " neg" : " pos") : r.tom === "imp" && !vazio(v) ? " imp" : "";

  // receita líquida por hospital (pelo mês em que o dinheiro entra, como em Recebimentos)
  const comTot = (l) => l.map((o) => ({ ...o, tot: somar(o.v), t: somar(ateFim(o.v)) }));
  const fontes = (() => {
    const mapa = {};
    L.forEach((x) => x.inc.forEach((i) => {
      const k = i.vinculoId ? "v" + i.vinculoId : i.tipo === "provento" ? "~2" : "~1";
      const o = (mapa[k] = mapa[k] || { k, nome: i.vinculoId ? String(i.nome || "").split(" · ")[0] : i.tipo === "provento" ? "Dividendos" : "Outras receitas", cor: i.vinculoId ? i.cor : i.tipo === "provento" ? "#0E5640" : "#94A3B8", v: Array(12).fill(0) });
      o.v[x.m] += Number(i.net) || 0;
    }));
    return comTot(Object.values(mapa)).sort((a, b) => (a.k[0] === "~") - (b.k[0] === "~") || (a.k[0] === "~" ? a.k.localeCompare(b.k) : b.t - a.t || b.tot - a.tot));
  })();
  // despesas: por categoria ou cada conta fixa (com o que está em aberto)
  const despCat = (() => {
    const mapa = {};
    L.forEach((x) => x.exp.forEach((e) => { const c = EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros; const o = (mapa[c.id] = mapa[c.id] || { k: c.id, nome: c.label, cor: c.color, v: Array(12).fill(0) }); o.v[x.m] += Number(e.amount) || 0; }));
    return comTot(Object.values(mapa)).sort((a, b) => b.t - a.t || b.tot - a.tot);
  })();
  const despFixas = (() => {
    const novo = (k, nome, cor) => ({ k, nome, cor, v: Array(12).fill(0), n: Array(12).fill(0), nPago: Array(12).fill(0) });
    const mapa = {}; const avulsas = novo("~", "Gastos avulsos", "#94A3B8");
    const ped = {}; L.forEach((x) => x.exp.forEach((e) => { if (e.tipo !== "recorrente" || !e.ref || !e.ref.id) return; const o = (ped["f:" + e.ref.id] = ped["f:" + e.ref.id] || { ms: new Set() }); o.n = e.description; o.ms.add(x.m); }));
    const de = umaLinhaPorConta(ped);
    L.forEach((x) => x.exp.forEach((e) => {
      const fixa = e.tipo === "recorrente" && e.ref && e.ref.id, k = fixa && de["f:" + e.ref.id], cor = (EXP_CAT_MAP[e.category] || EXP_CAT_MAP.outros).color;
      const o = fixa ? (mapa[k] = mapa[k] || novo(k, e.description, cor)) : avulsas;
      if (fixa) { o.nome = e.description; o.cor = cor; } // vale o nome e a categoria mais novos
      o.v[x.m] += Number(e.amount) || 0; o.n[x.m] += 1; if (e.paid) o.nPago[x.m] += 1;
    }));
    const l = comTot(Object.values(mapa)).sort((a, b) => b.t - a.t || b.tot - a.tot);
    if (somar(avulsas.v) > 0) l.push(comTot([avulsas])[0]);
    l.forEach((o) => { o.pago = o.n.map((n, m) => (n === 0 ? null : o.nPago[m] >= n)); });
    return l;
  })();
  const linhasDesp = verDesp === "fixas" ? despFixas : despCat;
  const temAberto = verDesp === "fixas" && despFixas.some((o) => o.pago.some((pg, m) => pg === false && !fut(m)));

  const baixar = () => {
    if (DISCRETO) { avisar("Mostre os valores (olho) para baixar a planilha"); return; }
    registrarUso("_a:planilha");
    const n2 = (v) => Math.round(v * 100) / 100;
    const cab = ["", ...MONTHS_ABBR_PT, "Total"]; const P = [["Sallos · visão do ano", String(ano)], [], ["MÊS A MÊS"], cab];
    (simples ? [R.liq, R.desp, R.sobra, R.pl, R.hs, R.ph] : [R.bruto, R.imp, R.liq, R.desp, R.sobra, R.inv, R.livre, R.pl, R.hs, R.ph]).forEach((r) => P.push([r.nome, ...M.map((x) => { const v = r.f(x); return r.conta ? Math.round(v) : n2(v); }), (() => { const v = totalDe(r, M); return r.conta ? Math.round(v) : n2(v); })()]));
    P.push([], ["RECEITA LÍQUIDA POR HOSPITAL"], cab); fontes.forEach((o) => P.push([o.nome, ...o.v.map(n2), n2(o.tot)]));
    P.push([], ["DESPESAS POR CATEGORIA"], cab); despCat.forEach((o) => P.push([o.nome, ...o.v.map(n2), n2(o.tot)]));
    P.push([], ["CONTAS FIXAS"], cab); despFixas.forEach((o) => P.push([o.nome, ...o.v.map(n2), n2(o.tot)]));
    baixarCsv(`sallos-ano-${ano}.csv`, P);
  };

  const colMes = (m) => `${fut(m) ? "fut" : ""}${ano === hojeY && m === hojeM ? " atual" : ""}`;
  // barras do ano, alinhadas com as colunas da tabela; clicar numa barra abre o mês
  const grafico = (series) => {
    const max = Math.max(1, ...M.flatMap((x) => series.map((r) => Math.max(0, r.f(x)))));
    return (
      <tr className="an-graf" aria-hidden="true">
        <td className="an-n" />
        {M.map((x) => <td key={x.m} className={colMes(x.m)}><button type="button" tabIndex={-1} onClick={() => abrirMes(x.m)} title={DISCRETO ? MONTHS_PT[x.m] : MONTHS_PT[x.m] + ": " + series.map((r) => r.nome.toLowerCase() + " " + txt(r, r.f(x))).join(" · ")}>{series.map((r) => <i key={r.id} style={{ height: (Math.max(0, r.f(x)) / max) * 100 + "%", background: r.cor }} />)}</button></td>)}
        <td className="an-tot" />
      </tr>
    );
  };
  const tabela = (rotulo, graf, corpo, pe, extra = "") => (
    <div className="an-rolo"><table className={"an-tb" + extra} aria-label={rotulo + " de " + ano + ", mês a mês"}>
      <thead>
        {graf}
        <tr className="an-meses-l">
          <th className="an-n" scope="col"><span className="sr-only">{rotulo}</span></th>
          {M.map((x) => <th key={x.m} scope="col" className={`${colMes(x.m)}${x.m === mes ? " visto" : ""}`}><button type="button" onClick={() => abrirMes(x.m)} title={`Abrir ${MONTHS_PT[x.m].toLowerCase()} de ${ano}`}>{MONTHS_ABBR_PT[x.m]}</button></th>)}
          <th scope="col" className="an-tot">{rotTot}</th>
        </tr>
      </thead>
      <tbody>{corpo}</tbody>{pe}
    </table></div>
  );
  const linha = (r) => (
    <tr key={r.id} className={r.forte ? "forte" : ""} data-linha={r.id}>
      <th scope="row" className="an-n">{r.cor && <span className="legend-dot" style={{ background: r.cor }} />}{r.nome}</th>
      {M.map((x) => { const v = r.f(x), semRenda = r.sinal && fut(x.m) && vazio(x.liq); return <td key={x.m} className={colMes(x.m) + (semRenda ? "" : tomDe(r, v))}>{semRenda ? "–" : r.aba && !vazio(v) ? <button type="button" onClick={() => abrirMes(x.m, r.aba)}>{txt(r, v)}</button> : txt(r, v)}</td>; })}
      <td className={"an-tot" + tomDe(r, totalDe(r, ateFim(M)))}>{txt(r, totalDe(r, ateFim(M)))}</td>
    </tr>
  );
  // linha de uma lista (hospital, categoria ou conta): 12 meses, o total e a fatia
  const linhaLista = (o, total, comPago) => (
    <tr key={o.k}>
      <th scope="row" className="an-n"><span className="legend-dot" style={{ background: o.cor }} /><span className="an-nm" title={o.nome}>{o.nome}</span></th>
      {o.v.map((v, m) => { const ab = comPago && o.pago[m] === false && !fut(m); return <td key={m} className={`${colMes(m)}${ab ? " ab" : ""}`} title={ab ? "em aberto" : undefined}>{vazio(v) ? "–" : r0(v)}</td>; })}
      <td className="an-tot">{r0(o.t)}{total > 0 && !DISCRETO && <small>{Math.round((o.t / total) * 100)}%</small>}</td>
    </tr>
  );
  const peLista = (lista) => (
    <tfoot><tr>
      <th scope="row" className="an-n">Total</th>
      {M.map((x) => { const v = somar(lista.map((o) => o.v[x.m])); return <td key={x.m} className={colMes(x.m)}>{vazio(v) ? "–" : r0(v)}</td>; })}
      <td className="an-tot">{r0(somar(lista.map((o) => o.t)))}</td>
    </tr></tfoot>
  );

  const ateAgora = ateFim(M);
  const kLiq = somar(ateAgora.map((x) => x.liq)), kDesp = somar(ateAgora.map((x) => x.desp)), kInv = somar(ateAgora.map((x) => x.inv)), kPl = somar(ateAgora.map((x) => x.plantoes)), kHs = somar(ateAgora.map((x) => x.horas));
  const porMes = (f) => (fechados.length ? fmtBRL(Math.round(somar(fechados.map(f)) / fechados.length)).replace(/,00$/, "") + " por mês" : null);
  const abas = AN_ABAS.filter(([k]) => (k === "hospitais" ? fontes.length > 0 : k === "despesas" ? despCat.length > 0 : true));
  const abaOk = abas.some(([k]) => k === aba) ? aba : "resumo";

  return (
    <div className="an" id="visao-ano">
      <div className="kpi-row an-kpis">
        <Kpi label={simples ? "Entrou" : "Receita líquida"} value={fmtBRL(kLiq)} sub={porMes((x) => x.liq)} />
        <Kpi label="Despesas" value={fmtBRL(kDesp)} sub={porMes((x) => x.desp)} />
        <Kpi label="Sobra" value={fmtBRL(kLiq - kDesp)} tone={kLiq - kDesp < 0 ? "var(--brick)" : "var(--verde-t)"} sub={kLiq > 0 && !DISCRETO ? Math.round(((kLiq - kDesp) / kLiq) * 100) + "% do que entrou" : null} />
        {simples ? <Kpi label="Plantões" value={fmtInt(kPl)} sub={fmtInt(kHs) + " horas"} /> : <Kpi label="Investido" value={fmtBRL(kInv)} sub={kLiq - kDesp > 0 && !DISCRETO ? Math.round((kInv / (kLiq - kDesp)) * 100) + "% da sobra" : null} />}
      </div>

      <section className="card an-card" id="an-meses">
        <div className="card-head">
          <div className="segmented sm an-abas" role="group" aria-label="O que ver do ano">{abas.map(([k, n]) => <button key={k} type="button" data-an-aba={k} className={`seg-btn ${abaOk === k ? "active" : ""}`} aria-pressed={abaOk === k} onClick={() => setAba(k)}>{n}</button>)}</div>
          <div className="an-bts">{baixarPdf && <button type="button" className="btn btn-ghost sm an-baixar" id="an-pdf" onClick={baixarPdf}><IconDownload size={15} /> Baixar PDF do ano</button>}
            <button type="button" className="btn btn-ghost sm an-baixar" id="an-baixar" onClick={baixar}><IconDownload size={15} /> Baixar planilha</button></div>
        </div>
        {!temAlgo ? <div className="empty-state">Nenhum lançamento em {ano}.</div> : abaOk === "resumo" ? (
          <>
            {tabela("Resumo", grafico([R.liq, R.desp]), linhasResumo.map(linha))}
            {!simples && <button type="button" className="link-btn an-mais" id="an-mais" aria-expanded={mais} onClick={() => setMais(!mais)}>{mais ? "Menos detalhes" : "Mais detalhes"}</button>}
          </>
        ) : abaOk === "hospitais" ? (
          <div id="an-hospitais">{tabela("Receita líquida por hospital", null, fontes.map((o) => linhaLista(o, somar(fontes.map((f) => f.t)), false)), fontes.length > 1 && peLista(fontes))}</div>
        ) : abaOk === "despesas" ? (
          <div id="an-despesas">
            <div className="an-sub"><div className="segmented sm" role="group" aria-label="Como ver as despesas"><button type="button" className={`seg-btn ${verDesp === "cat" ? "active" : ""}`} aria-pressed={verDesp === "cat"} onClick={() => setVerDesp("cat")}>Por categoria</button><button type="button" className={`seg-btn ${verDesp === "fixas" ? "active" : ""}`} aria-pressed={verDesp === "fixas"} onClick={() => setVerDesp("fixas")}>Contas fixas</button></div>
              {temAberto && <span className="an-leg"><i />em aberto</span>}</div>
            {tabela("Despesas", null, linhasDesp.map((o) => linhaLista(o, somar(linhasDesp.map((f) => f.t)), verDesp === "fixas")), linhasDesp.length > 1 && peLista(linhasDesp), verDesp === "fixas" ? " com-pago" : "")}
          </div>
        ) : (
          <div id="an-plantoes">{tabela("Plantões", grafico([R.hs]), linhasPlant.map(linha))}</div>
        )}
      </section>
    </div>
  );
}

// ================= Busca geral (Ctrl+K ou "/") =================
const BG_ICONES = { inicio: IconHome, faturamento: IconReceipt, calendario: IconCalendar, despesas: IconWallet, ano: IconAno, investimentos: IconTrending, metas: IconTarget, contabilidade: IconCalc, importar: IconUpload, backup: IconGear, ajuda: IconAjuda, mais: IconPlus };
const BG_ORDEM = ["Mês", "Telas", "Lançar", "Hospitais", "Contas", "Investimentos", "Ajuda"];
function BuscaGeral({ itens = [], ano, onMes, onPapel, onClose }) {
  useVoltar(true, onClose);
  const [q, setQ] = useState(""), [sel, setSel] = useState(0);
  const caixa = useRef(null);
  useEffect(() => { registrarUso("_a:busca"); }, []);
  const b = tirarAcento(q.trim());
  const res = useMemo(() => {
    if (!b) return itens.filter((x) => x.g === "Telas" || x.g === "Lançar");
    const termos = b.split(/\s+/);
    const pontos = (x) => { const t = tirarAcento(x.t), tudo = t + " " + tirarAcento((x.s || "") + " " + (x.k || "")); if (!termos.every((w) => tudo.includes(w))) return -1; return (t.startsWith(b) ? 100 : t.includes(b) ? 60 : termos.every((w) => t.includes(w)) ? 40 : 10) - (x.fraco ? 30 : 0); };
    let achados = itens.map((x) => ({ x, p: pontos(x) })).filter((o) => o.p >= 0).sort((a, c) => c.p - a.p).map((o) => o.x);
    const ajuda = achados.filter((x) => x.g === "Ajuda").slice(0, 4);
    achados = achados.filter((x) => x.g !== "Ajuda").slice(0, 10).concat(ajuda);
    // um mês: "novembro", "nov 2025", "11/2026"
    const pm = b.match(/^([a-z]{3,9})(?:\s+(?:de\s+)?(\d{4}))?$/), nm = b.match(/^(\d{1,2})[\/\-.](\d{4})$/);
    const mi = pm ? MONTHS_PT.findIndex((n) => tirarAcento(n).startsWith(pm[1])) : nm && +nm[1] >= 1 && +nm[1] <= 12 ? +nm[1] - 1 : -1;
    if (mi >= 0 && onMes) { const y = pm ? (pm[2] ? Number(pm[2]) : ano) : Number(nm[2]); if (y >= 2000 && y <= 2100) achados.unshift({ g: "Mês", t: `${MONTHS_PT[mi]} de ${y}`, ic: "calendario", run: () => onMes(y, mi) }); }
    // um papel pelo código: "PETR4", "HGLG11"
    const T = b.toUpperCase();
    if (onPapel && (/^[A-Z]{4}\d{1,2}B?$/.test(T) || ehCodigo(T)) && !achados.some((x) => x.papel === T)) achados.push({ g: "Investimentos", t: T, s: "Ver a análise completa", papel: T });
    return BG_ORDEM.flatMap((g) => achados.filter((x) => x.g === g));
  }, [b, itens]);
  useEffect(() => { setSel(0); }, [b]);
  const rodar = (x) => { if (!x) return; if (b) registrarUso("_a:busca-ok"); onClose(); if (x.papel && onPapel) onPapel(x.papel); else if (x.run) x.run(); };
  const tecla = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = res.length; if (!n) return; const i = (sel + (e.key === "ArrowDown" ? 1 : n - 1)) % n; setSel(i); try { const el = caixa.current && caixa.current.querySelector(`[data-i="${i}"]`); if (el) el.scrollIntoView({ block: "nearest" }); } catch (_) {} }
    else if (e.key === "Enter") { e.preventDefault(); rodar(res[sel]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };
  let ultimo = "";
  return (
    <div className="bg-fundo" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg" role="dialog" aria-modal="true" aria-label="Buscar no Sallos" id="busca-geral" onKeyDown={tecla}>
        <label className="bg-campo"><IconBusca size={18} /><input autoFocus type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tela, hospital, conta, papel, mês ou dúvida" aria-label="Buscar no Sallos" autoComplete="off" spellCheck={false} role="combobox" aria-expanded="true" aria-controls="bg-lista" aria-activedescendant={res[sel] ? "bg-i-" + sel : undefined} /><kbd>Esc</kbd></label>
        <div className="bg-lista" id="bg-lista" role="listbox" ref={caixa}>
          {res.length === 0 && <div className="bg-vazio">Nada encontrado para “{q.trim()}”.</div>}
          {res.map((x, i) => { const Ic = BG_ICONES[x.ic]; const cab = x.g !== ultimo ? x.g : ""; ultimo = x.g; return (
            <React.Fragment key={x.g + "|" + x.t + "|" + i}>
              {cab && <div className="bg-g" role="presentation">{cab}</div>}
              <button type="button" role="option" id={"bg-i-" + i} data-i={i} aria-selected={i === sel} className={`bg-it${i === sel ? " on" : ""}`} onMouseMove={() => { if (sel !== i) setSel(i); }} onFocus={() => { if (sel !== i) setSel(i); }} onClick={() => rodar(x)}>
                <span className="bg-ic" aria-hidden="true">{x.ic === "vale" ? <ProIc n="calculo" size={16} /> : Ic ? <Ic size={16} /> : <i style={{ background: x.cor || "#94A3B8" }} />}</span>
                <span className="bg-t"><b>{x.t}</b>{x.s && <small>{x.s}</small>}</span>
                <IconChevronRight size={15} />
              </button>
            </React.Fragment>
          ); })}
        </div>
        <div className="sr-only" role="status">{b ? res.length + (res.length === 1 ? " resultado" : " resultados") : ""}</div>
        <div className="bg-pe" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> escolher</span><span><kbd>Enter</kbd> abrir</span></div>
      </div>
    </div>
  );
}

// ================= Recebimentos no computador: a tabela é a tela =================
const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaCurto = (iso) => { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}` : ""; };
const diaSem = (iso) => { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]} · ${SEM[new Date(+m[1], +m[2] - 1, +m[3]).getDay()]}` : ""; };
const diasEntre = (a, b) => { const p = (x) => { const m = String(x).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }; const d = Math.round((p(b) - p(a)) / 86400000); return isFinite(d) ? d : 0; };
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
// seta do cabeçalho que ordena
const Seta = ({ dir }) => <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" className="rc-seta"><path d={dir === "desc" ? "M1.5 3.5 5 7l3.5-3.5" : "M1.5 6.5 5 3l3.5 3.5"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function RecebimentosPc({ itens = [], anteriores = [], shifts = [], mes, ano, hojeIso, editKey, setEditKey, editor, onCobrar, onApagarPlantoes , siglas = {} }) {
  const [sit, setSit] = useState("todos"), [ord, setOrd] = useState(null), [tudo, setTudo] = useState(false);
  // hospital pedido pela busca (Ctrl K): a tabela já abre filtrada nele; se a tela já estava aberta, o pedido chega pelo evento
  const [hosp, setHosp] = useState(() => { try { const h = window.__rcHospPedido || ""; window.__rcHospPedido = ""; return h; } catch (e) { return ""; } });
  useEffect(() => { const f = (e) => { setHosp(e.detail || ""); setSit("todos"); try { window.__rcHospPedido = ""; } catch (x) {} }; window.addEventListener("sallos-rc-hosp", f); return () => window.removeEventListener("sallos-rc-hosp", f); }, []);
  // caixas por tipo (plantões, cargos fixos, renda extra, dividendos): abrem e fecham; dividendos começam fechados
  const [fech, setFech] = useState({ div: true });
  // por padrão, só o essencial; "Mais colunas" mostra bruto, imposto e R$ por hora (fica lembrado no aparelho)
  const [det, setDet] = useState(() => { try { return localStorage.getItem("mediplan-pc-colunas") === "1"; } catch (e) { return false; } });
  const trocaDet = () => { const v = !det; setDet(v); try { localStorage.setItem("mediplan-pc-colunas", v ? "1" : "0"); } catch (e) {} if (!v && ord && ["bruto", "imp", "porHora"].includes(ord.col)) setOrd(null); };
  const porId = useMemo(() => { const m = {}; shifts.forEach((x) => { m[x.id] = x; }); return m; }, [shifts]);
  // 26/12/2026: uma linha por pagamento do hospital, com a soma e quantos plantões (a planilha baixada continua um por linha)
  const linhaDe = ({ it, ant }) => {
    const s = it.ref && it.ref.t === "shift" ? porId[it.ref.id] : null;
    const horas = it.partes ? it.partes.reduce((a, x) => a + (Number((porId[x.ref.id] || {}).hours) || 0), 0) : s ? Number(s.hours) || 0 : 0, nome = String(it.nome || "").split(" · ")[0];
    const atraso = !it.recebido && String(it.dateIso || "") < hojeIso ? diasEntre(it.dateIso, hojeIso) : 0;
    const det = it.partes ? it.n + " plantões" : it.tipo === "plantao" ? "Plantão" + (s && s.periodo ? " " + s.periodo : "") : it.tipo === "mensal" ? (String(it.nome || "").split(" · ")[1] || "Cargo fixo") : it.tipo === "extra" ? "Todo mês" : it.tipo === "provento" ? String(it.dateLabel || "").split(" · ").slice(1).join(" · ") : "Receita extra";
    const tipoG = it.tipo === "plantao" ? "pl" : it.tipo === "mensal" ? "cargo" : it.tipo === "provento" ? "div" : "extra";
    return { it, ant: !!ant, tipoG, k: it.key, nome, cor: it.cor, det, grupo: it.vinculoId ? "v-" + it.vinculoId : it.tipo === "provento" ? "~div" : "~outras", dia: s ? s.date : it.partes ? it.partes[0].trab : it.dateIso, diaFim: it.partes ? it.partes[it.partes.length - 1].trab : "", n: it.n || 1, temDia: !!s || !!it.partes || it.tipo === "avulsa" || it.tipo === "provento", horas, bruto: Number(it.gross) || 0, imp: (Number(it.gross) || 0) - (Number(it.net) || 0), liq: Number(it.net) || 0, porHora: horas > 0 ? (Number(it.net) || 0) / horas : 0, prev: String(it.dateIso || ""), prevFim: String(it.ateIso || it.dateIso || ""), feito: jaTrabalhado(it, hojeIso), atraso, calma: atraso > 0 && emCalma(it.dateIso, hojeIso), est: it.recebido ? 2 : atraso > 0 ? 0 : 1 }; // calma: nos 3 primeiros dias, sem selo nem cor de atraso (27/12/2026); Cobrar continua
  };
  const L = useMemo(() => juntarPag(anteriores).map((it) => ({ it, ant: true })).concat(juntarPag(itens).map((it) => ({ it }))).map(linhaDe), [itens, anteriores, porId, hojeIso]);
  const grupos = useMemo(() => { const m = new Map(); L.forEach((x) => { if (!m.has(x.grupo)) m.set(x.grupo, { k: x.grupo, nome: x.grupo === "~div" ? "Dividendos" : x.grupo === "~outras" ? "Outras receitas" : x.nome, cor: x.grupo[0] === "~" ? (x.grupo === "~div" ? "#0E5640" : "#94A3B8") : x.cor, n: 0, pl: 0 }); const g = m.get(x.grupo); g.n += x.n; if (x.it.tipo === "plantao") g.pl += x.n; }); return [...m.values()].sort((a, b) => (a.k[0] === "~") - (b.k[0] === "~") || b.n - a.n); }, [L]);
  const gSel = grupos.find((g) => g.k === hosp) || null;
  const doHosp = gSel ? L.filter((x) => x.grupo === gSel.k) : L;
  const conta = { todos: doHosp.length, areceber: doHosp.filter((x) => x.est < 2).length, atrasados: doHosp.filter((x) => x.est === 0 && !x.calma).length, recebidos: doHosp.filter((x) => x.est === 2).length };
  const sitOk = sit !== "todos" && conta[sit] === 0 ? "todos" : sit;
  const vis = doHosp.filter((x) => sitOk === "todos" || (sitOk === "areceber" ? x.est < 2 : sitOk === "atrasados" ? x.est === 0 && !x.calma : x.est === 2));
  const COLS = [
    { id: "dia", nome: "Data", v: (x) => x.dia, txt: true },
    { id: "nome", nome: "Origem", v: (x) => tirarAcento(x.nome), txt: true },
    { id: "horas", nome: "Horas", v: (x) => x.horas, num: true },
    { id: "bruto", nome: "Bruto", v: (x) => x.bruto, num: true, d: true },
    { id: "imp", nome: "Imposto", v: (x) => x.imp, num: true, d: true },
    { id: "liq", nome: det ? "Líquido" : "Valor", v: (x) => x.liq, num: true },
    { id: "porHora", nome: "R$/hora", v: (x) => x.porHora, num: true, d: true },
    { id: "prev", nome: "Cai em", v: (x) => x.prev, txt: true },
    { id: "est", nome: "Situação", v: (x) => x.est * 1000 - x.atraso, num: true },
  ].filter((c) => det || !c.d);
  const linhas = useMemo(() => {
    const l = [...vis];
    if (!ord) return l.sort((a, b) => a.est - b.est || (a.est === 2 ? String(a.dia).localeCompare(String(b.dia)) : a.prev.localeCompare(b.prev)));
    const c = COLS.find((x) => x.id === ord.col), s = ord.dir === "desc" ? -1 : 1;
    return l.sort((a, b) => { const va = c.v(a), vb = c.v(b); return (c.txt ? String(va).localeCompare(String(vb)) : va - vb) * s || a.prev.localeCompare(b.prev); });
  }, [vis, ord]);
  const clicar = (id) => { const c = COLS.find((x) => x.id === id); setOrd((o) => (o && o.col === id ? (o.dir === (c.num && id !== "est" ? "desc" : "asc") ? { col: id, dir: c.num && id !== "est" ? "asc" : "desc" } : null) : { col: id, dir: c.num && id !== "est" ? "desc" : "asc" })); };
  const TIPOS = [["pl", "Plantões"], ["cargo", "Cargos fixos"], ["extra", "Renda extra"], ["div", "Dividendos"]];
  const caixas = TIPOS.map(([k, n]) => { const l = linhas.filter((x) => x.tipoG === k); return { k, n, l, tot: l.reduce((a, x) => a + x.liq, 0), horas: l.reduce((a, x) => a + x.horas, 0), falta: l.reduce((a, x) => a + (x.est === 2 ? 0 : x.liq), 0), atr: l.filter((x) => x.est === 0 && !x.calma).length }; }).filter((c) => c.l.length);
  const emCaixas = caixas.length > 1 && !ord; // ordenando por uma coluna, vira uma lista só
  const LIM = 40, mostra = emCaixas || tudo ? linhas : linhas.slice(0, LIM);
  const tot = (f) => vis.reduce((a, x) => a + f(x), 0);
  const tHoras = tot((x) => x.horas), tLiq = tot((x) => x.liq), tLiqH = tot((x) => (x.horas > 0 ? x.liq : 0));
  const pend = vis.filter((x) => x.est < 2 && !x.it.auto && x.prev <= hojeIso); // só o que já era para ter caído (plantão que ainda vai acontecer não entra)
  const nAnt = vis.filter((x) => x.ant).length;
  const recebiTodos = () => { const lista = pend.map((x) => x.it); lista.forEach((x) => x.toggle(true)); registrarUso("_a:recebi"); vibrar([8, 40, 12]); avisar(`${lista.length} recebimentos confirmados`, () => lista.forEach((x) => x.toggle(true))); };
  const baixar = () => {
    if (DISCRETO) { avisar("Mostre os valores (olho) para baixar a planilha"); return; }
    registrarUso("_a:planilha");
    const P = [["Sallos · recebimentos", mes], [], ["Data", "Hospital ou origem", "Tipo", "Horas", "Bruto", "Imposto", "Líquido", "R$ por hora", "Cai em", "Situação", "Dias de atraso"]];
    linhas.flatMap((x) => (x.it.partes ? x.it.partes.map((it) => linhaDe({ it, ant: x.ant })) : [x])).forEach((x) => P.push([x.temDia ? x.dia.split("-").reverse().join("/") : "", x.nome, x.det, x.horas || "", r2(x.bruto), r2(x.imp), r2(x.liq), x.porHora ? r2(x.porHora) : "", x.prev.split("-").reverse().join("/"), x.est === 2 ? "recebido" : x.est === 0 ? "atrasado" : "a receber", x.atraso || ""]));
    P.push(["Total", "", "", tHoras || "", r2(tot((x) => x.bruto)), r2(tot((x) => x.imp)), r2(tLiq), tHoras > 0 ? r2(tLiqH / tHoras) : "", "", "", ""]);
    baixarCsv(`sallos-recebimentos-${tirarAcento(mes).replace(/\s+/g, "-")}${ano ? "-" + ano : ""}.csv`, P);
  };
  const SITS = [["todos", "Todos"], ["areceber", "A receber"], ["atrasados", "Atrasados"], ["recebidos", "Recebidos"]];
  return (
    <div className="rc" id="fat-tabela">
      <div className="card-head pad rc-cab">
        <h3 className="card-title">Recebimentos de {mes.toLowerCase()}</h3>
        <div className="rc-acoes">
          {pend.length > 1 && <button type="button" className="btn btn-ghost sm conf-todos" id="rc-todos" onClick={recebiTodos} title="Marca como recebido o que já era para ter caído até hoje">Recebi os {pend.length} até hoje</button>}
          <button type="button" className="btn btn-ghost sm an-baixar" id="rc-baixar" onClick={baixar}><IconDownload size={15} /> Baixar planilha</button>
        </div>
      </div>
      <div className="rc-filtros">
        <div className="segmented sm" role="group" aria-label="Situação">{SITS.map(([k, n]) => <button key={k} type="button" data-rc-sit={k} disabled={k !== "todos" && conta[k] === 0} className={`seg-btn ${sitOk === k ? "active" : ""}`} aria-pressed={sitOk === k} onClick={() => { setSit(k); setTudo(false); }}>{n}{k !== "todos" && conta[k] > 0 ? <em>{conta[k]}</em> : null}</button>)}</div>
        {grupos.length > 1 && <select className="rc-hosp" id="rc-hosp" aria-label="Filtrar por hospital" value={gSel ? gSel.k : ""} onChange={(e) => { setHosp(e.target.value); setTudo(false); }}>
          <option value="">Todos os hospitais</option>
          {grupos.map((g) => <option key={g.k} value={g.k} data-nome={g.nome}>{g.nome} ({g.n})</option>)}
        </select>}
        <button type="button" className="link-btn rc-colunas" id="rc-colunas" aria-pressed={det} onClick={trocaDet}>{det ? "Menos colunas" : "Mais colunas"}</button>
      </div>
      {linhas.length === 0 ? <div className="empty-state">Nenhuma receita neste mês ainda.</div> : (
        <div className="an-rolo rc-rolo"><table className={"rc-tb" + (det ? " det" : "")} aria-label={"Recebimentos de " + mes}>
          <thead><tr>
            {COLS.map((c) => <th key={c.id} scope="col" className={`rc-c-${c.id}${c.num && c.id !== "est" ? " num" : ""}`} aria-sort={ord && ord.col === c.id ? (ord.dir === "desc" ? "descending" : "ascending") : "none"}><button type="button" data-rc-ord={c.id} className={ord && ord.col === c.id ? "on" : ""} onClick={() => clicar(c.id)} title="Ordenar">{c.num && c.id !== "est" && ord && ord.col === c.id && <Seta dir={ord.dir} />}{c.nome}{!(c.num && c.id !== "est") && ord && ord.col === c.id && <Seta dir={ord.dir} />}</button></th>)}
            <th scope="col" className="rc-c-ed"><span className="sr-only">Editar</span></th>
          </tr></thead>
          {(emCaixas ? caixas : [{ k: "tudo", l: mostra }]).map((cx) => { const fe = emCaixas && !!fech[cx.k]; return (
          <tbody key={cx.k} className={emCaixas ? "rc-cx" : undefined} data-rc-caixa={emCaixas ? cx.k : undefined}>
            {emCaixas && <tr className={`rc-g${fe ? " fechada" : ""}`}>
              <th scope="rowgroup" colSpan={2}><button type="button" data-rc-abre={cx.k} aria-expanded={!fe} onClick={() => setFech((f) => ({ ...f, [cx.k]: !f[cx.k] }))}><IconChevronDown size={15} /><b>{cx.n}</b><em>{cx.l.reduce((a, x) => a + x.n, 0)}</em></button></th>
              <td className="num">{cx.horas > 0 ? fmtInt(cx.horas) + "h" : ""}</td>
              {det && <td />}{det && <td />}
              <td className="num rc-forte">{fmtBRL(cx.tot)}</td>
              {det && <td />}
              <td colSpan={3} className="rc-g-r">{cx.atr > 0 && <span className="rc-atr">{cx.atr} {cx.atr === 1 ? "atrasado" : "atrasados"}</span>}{cx.falta > 0.004 ? <span>falta <b>{fmtBRL(cx.falta)}</b></span> : <span className="rc-ok"><IconCheck size={13} color="currentColor" /> tudo recebido</span>}</td>
            </tr>}
            {!fe && cx.l.map((x) => { const it = x.it, ab = editKey === it.key, ed = ab ? editor(it) : null; return (
              <React.Fragment key={x.k}>
                <tr className={`rc-l${x.est === 0 && !x.calma ? " atr" : x.est === 2 ? " ok" : ""}${ab ? " aberta" : ""}`} data-grupo={x.nome}>
                  <td className="rc-c-dia">{it.partes ? (x.dia === x.diaFim ? diaSem(x.dia) : `${diaCurto(x.dia)} a ${diaCurto(x.diaFim)}`) : x.temDia ? diaSem(x.dia) : <span className="rc-fraco">mês todo</span>}</td>
                  <td className="rc-c-nome" role="rowheader">{it.vinculoId && siglas[it.vinculoId] ? <Av cor={x.cor} sigla={siglas[it.vinculoId]} nome={x.nome} p /> : <span className="legend-dot" style={{ background: x.cor }} />}<span className="rc-nm"><b title={x.nome}>{x.nome}</b><small title={x.det}>{x.det}</small></span></td>
                  <td className="num">{x.horas > 0 ? fmtInt(x.horas) + "h" : "–"}</td>
                  {det && <td className="num">{fmtBRL(x.bruto)}</td>}
                  {det && <td className="num rc-fraco">{x.imp > 0.004 ? fmtBRL(x.imp) : "–"}</td>}
                  <td className="num rc-forte">{fmtBRL(x.liq)}</td>
                  {det && <td className="num">{x.porHora > 0 ? fmtBRL(x.porHora) : "–"}</td>}
                  <td className="rc-c-prev">{diaCurto(x.prev)}{x.prevFim > x.prev ? " a " + diaCurto(x.prevFim) : ""}{x.ant && <small> · mês anterior</small>}</td>
                  <td className="rc-c-est">
                    {x.est === 2
                      ? (it.auto ? <span className="rc-ok"><IconCheck size={13} color="currentColor" /> recebido</span> : <button type="button" className="pl-ok" onClick={it.toggle} aria-label={"Desmarcar " + it.nome + " como recebido"}><IconCheck size={13} color="currentColor" /> recebido</button>)
                      : <>
                        {x.est === 0 && !x.calma && <span className="rc-atr">{x.atraso} {x.atraso === 1 ? "dia" : "dias"}</span>}
                        {onCobrar && it.vinculoId && x.est === 0 && <button type="button" className="pl-cob" onClick={() => onCobrar(it.vinculoId)} aria-label={"Cobrar " + it.nome}>Cobrar</button>}
                        {x.feito ? <button type="button" className="pl-rb" onClick={it.toggle} aria-label={"Marcar " + it.nome + " como recebido"}>Recebi</button> : <span className="pl-prev">previsto</span>}
                      </>}
                  </td>
                  <td className="rc-c-ed">{it.tipo !== "provento" && <button type="button" className={`fz-pen ${ab ? "on" : ""}`} aria-label={"Editar " + it.nome} aria-expanded={ab} onClick={() => setEditKey(ab ? null : it.key)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg></button>}</td>
                </tr>
                {ab && ed && <tr className="rc-ed"><td colSpan={COLS.length + 1}><div className="fz-ed pl-ed">{ed}</div></td></tr>}
              </React.Fragment>
            ); })}
          </tbody>
          ); })}
          <tfoot><tr>
            <th scope="row" colSpan={2}>{vis.length !== L.length ? `Total · ${vis.length} de ${L.length}` : nAnt ? `Total, com ${nAnt} de meses anteriores` : "Total do mês"}</th>
            <td className="num">{tHoras > 0 ? fmtInt(tHoras) + "h" : "–"}</td>
            {det && <td className="num">{fmtBRL(tot((x) => x.bruto))}</td>}
            {det && <td className="num rc-fraco">{fmtBRL(tot((x) => x.imp))}</td>}
            <td className="num rc-forte">{fmtBRL(tLiq)}</td>
            {det && <td className="num">{tHoras > 0 ? fmtBRL(tLiqH / tHoras) : "–"}</td>}
            <td colSpan={3} className="rc-pe-r">{(() => { const falta = tot((x) => (x.est === 2 ? 0 : x.liq)); return falta > 0.004 ? <>falta <b>{fmtBRL(falta)}</b></> : "tudo recebido"; })()}</td>
          </tr></tfoot>
        </table></div>
      )}
      {!emCaixas && linhas.length > LIM && <button type="button" className="link-btn pl-mais rc-mais" onClick={() => setTudo(!tudo)}>{tudo ? "Mostrar menos" : `Ver mais ${linhas.length - LIM}`}</button>}
      {gSel && gSel.pl > 0 && gSel.k.startsWith("v-") && onApagarPlantoes && <button type="button" className="link-btn fg-apagar pl-apagar rc-apagar" data-apagar-pl={gSel.nome} onClick={() => onApagarPlantoes(gSel.k.slice(2))}><IconTrash size={14} />Apagar plantões de {gSel.nome}</button>}
    </div>
  );
}

// ================= Quem me deve e há quanto tempo (por hospital) =================
function QuemDeve({ itens = [], tarde = [], hojeIso, onCobrar }) {
  const demora = Object.fromEntries(tarde.map((t) => [t.vid, t]));
  const FX = [["No prazo", (d) => d <= 0], ["1 a 30 dias", (d) => d >= 1 && d <= 30], ["31 a 60 dias", (d) => d >= 31 && d <= 60], ["Mais de 60", (d) => d > 60]];
  const mapa = new Map();
  itens.forEach((it) => { const k = it.vinculoId; if (!mapa.has(k)) mapa.set(k, { k, nome: String(it.nome || "").split(" · ")[0], cor: it.cor, v: [0, 0, 0, 0], n: 0, tot: 0, pior: 0 }); const o = mapa.get(k), d = diasEntre(it.dateIso, hojeIso), i = FX.findIndex((f) => f[1](d)); o.v[i] += Number(it.net) || 0; o.tot += Number(it.net) || 0; o.n += 1; if (d > o.pior) o.pior = d; });
  const L = [...mapa.values()].sort((a, b) => (b.tot - b.v[0]) - (a.tot - a.v[0]) || b.tot - a.tot);
  const T = [0, 1, 2, 3].map((i) => L.reduce((a, o) => a + o.v[i], 0)), total = T.reduce((a, v) => a + v, 0), atrasado = total - T[0];
  // 13/12/2026: faixa de atraso sem nenhum valor some (sobra lugar para o nome do hospital); "No prazo" fica sempre
  const mostra = (i) => i === 0 || T[i] > 0.004;
  const cel = (v, i) => (mostra(i) ? <td key={i} className={`num${i > 0 && v > 0.004 ? " qd-a" + i : ""}`}>{v > 0.004 ? String(fmtBRL(v)).replace(/^R\$\s*/, "") : "–"}</td> : null);
  return (
    <section className="card qd" id="quem-deve">
      <div className="card-head"><div><h3 className="card-title">Quem me deve</h3>{L.length > 0 && <span className="card-note">{atrasado > 0.004 ? <>{fmtBRL(atrasado)} em atraso</> : "Nada em atraso"}</span>}</div></div>
      {L.length === 0 ? <div className="empty-state">Nenhum hospital te deve nada.</div> : (
        <div className="an-rolo"><table className="rc-tb qd-tb" aria-label="Quem me deve, por hospital">
          <thead><tr><th scope="col">Hospital</th>{FX.map((f, i) => (mostra(i) ? <th key={f[0]} scope="col" className="num">{f[0]}</th> : null))}<th scope="col" className="num">Total</th></tr></thead>
          <tbody>{L.map((o) => (
            <tr key={o.k} data-grupo={o.nome}>
              <td className="rc-c-nome" role="rowheader"><span className="qd-n"><span className="legend-dot" style={{ background: o.cor }} /><span><b title={o.nome}>{o.nome}</b>{o.pior > 0 && <small>há {o.pior} {o.pior === 1 ? "dia" : "dias"}</small>}{demora[o.k] && <span className="qdt-tarde" data-tarde={demora[o.k].meses}>Paga {demora[o.k].meses} meses depois</span>}{onCobrar && o.tot - o.v[0] > 0.004 && <button type="button" className="pl-cob" onClick={() => onCobrar(o.k)} aria-label={"Cobrar " + o.nome}>Cobrar</button>}</span></span></td>
              {o.v.map(cel)}
              <td className="num rc-forte">{fmtBRL(o.tot)}</td>
            </tr>
          ))}</tbody>
          {L.length > 1 && <tfoot><tr><th scope="row">Total</th>{T.map(cel)}<td className="num rc-forte">{fmtBRL(total)}</td></tr></tfoot>}
        </table></div>
      )}
    </section>
  );
}

// ================= Quem me deve, como tela (19/12/2026) =================
// Pedido do João: no modo Simples, no lugar de Metas (quem usa o app como agenda quer acompanhar o que está atrasando).
// Celular e computador: total que falta, quanto já passou do dia, barra por tempo de atraso e um hospital por linha;
// tocar no hospital abre o que falta cair, com "Recebi" em cada um e "Cobrar".
const QD_FX = [["No prazo", (d) => d <= 0], ["1 a 30 dias", (d) => d >= 1 && d <= 30], ["31 a 60 dias", (d) => d >= 31 && d <= 60], ["Mais de 60 dias", (d) => d > 60]];
function QuemDeveTela({ itens = [], tarde = [], hojeIso, onCobrar, viaDe, siglas = {} }) {
  const [ab, setAb] = useState(null);
  const dm = (iso) => fmtDatePt(iso).slice(0, 5);
  const mapa = new Map();
  itens.forEach((it) => {
    const k = it.vinculoId; if (!mapa.has(k)) mapa.set(k, { k, nome: String(it.nome || "").split(" · ")[0], cor: it.cor, v: [0, 0, 0, 0], l: [], tot: 0, pior: 0 });
    const o = mapa.get(k), d = diasEntre(it.dateIso, hojeIso), i = QD_FX.findIndex((f) => f[1](d)), n = Number(it.net) || 0;
    o.v[i] += n; o.tot += n; o.l.push({ it, d }); if (d > o.pior) o.pior = d;
  });
  const L = [...mapa.values()].sort((a, b) => (b.tot - b.v[0]) - (a.tot - a.v[0]) || b.tot - a.tot);
  L.forEach((o) => { o.n = o.l.length; o.l = juntarPag(o.l.map((x) => x.it)).map((it) => ({ it, d: diasEntre(it.dateIso, hojeIso) })); });
  L.forEach((o) => o.l.sort((a, b) => String(a.it.dateIso).localeCompare(String(b.it.dateIso))));
  const T = [0, 1, 2, 3].map((i) => L.reduce((a, o) => a + o.v[i], 0)), total = T.reduce((a, v) => a + v, 0), atrasado = total - T[0];
  const barra = (v, cls) => <div className={cls} aria-hidden="true">{v.map((x, i) => (x > 0.004 ? <i key={i} className={"qdt-f" + i} style={{ flex: x }} /> : null))}</div>;
  const recebi = (it) => { if (it.partes) { it.toggle(); return; } it.toggle(); vibrar(6); avisar("Recebido: " + String(it.nome || "").split(" · ")[0], () => it.toggle()); };
  const faixa = (d) => (d > 60 ? 3 : d > 30 ? 2 : d > 0 ? 1 : 0);
  // 26/12/2026 (pedido do João): quem sempre paga mais de um mês depois vem num grupo próprio, com quantos meses e o dia
  const demora = Object.fromEntries(tarde.map((t) => [t.vid, t])), L1 = L.filter((o) => !demora[o.k]), L2 = L.filter((o) => demora[o.k]).sort((a, b) => demora[b.k].meses - demora[a.k].meses);
  const semNada = tarde.filter((t) => !L.some((o) => o.k === t.vid)); // ainda sem plantão feito a receber
  L.forEach((o) => { o.prox = o.l.filter((x) => x.d <= 0).map((x) => x.it.dateIso).sort()[0] || ""; });
  const vazio = L.length === 0 && <section className="card qdt-vazio" id="qdt-vazio"><IconCheck size={30} color="var(--verde-t)" /><b>Ninguém te deve nada</b><span>Os plantões feitos e ainda não recebidos aparecem aqui, por hospital.</span></section>;
  const linha = (o) => { const aberto = ab === o.k, atr = o.tot - o.v[0], f = faixa(o.pior), n = o.n; return (
          <div className="qdt-h" key={o.k} data-grupo={o.nome}>
            <button type="button" className="qdt-cab" aria-expanded={aberto} onClick={() => setAb(aberto ? null : o.k)}>
              <Av cor={o.cor} sigla={siglas[o.k]} nome={o.nome} />
              <span className="qdt-nm"><b>{o.nome}</b><small>{n} a receber · {o.pior > 0 ? <em className={"qdt-a" + f}>atrasado há {o.pior} {o.pior === 1 ? "dia" : "dias"}</em> : demora[o.k] && o.prox ? "cai " + dm(o.prox) : "no prazo"}</small>{demora[o.k] && <span className="qdt-tarde" data-tarde={demora[o.k].meses}>Paga {demora[o.k].meses} meses depois{demora[o.k].dia ? `, dia ${demora[o.k].dia}` : ""}</span>}</span>
              <b className="qdt-v mono">{fmtBRL(o.tot)}</b>
              <span className="qdt-seta" aria-hidden="true"><IconChevronDown size={18} /></span>
              {atr > 0.004 && barra(o.v, "qdt-mini")}
            </button>
            {aberto && (
              <div className="qdt-det">
                {o.l.map(({ it, d }) => (
                  <div className="qdt-it" key={it.key} data-item={it.key}>
                    <span><b>{it.partes ? it.n + " plantões" : it.tipo === "plantao" && it.trab ? "Plantão de " + dm(it.trab) : String(it.dateLabel || it.nome || "").split(" · ")[0]}</b><small>{d > 0 ? `era para cair ${dm(it.dateIso)} · há ${d} ${d === 1 ? "dia" : "dias"}` : d === 0 ? "cai hoje" : `cai ${dm(it.dateIso)}`}</small></span>
                    <b className="mono">{fmtBRL(it.net)}</b>
                    <button type="button" className="pl-rb" onClick={() => recebi(it)} aria-label={"Marcar como recebido: " + it.nome}>Recebi</button>
                  </div>
                ))}
                {onCobrar && atr > 0.004 && <button type="button" className="btn btn-ghost qdt-cobrar" onClick={() => onCobrar(o.k)}>Cobrar</button>}
              </div>
            )}
          </div>
        ); };
  return (
    <div className="qdt" id="quem-deve-tela">
      {vazio || <section className="card qdt-topo" id="qdt-topo">
        <div className="qdt-rot">Falta receber</div>
        <div className="qdt-tot mono" id="qdt-total">{comCentavos(fmtBRL(total))}</div>
        <div className={`qdt-sub ${atrasado > 0.004 ? "" : "ok"}`} id="qdt-atraso">{atrasado > 0.004 ? <><b>{fmtBRL(atrasado)}</b> já passou do dia de cair</> : <><b>Nada atrasado</b> · tudo dentro do prazo</>}</div>
        {barra(T, "qdt-barra")}
        <div className="qdt-g">{QD_FX.map((f, i) => <div key={f[0]} className={"qdt-gx g" + i + (T[i] > 0.004 ? "" : " z")}><small>{f[0]}</small><b className="mono">{fmtRedondo(T[i])}</b></div>)}</div>
      </section>}
      {L1.length > 0 && <section className="card qdt-lista" id="qdt-lista">
        <h3>Por hospital</h3>
        {L1.map(linha)}
      </section>}
      {(L2.length > 0 || semNada.length > 0) && <section className="card qdt-lista" id="qdt-tarde">
        <h3>Pagam com atraso</h3>
        {L2.map(linha)}
        {semNada.map((t) => <div className="qdt-h" key={t.vid} data-grupo={t.nome}><div className="qdt-cab parado"><Av cor={t.cor} sigla={siglas[t.vid]} nome={t.nome} /><span className="qdt-nm"><b>{t.nome}</b><small>{t.prox ? "próximo cai " + dm(t.prox) : "nada a receber"}</small><span className="qdt-tarde" data-tarde={t.meses}>Paga {t.meses} meses depois{t.dia ? `, dia ${t.dia}` : ""}</span></span></div></div>)}
      </section>}
    </div>
  );
}

// ================= Plantões do mês por hospital (abaixo do calendário, só no computador) =================
function PlantoesResumoPc({ linhas = [], mes, siglas = {}, titulo = "" }) {
  if (!linhas.length) return null;
  const T = (f) => linhas.reduce((a, o) => a + (Number(f(o)) || 0), 0);
  const n0 = (v) => (v > 0 ? fmtInt(v) : "–");
  const tH = T((o) => o.horas), tL = T((o) => o.liq), tLH = T((o) => (o.horas > 0 ? o.liq : 0));
  const turno = T((o) => (o.cargo ? 0 : o.sd + o.sn)) > 0; // só mostra "De dia" e "À noite" quando algum plantão tem o turno marcado
  const baixar = () => {
    if (DISCRETO) { avisar("Mostre os valores (olho) para baixar a planilha"); return; }
    registrarUso("_a:planilha");
    const P = [["Sallos · plantões por hospital", mes], [], ["Hospital", "Plantões ou turnos", "Horas", "De dia", "À noite", "Fim de semana", "Bruto", "Líquido", "R$ por hora", "Já recebido"]];
    linhas.forEach((o) => P.push([o.nome, o.n, o.horas, o.cargo ? "" : o.sd, o.cargo ? "" : o.sn, o.cargo ? "" : o.fds, r2(o.bruto), r2(o.liq), o.horas > 0 ? r2(o.liq / o.horas) : "", r2(o.rec)]));
    baixarCsv(`sallos-plantoes-${tirarAcento(mes).replace(/\s+/g, "-")}.csv`, P);
  };
  return (
    <section className="card pr-pc" id="plantoes-resumo">
      <div className="card-head rc-cab"><h3 className="card-title">{titulo || mes + ", por hospital"}</h3>
        <button type="button" className="btn btn-ghost sm an-baixar" id="pr-baixar" onClick={baixar}><IconDownload size={15} /> Baixar planilha</button></div>
      <div className="an-rolo"><table className="rc-tb qd-tb" aria-label={"Plantões de " + mes + ", por hospital"}>
        <thead><tr><th scope="col">Hospital</th><th scope="col" className="num">Plantões</th><th scope="col" className="num">Horas</th>{turno && <><th scope="col" className="num">De dia</th><th scope="col" className="num">À noite</th></>}<th scope="col" className="num">Fim de semana</th><th scope="col" className="num">Bruto</th><th scope="col" className="num">Líquido</th><th scope="col" className="num">R$ por hora</th><th scope="col" className="num">Já recebido</th><th scope="col" className="pr-bar-h">Recebido · a receber</th></tr></thead>
        <tbody>{linhas.map((o) => (
          <tr key={o.id} data-grupo={o.nome}>
            <td className="rc-c-nome pr-nome" role="rowheader"><Av cor={o.cor} sigla={siglas[o.cargo ? String(o.id).slice(1) : o.id]} nome={o.nome} p /><b title={o.nome}>{o.nome}</b>{o.cargo && <small>cargo fixo</small>}</td>
            <td className="num">{n0(o.n)}</td><td className="num">{o.horas > 0 ? fmtInt(o.horas) + "h" : "–"}</td>
            {turno && <><td className="num">{o.cargo ? "–" : n0(o.sd)}</td><td className="num">{o.cargo ? "–" : n0(o.sn)}</td></>}<td className="num">{o.cargo ? "–" : n0(o.fds)}</td>
            <td className="num">{fmtBRL(o.bruto)}</td><td className="num rc-forte">{fmtBRL(o.liq)}</td><td className="num">{o.horas > 0 ? fmtBRL(o.liq / o.horas) : "–"}</td>
            <td className={`num${o.liq > 0 && o.rec >= o.liq - 0.005 ? " pr-ok" : ""}`}>{o.rec > 0.004 ? fmtBRL(o.rec) : "–"}</td>
            <td className="pr-bar-c"><span className="plh-bar" style={{ "--c": o.cor || "#16A34A" }} aria-hidden="true"><i style={{ width: (o.liq > 0 ? Math.min(100, (o.rec / o.liq) * 100) : 0) + "%" }} /></span></td>
          </tr>
        ))}</tbody>
        {linhas.length > 1 && <tfoot><tr><th scope="row">Total</th><td className="num">{n0(T((o) => o.n))}</td><td className="num">{tH > 0 ? fmtInt(tH) + "h" : "–"}</td>{turno && <><td className="num">{n0(T((o) => (o.cargo ? 0 : o.sd)))}</td><td className="num">{n0(T((o) => (o.cargo ? 0 : o.sn)))}</td></>}<td className="num">{n0(T((o) => (o.cargo ? 0 : o.fds)))}</td><td className="num">{fmtBRL(T((o) => o.bruto))}</td><td className="num rc-forte">{fmtBRL(tL)}</td><td className="num">{tH > 0 ? fmtBRL(tLH / tH) : "–"}</td><td className="num">{fmtBRL(T((o) => o.rec))}</td><td /></tr></tfoot>}
      </table></div>
    </section>
  );
}

export { BuscaGeral, RecebimentosPc, QuemDeve, QuemDeveTela, PlantoesResumoPc };
export default VisaoAno;
