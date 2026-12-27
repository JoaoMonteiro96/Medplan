// Retrospectiva: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { MONTHS_PT, fmtBRL, IconChevronLeft, IconX, fmtInt, MES_LETRA, fmtRedondo, registrarUso, useVoltar, CONVITE_LINK, O_QUE_E } from "../app.jsx";

// imagem para compartilhar (1080×1350): o mesmo cartão da última tela
function retroImagem(r, comValores) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 1080, 1350); gr.addColorStop(0, "#0A3326"); gr.addColorStop(1, "#11684C"); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = "rgba(255,255,255,0.05)"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 1080; x += 54) { g.moveTo(x, 0); g.lineTo(x, 1350); } for (let y = 0; y <= 1350; y += 54) { g.moveTo(0, y); g.lineTo(1080, y); } g.stroke();
  const F = (w, px) => `${w} ${px}px Manrope, Inter, sans-serif`, M = 84, W = 1080 - 2 * M;
  const caixa = (x, y, w, h, rr, cor) => { g.fillStyle = cor; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rr) : g.rect(x, y, w, h); g.fill(); };
  g.fillStyle = "#A7F3D0"; g.font = F(800, 34); g.fillText("MEU " + r.ano + " EM PLANTÕES", M, 150);
  g.fillStyle = "#fff"; g.font = F(800, 250); g.fillText(fmtInt(r.plantoes), M - 8, 390);
  g.font = F(700, 54); g.fillText(r.plantoes === 1 ? "plantão" : "plantões", M, 470);
  // barras dos meses (só a altura, sem números)
  const top = 540, alt = 250, max = Math.max(1, ...r.meses.map((x) => x.plantoes)), bw = W / 12;
  r.meses.forEach((x, i) => {
    const hb = x.plantoes ? Math.max(10, (x.plantoes / max) * alt) : 6, destaque = r.mesPl && x.m === r.mesPl.m;
    caixa(M + i * bw + 8, top + alt - hb, bw - 16, hb, 10, destaque ? "#6EE7B7" : x.futuro ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.28)");
    g.fillStyle = destaque ? "#6EE7B7" : "rgba(255,255,255,0.6)"; g.font = F(700, 28); g.textAlign = "center"; g.fillText(MES_LETRA[i], M + i * bw + bw / 2, top + alt + 46); g.textAlign = "left";
  });
  const tiles = [[fmtInt(r.horas) + " h", "de trabalho"], [fmtInt(r.dias), r.dias === 1 ? "dia de plantão" : "dias de plantão"], [String(r.nLocais), r.nLocais === 1 ? "hospital" : "hospitais"]];
  const ty = 900, tw = (W - 2 * 24) / 3;
  tiles.forEach(([v, t], i) => { const x = M + i * (tw + 24); caixa(x, ty, tw, 170, 28, "rgba(255,255,255,0.1)"); g.fillStyle = "#fff"; g.font = F(800, 62); g.fillText(v, x + 30, ty + 88); g.fillStyle = "rgba(255,255,255,0.72)"; g.font = F(600, 28); g.fillText(t, x + 30, ty + 134); });
  if (comValores) { caixa(M, 1100, W, 110, 28, "rgba(0,0,0,0.18)"); g.fillStyle = "rgba(255,255,255,0.75)"; g.font = F(600, 30); g.fillText("Ganhei, já sem imposto", M + 30, 1165); g.fillStyle = "#fff"; g.font = F(800, 46); g.textAlign = "right"; g.fillText(fmtRedondo(r.entrou).replace(/ /g, " "), M + W - 30, 1170); g.textAlign = "left"; }
  // 27/12/2026: a imagem diz o que é o app (quem recebe não conhece o Sallos) e o texto que vai junto leva o link do convite
  g.fillStyle = "#fff"; g.font = F(800, 42); g.fillText("Sallos", M, 1268); g.fillStyle = "#A7F3D0"; g.font = F(600, 30); g.textAlign = "right"; g.fillText("sallos.com.br", M + W, 1266); g.textAlign = "left";
  g.fillStyle = "rgba(255,255,255,0.78)"; g.font = F(500, 28); g.fillText(O_QUE_E + " Feito por médicos.", M, 1314);
  return new Promise((ok) => c.toBlob((b) => ok(b), "image/jpeg", 0.92));
}

function RtBarras({ meses, chave, destaque, fmt }) {
  const max = Math.max(1, ...meses.map((x) => x[chave] || 0));
  return (
    <div className="rt-bars" aria-hidden="true">
      {meses.map((x, i) => {
        const v = x[chave] || 0, on = destaque != null && x.m === destaque;
        return (
          <div key={i} className={`rt-bar ${on ? "on" : ""} ${x.futuro ? "fut" : ""}`} style={{ "--d": i * 45 }}>
            {on && fmt && <span className="rt-bar-v mono">{fmt(v)}</span>}
            <i style={{ height: v ? Math.max(6, (v / max) * 100) + "%" : "4px" }} />
            <b>{MES_LETRA[i]}</b>
          </div>
        );
      })}
    </div>
  );
}

