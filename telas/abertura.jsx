// BoasVindas: guia de abertura (tela separada do app.jsx, baixada só quando a pessoa abre). Edite aqui.
// Refeito em 15/12/2026 a pedido do João: tela cheia, régua do plantão (07h às 19h) no topo, desenho grande,
// título com marca-texto, uma frase só e, embaixo, Voltar e Continuar. Estilos em app.jsx (bloco "guia de abertura", classes gb-*).
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { IconLogo, ModoEscolha, IconChevronLeft, IconChevronRight } from "../app.jsx";

const Zap = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 16.8L2 22l5.3-1.2A11 11 0 0 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-3.1.7.7-3-.2-.3A9 9 0 1 1 12 20.5Z" /></svg>;
const Lua = () => <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>;
const Seta = ({ d }) => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

// selo do hospital, como nas listas do app (sigla na cor dele)
const Av = ({ h, s }) => <i className={"gbn-av " + h}>{s}</i>;

// roda em pedaços da Agenda: um pedaço por plantão, os feitos preenchidos
function Roda({ feitos, total }) {
  const r = 21, c = 2 * Math.PI * r, p = c / total, v = 2.6;
  return (
    <span className="gbn-roda">
      <svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true">
        {Array.from({ length: total }, (_, k) => <circle key={k} cx="29" cy="29" r={r} fill="none" className={k < feitos ? "on" : ""} strokeWidth="6" strokeDasharray={`${p - v} ${c - p + v}`} strokeDashoffset={-k * p} transform="rotate(-90 29 29)" />)}
      </svg>
      <b className="mono">{feitos}<small>/{total}</small></b>
    </span>
  );
}

// os três anéis da Hoje, um dentro do outro
function Aneis({ itens }) {
  return (
    <svg className="gbn-aneis-s" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
      {itens.map(([pct, cor], k) => {
        const r = 36 - k * 10.5;
        return <g key={k} transform="rotate(-90 42 42)"><circle cx="42" cy="42" r={r} fill="none" stroke={cor} strokeOpacity=".16" strokeWidth="7" /><circle className="gbn-anel-v" cx="42" cy="42" r={r} fill="none" stroke={cor} strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - pct)} /></g>;
      })}
    </svg>
  );
}

