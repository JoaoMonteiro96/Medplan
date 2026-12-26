// BoasVindas: guia de abertura (tela separada do app.jsx, baixada só quando a pessoa abre). Edite aqui.
// Refeito em 15/12/2026 a pedido do João: tela cheia, régua do plantão (07h às 19h) no topo, desenho grande,
// título com marca-texto, uma frase só e, embaixo, Voltar e Continuar. Estilos em app.jsx (bloco "guia de abertura", classes gb-*).
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { IconCheck, IconLogo, ModoEscolha, IconChevronLeft, IconChevronRight, IconTrending } from "../app.jsx";

const Mic = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /></svg>;
const Zap = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 16.8L2 22l5.3-1.2A11 11 0 0 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-3.1.7.7-3-.2-.3A9 9 0 1 1 12 20.5Z" /></svg>;
const Lua = () => <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>;
const Logo = () => <span className="gbi-logo"><IconLogo size={26} /></span>;

// anel simples para o desenho do saldo
function Anel({ pct, cor, nome, valor }) {
  const r = 22, c = 2 * Math.PI * r;
  return (
    <div className="gbi-anel">
      <svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="7" /><circle className="gbi-anel-v" cx="29" cy="29" r={r} fill="none" stroke={cor} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 29 29)" /></svg>
      <small>{nome}</small><b className="mono">{valor}</b>
    </div>
  );
}

