// Relatórios em PDF, do mês (montarRelatorio) e do ano (montarAno, no fim): este arquivo só baixa quando a pessoa pede. Edite aqui.
// Página 1: o mês de relance. Depois: Recebimentos por hospital, Contas e Investimentos (só no Completo).
// Quem junta os números é o App (relatorioDoMes e relatorioDoAno no app.jsx); aqui só se desenha.
import { fmtBRL, fmtRedondo, fmtDatePt, fmtHoras } from "../app.jsx";

const W = 210, H = 297, MX = 15, CW = W - MX * 2, FIM = H - 17;
const TINTA = "#14201B", CINZA = "#5F6B66", LINHA = "#E1E7E4", NEVOA = "#F4F7F5", ESCURO = "#0B3D2E", VERDE = "#15803D", CHEIO = "#16A34A", CLARO = "#BBE3C9", AMBAR = "#92400E", AMBAR2 = "#F59E0B", AMBAR3 = "#FDE7B8", VERM = "#B42318", VERM2 = "#E5655A", VERM3 = "#F7CFCB", AZUL = "#2563EB";
const rgb = (h) => { const m = String(h || "").match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i); return m ? [1, 2, 3].map((k) => parseInt(m[k], 16)) : [95, 107, 102]; };
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const dm = (iso) => fmtDatePt(iso).slice(0, 5);
const diaSem = (iso) => `${dm(iso)} · ${DIAS[new Date(iso + "T12:00:00").getDay()]}`;
const pct = (v) => `${Math.round(v)}%`;
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const b64 = async (url) => {
  const r = await fetch(url); if (!r.ok) throw new Error("arquivo " + r.status);
  const u = new Uint8Array(await r.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return btoa(s);
};
// letras do app (Manrope e Inter); se não chegarem, sai com a letra comum do PDF
const LETRAS = [["Titulo", "pdf-manrope-700"], ["Texto", "pdf-inter-400"], ["Forte", "pdf-inter-600"]];
async function pecas(doc) {
  const letras = await Promise.all(LETRAS.map(async ([n, a]) => [n, a, await b64(`libs/${a}.ttf`)])).catch(() => null);
  if (letras) letras.forEach(([n, a, d]) => { doc.addFileToVFS(a + ".ttf", d); doc.addFont(a + ".ttf", n, "normal"); });
  return !!letras;
}

// o que os dois relatórios usam para desenhar
async function bancada(jsPDF, nome) {
  const doc = new jsPDF({ compress: true }), letras = await pecas(doc);
  doc.setProperties({ title: "Sallos · " + nome, creator: "Sallos" });
  const limpa = (v) => { const t = String(v === undefined || v === null ? "" : v).replace(/\s/g, " "); return letras ? t.replace(/[^\x20-\x7e\xa0-\u017f\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u2212]/g, "") : t.replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/[^\x20-\xff]/g, ""); };
  const letra = (f, tam, cor) => { if (letras) doc.setFont(f, "normal"); else doc.setFont("helvetica", f === "Texto" ? "normal" : "bold"); doc.setFontSize(tam); doc.setTextColor(...rgb(cor || TINTA)); };
  const larg = (t) => doc.getTextWidth(limpa(t));
  const cabe = (t, w) => { t = limpa(t); if (!w || doc.getTextWidth(t) <= w) return t; const r = letras ? "\u2026" : "..."; while (t.length > 1 && doc.getTextWidth(t.trimEnd() + r) > w) t = t.slice(0, -1); return t.trimEnd() + r; };
  // escreve: f = letra, s = tamanho, c = cor, a = "r" à direita, "c" no meio, w = largura máxima
  const T = (t, x, y, { f = "Texto", s = 9, c = TINTA, a = "l", w = 0 } = {}) => { letra(f, s, c); if (w) { const q = larg(t); if (q > w) { const min = a === "r" || /^[\u2212-]?R\$/.test(t) ? 0.5 : 0.84; letra(f, s * Math.max(min, (w / q) * 0.995), c); } } const t2 = cabe(t, w); doc.text(t2, x, y, a === "r" ? { align: "right" } : a === "c" ? { align: "center" } : undefined); return doc.getTextWidth(t2); };
  const cx = (x, y, w, h, c, r = 0) => { if (w <= 0 || h <= 0) return; doc.setFillColor(...rgb(c)); const k = Math.min(r, w / 2, h / 2); if (k > 0) doc.roundedRect(x, y, w, h, k, k, "F"); else doc.rect(x, y, w, h, "F"); };
  const fio = (x, y, w, c = LINHA, e = 0.2) => { doc.setDrawColor(...rgb(c)); doc.setLineWidth(e); doc.line(x, y, x + w, y); };
  // barra em pedaços: [[valor, cor]], com o total dando a largura
  const barra = (x, y, w, h, partes, total, fundo = "#EDF1EF") => { cx(x, y, w, h, fundo, h / 2); let p = x; partes.forEach(([v, c]) => { const k = total > 0 ? (Math.max(0, v) / total) * w : 0; if (k > 0.25) { cx(p, y, Math.min(k, x + w - p), h, c, h / 2); } p += k; }); };
  // faixa verde do topo da primeira folha
  const capa = (t, sub, geradoEm) => {
    cx(0, 0, W, 34, ESCURO);
    const k = 15 / 180, r = (x, y, w, h, c, q) => cx(MX + x * k, 9.5 + y * k, w * k, h * k, c, q); r(0, 0, 180, 180, "#34D399", 3.4); r(62, 87, 20, 52, "#111827", 0.8); r(98, 63, 20, 76, "#111827", 0.8); r(97, 35, 20, 20, "#FFFFFF", 0.83);
    const mx = MX + 20; T(t, mx, 17, { f: "Titulo", s: 20, c: "#FFFFFF" }); T(sub, mx, 23.6, { s: 9.5, c: "#B9D8CB" });
    T("Sallos", W - MX, 17, { f: "Titulo", s: 12, c: "#FFFFFF", a: "r" }); T("Gerado em " + geradoEm, W - MX, 23.6, { s: 8.5, c: "#B9D8CB", a: "r" });
  };
  // faixa cinza com os números do trabalho: [[nome, valor, explicação]]
  const faixa = (l, y) => { cx(MX, y, CW, 23, NEVOA, 3); const w = CW / l.length; l.forEach(([a, b, c], i) => { const x = MX + i * w + 5; if (i) { doc.setDrawColor(...rgb(LINHA)); doc.setLineWidth(0.3); doc.line(MX + i * w, y + 5, MX + i * w, y + 18); } T(a, x, y + 7, { s: 8.5, c: CINZA }); T(b, x, y + 13.8, { f: "Titulo", s: 14, w: w - 7 }); T(c, x, y + 18.8, { s: 7.8, c: CINZA, w: w - 7 }); }); };
  return { doc, letras, limpa, letra, larg, T, cx, fio, barra, capa, faixa };
}

