// Sallos: notícias dos papéis da carteira (fatos relevantes, comunicados ao mercado, avisos e relatórios dos fundos).
// Dados públicos da B3 (os mesmos documentos que as empresas e os fundos mandam para a CVM).
// O celular chama ?t=PETR4,HGLG11 (até 30 códigos) e recebe, para cada código, as notícias dos últimos 20 dias.
// Não recebe nada da pessoa além dos códigos. A resposta de cada empresa ou fundo fica guardada 2 horas na tabela "noticias_b3".
import { createClient } from "npm:@supabase/supabase-js@2";
import { extractText, getDocumentProxy } from "npm:unpdf@3";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sallos-cron", "Content-Type": "application/json" };
const CRON_SEGREDO = Deno.env.get("CRON_SEGREDO") ?? "";
const doAgendador = (req: Request) => CRON_SEGREDO !== "" && req.headers.get("x-sallos-cron") === CRON_SEGREDO;
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
const b64 = (o: unknown) => btoa(JSON.stringify(o));
const ymd = (d: Date) => d.toISOString().slice(0, 10);

type Noticia = { id: string; em: string; tipo: string; titulo: string; url: string; assunto?: string };

// ---- Assunto em poucas palavras (12/12/2026) ----
// Para os fundos imobiliários, o documento público do fnet (B3) é lido e o app mostra o tema no aviso:
// "HGLG11 · Compra de imóvel". Vale o tema que aparece primeiro no texto, depois do título do documento;
// os temas "fracos" (assembleia, aluguel) só valem se nenhum outro aparecer. Sem tema claro, fica sem assunto.
// Os documentos das empresas ficam no site da CVM, que protege a leitura automática: lá não há assunto.
const TEMAS: [RegExp, string, boolean?][] = [
  [/amortiza[çc][aã]o/i, "Amortização de cotas"],
  [/distribui[çc][aã]o de (rendimentos|dividendos)|juros sobre (o )?capital pr[oó]prio|pagamento de (rendimentos|dividendos|proventos)|remunera[çc][aã]o (extraordin[aá]ria )?aos acionistas/i, "Pagamento de rendimentos"],
  [/(elei[çc][aã]o|ren[uú]ncia|nomea[çc][aã]o|substitui[çc][aã]o|sa[ií]da|novo|nova)\b.{0,60}\b(diretor[a]?[ -]presidente|presidente|ceo|diretor[a]? financeir|cfo|diretoria)/i, "Diretoria"],
  [/(substitui[çc][aã]o|ren[uú]ncia|troca|novo|nova)\b.{0,50}\b(gestor[a]?|administrador[a]?)\b/i, "Gestor ou administrador"],
  [/incorpora[çc][aã]o|fus[aã]o|cis[aã]o/i, "Fusão ou incorporação"],
  [/liquida[çc][aã]o (antecipada|do fundo|da classe)/i, "Liquidação do fundo"],
  [/encerramento d[ae] (oferta|distribui)/i, "Fim da oferta de cotas"],
  [/(emiss[aã]o|oferta p[uú]blica|direito de prefer[eê]ncia|subscri[çc][aã]o).{0,40}(cotas|a[çc][oõ]es)/i, "Emissão de cotas"],
  [/recompra/i, "Recompra de ações"],
  [/desdobramento|grupamento/i, "Desdobramento ou grupamento"],
  [/aliena[çc][aã]o d[eo]s? (im[oó]ve|ativo|participa|conjunto|galp|loja|edif)|venda d[eo]s? (im[oó]ve|ativo|participa)|compromisso de venda/i, "Venda de imóvel ou ativo"],
  [/aquisi[çc][aã]o d[eo]s? (im[oó]ve|ativo|participa|galp|loja|edif)|compra d[eo]s? (im[oó]ve|ativo|participa)/i, "Compra de imóvel ou ativo"],
  [/inadimpl|desocupa[çc][aã]o|rescis[aã]o.{0,30}loca/i, "Ocupação e inadimplência", true], // 12/12/2026: nome neutro e "fraco": o texto pode dizer "sem inadimplência"
  [/formador de mercado/i, "Formador de mercado"],
  [/\brating\b/i, "Nota de crédito (rating)"],
  [/proje[çc][oõ]es|guidance/i, "Projeções"],
  [/resultado.{0,30}trimestre|demonstra[çc][oõ]es financeiras/i, "Resultado do trimestre"],
  [/(novo|celebra[çc][aã]o|assinatura|renova[çc][aã]o).{0,30}contrato de loca/i, "Contrato de aluguel", true],
  [/consulta formal|assembleia/i, "Assembleia ou votação", true],
];
function temaDe(txt: string): string {
  let t = String(txt || "").replace(/\s+/g, " ");
  const m = /(fato relevante|comunicado ao mercado|comunicado aos cotistas|aviso aos (cotistas|acionistas))/i.exec(t);
  if (m) t = t.slice(m.index + m[0].length);
  t = t.slice(0, 1800);
  let forte: { i: number; nome: string } | null = null, fraco: { i: number; nome: string } | null = null;
  for (const [re, nome, eFraco] of TEMAS) {
    const x = re.exec(t); if (!x) continue;
    if (eFraco) { if (!fraco || x.index < fraco.i) fraco = { i: x.index, nome }; }
    else if (!forte || x.index < forte.i) forte = { i: x.index, nome };
  }
  return (forte || fraco)?.nome || "";
}
// lê o PDF público do fnet (só a primeira parte do texto). null = não deu para ler agora (tenta de novo depois)
async function assuntoFnet(url: string): Promise<string | null> {
  const id = /[?&]id=(\d+)/.exec(url)?.[1];
  if (!id) return "";
  try {
    const r = await fetch("https://fnet.bmfbovespa.com.br/fnet/publico/exibirDocumento?id=" + id, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) return null;
    if (Number(r.headers.get("content-length") || 0) > 6 * 1024 * 1024) return ""; // documento grande demais: fica sem assunto
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length > 6 * 1024 * 1024) return "";
    if (String.fromCharCode(...b.slice(0, 4)) !== "%PDF") return ""; // documento sem visualização pública
    const pdf = await getDocumentProxy(b);
    const { text } = await extractText(pdf, { mergePages: true });
    return temaDe(String(text).slice(0, 6000));
  } catch (_e) { return null; }
}
// só o que interessa a quem tem o papel; o resto (atas, apresentações, políticas internas) fica de fora
const TIPOS: [RegExp, string][] = [
  [/fato relevante/i, "Fato relevante"],
  [/comunicado/i, "Comunicado ao mercado"],
  [/aviso aos (acionistas|cotistas)/i, "Aviso aos investidores"],
  [/relat[oó]rio gerencial/i, "Relatório gerencial"],
];