// desenhos: pedaços das telas de verdade, com dados fictícios
function Desenho({ id }) {
  if (id === "cal") {
    // igual ao calendário do celular (19/12/2026): etiqueta com a sigla do hospital na cor dele, lua à noite, "24" no plantão de 24h, e a faixa do dinheiro do dia
    const SIG = { h1: "HC", h2: "UPA", h3: "HSL" };
    const pl = { 1: ["h1", "24"], 3: ["h1", ""], 5: ["h2", ""], 6: ["h3", "n"], 8: ["h1", ""], 10: ["h1", "n"], 11: ["h2", ""], 12: ["h3", ""], 15: ["h1", ""], 16: ["h2", "n"], 17: ["h1", ""], 18: ["h2", ""], 20: ["h3", "n"], 22: ["h1", ""], 24: ["h2", ""], 29: ["h1", "24"] };
    const din = { 1: "in", 2: "out", 3: "in", 5: "in", 8: "in", 10: "in", 13: "out", 15: "prev", 16: "prev", 17: "prev", 18: "prev", 20: "prev", 21: "outp", 22: "prev", 24: "prev", 25: "outp", 29: "prev" };
    return (
      <div className="gbi">
        <div className="gbi-card gbi-cal" style={{ "--d": 0 }}>
          <div className="gbi-cal-top"><b>Dezembro</b></div>
          <div className="gbi-cal-g">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, k) => <span key={"w" + k} className="w">{d}</span>)}
            <span className="v" /><span className="v" />
            {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => (
              <span key={d} className={`c ${d === 15 ? "hj" : ""}`}>
                <b>{d}</b>
                {pl[d] && <i className={"gbi-tg " + pl[d][0]}>{SIG[pl[d][0]]}{pl[d][1] === "n" ? <Lua /> : pl[d][1] === "24" ? <u>24</u> : null}</i>}
                {din[d] && <em className={din[d]} />}
              </span>
            ))}
          </div>
          <div className="gbi-leg"><span><em className="in" />entrou</span><span><em className="out" />contas</span><span><em className="prev" />previsto</span></div>
        </div>
        <div className="gbi-card gbi-flut gbi-dia" style={{ "--d": 1 }}>
          <small className="gbi-rot">Sábado, 5</small>
          <div className="gbi-lin"><span className="gbi-l1"><i className="gbi-tg h2">UPA</i><b>Plantão UPA Norte</b></span><small>SD · 12h</small></div>
          <div className="gbi-lin"><span className="gbi-l1"><b>Caiu: Hospital Central</b></span><b className="mono gbi-mais">+ R$ 5.000</b></div>
          <div className="gbi-lin"><span className="gbi-l1"><b>Pagar: aluguel</b></span><b className="mono gbi-menos">− R$ 2.500</b></div>
        </div>
      </div>
    );
  }
  if (id === "receber") return (
    <div className="gbi">
      <div className="gbi-card" style={{ "--d": 0 }}>
        <small className="gbi-rot">Caiu na conta?</small>
        <div className="gbi-lin"><span><b>UPA Norte</b><small>plantão de 05/12</small></span><b className="mono">R$ 1.380</b></div>
        <div className="gbi-bts"><em>Ainda não</em><em className="sim"><IconCheck size={13} />Sim</em></div>
      </div>
      <div className="gbi-card gbi-flut gbi-atr" style={{ "--d": 1 }}>
        <small className="gbi-rot">Quem me deve</small>
        <div className="gbi-lin"><span><b>Hospital Central</b><small className="gbi-amar">atrasado há 6 dias</small></span><em className="gbi-cob">Cobrar</em></div>
      </div>
      <div className="gbi-zap gbi-flut" style={{ "--d": 2 }}><Zap /><span>Olá! O plantão de 02/12 ainda não caiu. Consegue ver para mim?</span></div>
    </div>
  );
  if (id === "contas") return (
    <div className="gbi">
      <div className="gbi-card gbi-aviso" style={{ "--d": 0 }}>
        <Logo /><span><b>2 contas para pagar hoje</b><small>Luz e internet · toque para ver</small></span><small className="gbi-hora">07:00</small>
      </div>
      <div className="gbi-card gbi-flut" style={{ "--d": 1 }}>
        <small className="gbi-rot">Contas de dezembro</small>
        {[["Aluguel", "pago", 1], ["Luz", "vence hoje", 0], ["Internet", "vence hoje", 0], ["Condomínio", "22/12", 0]].map(([n, s, ok]) => (
          <div key={n} className="gbi-lin conta"><i className={`gbi-circ ${ok ? "ok" : ""}`}>{ok ? <IconCheck size={12} /> : null}</i><span><b className={ok ? "feito" : ""}>{n}</b><small className={s === "vence hoje" ? "gbi-amar" : ""}>{s}</small></span></div>
        ))}
      </div>
    </div>
  );
  if (id === "saldo") return (
    <div className="gbi">
      <div className="gbi-card gbi-saldo" style={{ "--d": 0 }}>
        <small className="gbi-rot">Saldo em caixa</small>
        <div className="gbi-grande mono">R$ 12.480</div>
        <div className="gbi-aneis">
          <Anel pct={0.72} cor="#16A34A" nome="Recebi" valor="R$ 14.720" />
          <Anel pct={0.6} cor="#F59E0B" nome="Paguei" valor="R$ 5.279" />
          <Anel pct={0.4} cor="#2563EB" nome="Investi" valor="R$ 3.000" />
        </div>
      </div>
      <div className="gbi-card gbi-flut gbi-mini" style={{ "--d": 1 }}><IconTrending size={15} /><span>Sobrou <b className="mono">R$ 6.441</b> em dezembro</span></div>
    </div>
  );
  if (id === "voz") return (
    <div className="gbi">
      <div className="gbi-fala" style={{ "--d": 0 }}><i><Mic /></i><span>“plantão sábado no Hospital Central”</span></div>
      <div className="gbi-card gbi-flut" style={{ "--d": 1 }}>
        <small className="gbi-rot">Plantão novo</small>
        <div className="gbi-lin"><span><b>Hospital Central</b><small>Sáb 19/12 · SD 7h às 19h</small></span><b className="mono">R$ 1.500</b></div>
        <div className="gbi-bts"><em>Mudar</em><em className="sim"><IconCheck size={13} />Confirmar</em></div>
      </div>
    </div>
  );
  if (id === "imposto") return (
    <div className="gbi">
      <div className="gbi-card" style={{ "--d": 0 }}>
        <small className="gbi-rot">Separe para o imposto</small>
        <div className="gbi-grande mono">R$ 2.180</div>
        <div className="gbi-sub">de R$ 14.720 que caiu em dezembro</div>
      </div>
      <div className="gbi-card gbi-flut" style={{ "--d": 1 }}>
        <small className="gbi-rot">Guias para pagar</small>
        <div className="gbi-lin"><span><b>Imposto da empresa</b><small>vence 20/12 · R$ 2.180</small></span><em className="gbi-cob ok">Paguei</em></div>
        <div className="gbi-lin"><span><b>Contador</b><small>vence 10/12</small></span><b className="mono">R$ 450</b></div>
      </div>
    </div>
  );
  const papeis = [["PETR4", "+ R$ 86", "+1,8%", 1, "M0 18 L12 16 L24 17 L36 12 L48 13 L60 8 L72 9 L84 4"], ["HGLG11", "+ R$ 41", "+0,6%", 1, "M0 14 L12 15 L24 12 L36 13 L48 10 L60 11 L72 9 L84 8"], ["ITUB4", "− R$ 23", "−0,4%", 0, "M0 6 L12 8 L24 7 L36 11 L48 10 L60 13 L72 12 L84 15"], ["MXRF11", "+ R$ 9", "+0,3%", 1, "M0 13 L12 12 L24 14 L36 11 L48 12 L60 10 L72 11 L84 9"]];
  return (
    <div className="gbi">
      <div className="gbi-card gbi-inv" style={{ "--d": 0 }}>
        <div className="gbi-inv-top"><span><small className="gbi-rot">Sua carteira hoje</small><b className="mono gbi-med">+ R$ 1.240</b> <span className="gbi-pill">+0,7%</span></span></div>
        <div className="gbi-vivo"><i />atualizado às 14:35 · a cada 5 min</div>
        {papeis.map(([t, v, p, sobe, d]) => (
          <div key={t} className="gbi-papel">
            <span className="gbi-tk">{t.slice(0, 2)}<img src={"logos/" + t + ".svg"} alt="" width="30" height="30" onError={(e) => { e.currentTarget.style.display = "none"; }} /></span>
            <b>{t}</b>
            <svg viewBox="0 0 84 20" aria-hidden="true"><path d={d} fill="none" stroke={sobe ? "#16A34A" : "#DC2626"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className="gbi-pv"><b className="mono">{v}</b><span className={"gbi-pill " + (sobe ? "" : "neg")}>{p}</span></span>
          </div>
        ))}
      </div>
      <div className="gbi-card gbi-flut gbi-mini2" style={{ "--d": 1 }}>
        <span><small>Desde a compra</small><b className="mono gbi-sobe">▲ 12,4%</b></span>
        <span><small>Dividendos no mês</small><b className="mono">R$ 842</b></span>
      </div>
    </div>
  );
}