export default async function montarRelatorio(jsPDF, D) {
  const { doc, limpa, letra, larg, T, cx, fio, barra, capa, faixa } = await bancada(jsPDF, D.mesNome);
  const din = fmtBRL, red = fmtRedondo;
  let y = 0; const folhas = { p1: true };
  const pagina = () => { doc.addPage(); y = 20; };
  const garante = (h) => { if (y + h > FIM) { pagina(); return true; } return false; };
  const titulo = (t, dir) => { T(t, MX, y, { f: "Titulo", s: 13 }); if (dir) T(dir, W - MX, y, { s: 8.5, c: CINZA, a: "r" }); y += 3.6; };
  const secao = (t, dir, quer = 70) => { if (folhas.p1 || y + quer > FIM) pagina(); else y += 6; folhas.p1 = false; T(t, MX, y, { f: "Titulo", s: 18 }); if (dir) T(dir, W - MX, y, { s: 9, c: CINZA, a: "r" }); y += 4; fio(MX, y, CW, ESCURO, 0.5); y += 8; };

  // ---------- página 1: o mês de relance ----------
  capa(D.mesNome, "Relatório do mês", D.geradoEm);
  y = 46;
  // três colunas: o que já aconteceu, grande, e o que ainda falta, embaixo (igual à Hoje)
  {
    const col = [
      { t: "Recebido", v: D.recebido, tot: D.recebido + D.falta, falta: D.falta, c: CHEIO, cl: CLARO, r: D.passou ? "não caiu" : "falta cair", ok: "Tudo recebido", vz: "Nada a receber" },
      { t: "Contas pagas", v: D.pago, tot: D.pago + D.apagar, falta: D.apagar, c: AMBAR2, cl: AMBAR3, r: D.passou ? "sem marcar como paga" : "ainda a pagar", ok: "Tudo pago", vz: "Nenhuma conta" },
    ];
    if (!D.simples) col.push({ t: "Investido", v: D.investido, inv: true, c: AZUL });
    const g = 9, w = (CW - g * (col.length - 1)) / col.length;
    col.forEach((o, i) => {
      const x = MX + i * (w + g);
      T(o.t, x, y, { f: "Forte", s: 9.5, c: CINZA }); T(red(o.v), x, y + 9.5, { f: "Titulo", s: 21, w });
      if (o.inv) { const n = D.operacoes.length; barra(x, y + 13.4, w, 2.4, [[o.v > 0 ? 1 : 0, o.c]], 1); T(n ? pl(n, "lançamento", "lançamentos") : "Nada no mês", x, y + 20.6, { s: 8.5, c: CINZA }); return; }
      barra(x, y + 13.4, w, 2.4, [[o.v, o.c]], o.tot, o.falta > 0.004 ? o.cl : undefined);
      T(!(o.tot > 0) ? o.vz : o.falta > 0.004 ? `${red(o.falta)} ${o.r}` : o.ok, x, y + 20.6, { s: 8.5, c: CINZA, w });
    });
    y += 27;
    const av = [];
    if (D.atrasado > 0.004) av.push(`${red(D.atrasado)} deste mês já passou do dia de cair`);
    if (D.anterior > 0.004) av.push(`${red(D.anterior)} de meses anteriores ainda não caiu`);
    if (av.length) { cx(MX, y - 1, CW, 8.4, "#FFFBEB", 2); cx(MX + 3.4, y + 2.1, 2.2, 2.2, AMBAR2, 1.1); T(av.join("  ·  "), MX + 8, y + 4.4, { f: "Forte", s: 9, c: AMBAR, w: CW - 12 }); y += 11; }
  }
  // trabalho do mês, numa faixa
  {
    y += 3; const t = D.trab, l = [];
    if (t.plantoes) l.push(["Plantões", String(t.plantoes), t.feitos < t.plantoes ? pl(t.feitos, "já feito", "já feitos") : "todos feitos"]);
    if (t.horas > 0) { l.push(["Horas", fmtHoras(t.horas), pl(t.dias, "dia de trabalho", "dias de trabalho")]); l.push(["Por hora", red(t.porHora), "depois do imposto"]); }
    l.push(["Imposto estimado", red(D.imposto), D.bruto > 0 ? pct((D.imposto / D.bruto) * 100) + " dos recebimentos" : "sem recebimento no mês"]);
    faixa(l, y);
    y += 34;
  }
  // de onde veio: um valor só por hospital, com o que caiu e o que falta
  {
    T("De onde veio", MX, y, { f: "Titulo", s: 13 }); letra("Texto", 7.8); { let lx = W - MX - larg("já caiu") - larg("falta cair") - 12; [["já caiu", CHEIO], ["falta cair", CLARO]].forEach(([t, c]) => { cx(lx, y - 1.9, 2.2, 2.2, c, 1.1); lx += 3.4 + T(t, lx + 3.4, y, { s: 7.8, c: CINZA }) + 5; }); } y += 7.6;
    if (!D.fontes.length) { T("Nenhum recebimento neste mês.", MX, y + 2, { s: 9, c: CINZA }); y += 9; }
    const MAXF = D.fontes.length > 7 ? 6 : 7, l = D.fontes.slice(0, MAXF), resto = D.fontes.slice(MAXF), maior = Math.max(1, ...D.fontes.map((o) => o.tot));
    if (resto.length) l.push({ nome: `Mais ${resto.length}`, cor: "#94A3B8", tot: resto.reduce((a, o) => a + o.tot, 0), caiu: resto.reduce((a, o) => a + o.caiu, 0), sub: "na página seguinte" });
    l.forEach((o) => {
      cx(MX, y - 2.3, 2.6, 2.6, o.cor, 1.3); T(o.nome, MX + 5, y, { f: "Forte", s: 9.2, w: 56 });
      letra("Texto", 7.6); T(larg(o.sub) > 58 ? o.sub.split(" · ").pop() : o.sub, MX + 5, y + 4, { s: 7.6, c: o.atr ? AMBAR : CINZA, w: 58 });
      barra(MX + 66, y - 1.4, 78, 3, [[o.caiu, CHEIO], [o.tot - o.caiu, CLARO]], maior, "#FFFFFF");
      T(red(o.tot), W - MX, y, { f: "Titulo", s: 10, a: "r" }); T(o.caiu >= o.tot - 0.004 ? "recebido" : o.caiu > 0.004 ? `falta ${red(o.tot - o.caiu)}` : o.atr ? "não caiu" : "a receber", W - MX, y + 4, { s: 7.6, c: o.caiu >= o.tot - 0.004 ? VERDE : o.atr ? AMBAR : CINZA, a: "r" });
      y += 9.6;
    });
    y += 5;
  }
  // embaixo: para onde foi (esquerda) e os últimos meses (direita)
  {
    if (y + 62 > FIM) pagina();
    const y0 = y, sobra = FIM - y0, w = (CW - 12) / 2, x2 = MX + w + 12;
    T("Para onde foi", MX, y0, { f: "Titulo", s: 13 }); let a = y0 + 8;
    const tot = D.categorias.reduce((s, c) => s + c.valor, 0), nc = D.categorias.length > 6 ? 5 : 6, cats = D.categorias.slice(0, nc), rs = D.categorias.slice(nc);
    if (rs.length) cats.push({ nome: `Mais ${rs.length}`, cor: "#94A3B8", valor: rs.reduce((s, c) => s + c.valor, 0) });
    if (!cats.length) T("Nenhuma conta neste mês.", MX, a, { s: 9, c: CINZA });
    const passoC = Math.max(8.3, Math.min(11.5, (sobra - 10) / Math.max(1, cats.length)));
    cats.forEach((c) => { T(c.nome, MX, a, { s: 9, w: w - 42 }); const l = T(pct(tot > 0 ? (c.valor / tot) * 100 : 0), MX + w, a, { s: 8, c: CINZA, a: "r" }); T(red(c.valor), MX + w - Math.max(9, l + 2), a, { f: "Forte", s: 9, a: "r" }); barra(MX, a + 1.7, w, 1.7, [[c.valor, c.cor]], cats[0].valor > tot * 0.02 ? Math.max(...cats.map((z) => z.valor)) : tot); a += passoC; });
    // barras: entrou e saiu, com o claro do que ainda falta
    T("Últimos meses", x2, y0, { f: "Titulo", s: 13 });
    { let lx = x2; [["entrou", CHEIO], ["saiu", VERM2], ["ainda falta", "#CBD5D0"]].forEach(([t, c]) => { cx(lx, y0 + 5.4, 2.2, 2.2, c, 1.1); lx += 3.6 + T(t, lx + 3.4, y0 + 7.3, { s: 7.8, c: CINZA }) + 4; }); }
    const hs = D.historico, gy = y0 + 12, gh = Math.max(37, Math.min(56, sobra - 20)), mx2 = Math.max(1, ...hs.map((h) => Math.max(h.rec + h.recFalta, h.pag + h.pagFalta))), bruto = mx2 / 3, p10 = Math.pow(10, Math.floor(Math.log10(bruto))), passo = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k * 3 >= mx2) || mx2, topo = passo * 3, gx = x2 + 13, gw = w - 13;
    for (let k = 0; k <= 3; k++) { const yy = gy + gh - (gh * k) / 3, v = passo * k; fio(gx, yy, gw, k ? LINHA : "#B9C4BF", 0.2); T(v >= 1000 ? String(Math.round(v / 100) / 10).replace(".", ",") + " mil" : String(Math.round(v)), gx - 2, yy + 1, { s: 7, c: CINZA, a: "r" }); }
    const col = gw / hs.length, bw = Math.min(5, col * 0.32);
    hs.forEach((h, i) => {
      const m = gx + col * i + col / 2, alt = (v) => (v / topo) * gh, pil = (x, v, f, c, cl) => { const a1 = alt(v), a2 = alt(f); cx(x, gy + gh - a1 - a2, bw, a2, cl); cx(x, gy + gh - a1, bw, a1, c); };
      pil(m - bw - 0.4, h.rec, h.recFalta, CHEIO, CLARO); pil(m + 0.4, h.pag, h.pagFalta, VERM2, VERM3);
      T(h.mes, m, gy + gh + 4.6, { f: i === hs.length - 1 ? "Forte" : "Texto", s: 8, c: i === hs.length - 1 ? TINTA : CINZA, a: "c" });
    });
    y = Math.max(a, gy + gh + 9);
  }

  // ---------- listas ----------
  // cols: [{ t, w: peso, a: "r" }]; linhas: { c: [textos], cor: {coluna: cor}, forte }
  const grade = (cols) => { const tw = cols.reduce((a, c) => a + c.w, 0); let x = MX; return cols.map((c) => { const w = (c.w / tw) * CW, o = { ...c, x, w }; x += w; return o; }); };
  const cab = (g) => { g.forEach((c) => T(c.t, c.a === "r" ? c.x + c.w - 1 : c.x + 1, y, { f: "Forte", s: 7.8, c: CINZA, a: c.a, w: c.w - 2 })); y += 2; fio(MX, y, CW, "#B9C4BF", 0.25); y += 4.6; };
  const lin = (g, l) => { g.forEach((c, i) => T(l.c[i], c.a === "r" ? c.x + c.w - 1 : c.x + 1, y, { f: l.forte ? "Forte" : "Texto", s: 8.6, c: (l.cor && l.cor[i]) || TINTA, a: c.a, w: c.w - 2 })); y += 1.9; fio(MX, y, CW); y += 4.3; };
  const lista = (cols, linhas, total) => {
    const g = grade(cols); garante(8 + 6.2 * Math.min(3, linhas.length + 1)); cab(g);
    linhas.forEach((l, i) => { if (garante(i === linhas.length - 1 && total ? 13 : 5)) cab(g); lin(g, l); });
    if (total) { g.forEach((c, i) => T(total[i], c.a === "r" ? c.x + c.w - 1 : c.x + 1, y + 0.3, { f: "Titulo", s: 9, a: c.a, w: i ? c.w - 2 : c.w + 20 })); y += 5; }
    y += 6;
  };

  // ---------- recebimentos ----------
  // um valor só por hospital ou cargo, com os dias trabalhados embaixo (pedido do João: "só a soma")
  if (D.grupos.length) {
    secao("Recebimentos", D.mesNome);
    const g = grade([{ t: "De onde", w: 62 }, { t: "Valor cheio", w: 24, a: "r" }, { t: "Imposto", w: 23, a: "r" }, { t: "Para você", w: 25, a: "r" }, { t: "Já caiu", w: 25, a: "r" }, { t: "Falta", w: 24, a: "r" }]), num = (v) => (v > 0.004 ? din(v) : "–");
    cab(g);
    D.grupos.forEach((s) => {
      if (garante(18)) cab(g);
      T(s.nome, MX + 1, y + 0.6, { f: "Titulo", s: 10.5, c: ESCURO }); y += 6.4;
      s.itens.forEach((o) => {
        letra("Texto", 7.8); const dias = o.dias ? doc.splitTextToSize(limpa(o.dias), CW - 8) : [];
        letra("Forte", 8.8); const nomes = doc.splitTextToSize(limpa(o.nome), g[0].w - 6).slice(0, 3);
        if (garante(7 + dias.length * 3.6 + (nomes.length - 1) * 3.9)) cab(g);
        cx(MX + 1, y - 2.2, 2.4, 2.4, o.cor, 1.2);
        g.forEach((c, i) => T([nomes[0], din(o.bruto), num(o.imposto), din(o.tot), num(o.caiu), num(o.tot - o.caiu)][i], c.a ? c.x + c.w - 1 : c.x + 5.4, y, { f: i === 0 || i === 3 ? "Forte" : "Texto", s: 8.8, a: c.a, w: c.a ? c.w - 2 : c.w - 6, c: i === 2 ? CINZA : i === 4 && o.caiu > 0.004 ? VERDE : i === 5 && o.atr ? AMBAR : i > 3 ? CINZA : TINTA }));
        nomes.slice(1).forEach((n) => { y += 3.9; T(n, MX + 5.4, y, { f: "Forte", s: 8.8 }); });
        y += 3.8; T(o.sub, MX + 5.4, y, { s: 7.8, c: o.atr ? AMBAR : CINZA, w: CW - 8 });
        dias.forEach((d) => { y += 3.6; T(d, MX + 5.4, y, { s: 7.8, c: CINZA }); });
        y += 2.2; fio(MX, y, CW); y += 4.8;
      });
      y += 1.5;
    });
    const t = D.totais; garante(6); ["Total de " + D.mesCurto, din(t.bruto), num(t.imposto), din(t.tot), num(t.caiu), num(t.tot - t.caiu)].forEach((v, i) => { const c = g[i]; T(v, c.a ? c.x + c.w - 1 : c.x + 1, y, { f: "Titulo", s: 9, a: c.a, w: c.w - 2 }); });
    y += 9;
  }
  if (D.anteriores) { if (!D.grupos.length) secao("Recebimentos", D.mesNome); garante(28); T(D.anteriores.nome, MX, y, { f: "Titulo", s: 11, c: AMBAR }); y += 6; lista([{ t: "De onde", w: 60 }, { t: "O quê", w: 84 }, { t: "Falta", w: 30, a: "r" }], D.anteriores.itens.map((o) => ({ c: [o.nome, o.sub, din(o.tot)], cor: { 1: CINZA } })), D.anteriores.itens.length > 1 ? ["Total", "", din(D.anterior)] : null); }
  if (D.ganhoHora.length) { secao("Trabalho", D.mesNome, 50); lista([{ t: "Onde", w: 70 }, { t: "Turnos", w: 22, a: "r" }, { t: "Horas", w: 24, a: "r" }, { t: "Para você", w: 32, a: "r" }, { t: "Por hora", w: 28, a: "r" }], D.ganhoHora.map((t) => ({ c: [t.nome, String(t.turnos), fmtHoras(t.horas), din(t.valor), din(t.porHora)] })), D.ganhoHora.length > 1 ? ["Total", String(D.ganhoHora.reduce((a, t) => a + t.turnos, 0)), fmtHoras(D.trab.horas), din(D.ganhoHora.reduce((a, t) => a + t.valor, 0)), din(D.trab.porHora)] : null); }

  // ---------- contas ----------
  if (D.contas.length) {
    secao("Contas", D.mesNome);
    lista([{ t: "Vence", w: 24 }, { t: "Conta", w: 62 }, { t: "Categoria", w: 36 }, { t: "Valor", w: 28, a: "r" }, { t: "", w: 3 }, { t: "Situação", w: 27 }], D.contas.map((e) => ({ c: [diaSem(e.iso), e.nome + (e.fixa ? " · todo mês" : ""), e.categoria, din(e.valor), "", e.paga ? "paga" : e.venceu ? "atrasada" : "a pagar"], cor: { 2: CINZA, 5: e.paga ? VERDE : e.venceu ? VERM : CINZA } })), ["Total", "", "", din(D.pago + D.apagar), "", ""]);
    const lim = D.categorias.some((c) => c.limite > 0) || D.teto > 0;
    garante(30); titulo("Por categoria", lim ? "com o teto que você definiu" : ""); y += 5;
    const tot = D.categorias.reduce((a, c) => a + c.valor, 0), fx = (v, l) => (l > 0 ? (v > l + 0.004 ? [`passou ${red(v - l)}`, VERM] : ["dentro", VERDE]) : ["", CINZA]);
    lista([{ t: "Categoria", w: 52 }, { t: "Contas", w: 20, a: "r" }, { t: "Valor", w: 30, a: "r" }, { t: "%", w: 16, a: "r" }, ...(lim ? [{ t: "Teto", w: 28, a: "r" }, { t: "", w: 3 }, { t: "", w: 31 }] : [])],
      D.categorias.map((c) => { const [t, k] = fx(c.valor, c.limite); return { c: [c.nome, String(c.n), din(c.valor), pct(tot > 0 ? (c.valor / tot) * 100 : 0), c.limite > 0 ? din(c.limite) : "–", "", t], cor: { 3: CINZA, 4: CINZA, 6: k } }; }),
      ["Total", String(D.contas.length), din(tot), "100%", D.teto > 0 ? din(D.teto) : "", "", ""]);
    D.cartoes.forEach((c) => { garante(30); titulo("Fatura: " + c.nome, pl(c.n, "compra", "compras")); y += 5; lista([{ t: "Categoria", w: 80 }, { t: "Compras", w: 24, a: "r" }, { t: "Valor", w: 34, a: "r" }, { t: "%", w: 18, a: "r" }], c.grupos.map((g) => ({ c: [g.nome, String(g.n), din(g.valor), pct(c.total > 0 ? (g.valor / c.total) * 100 : 0)], cor: { 3: CINZA } })), ["Total da fatura", String(c.n), din(c.total), ""]); });
  }

  // ---------- investimentos ----------
  if (!D.simples && (D.operacoes.length || D.carteira.length)) {
    secao("Investimentos", "", 110);
    if (D.operacoes.length) { titulo("Movimentos de " + D.mesCurto, ""); y += 5; lista([{ t: "Dia", w: 24 }, { t: "O quê", w: 50 }, { t: "Operação", w: 24 }, { t: "Quantidade", w: 24, a: "r" }, { t: "Preço", w: 28, a: "r" }, { t: "Total", w: 30, a: "r" }], D.operacoes.map((a) => ({ c: [diaSem(a.iso), a.ativo, a.venda ? "Venda" : "Compra", a.qtd, a.preco, din(a.total)], cor: { 2: a.venda ? VERM : VERDE } }))); }
    if (D.carteira.length) {
      garante(50); titulo("Sua carteira em " + D.geradoEm, ""); y += 5.5;
      const g = D.carteiraValor - D.carteiraCusto, tres = [["Vale hoje", red(D.carteiraValor), TINTA], ["Você aplicou", red(D.carteiraCusto), TINTA], [g < 0 ? "Perda desde a compra" : "Ganho desde a compra", `${red(Math.abs(g))}${D.carteiraCusto > 0 ? " · " + fx1((Math.abs(g) / D.carteiraCusto) * 100) : ""}`, g < 0 ? VERM : VERDE]];
      tres.forEach(([a, b, c], i) => { const x = MX + (i * CW) / 3; T(a, x, y, { s: 8.5, c: CINZA }); T(b, x, y + 6.4, { f: "Titulo", s: 14, c, w: CW / 3 - 4 }); }); y += 13;
      barra(MX, y, CW, 3.4, [], 1); { let p = MX; const t = D.classes.reduce((a, c) => a + c.valor, 0) || 1; D.classes.forEach((c, i) => { const w = (c.valor / t) * CW; cx(p, y, Math.max(0, w - (i < D.classes.length - 1 ? 0.5 : 0)), 3.4, c.cor); p += w; }); y += 8.4; let lx = MX; D.classes.forEach((c) => { const txt = `${c.nome} ${pct((c.valor / t) * 100)}`; letra("Texto", 8.4); const w = larg(txt) + 9; if (lx + w > W - MX) { lx = MX; y += 5; } cx(lx, y - 2.1, 2.2, 2.2, c.cor, 1.1); T(txt, lx + 3.6, y, { s: 8.4, c: CINZA }); lx += w; }); y += 10; }
      lista([{ t: "Ativo", w: 42 }, { t: "Quantidade", w: 20, a: "r" }, { t: "Preço médio", w: 25, a: "r" }, { t: "Preço atual", w: 25, a: "r" }, { t: "Aplicado", w: 28, a: "r" }, { t: "Vale hoje", w: 28, a: "r" }, { t: "Resultado", w: 20, a: "r" }], D.carteira.map((p) => ({ c: [p.ativo, p.qtd, p.pm, p.cotacao, din(p.custo), din(p.valor), p.semPreco ? "–" : (p.resultado < 0 ? "\u2212" : "+") + fx1(Math.abs(p.pct))], cor: { 6: p.semPreco ? CINZA : p.resultado < 0 ? VERM : VERDE } })), ["Total", "", "", "", din(D.carteiraCusto), din(D.carteiraValor), ""]);
    }
  }

  // rodapé
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) { doc.setPage(p); fio(MX, H - 12, CW); T(p === 1 ? "Imposto é estimativa, pela porcentagem que você informou. Quem confirma é o contador." : "Sallos · " + D.mesNome, MX, H - 7.4, { s: 7.6, c: CINZA }); T(`${p} de ${n}`, W - MX, H - 7.4, { s: 7.6, c: CINZA, a: "r" }); }
  return doc;
}
const fx1 = (v) => `${v.toFixed(1).replace(".", ",")}%`;

