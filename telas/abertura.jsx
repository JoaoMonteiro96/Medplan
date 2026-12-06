// BoasVindas: tela separada do app.jsx, baixada só quando a pessoa abre. Edite aqui.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { IconCalendar, IconTrending, IconPlus, IconCheck, IconUpload, IconTarget, IconLogo, ModoEscolha, IconSol, IconBusca, IconArrowIn } from "../app.jsx";

// desenhos do guia de abertura: mini telas do próprio app (dados fictícios)
function BvIlu({ tipo }) {
  const it = (cor, ic, nome, sub, valor, botao, ok) => (
    <div className="bvi-it"><i style={{ background: cor + "22", color: cor }}>{ic}</i><span><b>{nome}</b><small>{sub}</small></span><span className="bvi-dir">{valor && <b className="mono">{valor}</b>}{botao && <em className={ok ? "ok" : ""}><IconCheck size={12} />{botao}</em>}</span></div>
  );
  const linha = (k, v, cor) => <div className="bvi-campo"><span>{k}</span><b className="mono" style={cor ? { color: cor } : null}>{v}</b></div>;
  if (tipo === "plantao") return (
    <div className="bvi">
      <div className="bvi-card">
        <div className="bvi-tit">Novo plantão</div>
        {linha("Onde", "Hospital Central")}{linha("Quando", "Sábado")}{linha("Quanto", "R$ 1.500,00")}
        <div className="bvi-turno"><i className="on">SD 7h às 19h</i><i>SN 19h às 7h</i></div>
        <div className="bvi-dias">{["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <i key={i} className={i === 6 ? "on" : ""}>{d}</i>)}<small>Fixo, todo sábado</small></div>
      </div>
      <span className="bvi-mais" aria-hidden="true"><IconPlus size={24} color="#fff" /></span>
    </div>
  );
  if (tipo === "recebi") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Para receber <b className="mono">R$ 2.880,00</b></div>
      {it("#2563EB", <IconArrowIn size={16} />, "UPA Norte", "plantão de 05/11", "R$ 1.380,00", "Recebido", true)}
      <div className="bvi-it"><i style={{ background: "#16A34A22", color: "#16A34A" }}><IconArrowIn size={16} /></i><span><b>Hospital Central</b><small className="bvi-atr">atrasado desde 08/11</small></span><span className="bvi-dir"><b className="mono">R$ 1.500,00</b></span></div>
      <div className="bvi-bts"><em className="cob">Cobrar no WhatsApp</em><em><IconCheck size={12} />Sim</em></div>
    </div></div>
  );
  if (tipo === "contas") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">O caminho do dinheiro</div>
      <div className="bvi-passo"><i>1</i><span>Caiu na conta</span><b className="mono" style={{ color: "#15803D" }}>R$ 32.400</b></div>
      <div className="bvi-passo"><i>2</i><span>Pagou as contas</span><b className="mono">R$ 14.700</b></div>
      <div className="bvi-passo"><i>3</i><span>Investiu da sobra</span><b className="mono" style={{ color: "#1D4ED8" }}>R$ 9.000</b></div>
      <div className="bvi-passo fim"><i>4</i><span>Ainda livre</span><b className="mono">R$ 8.700</b></div>
      <div className="bvi-barra" aria-hidden="true"><i style={{ width: "45%", background: "#F59E0B" }} /><i style={{ width: "28%", background: "#2563EB" }} /><i style={{ width: "27%", background: "#16A34A" }} /></div>
    </div></div>
  );
  if (tipo === "resumo") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Como foi <b>outubro</b></div>
      <div className="bvi-dois"><div><small>Entrou</small><b className="mono" style={{ color: "#15803D" }}>R$ 31.800</b></div><div><small>Contas</small><b className="mono">R$ 14.200</b></div></div>
      <div className="bvi-dois"><div><small>Investiu</small><b className="mono">R$ 9.000</b></div><div><small>Sobrou</small><b className="mono" style={{ color: "#15803D" }}>R$ 8.600</b></div></div>
      <div className="bvi-dica"><IconTrending size={15} />Hospital Central pagou melhor: R$ 125/h</div>
    </div></div>
  );
  if (tipo === "calendario") {
    const tom = { 3: "in", 6: "in2", 9: "out", 12: "in", 15: "out2", 19: "in2", 22: "in", 25: "out", 28: "in" };
    return (
      <div className="bvi"><div className="bvi-card">
        <div className="bvi-tit">Novembro <b className="mono" style={{ color: "#15803D" }}>+ R$ 36.915</b></div>
        <div className="bvi-cal">
          {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={"w" + i} className="w">{d}</span>)}
          {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => <span key={d} className={`${tom[d] || ""} ${d === 22 ? "hj" : ""} ${d >= 24 && d <= 27 ? "fer" : ""}`}>{d}</span>)}
        </div>
        <div className="bvi-leg"><span><i className="in" />entrou mais</span><span><i className="out" />saiu mais</span><span><i className="fer" />férias</span></div>
      </div></div>
    );
  }
  if (tipo === "ferias") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit"><span className="bvi-tit-ic"><IconSol size={16} />Férias</span><b className="mono">20/12 a 05/01</b></div>
      {linha("Plantões para passar", "4")}
      {linha("Deixa de receber", "R$ 5.440,00", "#B91C1C")}
      {linha("Sobra em janeiro", "R$ 3.120,00")}
      <div className="bvi-dica"><IconCheck size={15} />As contas de janeiro continuam pagas</div>
    </div></div>
  );
  if (tipo === "vale") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Vale a pena? <b className="mono">R$ 1.600 · 12h</b></div>
      <div className="bvi-dois"><div><small>Entra na conta</small><b className="mono">R$ 1.360,00</b></div><div><small>Por hora</small><b className="mono">R$ 113,33</b></div></div>
      <div className="bvi-barra"><span>Este plantão</span><i style={{ width: "92%", background: "#16A34A" }} /></div>
      <div className="bvi-barra"><span>Sua média</span><i style={{ width: "80%", background: "#94A3B8" }} /></div>
      <div className="bvi-dica"><IconTrending size={15} />Paga 15% a mais por hora que a sua média</div>
    </div></div>
  );
  if (tipo === "metas") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Viagem em família <b className="mono">62%</b></div>
      <div className="bvi-prog"><i style={{ width: "62%" }} /></div>
      <div className="bvi-sub mono">R$ 18.600 de R$ 30.000</div>
      {linha("Hospital Central", "9 plantões")}{linha("UPA Norte", "12 plantões")}
      <div className="bvi-dica"><IconTarget size={15} />2 plantões por mês até junho</div>
    </div></div>
  );
  if (tipo === "impostos") return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Impostos <b className="mono">novembro</b></div>
      {linha("Separe para o imposto", "R$ 2.180,00")}
      {it("#B45309", <IconCalendar size={16} />, "Guia de imposto", "vence 20/12", "R$ 1.430,00")}
      {linha("Imposto de renda", "+ R$ 3.200 de volta", "#15803D")}
    </div></div>
  );
  return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Carteira <b className="mono" style={{ color: "#15803D" }}>▲ 12,4% no ano</b></div>
      <div className="bvi-grande mono">R$ 184.320,00</div>
      <svg className="bvi-graf" viewBox="0 0 200 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 38 L20 35 L40 36 L60 30 L80 31 L100 25 L120 22 L140 24 L160 15 L180 12 L200 6" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <div className="bvi-ind"><span><small>P/VP</small><b className="mono">0,89</b></span><span><small>Rendimento 12m</small><b className="mono">9,2%</b></span><span><small>Gráfico</small><b className="mono">5 anos</b></span></div>
      {it("#334155", <IconUpload size={16} />, "Nota da corretora", "PDF, print ou planilha", null, "Importar")}
    </div></div>
  );
}

