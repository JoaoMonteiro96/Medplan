// Sallos: abre na hora com a cópia guardada e busca a versão nova por trás. Quando chega versão nova,
// avisa o app ("Nova versão pronta") e a próxima abertura já usa a nova. Sem internet, usa a cópia guardada.
const CACHE_NAME = "mediplan-202612060742";
const REM_CACHE = "mediplan-lembretes"; // lista de lembretes gravada pelo app; não é apagada nas atualizações
// partes do programa com a versão no nome (libs/): ficam guardadas entre as atualizações do app, sem baixar de novo
const LIB_CACHE = "sallos-libs-1";
const LIBS_JA = ["./libs/supabase-2.45.4.js", "./libs/pdf-3.11.174.min.js", "./libs/pdf-3.11.174.worker.min.js", "./libs/xlsx-0.18.5.full.min.js", "./libs/jspdf-2.5.1.min.js"];
const FONTES = ["inter-latin-400", "inter-latin-500", "inter-latin-600", "inter-latin-700", "inter-latin-800", "manrope-latin-500", "manrope-latin-600", "manrope-latin-700", "manrope-latin-800"].map((f) => "./fontes/" + f + "-normal.woff2");
const ASSETS = ["./index.html", "./manifest.json", "./sallos-192.png", "./sallos-512.png", "./sallos-180.png", "./sallos-32.png", "./sallos-badge.png", ...FONTES];
const versaoDe = (html) => { const m = /app\.js\?v=(\d+)/.exec(html || ""); return m ? m[1] : ""; };
// guarda a página e o app desta versão (o app.js com o número da versão, para nunca misturar versões)
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME);
    const pag = await fetch("./index.html", { cache: "no-cache" });
    if (!pag.ok) throw new Error("página " + pag.status);
    const html = await pag.clone().text();
    await c.put("./index.html", pag);
    const v = versaoDe(html);
    if (v) await c.add(new Request("./app.js?v=" + v, { cache: "no-cache" }));
    await Promise.all(ASSETS.filter((a) => a !== "./index.html").map((a) => c.add(new Request(a, { cache: "no-cache" })).catch(() => {})));
    // leitores de PDF e planilha e o resto do programa: só baixa o que ainda não está guardado (a leitura de foto, mais pesada, guarda no primeiro uso)
    const lc = await caches.open(LIB_CACHE);
    await Promise.all(LIBS_JA.map(async (a) => { if (!(await lc.match(a))) await lc.add(a).catch(() => {}); }));
  })());
  self.skipWaiting();
});
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME && k !== REM_CACHE && k !== LIB_CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co") || url.hostname.endsWith("supabase.in") || url.hostname.includes("brapi.dev")) return; // dados nunca vão para o cache
  const raiz = new URL(self.registration.scope).pathname;
  const mesma = url.origin === location.origin;
  // a página do app: abre a cópia guardada na hora e confere a nova por trás
  if (mesma && (url.pathname === raiz || url.pathname === raiz + "index.html")) {
    const pronto = caches.open(CACHE_NAME).then(async (c) => { const guardada = await c.match("./index.html"); return { c, guardada, vVelha: guardada ? versaoDe(await guardada.clone().text()) : "" }; });
    const nova = pronto.then(async ({ c, vVelha }) => {
      const res = await fetch("./index.html", { cache: "no-cache" });
      if (!res.ok) return res;
      const html = await res.clone().text();
      const vNova = versaoDe(html);
      if (vNova && vNova !== vVelha) await c.add(new Request("./app.js?v=" + vNova, { cache: "no-cache" })); // só troca a página se o app novo veio junto
      await c.put("./index.html", res.clone());
      if (vVelha && vNova && vNova !== vVelha) (await self.clients.matchAll({ type: "window" })).forEach((cl) => cl.postMessage({ type: "sallos-nova-versao", v: vNova }));
      return res;
    });
    e.waitUntil(nova.catch(() => {}));
    e.respondWith(pronto.then(({ guardada }) => guardada || nova).catch(() => caches.match("./index.html")).then((r) => r || new Response("Sem internet", { status: 503 })));
    return;
  }
  // o app (app.js?v=...): cada versão nunca muda, então a cópia guardada vale sempre
  if (mesma && /\/app\.js$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((g) => g || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true }))));
    return;
  }
  // fontes e bibliotecas guardadas no app: a cópia guardada primeiro
  if (mesma && (url.pathname.includes("/fontes/") || url.pathname.includes("/libs/") || url.pathname.includes("/logos/"))) {
    const destino = url.pathname.includes("/fontes/") ? CACHE_NAME : LIB_CACHE;
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((g) => g || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(destino).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  // o resto: rede primeiro, cópia guardada sem internet
  e.respondWith(fetch(req).then((res) => { if (res.ok && (mesma || res.type === "cors")) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {}); } return res; }).catch(() => caches.match(req, { ignoreSearch: true })));
});

