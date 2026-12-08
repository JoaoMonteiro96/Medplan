// Sallos: notícias dos papéis da carteira (fatos relevantes, comunicados ao mercado, avisos e relatórios dos fundos).
// Dados públicos da B3 (os mesmos documentos que as empresas e os fundos mandam para a CVM).
// O celular chama ?t=PETR4,HGLG11 (até 30 códigos) e recebe, para cada código, as notícias dos últimos 20 dias.
// Não recebe nada da pessoa além dos códigos. A resposta de cada empresa ou fundo fica guardada 2 horas na tabela "noticias_b3".
import { createClient } from "npm:@supabase/supabase-js@2";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
const b64 = (o: unknown) => btoa(JSON.stringify(o));
const ymd = (d: Date) => d.toISOString().slice(0, 10);

type Noticia = { id: string; em: string; tipo: string; titulo: string; url: string };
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
  const tks = [...new Set((u.searchParams.get("t") || "").toUpperCase().split(",").map((t) => t.replace(/[^A-Z0-9]/g, "")).filter((t) => /^[A-Z]{4}\d{1,2}$/.test(t)))].slice(0, 30);
  if (!tks.length) return resp({ erro: "informe ?t=PETR4,HGLG11" }, 400);
  // diagnóstico: busca direto na B3, sem guardar, e diz quanto tempo levou
  if (u.searchParams.get("diag") === "1") { const t0 = Date.now(); let l: Noticia[] | null = null, erro = ""; try { l = await daB3(tks[0].slice(0, 4)); } catch (e) { erro = String(e); } return resp({ b3: ultimo, ms: Date.now() - t0, itens: l ? l.length : null, erro }); }
  const raizes = [...new Set(tks.map((t) => t.slice(0, 4)))];
  const { data: guardados } = await sb.from("noticias_b3").select("raiz,dados,em").in("raiz", raizes);
  const porRaiz: Record<string, Noticia[]> = {};
  const velhos: string[] = [];
  for (const g of guardados || []) { porRaiz[g.raiz] = g.dados || []; if (Date.now() - new Date(g.em).getTime() > 2 * 3600e3) velhos.push(g.raiz); }
  const faltam = raizes.filter((r) => !porRaiz[r]).concat(velhos);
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
        porRaiz[r] = l;
        await sb.from("noticias_b3").upsert({ raiz: r, dados: l, em: new Date().toISOString() });
      } catch (_e) { /* a B3 não respondeu a tempo: segue com o que já estava guardado */ }
    }));
  }
  const itens: Record<string, Noticia[]> = {};
  for (const t of tks) itens[t] = porRaiz[t.slice(0, 4)] || [];
  return resp({ itens });
});