// ---------- relatório do ano ----------
// Folha 1 em pé: o ano de relance. Depois a tabela deitada: um mês por coluna, um hospital ou conta por linha.
// D.meses (12): { rec, recFalta, pag, pagFalta, inv, plantoes, horas }; D.fim = último mês que já chegou (0 a 11); linhas: { nome, cor, v: [12], f: [12] } (f = quanto do mês ainda falta)
const MES3 = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const soma = (l) => l.reduce((a, v) => a + (Number(v) || 0), 0);
const inteiro = (v) => fmtRedondo(v).replace(/R\$\s?/, "");
export async function montarAno(jsPDF, D) {
  const { doc, limpa, letra, larg, T, cx, fio, barra, capa, faixa } = await bancada(jsPDF, "ano de " + D.ano), red = fmtRedondo;
  const M = D.meses, de = (k) => soma(M.map((x) => x[k])), rec = de("rec"), recF = de("recFalta"), pag = de("pag"), pagF = de("pagFalta"), inv = de("inv"), pls = de("plantoes"), hs = de("horas"), por = Math.max(1, D.nMeses);
  // ---- folha 1 ----
  capa(String(D.ano), "Relatório do ano" + (D.fim < 11 ? " · até " + D.ateMes : ""), D.geradoEm);
  let y = 46;
  {
    const col = [["Recebido", rec, recF, CHEIO, CLARO, D.passou ? "não caiu" : "falta cair"], ["Contas pagas", pag, pagF, AMBAR2, AMBAR3, D.passou ? "sem marcar como paga" : "ainda a pagar"]];
    if (!D.simples) col.push(["Investido", inv, 0, AZUL, AZUL, ""]);
    const g = 9, w = (CW - g * (col.length - 1)) / col.length;
    col.forEach(([t, v, f, c, cl, r], i) => { const x = MX + i * (w + g), falta = f > 0.004; T(t, x, y, { f: "Forte", s: 9.5, c: CINZA }); T(red(v), x, y + 9.5, { f: "Titulo", s: 21, w }); barra(x, y + 13.4, w, 2.4, [[v, c]], v + f, falta ? cl : undefined); T(falta ? `${red(f)} ${r}` : v > 0.004 ? `${red(v / por)} por mês` : "Nada no ano", x, y + 20.6, { s: 8.5, c: CINZA, w }); });
    y += 30;
  }
  {
    const l = [];
    if (pls) l.push(["Plantões", inteiro(pls), `${inteiro(pls / por)} por mês`]);
    if (hs > 0) { l.push(["Horas", inteiro(hs) + "h", `${inteiro(hs / por)}h por mês`]); l.push(["Por hora", red(D.porHora), "depois do imposto"]); }
    l.push(["Imposto estimado", red(D.imposto), D.bruto > 0 ? pct((D.imposto / D.bruto) * 100) + " dos recebimentos" : "sem recebimento no ano"]);
    faixa(l, y); y += 34;
  }
  {
    T("Mês a mês", MX, y, { f: "Titulo", s: 13 });
    { let lx = W - MX; [["ainda falta", "#CBD5D0"], ["saiu", VERM2], ["entrou", CHEIO]].forEach(([t, c]) => { const w = T(t, lx, y, { s: 7.8, c: CINZA, a: "r" }); cx(lx - w - 3.4, y - 1.9, 2.2, 2.2, c, 1.1); lx -= w + 8; }); }
    const gy = y + 6, gh = 52, gx = MX + 14, gw = CW - 14, maior = Math.max(1, ...M.map((x) => Math.max(x.rec + x.recFalta, x.pag + x.pagFalta))), p10 = Math.pow(10, Math.floor(Math.log10(maior / 4))), passo = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k * 4 >= maior) || maior / 4, topo = passo * 4;
    for (let k = 0; k <= 4; k++) { const yy = gy + gh - (gh * k) / 4, v = passo * k; fio(gx, yy, gw, k ? LINHA : "#B9C4BF"); T(v >= 1000 ? String(Math.round(v / 100) / 10).replace(".", ",") + " mil" : String(Math.round(v)), gx - 2, yy + 1, { s: 7, c: CINZA, a: "r" }); }
    const col = gw / 12, bw = 4.4, pil = (x, v, f, c, cl) => { const a = (v / topo) * gh, b = (f / topo) * gh; cx(x, gy + gh - a - b, bw, b, cl); cx(x, gy + gh - a, bw, a, c); };
    M.forEach((x, m) => { const c = gx + col * m + col / 2; if (m <= D.fim) { pil(c - bw - 0.4, x.rec, x.recFalta, CHEIO, CLARO); pil(c + 0.4, x.pag, x.pagFalta, VERM2, VERM3); } T(MES3[m], c, gy + gh + 4.6, { s: 8, c: m <= D.fim ? CINZA : "#B4BEB9", a: "c" }); });
    y += 73;
  }
  {
    const w = (CW - 12) / 2, lado = (t, lista, x, vazio) => {
      let a = y; T(t, x, a, { f: "Titulo", s: 13 }); a += 8.4; if (!lista.length) { T(vazio, x, a, { s: 9, c: CINZA }); return; }
      const nc = lista.length > 8 ? 7 : 8, l = lista.slice(0, nc), rs = lista.slice(nc), tot = soma(lista.map((o) => o.valor)); if (rs.length) l.push({ nome: `Mais ${rs.length}`, cor: "#94A3B8", valor: soma(rs.map((o) => o.valor)) });
      const maior = Math.max(...l.map((o) => o.valor)), passo = Math.min(10.3, (FIM - a - 2) / l.length);
      l.forEach((o) => { const q = T(pct(tot > 0 ? (o.valor / tot) * 100 : 0), x + w, a, { s: 8, c: CINZA, a: "r" }), z = T(red(o.valor), x + w - Math.max(9, q + 2), a, { f: "Forte", s: 9, a: "r" }); T(o.nome, x, a, { s: 9, w: w - z - 13 }); barra(x, a + 1.7, w, 1.7, [[o.valor, o.cor]], maior); a += passo; });
    };
    lado("De onde veio", D.fontes, MX, "Nada recebido neste ano."); lado("Para onde foi", D.categorias, MX + w + 12, "Nenhuma conta paga neste ano.");
  }
  // ---- a tabela, em folha deitada ----
  const LW = 297, LH = 210, LX = 12, LC = LW - LX * 2, NM = 43, TT = 25, cw = (LC - NM - TT) / 12, X = (m) => LX + NM + cw * (m + 1) - 1.5, XT = LW - LX - 2, chega = (m) => m <= D.fim;
  const corta = (l, n) => (l.length <= n ? l : [...l.slice(0, n - 1), { nome: `Mais ${l.length - n + 1}`, cor: "#94A3B8", v: MES3.map((_, m) => soma(l.slice(n - 1).map((o) => o.v[m]))), f: MES3.map((_, m) => soma(l.slice(n - 1).map((o) => o.f[m]))) }]);
  const extras = [!D.simples && inv ? ["Investido", "inv"] : null, pls ? ["Plantões", "plantoes"] : null, hs ? ["Horas", "horas"] : null].filter(Boolean);
  const altura = (n, tits, tots, ex) => (LH - 17 - 21 - 24) / (n + tits * 0.72 + tots + ex); // altura de cada linha para caber na folha
  let R = D.recebe, C = D.contas, comp = altura(R.length + C.length, 2, 3, extras.length); const duas = comp < 5;
  if (duas) { R = corta(R, 24); C = corta(C, 21); }
  const folha = () => { doc.addPage("a4", "landscape"); T("Mês a mês", LX, 15, { f: "Titulo", s: 18 }); T(String(D.ano), LW - LX, 15, { s: 9, c: CINZA, a: "r" }); y = 21; };
  const cab = (t, c) => { cx(LX, y, LC, 7, c, 1.6); T(t, LX + 3, y + 4.7, { f: "Titulo", s: 9.5, c: "#FFFFFF" }); MES3.forEach((n, m) => T(n, X(m), y + 4.6, { f: "Forte", s: 8.2, c: chega(m) ? "#FFFFFF" : "#A9BDB4", a: "r" })); T("Total", XT, y + 4.6, { f: "Titulo", s: 8.6, c: "#FFFFFF", a: "r" }); y += 7 + comp * 0.72; };
  const lin = (o) => {
    cx(LX + 1.4, y - 2.3, 2.4, 2.4, o.cor, 1.2); letra("Texto", 7.4);
    if (larg(o.nome) > NM - 7) { letra("Texto", 6.4); const l = doc.splitTextToSize(limpa(o.nome), NM - 7); if (l.length > 1) { T(l[0], LX + 6, y - 1.5, { s: 6.4 }); T(l.slice(1).join(" "), LX + 6, y + 1, { s: 6.4, w: NM - 7 }); } else T(l[0], LX + 6, y, { s: 6.4 }); } else T(o.nome, LX + 6, y, { s: 8.6, w: NM - 7 });
    o.v.forEach((v, m) => { if (!chega(m)) return; const f = o.f[m] > 0.004; if (f) cx(X(m) - cw + 2.4, y - 3.4, cw - 0.6, 4.7, AMBAR3, 1); const z = Math.abs(v) < 0.5; T(z ? "–" : inteiro(v), X(m), y, { f: f ? "Forte" : "Texto", s: 8.4, c: f ? AMBAR : z ? "#A9B4AF" : TINTA, a: "r", w: cw - 2 }); });
    T(inteiro(soma(o.v)), XT, y, { f: "Forte", s: 8.6, a: "r", w: TT - 3 }); y += 1.9; fio(LX, y, LC); y += comp - 1.9;
  };
  const tot = (t, v, fundo, cor) => { cx(LX, y - 4, LC, Math.min(6.6, comp + 0.6), fundo, 1.4); T(t, LX + 3, y + 0.3, { f: "Titulo", s: 9 }); v.forEach((z, m) => { if (chega(m)) T(Math.abs(z) < 0.5 ? "–" : inteiro(z), X(m), y + 0.3, { f: "Forte", s: 8.5, a: "r", c: cor ? cor(z) : TINTA, w: cw - 2 }); }); T(inteiro(soma(v)), XT, y + 0.3, { f: "Titulo", s: 9.2, a: "r", c: cor ? cor(soma(v)) : TINTA, w: TT - 3 }); y += comp + 1.2; };
  const legenda = (txt) => { const am = [...R, ...C].some((o) => o.f.some((v) => v > 0.004)); if (am) { cx(LX + 1.4, y - 0.9, 3.4, 3, AMBAR3, 0.7); T("ainda falta cair ou pagar, tudo ou uma parte", LX + 6.5, y + 1.4, { s: 7.8, c: CINZA }); } T(txt, XT, y + 1.4, { s: 7.8, c: CINZA, a: "r" }); };
  folha(); if (duas) comp = Math.min(6.35, altura(R.length, 1, 1, 0)); else comp = Math.min(6.35, comp);
  cab("Recebimentos", ESCURO); R.forEach(lin); tot("Total", MES3.map((_, m) => soma(R.map((o) => o.v[m]))), "#E3F3E9"); y += 0.6;
  if (duas) { legenda("Valores em reais, já sem o imposto."); folha(); comp = Math.min(6.35, altura(C.length, 1, 2, extras.length)); }
  cab("Contas", "#7A2E26"); C.forEach(lin); tot("Total", MES3.map((_, m) => soma(C.map((o) => o.v[m]))), "#FBE9E7"); y += 1.6;
  tot("Sobrou", M.map((x) => x.rec - x.pag), "#DCF1E4", (v) => (v < 0 ? VERM : VERDE));
  extras.forEach(([t, k]) => { T(t, LX + 3, y, { s: 8.6, c: CINZA }); M.forEach((x, m) => { if (chega(m)) T(x[k] ? inteiro(x[k]) : "–", X(m), y, { s: 8.4, c: CINZA, a: "r", w: cw - 2 }); }); T(inteiro(de(k)), XT, y, { f: "Forte", s: 8.6, c: CINZA, a: "r", w: TT - 3 }); y += 1.9; fio(LX, y, LC); y += comp - 1.9; });
  legenda("Valores em reais, já sem o imposto. Sobrou: o que já caiu menos o que já foi pago.");
  // rodapé
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) { doc.setPage(p); const a = p === 1 ? [W, H, MX] : [LW, LH, LX]; fio(a[2], a[1] - 12, a[0] - a[2] * 2); T(p === 1 ? "Imposto é estimativa, pela porcentagem que você informou. Quem confirma é o contador." : "Sallos · " + D.ano, a[2], a[1] - 7.4, { s: 7.6, c: CINZA }); T(`${p} de ${n}`, a[0] - a[2], a[1] - 7.4, { s: 7.6, c: CINZA, a: "r" }); }
  return doc;
}