// ---- Lembretes: avisa um dia antes de uma despesa vencer ou de um pagamento cair ----
// O app grava a lista em REM_CACHE. Aqui ela é conferida quando o app abre (mensagem) e, onde o celular permite, em segundo plano (periodicsync).
const remRead = async (name, fallback) => { try { const c = await caches.open(REM_CACHE); const r = await c.match(name); return r ? await r.json() : fallback; } catch (e) { return fallback; } };
const remWrite = async (name, value) => { const c = await caches.open(REM_CACHE); await c.put(name, new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } })); };
const remIso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
// Resumo da manhã (06/12/2026): um aviso por dia, a partir das 6h, com o plantão do dia, as contas que vencem hoje e
// amanhã, o que deve cair hoje, o que não caiu e as contas atrasadas. Sem valores (aparece na tela bloqueada).
// Se o app foi aberto depois das 6h, o resumo daquele dia não é mandado. O botão "Já caiu"/"Já paguei" fica guardado
// em ./__acoes.json e o app marca quando abre.
const remAdd = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return remIso(d); };
const remDm = (iso) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
function montarResumo(items, hoje) {
  const amanha = remAdd(hoje, 1), ini = remAdd(hoje, -10), linhas = [];
  let acao = null;
  const de = (tipo, f) => items.filter((i) => i.tipo === tipo && f(i.date));
  de("plantao", (d) => d === hoje).forEach((i) => linhas.push("Plantão " + (i.periodo ? i.periodo + " " : "") + "no " + i.nome + (i.hora ? " às " + i.hora : "")));
  de("escala", (d) => d === hoje).forEach((i) => linhas.push("Escala no " + i.nome + (i.turno ? " · " + i.turno : "")));
  const caiHoje = de("receita", (d) => d === hoje), naoCaiu = de("receita", (d) => d < hoje && d >= ini);
  const venceHoje = de("despesa", (d) => d === hoje), atrasada = de("despesa", (d) => d < hoje && d >= ini), venceAmanha = de("despesa", (d) => d === amanha);
  // vários plantões do mesmo hospital viram uma linha só
  const porNome = (l) => { const m = new Map(); l.forEach((i) => m.set(i.nome, (m.get(i.nome) || 0) + 1)); return [...m].map(([n, q]) => n + (q > 1 ? " (" + q + ")" : "")); };
  const junta = (l) => { const n = [...new Set(l.map((i) => i.nome))]; return n.slice(0, 3).join(", ") + (n.length > 3 ? " e mais " + (n.length - 3) : ""); };
  if (venceHoje.length) linhas.push("Vence hoje: " + junta(venceHoje));
  atrasada.slice(0, 2).forEach((i) => linhas.push("Atrasada: " + i.nome + " (venceu " + remDm(i.date) + ")"));
  if (naoCaiu.length) { const n = porNome(naoCaiu); linhas.push("Não caiu: " + n.slice(0, 2).join(", ") + (n.length > 2 ? " e mais " + (n.length - 2) : "")); }
  if (caiHoje.length) { const n = porNome(caiHoje); linhas.push("Deve cair hoje: " + n.slice(0, 2).join(", ") + (n.length > 2 ? " e mais " + (n.length - 2) : "")); }
  if (venceAmanha.length) linhas.push("Vence amanhã: " + junta(venceAmanha));
  if (de("carteira", (d) => d === hoje).length) linhas.push("Dia de atualizar a carteira");
  if (!linhas.length) return null;
  const primeiro = venceHoje[0] || atrasada[0] || caiHoje[0] || naoCaiu[0];
  if (primeiro) acao = { key: primeiro.key, tipo: primeiro.tipo, date: primeiro.date, nome: primeiro.nome };
  const n = linhas.length;
  const corpo = linhas.slice(0, 8).join("\n") + (n > 8 ? "\ne mais " + (n - 8) : "");
  return { titulo: "Bom dia! Seu dia no Sallos", corpo, acao };
}
async function checkReminders(agora, aberto) {
  const now = agora || new Date(), hoje = remIso(now);
  const sent = await remRead("./__lembretes-enviados.json", {});
  const limite = remIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 10));
  Object.keys(sent).forEach((k) => { if (sent[k] < limite) delete sent[k]; });
  const chave = "resumo|" + hoje;
  if (sent[chave] || now.getHours() < 6) return 0;
  if (aberto) { sent[chave] = hoje; await remWrite("./__lembretes-enviados.json", sent); return 0; } // a pessoa já está no app
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return 0;
  const data = await remRead("./__lembretes.json", null);
  if (!data || !data.on || !Array.isArray(data.items)) return 0;
  const r = montarResumo(data.items, hoje);
  sent[chave] = hoje;
  await remWrite("./__lembretes-enviados.json", sent);
  if (!r) return 0;
  const acoes = r.acao ? [{ action: "feito", title: r.acao.tipo === "receita" ? "Já caiu" : "Já paguei" }, { action: "abrir", title: "Abrir" }] : [];
  await self.registration.showNotification(r.titulo, { body: r.corpo, icon: "sallos-192.png", badge: "sallos-badge.png", tag: "sallos-resumo", actions: acoes, data: { url: self.registration.scope, acao: r.acao } });
  return 1;
}
self.addEventListener("message", (e) => { if (e.data && e.data.type === "mediplan-lembretes") e.waitUntil(checkReminders(null, !!e.data.aberto)); });
// o app pergunta qual versão está guardada para a próxima abertura (se for mais nova, ele oferece "Atualizar")
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "sallos-checar" || !e.source) return;
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.match("./index.html")).then((r) => r ? r.text() : "").then((html) => e.source.postMessage({ type: "sallos-versao", v: versaoDe(html) })).catch(() => {}));
});
self.addEventListener("periodicsync", (e) => { if (e.tag === "mediplan-lembretes") e.waitUntil(checkReminders()); });
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {}, url = d.url || self.registration.scope;
  const guardar = e.action === "feito" && d.acao ? remRead("./__acoes.json", []).then((l) => remWrite("./__acoes.json", (Array.isArray(l) ? l : []).concat([{ ...d.acao, em: Date.now() }]))) : Promise.resolve();
  e.waitUntil(guardar.then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true })).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(url));
    if (c) { c.postMessage({ type: "sallos-acoes" }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
