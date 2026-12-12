// Sallos: resumo da manhã no iPhone (e reforço no Android). Às 7h de Brasília o agendador chama esta função,
// que manda um "toque" (Web Push) para cada celular inscrito. O toque não leva dado nenhum da pessoa:
// o próprio celular monta o resumo com a lista que já guarda (service-worker.js, evento "push").
// As chaves do Web Push (VAPID) são criadas pela própria função na primeira vez e ficam na tabela push_chaves,
// que ninguém de fora lê. Ninguém precisa digitar segredo.
// GET ?chave=1  -> devolve a chave pública (o app usa para se inscrever)
// POST (agendador, cabeçalho x-sallos-cron) -> manda o toque para todos
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

function chaveAdmin(): string {
  const velha = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (velha) return velha;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = Object.values(j)[0]; if (typeof v === "string") return v; } catch (_e) { /* */ }
  return "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveAdmin(), { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sallos-cron", "Content-Type": "application/json" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
const CRON_SEGREDO = Deno.env.get("CRON_SEGREDO") ?? "";
const doAgendador = (req: Request) => CRON_SEGREDO !== "" && !!CRON_SEGREDO && req.headers.get("x-sallos-cron") === CRON_SEGREDO; // sem segredo no painel, ninguém passa (09/12/2026)

async function chaves(): Promise<{ publica: string; privada: string }> {
  const { data } = await sb.from("push_chaves").select("publica,privada").eq("id", 1).maybeSingle();
  if (data?.publica && data?.privada) return data as { publica: string; privada: string };
  const k = webpush.generateVAPIDKeys();
  await sb.from("push_chaves").upsert({ id: 1, publica: k.publicKey, privada: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  const { data: d2 } = await sb.from("push_chaves").select("publica,privada").eq("id", 1).single(); // se dois chamaram juntos, vale a que ficou
  return d2 as { publica: string; privada: string };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return resp("ok");
  const url = new URL(req.url);
  if (req.method === "GET" && url.searchParams.get("chave")) {
    const k = await chaves();
    return new Response(JSON.stringify({ publica: k.publica }), { headers: { ...cors, "Cache-Control": "public, max-age=3600" } });
  }
  if (req.method !== "POST" || !doAgendador(req)) return resp({ erro: "sem permissão" }, 401);
  const k = await chaves();
  webpush.setVapidDetails("https://sallos.com.br", k.publica, k.privada);
  // 12/12/2026: lê as inscrições em páginas (a leitura simples parava nas primeiras 1.000) e para antes do limite de tempo da função
  let enviados = 0, removidos = 0, falhas = 0;
  const lista: { endpoint: string; p256dh: string; auth: string; falhas: number }[] = [];
  for (let de = 0; de < 60000; de += 1000) {
    const { data: subs } = await sb.from("push_inscricoes").select("endpoint,p256dh,auth,falhas").order("endpoint").range(de, de + 999);
    lista.push(...((subs ?? []) as typeof lista));
    if (!subs || subs.length < 1000) break;
  }
  const inicio = Date.now();
  for (let i = 0; i < lista.length; i += 50) {
    if (Date.now() - inicio > 100000) break; // 100 s: o que faltar fica para o próximo dia
    await Promise.all(lista.slice(i, i + 50).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, '{"t":"resumo"}', { TTL: 4 * 3600, urgency: "normal" });
        enviados++;
        if (s.falhas) await sb.from("push_inscricoes").update({ falhas: 0 }).eq("endpoint", s.endpoint);
      } catch (e) {
        const st = (e as { statusCode?: number }).statusCode;
        if (st === 404 || st === 410 || (s.falhas ?? 0) >= 6) { await sb.from("push_inscricoes").delete().eq("endpoint", s.endpoint); removidos++; }
        else { await sb.from("push_inscricoes").update({ falhas: (s.falhas ?? 0) + 1 }).eq("endpoint", s.endpoint); falhas++; }
      }
    }));
  }
  return resp({ enviados, removidos, falhas, total: lista.length });
});