function Retrospectiva({ r, simples, onClose }) {
  useVoltar(true, onClose);
  const [i, setI] = useState(0), [comValores, setComValores] = useState(false), [msg, setMsg] = useState(""), [prev, setPrev] = useState("");
  const pctContas = r.entrou > 0 ? Math.min(100, (r.contas / r.entrou) * 100) : 0, pctInv = !simples && r.entrou > 0 ? Math.min(100 - pctContas, (r.investiu / r.entrou) * 100) : 0, pctSob = Math.max(0, 100 - pctContas - pctInv);
  const maxH = r.hosp.length ? r.hosp[0].net : 1;
  const telas = [
    { k: "abre" },
    r.plantoes > 0 && { k: "plantoes" },
    r.entrou > 0 && { k: "entrou" },
    r.hosp.length > 0 && { k: "hospital" },
    r.entrou > 0 && { k: "contas" },
    !simples && (r.investiu > 0 || r.patFim > 0) && { k: "invest" },
    r.plantoes > 0 && { k: "fim" },
  ].filter(Boolean);
  const T = telas[Math.min(i, telas.length - 1)], ult = i >= telas.length - 1;
  const ir = (d) => setI((x) => Math.max(0, Math.min(telas.length - 1, x + d)));
  useEffect(() => { const k = (e) => { if (e.key === "ArrowRight") ir(1); if (e.key === "ArrowLeft") ir(-1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [telas.length]);
  // prévia da imagem: a mesma que vai ser compartilhada
  useEffect(() => {
    if (!T || T.k !== "fim") return; let vivo = true, url = "";
    retroImagem(r, comValores).then((b) => { if (!vivo || !b) return; url = URL.createObjectURL(b); setPrev(url); }).catch(() => {});
    return () => { vivo = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [T && T.k, comValores]);
  const compartilhar = async () => {
    setMsg("");
    try {
      const b = await retroImagem(r, comValores); const nome = `meu-${r.ano}-sallos.jpg`;
      const f = typeof File !== "undefined" ? new File([b], nome, { type: "image/jpeg" }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: `Meu ${r.ano} em plantões, organizado no Sallos. ${O_QUE_E} Feito por médicos. Convite: ${CONVITE_LINK}` }); registrarUso("_m:retro-share"); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setMsg("Imagem salva"); registrarUso("_m:retro-share");
    } catch (e) { if (e && e.name !== "AbortError") setMsg("Não deu para gerar a imagem"); }
  };
  const Tile = ({ v, t }) => <div className="rt-tile"><b className="mono">{v}</b><span>{t}</span></div>;
  return (
    <div className="rt" id="retro" role="dialog" aria-label={`Seu ${r.ano} no Sallos`}>
      <div className="rt-top">
        <div className="rt-barras">{telas.map((_, j) => <span key={j} className={j <= i ? "on" : ""} />)}</div>
        <button type="button" className="rt-x" aria-label="Fechar" onClick={onClose}><IconX size={20} /></button>
      </div>
      <div className="rt-corpo" key={T.k} data-tela={T.k}>
        {T.k === "abre" && <>
          <div className="rt-kick">Retrospectiva</div>
          <div className="rt-ano mono">{r.ano}</div>
          <h2 className="rt-h">Seu ano no Sallos</h2>
          <p className="rt-p">Plantões, ganhos, contas{simples ? "" : " e investimentos"}{r.ate < 11 ? `, de janeiro a ${MONTHS_PT[r.ate].toLowerCase()}` : ""}.</p>
          <RtBarras meses={r.meses} chave="plantoes" />
        </>}
        {T.k === "plantoes" && <>
          <div className="rt-kick">Plantões</div>
          <div className="rt-big mono">{fmtInt(r.plantoes)}</div>
          <h2 className="rt-h">{r.plantoes === 1 ? "plantão" : "plantões"} em {r.ano}</h2>
          <RtBarras meses={r.meses} chave="plantoes" destaque={r.mesPl && r.mesPl.m} />
          {r.mesPl && <p className="rt-nota">Mês mais puxado: <b>{MONTHS_PT[r.mesPl.m].toLowerCase()}</b>, com {r.mesPl.plantoes} plantões</p>}
          <div className="rt-tiles"><Tile v={fmtInt(r.horas) + " h"} t="de trabalho" /><Tile v={fmtInt(r.dias)} t={r.dias === 1 ? "dia" : "dias"} /><Tile v={r.nLocais} t={r.nLocais === 1 ? "hospital" : "hospitais"} /></div>
        </>}
        {T.k === "entrou" && <>
          <div className="rt-kick">Seus ganhos</div>
          <div className="rt-big mono valor">{fmtRedondo(r.entrou)}</div>
          <h2 className="rt-h">já sem imposto{r.ate === new Date().getMonth() && r.ano === new Date().getFullYear() ? ", contando o que ainda cai este mês" : ""}</h2>
          <RtBarras meses={r.meses} chave="net" destaque={r.mesNet && r.mesNet.m} />
          <div className="rt-tiles dois">{r.mesNet && <Tile v={fmtRedondo(r.mesNet.net)} t={`${MONTHS_PT[r.mesNet.m].toLowerCase()}, seu melhor mês`} />}<Tile v={fmtRedondo(r.mediaMes)} t="média por mês" /></div>
        </>}
        {T.k === "hospital" && <>
          <div className="rt-kick">Onde você trabalhou</div>
          <h2 className="rt-h grande"><span style={{ color: "#6EE7B7" }}>{r.hosp[0].nome}</span> foi quem mais pagou</h2>
          <div className="rt-rank">
            {r.hosp.slice(0, 4).map((x, j) => (
              <div key={x.id} className={`rt-rk ${j === 0 ? "top" : ""}`}>
                <div className="rt-rk-l"><span className="rt-rk-n mono">{j + 1}</span><b>{x.nome}</b><em className="mono">{fmtRedondo(x.net)}</em></div>
                <div className="rt-rk-bar"><i style={{ width: Math.max(4, (x.net / maxH) * 100) + "%", background: x.cor || "#6EE7B7" }} /></div>
                <small>{fmtInt(x.turnos)} {x.turnos === 1 ? "plantão" : "plantões"} · {fmtInt(x.hours)} h · <span className="mono">{fmtBRL(x.hora)}</span>/h</small>
              </div>
            ))}
          </div>
          {r.topHora && r.topHora.id !== r.hosp[0].id && <p className="rt-nota">Melhor valor por hora: <b>{r.topHora.nome}</b>, <span className="mono">{fmtBRL(r.topHora.hora)}</span>/h</p>}
        </>}
        {T.k === "contas" && <>
          <div className="rt-kick">Para onde foi o dinheiro</div>
          <div className="rt-big mono">{fmtInt(r.nContas)}</div>
          <h2 className="rt-h">contas pagas no ano</h2>
          <div className="rt-split" aria-hidden="true"><i className="c" style={{ width: pctContas + "%" }} />{pctInv > 0 && <i className="v" style={{ width: pctInv + "%" }} />}<i className="s" style={{ width: pctSob + "%" }} /></div>
          <div className="rt-leg">
            <div><span className="c" />Contas<b className="mono">{fmtRedondo(r.contas)}</b><em>{Math.round(pctContas)}%</em></div>
            {!simples && <div><span className="v" />Investido<b className="mono">{fmtRedondo(r.investiu)}</b><em>{Math.round(pctInv)}%</em></div>}
            <div><span className="s" />{r.sobra >= 0 ? "Sobrou" : "Faltou"}<b className="mono">{fmtRedondo(r.sobra)}</b><em>{Math.round(pctSob)}%</em></div>
          </div>
        </>}
        {T.k === "invest" && <>
          <div className="rt-kick">Investimentos</div>
          <div className="rt-big mono valor">{fmtRedondo(r.investiu)}</div>
          <h2 className="rt-h">investidos em {r.ano}</h2>
          <div className="rt-tiles dois">{r.patFim > 0 && <Tile v={fmtRedondo(r.patFim)} t="carteira hoje" />}{r.cresceu != null && <Tile v={(r.cresceu >= 0 ? "+" : "") + fmtRedondo(r.cresceu)} t="a carteira mudou no ano" />}</div>
        </>}
        {T.k === "fim" && <>
          <div className="rt-kick">Compartilhe</div>
          <h2 className="rt-h">Seu ano numa imagem</h2>
          <div className="rt-prev">{prev ? <img src={prev} alt={`Imagem do seu ${r.ano}`} /> : <div className="rt-prev-v" />}</div>
          <label className="rt-tog"><input type="checkbox" checked={comValores} onChange={(e) => setComValores(e.target.checked)} /><span>Mostrar quanto ganhei</span></label>
          {msg && <div className="rt-msg">{msg}</div>}
        </>}
      </div>
      <div className="rt-nav">
        <button type="button" className="rt-ant" onClick={() => ir(-1)} disabled={i === 0} aria-label="Anterior"><IconChevronLeft size={20} /></button>
        {ult ? (T.k === "fim" ? <button type="button" className="rt-prox claro" id="retro-share" onClick={compartilhar}>Compartilhar imagem</button> : <button type="button" className="rt-prox" onClick={onClose}>Fechar</button>)
          : <button type="button" className="rt-prox" id="retro-prox" onClick={() => ir(1)}>{i === 0 ? "Começar" : "Continuar"}</button>}
      </div>
    </div>
  );
}

export default Retrospectiva;
