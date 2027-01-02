// Lançar plantão ou cargo fixo (23/12/2026): uma tela só, aberta pelo botão +. Edite aqui.
// 1º passo: onde, que dias, repete e turno. 2º passo: quanto e como a pessoa recebe (hospital novo passa por ele; os outros já vêm prontos).
// Quem grava é o App (ops.plantao, ops.cargoNovo, ops.cargoDias), sempre com Desfazer.
import React, { useState, useMemo, useRef, useEffect } from "react";
import { registrarPasso, ApagarModeloSheet, segurar, fimRepeticao, MONTHS_PT, MONTHS_ABBR_PT, IconCheck, IconChevronLeft, IconChevronRight, IconPlus, IconX, MoneyInput, PrazoPicker, ProIc, VinculoForm, dateStr, escalaDoMes, fixoDatas, fixoTxt, fmtBRL, fmtDatePt, fmtHoras, formaDe, pagEm, siglasDe, slotNaSemana, stripAcc, todayStr, turnoChave, uid, useVoltar, vibrar } from "../app.jsx";

const Ic = ({ d, s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const IC = {
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>,
  lua: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  dia: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" /></>,
  hora: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  manha: <><path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5.5 10.5l1.6 1.6M18.5 10.5l-1.6 1.6" /></>,
};
const num = (t) => Number(String(t === null || t === undefined ? "" : t).replace(",", ".")) || 0;
// porcentagem escrita: só números, no máximo 100
const pctTexto = (t) => { const x = String(t).replace(/[^0-9,.]/g, "").slice(0, 5); return num(x) > 100 ? "100" : x; };
const semMoeda = (n) => fmtBRL(n).replace(/,00$/, "");
const semanaNo = (iso) => { const d = new Date(iso + "T12:00:00"); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - 4) / 7); };
const wd = (iso) => new Date(iso + "T12:00:00").getDay();
const DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TURNOS_PL = [["SD", "SD", "7h às 19h", "sol", 12], ["SN", "SN", "19h às 7h", "lua", 12], ["24", "24h", "dia inteiro", "dia", 24], ["outro", "Outro", "horas", "hora", 6]];
const TURNOS_CG = [["manha", "Manhã", "", "manha", 6], ["tarde", "Tarde", "", "sol", 6], ["noite", "Noite", "", "lua", 12], ["dia", "Dia todo", "", "dia", 12]];
const REPETE = [[0, "Não"], [1, "Semanal"], [2, "Quinzenal"], [4, "4 semanas"]];
const FORMAS = [["pj", "Nota da minha empresa", "Você emite a nota e paga o imposto", "nota"], ["socio", "Pix como sócio", "A empresa já pagou o imposto", "socio"], ["clt", "Carteira assinada", "Já cai líquido na conta", "clt"]];

const Seg = ({ ops, v, on, rot, ...r }) => <div className="lz-seg" role="group" aria-label={rot} style={{ "--n": ops.length }} {...r}>{ops.map(([k, t]) => <button key={k} type="button" className={v === k ? "on" : ""} aria-pressed={v === k} data-v={k} onClick={() => on(k)}>{t}</button>)}</div>;
const Passo = ({ v, on, min = 1, max = 24 }) => <span className="lz-passo"><button type="button" aria-label="Menos uma hora" onClick={() => on(Math.max(min, v - 1))}>−</button><b>{fmtHoras(v)}</b><button type="button" aria-label="Mais uma hora" onClick={() => on(Math.min(max, v + 1))}>+</button></span>;

