// Treino "Toque guiado" (23/12/2026, modelo escolhido pelo João): ensina a lançar um plantão em 7 toques, em cima das telas de verdade do app.
// A tela escurece, só o lugar certo fica aceso e o balão diz o que fazer. Hospitais de exemplo; nada é salvo (quem cuida disso é o App, estado "treino").
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useVoltar } from "../app.jsx";

const visivel = (s) => [...document.querySelectorAll(s)].find((e) => !e.closest("#saidas") && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden");
const CSS = `
.tr{position:fixed;inset:0;z-index:2147483000;overflow:hidden;font-family:"Inter",sans-serif;color:#0F172A;animation:trEntra .25s ease both;touch-action:none}
.tr-alvo{position:absolute;padding:0;border:0;background:none;cursor:pointer;box-shadow:0 0 0 3px #D4F871,0 0 0 9999px rgba(6,24,16,.68);transition:left .28s,top .28s,width .28s,height .28s;outline:none}
.tr-alvo>i{position:absolute;inset:-3px;border-radius:inherit;border:3px solid #D4F871;pointer-events:none;animation:trPulsa 1.5s ease-out 4}
.tr-alvo:focus-visible{outline:3px solid #fff;outline-offset:5px}
.tr-in{position:absolute;inset:0;outline:none}
.tr-veu{position:absolute;inset:0;background:rgba(6,24,16,.68)}
.tr.erro .tr-alvo{animation:trErro .4s}
.tr-bal{position:absolute;width:min(330px,calc(100vw - 28px));background:#fff;border-radius:18px;padding:15px 17px 8px;box-shadow:0 14px 34px -10px rgba(0,0,0,.5);font-size:15px;line-height:1.4;transition:left .28s,top .28s,bottom .28s}
.tr-bal>i{position:absolute;width:16px;height:16px;margin-left:-8px;background:#fff;border-radius:3px;transform:rotate(45deg)}
.tr-bal.cima>i{bottom:-6px}.tr-bal.baixo>i{top:-6px}
.tr-bal b{display:block;font-family:"Manrope","Inter",sans-serif;font-size:18px;line-height:1.25;font-weight:700;letter-spacing:-.01em;margin-bottom:3px}
.tr-pe{display:flex;align-items:center;justify-content:space-between;margin-top:4px;font-size:13px;color:#64748B}
.tr-pe button{min-height:40px;padding:0 4px 0 16px;border:0;background:none;font:600 14px "Inter",sans-serif;color:#475569;cursor:pointer}
.tr-bal.fim{padding-bottom:16px}.tr-fim{display:flex;gap:8px;margin-top:14px}
.tr-fim button{flex:1 1 auto;min-height:46px;padding:0 12px;border-radius:14px;border:0;background:#15803D;color:#fff;font:600 15px "Inter",sans-serif;cursor:pointer}
.tr-fim button+button{flex:0 0 auto;background:#fff;color:#334155;box-shadow:inset 0 0 0 1px #CBD5E1}
.tr-bal button:focus-visible{outline:2px solid #15803D;outline-offset:2px}
@keyframes trEntra{from{opacity:0}}@keyframes trPulsa{from{transform:scale(1);opacity:.85}to{transform:scale(1.2);opacity:0}}@keyframes trErro{30%{transform:scale(1.12)}60%{transform:scale(.97)}}
@media(prefers-reduced-motion:reduce){.tr,.tr *,.tr *::after{animation:none!important;transition:none!important}}
`;

export default function Treino({ dias, lancou, onFim }) {
  const [i, setI] = useState(0), [r, setR] = useState(null), [erro, setErro] = useState(false);
  const bt = useRef(null), sai = useRef(onFim); sai.current = onFim;
  const n = (d) => Number(d.slice(8));
  const P = [
    [".dk-novo, .dsb-new, .fab2", "Toque no botão verde", "É por ele que tudo começa."],
    ['.add-sheet [data-add="plantao"]', "Escolha Plantão", "Cargo fixo fica logo abaixo."],
    [`#lancar-sheet [data-local="UPA Norte"]`, "Onde é o plantão?", "Toque em UPA Norte."],
    ['#lancar-sheet [data-turno="SN"]', "Qual turno?", "Toque em SN, o plantão da noite."],
    [`#lancar-sheet [data-dia="${dias[0]}"]`, "Que dia?", `Toque no ${n(dias[0])}.`],
    [`#lancar-sheet [data-dia="${dias[1]}"]`, "Tem mais? Marque junto", `Toque também no ${n(dias[1])}.`],
    ["#lancar-sheet #lz-ir", "Agora é só lançar", "Toque em Lançar."],
  ];
  const fim = i >= P.length;
  useVoltar(true, () => sai.current());
  useEffect(() => { const k = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); sai.current(); } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); }, []);

  // acha o lugar do toque e acompanha (a janela abre deslizando); fora da vista, rola até ele
  useLayoutEffect(() => {
    setR(null); let rolou = false, ant = "";
    if (fim) { const c = document.querySelector(".cal-cell.fut .cal-tag, .cal-cell .cal-tag"); const alvo = [...document.querySelectorAll(".cal-cell")].find((x) => Number((x.querySelector(".cal-day-num") || {}).textContent) === n(dias[0])) || c; const t = setTimeout(() => { const a = alvo && alvo.getBoundingClientRect(); if (a && a.bottom > window.innerHeight - 110) window.scrollBy({ top: a.bottom - window.innerHeight + 200 }); }, 350); return () => clearTimeout(t); }
    const ver = () => {
      const e = visivel(P[i][0]); if (!e) return;
      const b = e.getBoundingClientRect(), topo = document.elementsFromPoint(b.x + b.width / 2, b.y + b.height / 2).find((x) => !x.closest(".tr"));
      if (!rolou && !(topo && (e.contains(topo) || topo.contains(e)))) { rolou = true; e.scrollIntoView({ block: "center", inline: "center" }); return; }
      // o que aparece de verdade: cartão que passa da borda da tela é aceso só até a borda
      const x = Math.max(6, b.x), dir = Math.min(document.documentElement.clientWidth - 6, b.right), dia = !!e.dataset.dia, q = Math.min(b.width, b.height);
      const k = (dia ? [b.x + (b.width - q) / 2, b.y + (b.height - q) / 2, q, q] : [x, b.y, dir - x, b.height]).map(Math.round), s = k.join(); // dia do calendário: círculo
      if (s === ant) { setR((v) => (v && v.s === s ? v : { s, k, raio: dia ? "50%" : getComputedStyle(e).borderRadius })); } ant = s; // só acende quando o lugar parou de se mexer
    };
    ver(); const t = setInterval(ver, 90); window.addEventListener("resize", ver);
    return () => { clearInterval(t); window.removeEventListener("resize", ver); };
  }, [i]);
  useEffect(() => { if (r && bt.current) bt.current.focus({ preventScroll: true }); }, [!!r, i]);

  const tocar = () => { const e = visivel(P[i][0]); if (!e || !r) return; setErro(false); e.click(); setI(i + 1); };
  const fora = () => { if (fim || !r) return; setErro(false); requestAnimationFrame(() => setErro(true)); };
  const W = document.documentElement.clientWidth, H = window.innerHeight, L = Math.min(330, W - 28);
  const c = r && r.k, meio = c ? c[0] + c[2] / 2 : 0, cima = c ? c[1] + c[3] / 2 > H / 2 : false, esq = Math.max(14, Math.min(meio - L / 2, W - L - 14));
  return (
    <div className={`tr ${erro ? "erro" : ""}`} id="treino" onClick={fora}>
      <div className="tr-in" role="dialog" aria-modal="true" aria-label="Treino: lançar um plantão">
      <style>{CSS}</style>
      {!fim && !c && <div className="tr-veu" />}
      {!fim && c && <>
        <button ref={bt} type="button" className="tr-alvo" aria-label={P[i][1] + ". " + P[i][2]} style={{ left: c[0] - 4, top: c[1] - 4, width: c[2] + 8, height: c[3] + 8, borderRadius: `calc(${r.raio.split(" ")[0]} + 4px)` }} onClick={(e) => { e.stopPropagation(); tocar(); }}><i key={i} aria-hidden="true" /></button>
        <div className={`tr-bal ${cima ? "cima" : "baixo"}`} style={{ left: esq, ...(cima ? { bottom: H - c[1] + 20 } : { top: c[1] + c[3] + 20 }) }} onClick={(e) => e.stopPropagation()}>
          <i style={{ left: Math.max(22, Math.min(meio - esq, L - 22)) }} />
          <div aria-live="polite"><b>{P[i][1]}</b>{P[i][2]}</div>
          <div className="tr-pe"><span>{i + 1} de {P.length}</span><button type="button" id="tr-pular" onClick={() => onFim()}>Pular</button></div>
        </div>
      </>}
      {fim && lancou && (
        <div className="tr-bal fim" style={{ left: (W - L) / 2, top: W < 1100 ? 52 : 76 }} onClick={(e) => e.stopPropagation()}>
          <b>Pronto, está na agenda</b>Foi só um treino: nada ficou salvo.
          <div className="tr-fim"><button type="button" id="tr-meu" onClick={() => onFim("lancar")}>Lançar o meu agora</button><button type="button" id="tr-fechar" onClick={() => onFim()}>Fechar</button></div>
        </div>
      )}
      </div>
    </div>
  );
}