let ultimo = ""; // como a B3 respondeu na última busca (para ?diag=1)
async function daB3(raiz: string): Promise<Noticia[] | null> {
  const hoje = new Date(), ini = new Date(Date.now() - 20 * 864e5);
  const url = "https://sistemaswebb3-listados.b3.com.br/listedCompaniesProxy/CompanyCall/GetListedHeadLines/" +
    b64({ agency: "18", dateInitial: ymd(ini), dateFinal: ymd(hoje), issuingCompany: raiz });
  // 08/12/2026: a B3 às vezes não responde; sem limite de tempo a função ficava presa até o Supabase derrubar (erro 546)
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", Accept: "application/json, text/plain, */*", Referer: "https://sistemaswebb3-listados.b3.com.br/" } });
  const txt = await r.text();
  ultimo = r.status + " " + txt.length + "B";
  if (!r.ok) return null;
  // a B3 manda a lista como texto dentro de texto ("[{...}]" entre aspas): lê duas vezes
  let j: unknown = null; try { j = JSON.parse(txt); if (typeof j === "string") j = JSON.parse(j); } catch (_e) { return null; }
  if (!Array.isArray(j)) return null;
  const out: Noticia[] = [], vistos = new Set<string>();
  for (const x of j as Record<string, string>[]) {
    const h = String(x.headline || "").replace(/\s+/g, " ").trim();
    // a busca da B3 é por começo de nome (PETR também traz PETROLINA): fica só com o que é desta empresa ou fundo
    if (!new RegExp("\\(" + raiz + "(-|\\))").test(h)) continue;
    const partes = h.split(" - ");
    const cat = (partes.length >= 3 ? partes[partes.length - 2] : partes[0].replace(/^.*\)\s*/, "")).trim();
    const tipo = TIPOS.find(([re]) => re.test(cat));
    if (!tipo) continue;
    const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})/.exec(String(x.dateTime || ""));
    if (!m) continue;
    const em = `${m[3]}-${m[2]}-${m[1]}T${m[4]}:00-03:00`;
    const chave = tipo[1] + "|" + em.slice(0, 10); // a B3 repete o mesmo documento com "(N)": fica um por tipo e dia
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const link = String(x.url || "");
    out.push({ id: String(x.id || chave), em, tipo: tipo[1], titulo: cat, url: /^https:\/\/(www\.rad\.cvm\.gov\.br|fnet\.bmfbovespa\.com\.br)\//.test(link) ? link : "" });
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return resp("ok");
  const u = new URL(req.url);
  const tks = [...new Set((u.searchParams.get("t") || "").toUpperCase().split(",").map((t) => t.replace(/[^A-Z0-9]/g, "")).filter((t) => /^(?=\d{0,3}[A-Z])[A-Z0-9]{4}\d{1,2}$/.test(t)))].slice(0, 30);
  if (!tks.length) return resp({ erro: "informe ?t=PETR4,HGLG11" }, 400);
  // diagnóstico: busca direto na B3, sem guardar, e diz quanto tempo levou (12/12/2026: só com o segredo das tarefas)
  if (u.searchParams.get("diag") === "1" && doAgendador(req)) { const t0 = Date.now(); let l: Noticia[] | null = null, erro = ""; try { l = await daB3(tks[0].slice(0, 4)); } catch (e) { erro = String(e); } return resp({ b3: ultimo, ms: Date.now() - t0, itens: l ? l.length : null, erro }); }
  const raizes = [...new Set(tks.map((t) => t.slice(0, 4)))];
  const { data: guardados } = await sb.from("noticias_b3").select("raiz,dados,em").in("raiz", raizes);
  const porRaiz: Record<string, Noticia[]> = {};
  const velhos: string[] = [];
  for (const g of guardados || []) { porRaiz[g.raiz] = g.dados || []; if (Date.now() - new Date(g.em).getTime() > 2 * 3600e3) velhos.push(g.raiz); }
  // 12/12/2026: raiz que nunca foi guardada só vai à B3 se algum papel dela existe de verdade (histórico de preços ou cotações);
  // assim ninguém gasta o limite por hora com código inventado
  const nuncaVistas = raizes.filter((r) => !porRaiz[r]);
  const reais = new Set<string>();
  if (nuncaVistas.length) {
    const cods = tks.filter((t) => nuncaVistas.includes(t.slice(0, 4)));
    const [{ data: h1 }, { data: h2 }] = await Promise.all([sb.from("precos_hist").select("ticker").in("ticker", cods).order("data", { ascending: false }).limit(200), sb.from("cotacoes").select("ticker").in("ticker", cods)]);
    [...(h1 ?? []), ...(h2 ?? [])].forEach((x) => reais.add(String(x.ticker).slice(0, 4)));
  }
  const faltam = nuncaVistas.filter((r) => reais.has(r)).concat(velhos);
  // limite de buscas novas na B3: no máximo 300 por hora (o resto recebe o que já está guardado)
  const { count } = await sb.from("noticias_b3").select("raiz", { count: "exact", head: true }).gte("em", new Date(Date.now() - 3600e3).toISOString());
  let folga = Math.max(0, 300 - (count ?? 0));
  for (let k = 0; k < faltam.length && folga > 0; k += 5) {
    const lote = faltam.slice(k, k + 5).slice(0, folga);
    folga -= lote.length;
    await Promise.all(lote.map(async (r) => {
      try {
        const l = await daB3(r);
        if (!l) return; // a B3 falhou: segue com o que já estava guardado
        // o assunto já lido antes continua (não lê o mesmo documento de novo)
        const antes = new Map((porRaiz[r] || []).map((n) => [n.id, n.assunto]));
        l.forEach((n) => { const a = antes.get(n.id); if (typeof a === "string") n.assunto = a; });
        porRaiz[r] = l;
        await sb.from("noticias_b3").upsert({ raiz: r, dados: l, em: new Date().toISOString() });
      } catch (_e) { /* a B3 não respondeu a tempo: segue com o que já estava guardado */ }
    }));
  }
  // assunto dos documentos novos dos fundos (até 6 por chamada, dos últimos 6 dias), guardado junto
  const limiteDias = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const pendentes: [string, Noticia][] = [];
  for (const r of raizes) for (const n of porRaiz[r] || []) {
    if (typeof n.assunto === "string" || n.em.slice(0, 10) < limiteDias) continue;
    if (n.tipo === "Relatório gerencial") { n.assunto = "Relatório do mês"; if (!pendentes.some(([x]) => x === r)) pendentes.push([r, n]); continue; }
    if (/^https:\/\/fnet\.bmfbovespa\.com\.br\//.test(n.url)) pendentes.push([r, n]);
  }
  const lerAgora = pendentes.filter(([, n]) => typeof n.assunto !== "string").slice(0, 6);
  await Promise.all(lerAgora.map(async ([, n]) => { const a = await assuntoFnet(n.url); if (a !== null) n.assunto = a; }));
  const mudou = [...new Set(pendentes.map(([r]) => r))];
  await Promise.all(mudou.map((r) => sb.from("noticias_b3").update({ dados: porRaiz[r] }).eq("raiz", r)));
  const itens: Record<string, Noticia[]> = {};
  for (const t of tks) itens[t] = porRaiz[t.slice(0, 4)] || [];
  return resp({ itens });
});