function BvIluAjuda() {
  return (
    <div className="bvi"><div className="bvi-card">
      <div className="bvi-tit">Ajuda</div>
      <div className="bvi-busca"><IconBusca size={14} />Procurar: férias, imposto...</div>
      {["Como lanço um plantão?", "Como cobro um hospital que atrasou?", "Quanto devo separar para o imposto?"].map((q, k) => <div key={q} className={`bvi-q ${k === 0 ? "on" : ""}`}><b>{q}</b>{k === 0 && <small><i>1</i>Toque no + e escolha Plantão</small>}</div>)}
    </div></div>
  );
}

const BV_PASSOS = [
  ["plantao", "Lance seus plantões", "Toque no + e diga onde, quando e quanto. Escolha SD (de dia) ou SN (à noite). Plantão fixo você lança uma vez; para mudar o valor ou apagar, toque nele no calendário.", "dois"],
  ["recebi", "Marque quando o dinheiro cair", "A tela Hoje mostra o que já devia ter caído na conta. Caiu? Toque em Sim. Atrasou? Toque em Cobrar e a mensagem vai pronta pelo WhatsApp para o financeiro do hospital.", "dois"],
  ["contas", "Para onde foi o dinheiro", "Cadastre as contas fixas uma vez; elas voltam todo mês. A tela Hoje mostra o caminho: o que caiu, o que pagou, quanto investiu da sobra e quanto ainda está livre.", "dois"],
  ["resumo", "Como foi o mês", "Nos primeiros dias de cada mês, a tela Hoje mostra quanto entrou, quanto saiu, quanto sobrou e qual hospital pagou melhor por hora.", "dois"],
  ["calendario", "O mês inteiro no calendário", "Cada dia mostra plantões, recebimentos e contas. Verde: entrou mais. Vermelho: saiu mais. Anote também seus eventos, e arraste para o lado para trocar de mês.", "dois"],
  ["ferias", "Planeje suas férias", "No calendário, toque em Férias e escolha o período. O app mostra os plantões para passar, quanto você deixa de receber e se as contas continuam pagas.", "dois"],
  ["vale", "Vale a pena esse plantão?", "Digite o valor oferecido e as horas. O app mostra quanto entra, quanto dá por hora e compara com a sua média.", "dois"],
  ["metas", "Metas contadas em plantões", "Diga quanto quer juntar e até quando. O app mostra quantos plantões em cada hospital pagam a meta.", "dois"],
  ["impostos", "Impostos sem susto", "No Simples, o app mostra quanto separar de cada recebimento. No Completo, também avisa as guias, lembra das notas para emitir e estima o imposto de renda.", "dois"],
  ["invest", "Investimentos com análise completa", "Ações, fundos, renda fixa, exterior e bitcoin com preço atualizado no pregão. Toque num ativo para ver os indicadores e o gráfico de 5 anos. Importe a nota da corretora em vez de digitar.", "completo"],
  ["ajuda", "Ficou com dúvida?", "Toque no ponto de interrogação no topo. A Ajuda tem o passo a passo de cada parte do app e uma busca.", "dois"],
];

