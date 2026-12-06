// Sallos: abre na hora com a cópia guardada e busca a versão nova por trás. Quando chega versão nova,
// avisa o app ("Nova versão pronta") e a próxima abertura já usa a nova. Sem internet, usa a cópia guardada.
const CACHE_NAME = "mediplan-202612062010";
const REM_CACHE = "mediplan-lembretes"; // lista de lembretes gravada pelo app; não é apagada nas atualizações
// partes do programa com a versão no nome (libs/): ficam guardadas entre as atualizações do app, sem baixar de novo
const LIB_CACHE = "sallos-libs-1";
const LIBS_JA = ["./libs/supabase-2.45.4.js", "./libs/pdf-3.11.174.min.js", "./libs/pdf-3.11.174.worker.min.js", "./libs/xlsx-0.18.5.full.min.js", "./libs/jspdf-2.5.1.min.js"];
const FONTES = ["inter-latin-400", "inter-latin-500", "inter-latin-600", "inter-latin-700", "inter-latin-800", "manrope-latin-500", "manrope-latin-600", "manrope-latin-700", "manrope-latin-800"].map((f) => "./fontes/" + f + "-normal.woff2");
const ASSETS = ["./index.html", "./manifest.json", "./sallos-192.png", "./sallos-512.png", "./sallos-180.png", "./sallos-32.png", "./sallos-badge.png", ...FONTES];
const versaoDe = (html) => { const m = /app\.js\?v=(\d+)/.exec(html || ""); return m ? m[1] : ""; };
// pedaços do app (js/): a página lista todos; o nome de cada um muda quando o conteúdo muda
const pedacosDe = (html) => { const m = /name="sallos-pedacos" content="([^"]*)"/.exec(html || ""); return m ? m[1].split(" ").filter(Boolean).map((p) => "./" + p) : []; };
const guardarApp = (c, html) => Promise.all([new Request("./app.js?v=" + versaoDe(html), { cache: "no-cache" }), ...pedacosDe(html).map((p) => new Request(p))].map((r) => c.add(r)));
// guarda a página e o app desta versão (o app.js com o número da versão, para nunca misturar versões)
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME);
    const pag = await fetch("./index.html", { cache: "no-cache" });
    if (!pag.ok) throw new Error("página " + pag.status);
    const html = await pag.clone().text();
    await c.put("./index.html", pag);
    if (versaoDe(html)) await guardarApp(c, html);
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
      if (vNova && vNova !== vVelha) await guardarApp(c, html); // só troca a página se o app novo (e todos os pedaços) veio junto
      await c.put("./index.html", res.clone());
      if (vVelha && vNova && vNova !== vVelha) (await self.clients.matchAll({ type: "window" })).forEach((cl) => cl.postMessage({ type: "sallos-nova-versao", v: vNova }));
      return res;
    });
    e.waitUntil(nova.catch(() => {}));
    e.respondWith(pronto.then(({ guardada }) => guardada || nova).catch(() => caches.match("./index.html")).then((r) => r || new Response("Sem internet", { status: 503 })));
    return;
  }
  // o app (app.js?v=...): cada versão nunca muda, então a cópia guardada vale sempre
  if (mesma && (/\/app\.js$/.test(url.pathname) || url.pathname.startsWith(raiz + "js/"))) {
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
// Resumo do dia (06/12/2026): o título já diz o principal (aparece com o aviso fechado); o corpo traz até 5 linhas curtas,
// cada uma começando pelo que fazer (Pagar, Receber, Amanhã). Sem valores, porque aparece na tela bloqueada.
// rótulos em negrito no aviso: o Android só mostra texto simples, então usamos as letras em negrito do Unicode
// (acentos viram letra + acento combinado, ex.: "ã" = a negrito + til)
function negrito(t) {
  return String(t).normalize("NFD").replace(/[A-Za-z0-9]/g, (c) => {
    const k = c.charCodeAt(0);
    if (k >= 65 && k <= 90) return String.fromCodePoint(0x1D5D4 + k - 65);
    if (k >= 97 && k <= 122) return String.fromCodePoint(0x1D5EE + k - 97);
    return String.fromCodePoint(0x1D7EC + k - 48);
  });
}
function montarResumo(items, hoje) {
  const amanha = remAdd(hoje, 1), ini = remAdd(hoje, -10), linhas = [];
  const de = (tipo, f) => items.filter((i) => i.tipo === tipo && f(i.date));
  const lista = (l, max = 2) => { const m = new Map(); l.forEach((i) => m.set(i.nome, (m.get(i.nome) || 0) + 1)); const n = [...m].map(([k, q]) => k + (q > 1 ? " (" + q + ")" : "")); return n.length <= max ? n.join(" e ").replace(/ e (?=.* e )/g, ", ") : n.slice(0, max).join(", ") + " e mais " + (n.length - max); };
  const plHoje = de("plantao", (d) => d === hoje).concat(de("escala", (d) => d === hoje)).sort((a, b) => String(a.hora || "99").localeCompare(String(b.hora || "99")));
  const plAmanha = de("plantao", (d) => d === amanha).concat(de("escala", (d) => d === amanha));
  const caiHoje = de("receita", (d) => d === hoje), naoCaiu = de("receita", (d) => d < hoje && d >= ini);
  const venceHoje = de("despesa", (d) => d === hoje), atrasada = de("despesa", (d) => d < hoje && d >= ini), venceAmanha = de("despesa", (d) => d === amanha);
  const turno = (i) => [i.periodo || i.turno || "", i.hora ? "às " + i.hora : ""].filter(Boolean).join(" ");
  let titulo;
  if (plHoje.length === 1) titulo = ["Plantão hoje", turno(plHoje[0])].filter(Boolean).join(" ") + " · " + plHoje[0].nome;
  else if (plHoje.length > 1) { titulo = plHoje.length + " plantões hoje"; linhas.push("Plantões: " + plHoje.map((i) => i.nome + (i.hora ? " " + i.hora : "")).join(", ")); }
  else if (venceHoje.length + atrasada.length) { const n = venceHoje.length + atrasada.length; titulo = n === 1 ? "1 conta para pagar hoje" : n + " contas para pagar hoje"; }
  else if (caiHoje.length) titulo = "Dia de receber · " + lista(caiHoje, 1);
  else titulo = "Seu dia no Sallos";
  if (venceHoje.length) linhas.push("Pagar hoje: " + lista(venceHoje));
  if (atrasada.length) linhas.push("Atrasada: " + lista(atrasada) + (atrasada.length === 1 ? ", desde " + remDm(atrasada[0].date) : ""));
  if (caiHoje.length && !/^Dia de receber/.test(titulo)) linhas.push("Receber hoje: " + lista(caiHoje));
  if (naoCaiu.length) linhas.push("Ainda não caiu: " + lista(naoCaiu));
  const am = [];
  if (plAmanha.length) am.push(plAmanha.length === 1 ? ["plantão", turno(plAmanha[0]), "(" + plAmanha[0].nome + ")"].filter(Boolean).join(" ") : plAmanha.length + " plantões");
  if (venceAmanha.length) am.push("pagar " + lista(venceAmanha));
  if (am.length) linhas.push("Amanhã: " + am.join(" e "));
  if (de("carteira", (d) => d === hoje).length) linhas.push("Dia de atualizar a carteira");
  if (!plHoje.length && !linhas.length) return null;
  const primeiro = venceHoje[0] || atrasada[0] || caiHoje[0] || naoCaiu[0];
  const acao = primeiro ? { key: primeiro.key, tipo: primeiro.tipo, date: primeiro.date, nome: primeiro.nome } : null;
  const rot = (l) => l.replace(/^([^:]{1,20}):/, (m, r) => negrito(r) + ":");
  const n = linhas.length;
  linhas.forEach((l, k) => { linhas[k] = rot(l); });
  const corpo = n ? linhas.slice(0, 5).join("\n") + (n > 5 ? "\n+ " + (n - 5) + " no app" : "") : "Bom plantão!";
  const curto = (t) => (t.length > 22 ? t.slice(0, 21) + "…" : t);
  const botao = acao ? (acao.tipo === "receita" ? "Recebi: " : "Paguei: ") + curto(acao.nome) : "";
  return { titulo, corpo, acao, botao };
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
  const acoes = r.acao ? [{ action: "feito", title: r.botao }, { action: "abrir", title: "Abrir o app" }] : [];
  await self.registration.showNotification(r.titulo, { body: r.corpo, icon: "sallos-192.png", badge: "sallos-badge.png", tag: "sallos-resumo", actions: acoes, timestamp: Date.now(), data: { url: self.registration.scope, acao: r.acao } });
  return 1;
}
self.addEventListener("message", (e) => { if (e.data && e.data.type === "mediplan-lembretes") e.waitUntil(checkReminders(null, !!e.data.aberto)); });
// o app pergunta qual versão está guardada para a próxima abertura (se for mais nova, ele oferece "Atualizar")
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "sallos-checar" || !e.source) return;
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.match("./index.html")).then((r) => r ? r.text() : "").then((html) => e.source.postMessage({ type: "sallos-versao", v: versaoDe(html) })).catch(() => {}));
});
// Aviso pelo servidor (iPhone e Android): às 7h a função push-manha manda só um "toque", sem dado nenhum.
// O resumo é montado aqui, com a lista guardada no próprio celular. O iPhone exige que todo toque mostre um aviso.
async function resumoPush() {
  const now = new Date(), hoje = remIso(now);
  const sent = await remRead("./__lembretes-enviados.json", {});
  const data = await remRead("./__lembretes.json", null);
  const chave = "resumo|" + hoje;
  const ja = !!sent[chave];
  sent[chave] = hoje; await remWrite("./__lembretes-enviados.json", sent);
  const r = data && data.on && Array.isArray(data.items) ? montarResumo(data.items, hoje) : null;
  const base = { icon: "sallos-192.png", badge: "sallos-badge.png", tag: "sallos-resumo", timestamp: Date.now(), data: { url: self.registration.scope, acao: r ? r.acao : null } };
  if (r) return self.registration.showNotification(r.titulo, Object.assign(base, { body: r.corpo, renotify: false, actions: r.acao ? [{ action: "feito", title: r.botao }, { action: "abrir", title: "Abrir o app" }] : [] }));
  if (ja) { const ab = await self.registration.getNotifications({ tag: "sallos-resumo" }); if (ab.length) return; }
  return self.registration.showNotification("Bom dia! Dia livre no Sallos", Object.assign(base, { body: "Nenhum plantão nem conta para hoje." }));
}
self.addEventListener("push", (e) => { e.waitUntil(resumoPush()); });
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