// desenhos: pedaços das telas de verdade, com dados fictícios. Refeitos em 30/12/2026 com o visual novo do app
// (cartão de canto 22, rótulo em frase normal, selo do hospital, "Caiu na conta", anéis juntos); valem nos dois modos.
function Desenho({ id }) {
  if (id === "cal") {
    // a Agenda de hoje: o resumo com a roda em pedaços e, embaixo, o calendário com a etiqueta do hospital (lua à noite, "24" no plantão de 24h)
    const SIG = { h1: "HC", h2: "UPA", h3: "HSL" };
    const pl = { 1: ["h1", "24"], 3: ["h1", ""], 5: ["h2", ""], 6: ["h3", "n"], 8: ["h1", ""], 10: ["h1", "n"], 11: ["h2", ""], 12: ["h3", ""], 15: ["h1", ""], 16: ["h2", "n"], 17: ["h1", ""], 18: ["h2", ""], 20: ["h3", "n"], 22: ["h1", ""], 24: ["h2", ""], 29: ["h1", "24"] };
    return (
      <div className="gbi">
        <div className="gbi-card gbn-res" style={{ "--d": 0 }}>
          <Roda feitos={8} total={16} />
          <span><b className="mono">216h</b><small>no mês</small></span>
          <span><b className="mono">16</b><small>plantões</small></span>
          <span><b className="mono">R$ 106</b><small>por hora</small></span>
        </div>
        <div className="gbi-card gbi-cal" style={{ "--d": 1 }}>
          <div className="gbi-cal-top"><b>Dezembro de 2026</b><span><i><Seta d="M15 18l-6-6 6-6" /></i><i><Seta d="M9 18l6-6-6-6" /></i></span></div>
          <div className="gbi-cal-g">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, k) => <span key={"w" + k} className="w">{d}</span>)}
            <span className="v" /><span className="v" />
            {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => (
              <span key={d} className={`c ${d === 15 ? "hj" : ""}`}>
                <b>{d}</b>
                {pl[d] && <i className={"gbi-tg " + pl[d][0]}>{SIG[pl[d][0]]}{pl[d][1] === "n" ? <Lua /> : pl[d][1] === "24" ? <u>24</u> : null}</i>}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (id === "receber") return (
    <div className="gbi">
      <div className="gbi-card" style={{ "--d": 0 }}>
        <small className="gbi-rot">Seu dia</small>
        <div className="gbi-lin"><Av h="h1" s="HC" /><span><b>Hospital Central pagou?</b><small>3 plantões · cai hoje</small></span><b className="mono">R$ 4.080</b></div>
        <div className="gbi-bts"><em className="sim">Caiu na conta</em><em>Ainda não</em></div>
      </div>
      <div className="gbi-card gbi-flut gbi-atr" style={{ "--d": 1 }}>
        <small className="gbi-rot">Quem me deve</small>
        <div className="gbi-lin"><Av h="h2" s="UPA" /><span><b>UPA Norte</b><small className="gbi-amar">atrasado há 7 dias</small></span><em className="gbi-cob">Cobrar</em></div>
      </div>
      <div className="gbi-zap gbi-flut" style={{ "--d": 2 }}><Zap /><span>Prezados, consta em aberto o plantão de 02/12, com vencimento em 23/12.</span></div>
    </div>
  );
  if (id === "saldo") return (
    <div className="gbi">
      <div className="gbi-card gbi-saldo" style={{ "--d": 0 }}>
        <small className="gbi-rot">Saldo em caixa</small>
        <div className="gbn-saldo"><span className="gbi-grande mono"><i>R$</i>12.480</span><em className="gbn-selo">+ R$ 9.441 no mês</em></div>
        <div className="gbn-aneis">
          <Aneis itens={[[0.87, "#16A34A"], [0.67, "#F59E0B"], [0.64, "#2563EB"]]} />
          <ul>
            <li><i style={{ background: "#16A34A" }} /><span>Recebido</span><b className="mono">R$ 14.720</b></li>
            <li><i style={{ background: "#F59E0B" }} /><span>Contas pagas</span><b className="mono">R$ 5.279</b></li>
            <li><i style={{ background: "#2563EB" }} /><span>Sobrou</span><b className="mono">R$ 9.441</b></li>
          </ul>
        </div>
      </div>
      <div className="gbi-card gbi-flut" style={{ "--d": 1 }}>
        <small className="gbi-rot">Seu dia</small>
        <div className="gbi-lin"><Av h="h2" s="UPA" /><span><b>Plantão · UPA Norte</b><small>Hoje · SN, 19h</small></span><b className="mono">R$ 1.380</b></div>
      </div>
    </div>
  );
  return null;
}

// 25/12/2026 (pedido do João): de 7 telas para 3, mais a escolha do modo. Vem logo depois da conta e termina no 1º plantão.
// [id, onde fica no app, antes, destaque, depois, frase, só no Completo]
// 15/12/2026 (2ª versão): o João achou a primeira "copiada" do app de exemplo. A cara agora é do Sallos:
// "passagem de plantão" com a régua de 07h a 19h no topo, texto à esquerda, marca-texto verde e a voz de quem dá plantão.
const BV_PASSOS = [
  ["cal", "Agenda", "Toda a escala numa ", "folha só", "", "Plantão e cargo fixo, cada hospital com a sua cor. Sem caderninho."],
  ["receber", "Recebimentos e Quem me deve", "Plantão feito é plantão ", "pago", "", "O Sallos sabe quando cada hospital deve pagar. Atrasou? A cobrança vai pronta, no WhatsApp ou no e-mail."],
  ["saldo", "Hoje", "Quanto sobra, ", "sem planilha", "", "O que caiu menos o que saiu, num número só. Todo dia."],
];

function Titulo({ antes, palavra, depois }) {
  return <h2>{antes}<mark className="gb-marca-txt">{palavra}</mark>{depois}</h2>;
}

// régua do plantão: 07h às 19h, um pedaço por passo
function Regua({ i, total, rotulo }) {
  const hora = (n) => String(7 + Math.round((12 * n) / total)).padStart(2, "0") + "h";
  return (
    <div className="gb-regua" aria-label={`Passo ${i + 1} de ${total}`}>
      <div className="gb-regua-t"><span>Passagem de plantão</span><span className="mono">{hora(i + 1)}</span></div>
      <div className="gb-regua-b">{Array.from({ length: total }, (_, n) => <i key={n} className={n < i ? "feito" : n === i ? "on" : ""} />)}</div>
      <div className="gb-regua-h mono"><span>07h</span><span>{rotulo}</span><span>19h</span></div>
    </div>
  );
}

// Última tela (02/01/2027, aprovada pelo João): no lugar do botão "Lançar meu 1º plantão", a pergunta já pronta para tocar.
// Dia, turno e hospital respondidos aqui pulam a primeira tela do Lançar: ela abre direto no valor.
const DIA_ABR = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MES_ABR = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const TURNOS = [["SD", "SD", "7h às 19h"], ["SN", "SN", "19h às 7h"], ["24", "24h", "dia inteiro"]];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function Proximo({ r, muda, outro, falta, seguir }) {
  const dias = Array.from({ length: 13 }, (_, k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d; });
  return (
    <div className="gbp">
      <div className={`gbp-dias${falta === "dia" ? " falta" : ""}`} role="group" aria-label="Dia do plantão">
        {dias.map((d, k) => { const x = iso(d); return <button type="button" key={x} data-gbp-dia={x} className={r.dia === x ? "on" : ""} aria-pressed={r.dia === x} onClick={() => muda({ dia: x })}><small>{k === 0 ? "hoje" : DIA_ABR[d.getDay()]}</small><b>{d.getDate()}</b>{(d.getDate() === 1 || k === 0) && <i>{MES_ABR[d.getMonth()]}</i>}</button>; })}
        <button type="button" className="out" id="gbp-outro" onClick={outro}>Outro dia</button>
      </div>
      <div className="gbp-tur" role="group" aria-label="Turno">{TURNOS.map(([k, t, s]) => <button type="button" key={k} data-gbp-turno={k} className={r.turno === k ? "on" : ""} aria-pressed={r.turno === k} onClick={() => muda({ turno: k })}><b>{t}</b><small>{s}</small></button>)}</div>
      <input className={`gbp-onde${falta === "nome" ? " falta" : ""}`} id="gbp-onde" enterKeyHint="go" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); seguir(); } }} value={r.nome} placeholder="Nome do hospital ou da UPA" aria-label="Nome do hospital ou da UPA" autoComplete="off" autoCapitalize="words" onChange={(e) => muda({ nome: e.target.value })} />
      <p className="gbp-falta" role="status" id="gbp-falta">{falta === "dia" ? "Toque no dia do plantão." : falta === "nome" ? "Escreva o nome do hospital." : ""}</p>
    </div>
  );
}