function BoasVindas({ onFim, rever = false }) {
  const [i, setI] = useState(0);
  const [modo, setModo] = useState("simples");
  const ult = !rever && i === BV_PASSOS.length;
  useEffect(() => { const k = (e) => { if (e.key === "ArrowRight" && !ult) setI((x) => x + 1); if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1)); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [ult]);
  const passo = BV_PASSOS[i] || [];
  return (
    <div className="bv" role="dialog" aria-modal="true" aria-label="Boas-vindas ao Sallos" id="boas-vindas">
      <div className={`bv-box ${ult ? "ult" : ""}`}>
        <div className="bv-arte">
          <div className="bv-topo">
            <span className="bv-marca"><span className="bv-logo"><IconLogo size={26} /></span><span className="bv-nome">Sa<span>ll</span>os</span></span>
            {!ult && <button type="button" className="bv-pular" onClick={() => (rever ? onFim(null) : setI(BV_PASSOS.length))}>{rever ? "Fechar" : "Pular"}</button>}
          </div>
          {!ult && <div key={i} className="bv-ilu">{passo[0] === "ajuda" ? <BvIluAjuda /> : <BvIlu tipo={passo[0]} />}</div>}
        </div>
        <div className="bv-txt">
          <div className="bv-pontos" aria-hidden="true">{Array.from({ length: BV_PASSOS.length + (rever ? 0 : 1) }, (_, n) => <i key={n} className={n === i ? "on" : ""} />)}</div>
          {ult ? (
            <div key="ult" className="bv-corpo">
              <h2>Qual modo combina com você?</h2>
              <p>Comece pelo Simples se quer só organizar plantões e contas. Escolha o Completo se também investe ou cuida dos impostos da sua empresa.</p>
              <ModoEscolha valor={modo} onEscolher={setModo} />
              <div className="bv-troca"><i aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg></i><span><b>Dá para trocar quando quiser.</b> Toque na engrenagem, em Modo do app. Nenhum dado se perde.</span></div>
            </div>
          ) : (
            <div key={i} className="bv-corpo"><span className={`bv-tag ${passo[3]}`}>{passo[3] === "completo" ? "Só no modo Completo" : "Nos modos Simples e Completo"}</span><h2>{passo[1]}</h2><p>{passo[2]}</p></div>
          )}
          <div className="bv-acoes">
            {i > 0 ? <button type="button" className="btn btn-ghost" onClick={() => setI(i - 1)}>Voltar</button> : <span />}
            <button type="button" className="btn btn-primary bv-seguir" onClick={() => (ult ? onFim(modo) : rever && i === BV_PASSOS.length - 1 ? onFim(null) : setI(i + 1))}>{ult ? "Começar" : rever && i === BV_PASSOS.length - 1 ? "Fechar" : "Continuar"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BoasVindas;