function LancarSheet({ inicial = "plantao", comeco = false, feitos = false, dia = "", vinculos = [], shifts = [], presencas = [], taxaPadrao, ano, mes, semanaSeg = false, ops, onVoltar, onClose }) {
  const siglas = useMemo(() => siglasDe(vinculos), [vinculos]);
  const [tipo, setTipo] = useState(inicial === "cargo" ? "cargo" : "plantao");
  const cg = tipo === "cargo";
  const lugares = useMemo(() => {
    const n = {}; shifts.forEach((s) => { n[s.vinculoId] = (n[s.vinculoId] || 0) + 1; });
    return vinculos.filter((v) => !v.semModelo && (cg ? v.tipo === "mensal" && !(v.endMonth && v.endMonth < todayStr().slice(0, 7)) : v.tipo === "plantao")).sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0));
  }, [vinculos, shifts, cg]);
  const ultimo = (v) => shifts.filter((x) => x.vinculoId === v.id && Number(x.gross) > 0).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const [passo, setPasso] = useState(1), [editar, setEditar] = useState(false);
  const [vid, setVid] = useState(null); // null = lugar novo
  const v = vid ? vinculos.find((x) => x.id === vid) : null;
  const [nome, setNome] = useState("");
  // feitos (27/12/2026): aberto pela pergunta "Tem plantão já feito que ainda não caiu?": o calendário abre no mês de hoje, para marcar os dias que passaram
  const [ym, setYm] = useState(dia ? [Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1] : feitos ? [Number(todayStr().slice(0, 4)), Number(todayStr().slice(5, 7)) - 1] : [ano, mes]);
  const doDia = dia ? [dia] : []; // aberto pelo dia do calendário: o dia já vem marcado
  const [dias, setDias] = useState(doDia), [rep, setRep] = useState(0);
  const [muda, setMuda] = useState({}); // cargo que já existe: { dia: ligado? }
  const [so, setSo] = useState(false); // cargo "só o salário": sem dias nem horas (30/12/2026, pedido do João)
  const [turno, setTurno] = useState("SD"), [horas, setHoras] = useState(12);
  const [valor, setValor] = useState(""), [forma, setForma] = useState("pj"), [taxa, setTaxa] = useState(""), [taxaS, setTaxaS] = useState(""), [clt13, setClt13] = useState(true);
  const [prazo, setPrazo] = useState(null), [diaCai, setDiaCai] = useState(null), [prazoMes, setPrazoMes] = useState(0), [outroDia, setOutroDia] = useState(false);
  const [erro, setErro] = useState("");
  const [semValor, setSemValor] = useState(false); // hospital já salvo, mas sem nenhum valor: segue o passo a passo do hospital novo (26/12/2026)
  const [antes, setAntes] = useState(null); // como o hospital escolhido paga hoje: { forma, tx, prazo }
  const [modeloQ, setModeloQ] = useState(null); // modelo segurado: pergunta se quer apagar (26/12/2026)
  const corpo = useRef(null), nomeRef = useRef(null);
  useVoltar(passo === 2, () => setPasso(1));
  useVoltar(editar, () => setEditar(false));
  useEffect(() => { if (corpo.current) corpo.current.scrollTop = 0; }, [passo, editar]);
  // 25/12/2026: no passo do dinheiro, se o valor ainda está em branco, o cursor já vai para ele (antes era preciso tocar no "R$ 0,00", que nem parecia campo)
  useEffect(() => { if (passo !== 2 || editar || Number(valor) > 0) return; try { const el = document.getElementById("lz-valor"); if (el) el.focus({ preventScroll: true }); } catch (e) {} }, [passo]);
  // 26/12/2026: contagem anônima de até onde a pessoa chega no 1º lançamento (só o passo; o treino não conta)
  const passou = (k, sim = true) => { if (sim && !ops.treino) registrarPasso(k); };
  useEffect(() => { passou("abriu"); passou("dia", doDia.length > 0); }, []); // aberto pelo dia da agenda: o dia já vem marcado (27/12/2026)
  useEffect(() => { passou("onde", !!v || nome.trim().length > 1); }, [vid, nome]);
  useEffect(() => { if (passo !== 2) return; passou("dinheiro"); passou("valor", Number(valor) > 0); passou("cai", cg ? !!diaCai : prazo !== null); }, [passo, valor, prazo, diaCai]);
  const txPad = taxaPadrao ? String(taxaPadrao).replace(".", ",") : "";

  const escolher = (x) => {
    setErro(""); setMuda({}); setSo(!!(x && x.semHorario));
    if (!x) { setAntes(null); setVid(null); setSemValor(false); setValor(""); setForma("pj"); setTaxa(txPad); setTaxaS(""); setPrazo(null); setDiaCai(null); setPrazoMes(0); if (cg) { setTurno("manha"); setHoras(6); if (!dias.length) setDias(doDia); } return; }
    setVid(x.id);
    if (x.tipo === "mensal") { if (dia && !x.semHorario && !presencas.some((p) => p.vinculoId === x.id && p.date === dia) && !escalaDoMes(x, Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1).some((e) => e.date === dia && !e.off)) setMuda({ [dia]: true }); setDias([]); setRep(0); setHoras(Number(((x.escala || []).find((s) => Number(s.horas) > 0) || {}).horas) || 6); return; }
    const u = ultimo(x), h = u ? Number(u.passado ? u.horasAntes : u.hours) || 12 : 12; // passado à vista guarda as horas de antes
    setValor(u ? Number(u.gross) : ""); setTurno(u && u.periodo ? u.periodo : h === 24 ? "24" : h === 12 ? "SD" : "outro"); setHoras(h);
    setForma(formaDe(x)); setTaxa(x.taxOverride !== null && x.taxOverride !== undefined && formaDe(x) === "pj" ? String(x.taxOverride).replace(".", ",") : txPad);
    setTaxaS(Number(x.taxSocio) > 0 ? String(x.taxSocio).replace(".", ",") : ""); setPrazo(u ? Number(x.prazoPadrao) || 0 : Number(x.prazoPadrao) || null); setSemValor(!u);
    const f0 = formaDe(x); setAntes({ forma: f0, tx: f0 === "pj" ? num(x.taxOverride !== null && x.taxOverride !== undefined ? x.taxOverride : txPad) : f0 === "socio" ? Math.min(99, Number(x.taxSocio) || 0) : 0, prazo: Number(x.prazoPadrao) || 0 });
  };
  const guiaRef = useRef(comeco && comeco.turno ? comeco : null); // respondeu dia, turno e hospital no fim da abertura: abre direto no valor ("Outro dia" abre aqui, com o que já foi dito)
  useEffect(() => { const g = guiaRef.current; guiaRef.current = null; setDias(doDia); setRep(0); setNome(""); setPasso(1); escolher(lugares[0] || null); if (g) { setNome(g.nome); setTurno(g.turno); if (g.dia && g.nome) setPasso(2); } }, [tipo]);

  const hoje = todayStr(), [y, m] = ym;
  const nMes = new Date(y, m + 1, 0).getDate(), ini = dateStr(y, m, 1), fim = dateStr(y, m, nMes);
  // o que já existe em cada dia do mês (bolinhas)
  const ja = useMemo(() => {
    const o = {}, p = (d, id) => { (o[d] = o[d] || new Set()).add(id); };
    shifts.forEach((s) => { if (s.date >= ini && s.date <= fim) p(s.date, s.vinculoId); });
    presencas.forEach((s) => { if (s.date >= ini && s.date <= fim) p(s.date, s.vinculoId); });
    vinculos.forEach((x) => escalaDoMes(x, y, m).forEach((e) => { if (!e.off) p(e.date, x.id); }));
    return o;
  }, [shifts, presencas, vinculos, ini]);
  const corDe = useMemo(() => Object.fromEntries(vinculos.map((x) => [x.id, x.cor])), [vinculos]);

  // dias marcados viram grupos: na quinzena, dias de semanas alternadas são dois grupos
  const grupos = useMemo(() => {
    if (!rep || !dias.length) return [];
    const g = {}; dias.slice().sort().forEach((d) => { const k = rep > 1 ? ((semanaNo(d) % rep) + rep) % rep : 0; (g[k] = g[k] || []).push(d); });
    return Object.values(g).map((l) => ({ dias: [...new Set(l.map(wd))], cada: rep, inicio: l[0] }));
  }, [dias, rep]);
  const primeiro = dias.slice().sort()[0] || "";
  const noGrupo = (d) => d >= primeiro && grupos.some((g) => d >= g.inicio && g.dias.includes(wd(d)) && slotNaSemana({ dias: g.dias, cada: g.cada, inicio: g.inicio }, d));
  const marcado = (d) => (cg && v ? (d in muda ? muda[d] : !!(ja[d] && ja[d].has(v.id))) : dias.includes(d) || (rep > 0 && noGrupo(d)));
  const tocar = (d) => {
    vibrar && vibrar(8); setErro(""); passou("dia");
    if (cg && v) { const era = !!(ja[d] && ja[d].has(v.id)), agora = !marcado(d); setMuda((p) => { const n = { ...p }; if (agora === era) delete n[d]; else n[d] = agora; return n; }); return; }
    if (dias.includes(d)) setDias(dias.filter((x) => x !== d));
    else if (rep && noGrupo(d)) return; // já entra pela repetição
    else setDias([...dias, d]);
  };
  // 25/12/2026: a repetição vai até a mesma data que o app mantém criada (contada de hoje, ou do primeiro dia, se ele ainda vem).
  // Antes contava do primeiro dia: começando no passado, o botão dizia 26 e o app criava 38.
  const ate = fimRepeticao(primeiro > hoje ? primeiro : hoje); // 26/12/2026: até 31 de dezembro (antes, 6 meses)
  const fixos = !cg && rep ? grupos.map((g) => ({ ...g, datas: fixoDatas({ ...g, ordem: 1 }, g.inicio, ate) })) : [];
  const h = turno === "SD" || turno === "SN" ? 12 : turno === "24" ? 24 : horas;
  // o mesmo plantão (hospital, dia e turno) não entra duas vezes: o que já está na agenda fica de fora da conta e do botão
  const tk = turnoChave({ periodo: turno === "SD" || turno === "SN" ? turno : "", hours: h });
  const naAgenda = useMemo(() => new Set(v && !cg ? shifts.filter((x) => x.vinculoId === v.id).map((x) => x.date + "|" + turnoChave(x)) : []), [shifts, vid, cg]);
  const livre = (d) => !naAgenda.has(d + "|" + tk);
  const todas = cg ? dias : rep ? fixos.flatMap((f) => f.datas).sort() : dias.slice().sort();
  const nDatas = cg ? dias.length : todas.filter(livre).length, nJa = cg ? 0 : todas.length - nDatas;
  // 26/12/2026 (pedido do João): o total do rodapé é o de um mês, nunca a soma da repetição inteira. Entre os dois primeiros
  // meses vale o mais cheio (começando no fim do mês, o primeiro teria um plantão só)
  const doMes = (() => { const c = {}; if (!cg) todas.filter(livre).forEach((d) => { const k = d.slice(0, 7); c[k] = (c[k] || 0) + 1; }); const ks = Object.keys(c).sort(); if (!ks.length) return null; const k = ks[1] && c[ks[1]] > c[ks[0]] ? ks[1] : ks[0]; return { n: c[k], nome: MONTHS_PT[Number(k.slice(5, 7)) - 1].toLowerCase(), so: ks.length === 1 }; })();


  const tx = forma === "pj" ? num(taxa) : forma === "socio" ? Math.min(99, num(taxaS)) : 0;
  const bruto = Number(valor) || 0, liq = bruto * (1 - tx / 100);
  const semTxt = () => { const l = [1, 2, 3, 4, 5, 6, 0].filter((d) => grupos.some((g) => g.dias.includes(d))).map((d) => DIA[d]); return l.join() === "seg,ter,qua,qui,sex" ? "seg a sex" : l.join(", ").replace(/, ([^,]*)$/, " e $1"); };
  const maius = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const repTxt = { 1: "toda semana", 2: "quinzenal", 4: "a cada 4 semanas" }[rep];
  const nMuda = Object.keys(muda).length;
  const caiTxt = cg ? (diaCai ? `todo dia ${diaCai}` : "") : prazo === null ? "" : prazo > 0 ? `${prazo} dias depois do plantão` : prazo < 0 ? fixoTxt(prazo) : "no dia do plantão";
  const guardado = !v && nome.trim() && vinculos.find((x) => x.semModelo && (cg ? x.tipo === "mensal" : x.tipo === "plantao") && stripAcc(x.nome).trim() === stripAcc(nome).trim()); // modelo que a pessoa apagou: volta como estava
  const repetido = !v && nome.trim() && vinculos.some((x) => (cg ? x.tipo === "mensal" : x.tipo === "plantao") && stripAcc(x.nome).trim() === stripAcc(nome).trim());

  // rodapé: resumo à esquerda, um botão só à direita
  const jaNaAgenda = { t: "Já está na agenda", s: `${nJa > 1 ? "esses plantões" : "esse plantão"}, no mesmo turno`, b: "Lançar", ok: false, f: () => {} };
  const mudaPrazo = !!v && !cg && antes && (prazo || 0) !== antes.prazo, nMuda2 = mudaPrazo ? shifts.filter((x) => x.vinculoId === v.id && !x.recebido && Number(x.prazoDias || 0) !== (prazo || 0)).length : 0;
  const pe = (() => {
    if (cg && v && (so || v.semHorario)) { const mudou = so !== !!v.semHorario; return { t: so ? "Só o salário" : "Com dias e horas", s: so ? "sai da agenda e das horas" : "os dias de antes voltam", b: "Salvar", ok: mudou, f: () => { ops.cargoHorario(v.id, so); onClose(); } }; }
    if (cg && v) { const off = Object.values(muda).filter((x) => !x).length, on = nMuda - off; return { t: nMuda ? `${nMuda} ${nMuda > 1 ? "dias mudados" : on ? "dia a mais" : "dia a menos"}` : "Toque num dia", s: nMuda ? "O salário não muda" : "para pôr ou tirar", b: "Salvar", ok: nMuda > 0, f: () => { ops.cargoDias(v.id, muda, horas); onClose(); } }; }
    if (passo === 1) {
      const d = cg && so ? "Só o salário" : !dias.length ? "" : rep ? maius(`${semTxt()}, ${repTxt}`) : dias.length > 1 ? `${dias.length} dias marcados` : fmtDatePt(dias[0]).slice(0, 5);
      if (guardado) return { t: "Você já teve esse", s: "volta com valor e pagamento", b: "Trazer de volta", ok: true, f: () => { ops.voltarModelo(guardado.id); setNome(""); escolher(guardado); } };
      if (!v) { const ok = !!nome.trim() && !repetido && (dias.length > 0 || cg); return { t: !nome.trim() ? "Escreva o nome" : repetido ? "Esse já existe" : cg && so ? d : !dias.length ? (cg ? "Sem dias por enquanto" : "Toque nos dias") : d, s: ok ? "Falta só o pagamento" : repetido ? "Escolha na lista de cima" : cg ? "do cargo" : "do hospital", b: "Continuar", ok, f: () => { setPasso(2); } }; }
      if (dias.length && !nDatas) return jaNaAgenda;
      if (semValor) return { t: d || "Toque nos dias", s: d ? "Falta só o pagamento" : "pode marcar vários", b: "Continuar", ok: !!d, f: () => setPasso(2) };
      return { t: !dias.length ? "Toque nos dias" : doMes && !doMes.so ? <>{semMoeda(liq * doMes.n)}<small className="lz-t-mes"> em {doMes.nome}</small></> : semMoeda(liq * nDatas), s: !dias.length ? "pode marcar vários" : `${doMes ? doMes.n : nDatas} ${(doMes ? doMes.n : nDatas) > 1 ? "plantões" : "plantão"}${doMes && !doMes.so ? " no mês" : ""}${tx > 0 ? ", já sem imposto" : ""}`, b: "Lançar", ok: dias.length > 0 && bruto > 0 && h > 0, f: gravar };
    }
    const falta = !(bruto > 0) ? "Escreva o valor" : (cg ? !diaCai : prazo === null) ? (cg ? "Escolha quando cai" : "Escreva o dia que paga") : "";
    const lanca = dias.length > 0 && nDatas > 0; // tem plantão novo para lançar; se os dias marcados já estão na agenda, "Pronto" só guarda como o hospital paga
    return { t: falta || semMoeda(liq), s: falta ? (cg ? "do cargo fixo" : "do plantão") : forma === "pj" && tx > 0 ? "fica com você" + (cg ? ", por mês" : ", por plantão") : cg ? "por mês" : "por plantão", b: v || cg ? (cg ? "Salvar" : lanca ? "Lançar" : "Pronto") : "Lançar", ok: !falta, f: () => (v && !lanca ? pronto() : gravar()) };
  })();
  // 25/12/2026: "Mudar" e "Pronto" sem marcar dia: o que mudou na forma de pagar do hospital fica salvo (antes se perdia)
  function pronto() {
    if (v && !cg && antes && (forma !== antes.forma || Math.abs(tx - antes.tx) > 0.004 || (prazo || 0) !== antes.prazo)) { ops.hospital(v.id, { prazoDias: prazo || 0, forma, taxa: tx }); setAntes({ forma, tx, prazo: prazo || 0 }); }
    setPasso(1);
  }
  function gravar() {
    if (cg) {
      const cal = { manha: "manha", tarde: "tarde", noite: "noite", dia: "dia" }[turno] || "manha";
      ops.cargoNovo({ nome: nome.trim(), forma, taxOverride: forma === "pj" ? num(taxa) : 0, taxSocio: forma === "socio" ? num(taxaS) : 0, clt13: forma === "clt" && clt13, valorMensal: bruto, diaRecebimento: diaCai, prazoMeses: prazoMes, startMonth: (so || !primeiro ? ini : primeiro).slice(0, 7), semHorario: so,
        escala: rep && !so ? grupos.map((g) => ({ id: uid(), dias: g.dias, turno: cal, horas, cada: g.cada, ...(g.cada > 1 ? { inicio: g.inicio } : {}) })) : [], datas: rep || so ? [] : dias, horas, primeiro: so ? "" : primeiro });
    } else ops.plantao({ local: v ? v.nome : nome, gross: bruto, hours: h, prazoDias: prazo || 0, datas: todas.filter(livre), taxa: tx, forma, periodo: turno === "SD" || turno === "SN" ? turno : "", refazPrazo: mudaPrazo,
      fixos: fixos.map(({ datas, ...f }) => ({ f: { ...f, ordem: 1, id: uid(), gross: bruto, hours: h, prazo: prazo || 0, ate: datas[datas.length - 1] || ate, ...(turno === "SD" || turno === "SN" ? { periodo: turno } : {}) }, datas: datas.filter(livre) })) });
    onClose();
  }

  const mover = (n) => { const d = new Date(y, m + n, 1); setYm([d.getFullYear(), d.getMonth()]); };
  const vazios = (new Date(y, m, 1).getDay() - (semanaSeg ? 1 : 0) + 7) % 7;
  const cab = semanaSeg ? ["S", "T", "Q", "Q", "S", "S", "D"] : ["D", "S", "T", "Q", "Q", "S", "S"];
  const corSel = v ? v.cor : null;

  const passo1 = (
    <>
      <div className="lz-col">
        <div className="lz-tipo" role="tablist" aria-label="O que você vai lançar">
          {[["plantao", "Plantão", "recebe por plantão"], ["cargo", "Cargo fixo", "salário todo mês"]].map(([k, t, s]) => <button key={k} type="button" role="tab" aria-selected={tipo === k} className={tipo === k ? "on" : ""} data-tipo={k} onClick={() => setTipo(k)}><b>{t}</b><small>{s}</small></button>)}
        </div>
        <div className="lz-t"><span>Onde</span>{lugares.length > 0 && <button type="button" id="lz-novo" className={!v ? "on" : ""} aria-pressed={!v} onClick={() => { escolher(null); setTimeout(() => nomeRef.current && nomeRef.current.focus(), 60); }}><IconPlus size={14} />{cg ? "Novo cargo" : "Novo hospital"}</button>}</div>
        {lugares.length > 0 && <div className="lz-lug" role="group" aria-label="Onde">
          {lugares.map((x) => { const u = x.tipo === "plantao" ? ultimo(x) : null, on = vid === x.id; return (
            <button key={x.id} type="button" className={on ? "on" : ""} aria-pressed={on} data-local={x.nome} onClick={() => escolher(x)} {...(ops.tirarModelo ? segurar(() => setModeloQ(x)) : {})} style={{ "--k": x.cor }}><i>{siglas[x.id]}</i><span><b>{x.nome}</b></span>{on && <em><IconCheck size={12} /></em>}</button>); })}
        </div>}
        {!v && <input ref={nomeRef} id="lz-nome" className="lz-in" value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} placeholder={cg ? "Ex.: Diarismo Hospital Central" : "Nome do hospital ou da UPA"} autoComplete="off" aria-label="Nome" />}
        {cg && <><div className="lz-t"><span>O que entra</span></div><Seg ops={[[false, "Salário, dias e horas"], [true, "Só o salário"]]} v={so} on={setSo} rot="O que entra no app" data-grupo="hor" /></>}
        {!(cg && (v || so)) && <><div className="lz-t"><span>Turno</span></div>
            <div className="lz-tur" role="group" aria-label="Turno">{(cg ? TURNOS_CG : TURNOS_PL).map(([k, t, s, ic, hr]) => <button key={k} type="button" className={turno === k ? "on" : ""} aria-pressed={turno === k} data-turno={k} onClick={() => { setTurno(k); setHoras(hr); }}><Ic d={IC[ic]} /><b>{t}</b>{s && <small>{s}</small>}</button>)}</div>
            {(cg || turno === "outro") && <div className="lz-lista um"><div className="lz-li"><span>{cg ? "Horas por dia" : "Quantas horas"}</span><Passo v={horas} on={setHoras} /></div></div>}</>}
      </div>
      <div className="lz-col">
        {!(cg && (so || (v && v.semHorario))) && <div className="lz-cal">
          <div className="lz-mes"><button type="button" aria-label="Mês anterior" onClick={() => mover(-1)}><IconChevronLeft size={18} /></button><b>{MONTHS_PT[m]} <span>{y}</span></b><button type="button" aria-label="Próximo mês" onClick={() => mover(1)}><IconChevronRight size={18} /></button></div>
          <div className="lz-sem" aria-hidden="true">{cab.map((c, i) => <span key={i}>{c}</span>)}</div>
          <div className="lz-dias">
            {Array.from({ length: vazios }, (_, i) => <span key={"v" + i} />)}
            {Array.from({ length: nMes }, (_, i) => { const d = dateStr(y, m, i + 1), on = marcado(d), pts = [...(ja[d] || [])].filter((id) => !(cg && v && id === v.id)).slice(0, 3);
              return <button key={d} type="button" className={`${on ? "on" : ""}${d === hoje ? " hj" : ""}${rep && on && !dias.includes(d) ? " rep" : ""}`} aria-pressed={on} aria-label={`Dia ${i + 1}`} data-dia={d} onClick={() => tocar(d)}><b>{i + 1}</b><u>{pts.map((id) => <i key={id} style={{ background: corDe[id] }} />)}</u></button>; })}
          </div>
        </div>}
        {!(cg && (v || so)) && <><div className="lz-t"><span>Repete</span></div><Seg ops={REPETE} v={rep} on={setRep} rot="Repetição" data-grupo="rep" /></>}
        {cg && v ? <div className="lz-lista">{!so && !v.semHorario && <div className="lz-li"><span>Horas em cada dia novo</span><Passo v={horas} on={setHoras} /></div>}
          <button type="button" className="lz-li" id="lz-editar" onClick={() => setEditar(true)}><span>{so ? "Salário e imposto" : "Salário, escala e imposto"}</span><b>{semMoeda(Number(v.valorMensal) || 0)}<small>por mês</small></b><IconChevronRight size={17} /></button></div>
          : <>
            {!cg && v && !semValor && <button type="button" className="lz-pag" id="lz-pag" onClick={() => setPasso(2)}><span><b>{semMoeda(bruto)}<small> por plantão</small></b><small>cai {caiTxt}{forma === "pj" ? ` · nota, imposto ${taxa || 0}%` : forma === "socio" ? " · Pix como sócio" : " · carteira assinada"}</small></span><em>Mudar</em></button>}</>}
      </div>
    </>
  );

  const mesTrab = (primeiro && !(cg && so) ? Number(primeiro.slice(5, 7)) - 1 : m);
  const passo2 = (
    <>
      <div className="lz-col">
        <label className="lz-valor"><span>{cg ? "Quanto por mês?" : "Quanto por plantão?"}</span><div><i>R$</i><MoneyInput id="lz-valor" value={valor} onChange={(x) => { setValor(x); setErro(""); }} aria-label="Valor" /></div></label>
        <div className="lz-t"><span>Como o dinheiro chega até você?</span></div>
        <div className="lz-formas" role="radiogroup" aria-label="Como o dinheiro chega até você">
          {FORMAS.map(([k, t, s, ic]) => { const on = forma === k; return (
            <div key={k} className={on ? "on" : ""}>
              <button type="button" role="radio" aria-checked={on} data-forma={k} onClick={() => setForma(k)}><i><ProIc n={ic} size={19} /></i><span><b>{t}</b><small>{s}</small></span><em>{on && <IconCheck size={13} />}</em></button>
              {on && k === "pj" && <label className="lz-sub"><span>Imposto da sua empresa</span><b><input id="lz-taxa" inputMode="decimal" value={taxa} placeholder="0" onChange={(e) => setTaxa(pctTexto(e.target.value))} />%</b></label>}
              {on && k === "socio" && <label className="lz-sub"><span>Imposto que ela pagou <small>(se quiser)</small></span><b><input inputMode="decimal" value={taxaS} placeholder="0" onChange={(e) => setTaxaS(pctTexto(e.target.value))} />%</b></label>}
              {on && k === "clt" && cg && <button type="button" className="lz-sub" role="switch" aria-checked={clt13} onClick={() => setClt13(!clt13)}><span>Recebo 13º salário</span><s className={clt13 ? "on" : ""} /></button>}
            </div>); })}
        </div>
      </div>
      <div className="lz-col">
        {bruto > 0 && tx > 0 && <dl className="lz-conta"><div><dt>{forma === "pj" ? "Valor da nota" : "Antes do imposto"}</dt><dd>{fmtBRL(bruto)}</dd></div><div><dt>Imposto ({String(tx).replace(".", ",")}%)</dt><dd>− {fmtBRL(bruto - liq)}</dd></div><div className="t"><dt>Fica com você</dt><dd>{fmtBRL(liq)}</dd></div></dl>}
        {cg && <div className="lz-t"><span>Que dia o salário cai?</span></div>}
        {cg ? <>
          <div className="lz-dd" role="group" aria-label="Dia do salário">{[5, 10, 15, 20, 30].map((d) => <button key={d} type="button" className={!outroDia && diaCai === d ? "on" : ""} aria-pressed={!outroDia && diaCai === d} data-cai={d} onClick={() => { setOutroDia(false); setDiaCai(d); }}>{d}</button>)}<button type="button" className={outroDia ? "on" : ""} aria-pressed={outroDia} onClick={() => { setOutroDia(true); }}>Outro</button></div>
          {outroDia && <input className="lz-in" type="number" inputMode="numeric" min="1" max="31" value={diaCai || ""} placeholder="Dia do mês, de 1 a 31" aria-label="Dia do mês" onChange={(e) => { const n = Math.min(31, Math.max(0, Number(e.target.value) || 0)); setDiaCai(n || null); }} />}
          <div className="lz-t"><span>O trabalho de {MONTHS_PT[mesTrab].toLowerCase()} cai em</span></div>
          <Seg ops={[0, 1, 2, 3].map((n) => [n, MONTHS_ABBR_PT[(mesTrab + n) % 12]])} v={prazoMes} on={setPrazoMes} rot="Mês em que cai" data-grupo="mes" />
        </> : <div id="lz-prazo"><PrazoPicker key={vid || "novo"} unit="dias" value={prazo} refIso={primeiro || undefined} onChange={(x) => { setPrazo(x); setErro(""); }} />
          {nMuda2 > 0 && <div className="lz-cai" id="lz-prazo-todos">Vale também para {nMuda2 > 1 ? "os plantões que ainda não caíram" : "o plantão que ainda não caiu"}</div>}</div>}
      </div>
    </>
  );
  const tit = editar ? v.nome : passo === 2 ? (v ? v.nome : nome.trim()) : comeco ? (cg ? "Lance seu cargo fixo" : "Lance seu 1º plantão") : feitos && !cg ? "Plantões já feitos" : "Lançar";
  const volta = editar ? () => setEditar(false) : passo === 2 ? () => setPasso(1) : onVoltar;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet lz${editar ? " ed" : ""}`} id="lancar-sheet" role="dialog" aria-modal="true" aria-label={tit} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="lz-topo">{volta ? <button type="button" className="lz-ib" aria-label="Voltar" onClick={volta}><IconChevronLeft size={20} /></button> : <span />}<h2>{tit}</h2><button type="button" className="lz-ib" aria-label="Fechar" onClick={onClose}><IconX size={18} /></button></div>
        <div className="lz-corpo" ref={corpo}>
          {editar ? <VinculoForm inicial={v} fixo taxaPadrao={taxaPadrao} mesRef={hoje.slice(0, 7)} onSubmit={(d) => { ops.cargoEditar(v.id, d); onClose(); }} onCancel={() => setEditar(false)} />
            : <div className={`lz-g p${passo}`} key={tipo + passo}>{passo === 1 ? passo1 : passo2}</div>}
        </div>
        {!editar && <div className="lz-pe"><div aria-live="polite"><b className="mono">{pe.t}</b><small>{pe.s}</small></div><button type="button" className="btn btn-primary" id="lz-ir" disabled={!pe.ok} onClick={pe.f}>{pe.b}</button></div>}
        {erro && <div className="note-bad">{erro}</div>}
      </div>
      {modeloQ && <ApagarModeloSheet v={modeloQ} onClose={() => setModeloQ(null)} onApagar={(id) => { ops.tirarModelo(id); if (id === vid) escolher(lugares.find((x) => x.id !== id) || null); }} />}
    </div>
  );
}
export default LancarSheet;