function BoasVindas({ onFim, rever = false }) {
  const [r, setR] = useState({ dia: "", turno: "SD", nome: "" }), [falta, setFalta] = useState("");
  const muda = (x) => { setR((a) => ({ ...a, ...x })); setFalta(""); };
  const lancar = () => {
    const q = !r.dia ? "dia" : r.nome.trim().length < 2 ? "nome" : "";
    if (!q) return onFim(modo, { plantao: true, guia: { ...r, nome: r.nome.trim() } });
    setFalta(q);
    const el = document.getElementById("gbp-onde"); if (el) { if (q === "nome") el.focus(); else el.blur(); }
    setTimeout(() => { const f = document.getElementById("gbp-falta"); if (f && f.scrollIntoView) f.scrollIntoView({ block: "nearest" }); }, 60);
  };
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [modo, setModo] = useState("simples");
  const total = BV_PASSOS.length + (rever ? 0 : 2);
  const ult = !rever && i === BV_PASSOS.length, prox = !rever && i === BV_PASSOS.length + 1;
  const fimRever = rever && i === BV_PASSOS.length - 1;
  const ir = (n) => { if (n < 0 || n >= total) return; setDir(n > i ? 1 : -1); setI(n); };
  const seguir = () => (prox ? onFim(modo) : fimRever ? onFim(null) : ir(i + 1));
  useEffect(() => { const k = (e) => { if (e.target && e.target.id === "gbp-onde") return; if (e.key === "ArrowRight" && !prox) seguir(); if (e.key === "ArrowLeft") ir(i - 1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  // arrastar o dedo para o lado troca de tela
  const toque = useRef(null);
  const ini = (e) => { const t = e.touches[0]; toque.current = { x: t.clientX, y: t.clientY }; };
  const fim = (e) => { const a = toque.current; toque.current = null; if (!a) return; const t = e.changedTouches[0]; const dx = t.clientX - a.x, dy = t.clientY - a.y; if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return; if (dx < 0 && !prox) seguir(); if (dx > 0) ir(i - 1); };
  const p = BV_PASSOS[i] || [];
  // 25/12/2026, última tela: os dois cartões têm de caber acima da frase e dos botões. O app mede e só aperta o que precisa, nesta ordem:
  // espaços ("justo"), espaços menores ainda ("mini"), sem a linha "Bom para quem..." ("aperto"); se nem assim couber, os cartões rolam ("rola")
  const modoRef = useRef(null);
  useLayoutEffect(() => {
    if (!ult) return;
    const NIVEIS = [[], ["justo"], ["justo", "mini"], ["justo", "aperto"], ["justo", "aperto", "mini"], ["justo", "aperto", "mini", "rola"]];
    const medir = () => {
      const el = modoRef.current; if (!el) return;
      const c = el.classList;
      for (const n of NIVEIS) { c.remove("justo", "mini", "aperto", "rola"); n.forEach((x) => c.add(x)); if (n.includes("rola") || el.scrollHeight <= el.clientHeight + 1) break; }
    };
    medir();
    const t = setTimeout(medir, 700);
    window.addEventListener("resize", medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir).catch(() => {});
    return () => { clearTimeout(t); window.removeEventListener("resize", medir); };
  }, [ult]);
  return (
    <div className={`gb ${ult || prox ? "ult" : ""}`} role="dialog" aria-modal="true" aria-label="Boas-vindas ao Sallos" id="boas-vindas" onTouchStart={ini} onTouchEnd={fim}>
      <div className="gb-topo">
        <span className="gb-marca"><span className="gb-logo"><IconLogo size={22} /></span>Sallos</span>
        {!ult && !prox && <button type="button" className="bv-pular gb-pular" onClick={() => (rever ? onFim(null) : ir(BV_PASSOS.length))}>{rever ? "Fechar" : "Pular"}</button>}
      </div>
      <Regua i={i} total={total} rotulo={ult ? "Seu jeito de usar" : prox ? "Último passo" : p[1]} />
      {prox ? (
        <div key="prox" className="gb-corpo gb-prox">
          <Titulo antes="Qual é o seu " palavra="próximo plantão" depois="?" />
          <Proximo r={r} muda={muda} falta={falta} seguir={lancar} outro={() => onFim(modo, { plantao: true, guia: { ...r, dia: "", nome: r.nome.trim() } })} />
        </div>
      ) : ult ? (
        <>
          <div key="ult" className="gb-corpo gb-modo" ref={modoRef}>
            <Titulo antes="Como você quer " palavra="começar" depois="?" />
            <ModoEscolha valor={modo} onEscolher={setModo} />
          </div>
          {/* 25/12/2026: a frase fica fora da parte que rola; em tela baixa ela ficava escondida atrás do botão */}
          <p className="gb-nota">Dá para trocar depois, na engrenagem. Nada se perde.</p>
        </>
      ) : (
        <>
          <div key={"d" + i} className={`gb-palco ${dir < 0 ? "volta" : ""}`}><Desenho id={p[0]} /></div>
          <div key={"t" + i} className={`gb-corpo ${dir < 0 ? "volta" : ""}`}>
            {p[6] && <span className="gb-tag">No modo Completo</span>}
            <Titulo antes={p[2]} palavra={p[3]} depois={p[4]} />
            <p>{p[5]}</p>
          </div>
        </>
      )}
      <div className="gb-nav">
        <button type="button" className="gb-voltar" onClick={() => ir(i - 1)} disabled={i === 0}><IconChevronLeft size={18} />Voltar</button>
        {prox
          ? <button type="button" className="btn btn-primary gb-comecar" id="bv-plantao" onClick={lancar}>Continuar<IconChevronRight size={18} /></button>
          : <button type="button" className="btn btn-primary bv-seguir gb-comecar" onClick={seguir}>{fimRever ? "Fechar" : "Continuar"}{!fimRever && <IconChevronRight size={18} />}</button>}
      </div>
      {prox && <div className="gb-links"><button type="button" className="gb-depois" id="bv-cargo" onClick={() => onFim(modo, { plantao: true, cargo: true })}>Tenho cargo fixo</button><button type="button" className="bv-seguir gb-depois" onClick={seguir}>Ver o app primeiro</button></div>}
    </div>
  );
}

export default BoasVindas;
