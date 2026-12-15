// BoasVindas: guia de abertura (tela separada do app.jsx, baixada só quando a pessoa abre). Edite aqui.
// Refeito em 15/12/2026 a pedido do João: tela cheia, desenho grande em cima, título curto com uma palavra
// sublinhada, uma frase só e, embaixo, bolinhas com setas. Estilos em app.jsx (bloco "guia de abertura", classes gb-*).
import React, { useState, useEffect, useRef } from "react";
import { IconCheck, IconLogo, ModoEscolha, IconChevronLeft, IconChevronRight, IconTrending } from "../app.jsx";

const Mic = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /></svg>;
const Zap = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 16.8L2 22l5.3-1.2A11 11 0 0 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-3.1.7.7-3-.2-.3A9 9 0 1 1 12 20.5Z" /></svg>;
const Logo = () => <span className="gbi-logo"><IconLogo size={16} /></span>;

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
    const hosp = { 2: "a", 5: "b", 9: "a", 12: "b", 16: "a", 19: "a", 20: "b", 23: "a", 26: "b", 30: "a" };
    return (
      <div className="gbi">
        <div className="gbi-card gbi-cal" style={{ "--d": 0 }}>
          <div className="gbi-cal-top"><b>Dezembro</b><span><i className="a" />Hospital Central <i className="b" />UPA Norte</span></div>
          <div className="gbi-cal-g">
            {["S", "T", "Q", "Q", "S", "S", "D"].map((d, k) => <span key={"w" + k} className="w">{d}</span>)}
            {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => <span key={d} className={`${hosp[d] || ""} ${d === 15 ? "hj" : ""}`}>{d}</span>)}
          </div>
        </div>
        <div className="gbi-card gbi-flut gbi-plt" style={{ "--d": 1 }}>
          <span className="gbi-dot a" /><span><b>Sáb 19 · SD 7h às 19h</b><small>Hospital Central</small></span><b className="mono">R$ 1.500</b>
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
        <div className="gbi-lin"><span><b>Hospital Central</b><small className="gbi-amar">atrasou 6 dias</small></span><em className="gbi-cob">Cobrar</em></div>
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
  return (
    <div className="gbi">
      <div className="gbi-card" style={{ "--d": 0 }}>
        <small className="gbi-rot">Separe para o imposto</small>
        <div className="gbi-grande mono">R$ 2.180</div>
        <div className="gbi-lin"><span><b>Guia do imposto</b><small>vence 20/12</small></span><em className="gbi-cob ok">Paguei</em></div>
      </div>
      <div className="gbi-card gbi-flut" style={{ "--d": 1 }}>
        <small className="gbi-rot">Sua carteira</small>
        <div className="gbi-lin"><b className="mono gbi-med">R$ 184.320</b><span className="gbi-sobe">▲ 12,4%</span></div>
        <svg className="gbi-graf" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 L25 31 L50 32 L75 25 L100 26 L125 19 L150 20 L175 10 L200 5" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
}

// [id, antes, palavra sublinhada, depois, frase, só no Completo]
const BV_PASSOS = [
  ["cal", "Seus plantões no ", "calendário", "", "Toque no dia e escolha o hospital. O valor do último plantão já vem pronto."],
  ["receber", "Saiba quando o dinheiro ", "cai", "", "Caiu? Toque em Sim. Atrasou? A cobrança vai pronta pelo WhatsApp."],
  ["contas", "Nenhuma conta ", "esquecida", "", "Cadastre uma vez. De manhã o celular avisa o que vence no dia."],
  ["saldo", "Quanto ", "sobra", " de verdade", "O que caiu, menos o que você pagou. Num número só, todo dia."],
  ["voz", "Fale e o Sallos ", "lança", "", "Segure o botão + e diga o que aconteceu. Você confere antes de salvar."],
  ["completo", "Imposto e ", "investimentos", "", "Quanto separar para o imposto e sua carteira com o preço do dia.", true],
];

function Titulo({ antes, palavra, depois }) {
  return (
    <h2>{antes}<em>{palavra}<svg className="gb-risco" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M4 9.5 C 48 4, 120 3, 196 6.5" /></svg></em>{depois}</h2>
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
  return (
    <div className={`gb ${ult ? "ult" : ""}`} role="dialog" aria-modal="true" aria-label="Boas-vindas ao Sallos" id="boas-vindas" onTouchStart={ini} onTouchEnd={fim}>
      <div className="gb-topo">
        <span className="gb-marca"><span className="gb-logo"><IconLogo size={20} /></span>Sallos</span>
        {!ult && <button type="button" className="bv-pular gb-pular" onClick={() => (rever ? onFim(null) : ir(BV_PASSOS.length))}>{rever ? "Fechar" : "Pular"}</button>}
      </div>
      {ult ? (
        <div key="ult" className="gb-corpo gb-modo">
          <Titulo antes="Como você quer " palavra="começar" depois="?" />
          <p>Simples para plantões e contas. Completo se também investe ou cuida do imposto da sua empresa.</p>
          <ModoEscolha valor={modo} onEscolher={setModo} />
          <p className="gb-nota">Dá para trocar depois, na engrenagem. Nada se perde.</p>
        </div>
      ) : (
        <>
          <div key={"d" + i} className={`gb-palco ${dir < 0 ? "volta" : ""}`}><Desenho id={p[0]} /></div>
          <div key={"t" + i} className={`gb-corpo ${dir < 0 ? "volta" : ""}`}>
            {p[5] && <span className="gb-tag">No modo Completo</span>}
            <Titulo antes={p[1]} palavra={p[2]} depois={p[3]} />
            <p>{p[4]}</p>
          </div>
        </>
      )}
      <div className="gb-nav">
        <button type="button" className="gb-seta" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Voltar"><IconChevronLeft size={22} /></button>
        <div className="gb-pontos" aria-label={`Passo ${i + 1} de ${total}`}>{Array.from({ length: total }, (_, n) => <button key={n} type="button" className={n === i ? "on" : ""} onClick={() => ir(n)} aria-label={`Ir para o passo ${n + 1}`} />)}</div>
        {ult || fimRever
          ? <button type="button" className="btn btn-primary bv-seguir gb-comecar" onClick={seguir}>{ult ? "Começar" : "Fechar"}</button>
          : <button type="button" className="gb-seta prox bv-seguir" onClick={seguir} aria-label="Próximo"><IconChevronRight size={22} /></button>}
      </div>
    </div>
  );
}

export default BoasVindas;
