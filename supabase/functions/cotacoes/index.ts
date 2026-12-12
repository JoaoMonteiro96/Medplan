// Sallos: central de cotações. Busca na brapi os ativos que os usuários têm e grava na tabela "cotacoes".
// O token fica no segredo BRAPI_TOKEN (Edge Functions > Secrets). Plano Pro (29/11/2026): até 20 ativos por
// pedido e cada ativo é buscado no máximo a cada 5 minutos durante o pregão (fora dele, a cada 14 horas),
// então chamar várias vezes não gasta o limite da brapi.
import { createClient } from "npm:@supabase/supabase-js@2";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const TOKEN = Deno.env.get("BRAPI_TOKEN") ?? "";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sallos-cron", "Content-Type": "application/json" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });

// pregão da B3, em horário de Brasília (UTC-3)
function pregao() {
  const d = new Date(Date.now() - 3 * 3600e3);
  const dia = d.getUTCDay(), min = d.getUTCHours() * 60 + d.getUTCMinutes();
  return dia >= 1 && dia <= 5 && min >= 590 && min <= 1125;
}

// Senha das tarefas automáticas: o agendador do Supabase manda o cabeçalho x-sallos-cron com o valor do
// segredo CRON_SEGREDO (guardado no painel, em Edge Functions). Sem esse segredo, a função aceita qualquer
// chamada, para nada parar durante a troca.
const CRON_SEGREDO = Deno.env.get("CRON_SEGREDO") ?? "";
const doAgendador = (req: Request) => CRON_SEGREDO !== "" && !!CRON_SEGREDO && req.headers.get("x-sallos-cron") === CRON_SEGREDO; // sem segredo no painel, ninguém passa (09/12/2026)
// quem chama pelo app precisa estar logado (o app manda o login da pessoa)
async function logado(req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt || jwt.startsWith("sb_")) return false;
  try { const { data } = await sb.auth.getUser(jwt); return !!data?.user; } catch (_e) { return false; }
}
// 10/12/2026: cada preço lido no pregão também vai para cotacoes_dia (gráfico do dia de cada papel no app);
// apaga o que tem mais de 3 dias. Se a tabela ainda não existir, só segue.
async function guardarDia(linhas: Record<string, unknown>[]) {
  try {
    await sb.from("cotacoes_dia").upsert(linhas.map((l) => ({ ticker: l.ticker, em: l.atualizado, preco: l.preco })));
    if (Math.random() < 0.05) await sb.from("cotacoes_dia").delete().lt("em", new Date(Date.now() - 3 * 864e5).toISOString());
  } catch (_e) { /* sem a tabela */ }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return resp("ok");
  if (!doAgendador(req) && !(await logado(req))) return resp({ erro: "sem permissão" }, 401);
  if (!TOKEN) return resp({ erro: "Falta o segredo BRAPI_TOKEN" }, 500);
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  // 12/12/2026: lê os pedidos em páginas (a leitura simples parava nas primeiras 1.000 linhas e papéis ficavam sem atualizar)
  const vistos = new Set<string>();
  for (let de = 0; de < 60000; de += 1000) {
    const { data: ped } = await sb.from("cotacoes_pedidos").select("ticker").gte("visto_em", desde).order("ticker").range(de, de + 999);
    (ped ?? []).forEach((r) => vistos.add(r.ticker as string));
    if (!ped || ped.length < 1000) break;
  }
  const todos = [...vistos];
  const quando = new Map<string, number>();
  for (let de = 0; de < 20000; de += 1000) {
    const { data: ex } = await sb.from("cotacoes").select("ticker,atualizado").order("ticker").range(de, de + 999);
    (ex ?? []).forEach((r) => quando.set(r.ticker as string, new Date(r.atualizado as string).getTime()));
    if (!ex || ex.length < 1000) break;
  }
  // códigos que a brapi recusou nos últimos 7 dias não são tentados de novo (ninguém gasta a cota com código inventado)
  const recusados = new Set<string>();
  try {
    const { data: rec } = await sb.from("cotacoes_recusados").select("ticker").gte("em", new Date(Date.now() - 7 * 864e5).toISOString()).limit(5000);
    (rec ?? []).forEach((r) => recusados.add(r.ticker as string));
  } catch (_e) { /* sem a tabela */ }
  const agora = Date.now(), aberto = pregao();
  const velho = (t: string) => !quando.has(t) || agora - quando.get(t)! > (aberto ? 4.5 : 14 * 60) * 60e3;
  const validos = todos.filter((t) => /^[A-Z0-9]{4,6}$/.test(t) && !recusados.has(t)).filter(velho);
  // primeiro os papéis que já têm preço (os mais atrasados na frente); código nunca visto: no máximo 40 por rodada
  const conhecidos = validos.filter((t) => quando.has(t)).sort((a, b) => quando.get(a)! - quando.get(b)!);
  const novos = validos.filter((t) => !quando.has(t)).slice(0, 40);
  const alvo = [...conhecidos.slice(0, 1960), ...novos];
  const recusar = async (ts: string[]) => { if (!ts.length) return; try { await sb.from("cotacoes_recusados").upsert(ts.map((t) => ({ ticker: t, em: new Date().toISOString() }))); } catch (_e) { /* sem a tabela */ } };
  const feitos: string[] = [], falhas: string[] = [];
  const POR_PEDIDO = 20; // plano Pro: até 20 ativos por pedido
  for (let i = 0; i < alvo.length; i += POR_PEDIDO) {
    const lote = alvo.slice(i, i + POR_PEDIDO);
    try {
      const r = await fetch("https://brapi.dev/api/quote/" + lote.map(encodeURIComponent).join(","), { headers: { Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(12000) });
      if (r.status === 429) { falhas.push(...lote.map((t) => t + " (limite)")); break; }
      const j = await r.json().catch(() => null);
      const linhas: Record<string, unknown>[] = [];
      for (const x of (j?.results ?? []) as Record<string, unknown>[]) {
        const t = String(x.symbol || "").toUpperCase(), p = Number(x.regularMarketPrice), ant = Number(x.regularMarketPreviousClose); // anterior = fechamento do pregão anterior
        if (lote.includes(t) && p > 0) { linhas.push({ ticker: t, preco: Math.round(p * 100) / 100, anterior: ant > 0 ? Math.round(ant * 100) / 100 : null, atualizado: new Date().toISOString() }); feitos.push(t); }
      }
      if (linhas.length) await sb.from("cotacoes").upsert(linhas);
      if (linhas.length && aberto) await guardarDia(linhas);
      // um código que a brapi não conhece derruba o pedido todo: busca os do lote um por um
      if (!r.ok && lote.length > 1) {
        for (const t of lote) {
          if (feitos.includes(t)) continue;
          const r1 = await fetch("https://brapi.dev/api/quote/" + encodeURIComponent(t), { headers: { Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(8000) });
          const x = (await r1.json().catch(() => null))?.results?.[0];
          const p = Number(x?.regularMarketPrice), ant = Number(x?.regularMarketPreviousClose);
          if (r1.ok && p > 0) { const l1 = { ticker: t, preco: Math.round(p * 100) / 100, anterior: ant > 0 ? Math.round(ant * 100) / 100 : null, atualizado: new Date().toISOString() }; await sb.from("cotacoes").upsert(l1); if (aberto) await guardarDia([l1]); feitos.push(t); }
          else { falhas.push(t); if (r1.status === 404 || (r1.status === 400 && !quando.has(t))) await recusar([t]); }
        }
      } else lote.filter((t) => !feitos.includes(t)).forEach((t) => falhas.push(t));
    } catch (_e) { falhas.push(...lote); }
  }
  return resp({ pedidos: todos.length, atualizados: feitos.length, falhas, pregao: aberto });
});