// 25/12/2026 (pedido do João): de 7 telas para 3, mais a escolha do modo. Vem logo depois da conta e termina no 1º plantão.
// [id, onde fica no app, antes, destaque, depois, frase, só no Completo]
// 15/12/2026 (2ª versão): o João achou a primeira "copiada" do app de exemplo. A cara agora é do Sallos:
// "passagem de plantão" com a régua de 07h a 19h no topo, texto à esquerda, marca-texto verde e a voz de quem dá plantão.
const BV_PASSOS = [
  ["cal", "Agenda", "Escala e dinheiro na ", "mesma folha", "", "Plantão, pagamento e conta, cada um no seu dia. Sem caderninho."],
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

function BoasVindas({ onFim, rever = false }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [modo, setModo] = useState("simples");
  const total = BV_PASSOS.length + (rever ? 0 : 1);
  const ult = !rever && i === BV_PASSOS.length;
  const fimRever = rever && i === BV_PASSOS.length - 1;
  const ir = (n) => { if (n < 0 || n >= total) return; setDir(n > i ? 1 : -1); setI(n); };
  const seguir = () => (ult ? onFim(modo) : fimRever ? onFim(null) : ir(i + 1));
  useEffect(() => { const k = (e) => { if (e.key === "ArrowRight" && !ult) seguir(); if (e.key === "ArrowLeft") ir(i - 1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  // arrastar o dedo para o lado troca de tela
  const toque = useRef(null);
  const ini = (e) => { const t = e.touches[0]; toque.current = { x: t.clientX, y: t.clientY }; };
  const fim = (e) => { const a = toque.current; toque.current = null; if (!a) return; const t = e.changedTouches[0]; const dx = t.clientX - a.x, dy = t.clientY - a.y; if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return; if (dx < 0 && !ult) seguir(); if (dx > 0) ir(i - 1); };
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
    <div className={`gb ${ult ? "ult" : ""}`} role="dialog" aria-modal="true" aria-label="Boas-vindas ao Sallos" id="boas-vindas" onTouchStart={ini} onTouchEnd={fim}>
      <div className="gb-topo">
        <span className="gb-marca"><span className="gb-logo"><IconLogo size={22} /></span>Sallos</span>
        {!ult && <button type="button" className="bv-pular gb-pular" onClick={() => (rever ? onFim(null) : ir(BV_PASSOS.length))}>{rever ? "Fechar" : "Pular"}</button>}
      </div>
      <Regua i={i} total={total} rotulo={ult ? "Último passo" : p[1]} />
      {ult ? (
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
        {ult
          ? <button type="button" className="btn btn-primary gb-comecar" id="bv-plantao" onClick={() => onFim(modo, { plantao: true })}>Lançar meu 1º plantão</button>
          : <button type="button" className="btn btn-primary bv-seguir gb-comecar" onClick={seguir}>{fimRever ? "Fechar" : "Continuar"}{!fimRever && <IconChevronRight size={18} />}</button>}
      </div>
      {ult && <button type="button" className="bv-seguir gb-depois" onClick={seguir}>Ver o app primeiro</button>}
    </div>
  );
}

export default BoasVindas;
