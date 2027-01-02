// Sallos: abre na hora com a cópia guardada e busca a versão nova por trás. Quando chega versão nova,
// avisa o app ("Nova versão pronta") e a próxima abertura já usa a nova. Sem internet, usa a cópia guardada.
const CACHE_NAME = "mediplan-202701021136";
const REM_CACHE = "mediplan-lembretes"; // lista de lembretes gravada pelo app; não é apagada nas atualizações
// partes do programa com a versão no nome (libs/): ficam guardadas entre as atualizações do app, sem baixar de novo
const LIB_CACHE = "sallos-libs-1";
const LIBS_JA = ["./libs/supabase-2.45.4.js", "./libs/pdf-3.11.174.min.js", "./libs/pdf-3.11.174.worker.min.js", "./libs/xlsx-0.18.5.full.min.js", "./libs/xlsx-leitor.js", "./libs/jspdf-2.5.1.min.js", "./libs/pdf-manrope-700.ttf", "./libs/pdf-inter-400.ttf", "./libs/pdf-inter-600.ttf"];
const FONTES = ["inter-latin-400", "inter-latin-500", "inter-latin-600", "inter-latin-700", "manrope-latin-500", "manrope-latin-600", "manrope-latin-700", "manrope-latin-800"].map((f) => "./fontes/" + f + "-normal.woff2");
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
// busca a página na internet; se a versão mudou, guarda o app novo e avisa as telas abertas ("Nova versão pronta")
const buscarNova = async (c, vVelha) => {
  const res = await fetch("./index.html", { cache: "no-cache" });
  if (!res.ok) return res;
  const html = await res.clone().text();
  const vNova = versaoDe(html);
  if (vNova && vNova !== vVelha) await guardarApp(c, html); // só troca a página se o app novo (e todos os pedaços) veio junto
  await c.put("./index.html", res.clone());
  if (vVelha && vNova && vNova !== vVelha) (await self.clients.matchAll({ type: "window" })).forEach((cl) => cl.postMessage({ type: "sallos-nova-versao", v: vNova }));
  return res;
};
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
    const nova = pronto.then(({ c, vVelha }) => buscarNova(c, vVelha));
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
    if (url.searchParams.has("direto")) return; // última tentativa do leitor: direto do site, sem passar por aqui
    const destino = url.pathname.includes("/fontes/") ? CACHE_NAME : LIB_CACHE;
    e.respondWith((async () => {
      // cópia guardada cujo conteúdo o aparelho já apagou (acontece no iPhone) não serve: joga fora e busca de novo
      try { // não olhar req.cache: ao recarregar a página o navegador pede "reload" e, sem internet, a cópia guardada é o que resta
        const g = await caches.match(req, { ignoreSearch: true });
        if (g) { if (destino !== LIB_CACHE) return g; if ((await g.clone().arrayBuffer()).byteLength) return g; }
      } catch (er) { try { await (await caches.open(destino)).delete(req, { ignoreSearch: true }); } catch (e2) {} }
      const busca = () => fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(destino).then((c) => c.put(req, copy)).catch(() => {}); } return res; });
      return busca().catch(() => new Promise((r) => setTimeout(r, 300)).then(busca)); // na volta da galeria o primeiro pedido pode falhar
    })());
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
  // 14/12/2026: linha do dia, sem valor, quando há mais de um tipo de coisa hoje e ainda cabe (no máximo 5 linhas) ("Hoje: plantão, 1 conta e 1 recebimento")
  const nC = venceHoje.length + atrasada.length, nR = caiHoje.length, dia = [];
  if (plHoje.length) dia.push(plHoje.length === 1 ? "plantão" : plHoje.length + " plantões");
  if (nC) dia.push(nC === 1 ? "1 conta" : nC + " contas");
  if (nR) dia.push(nR === 1 ? "1 recebimento" : nR + " recebimentos");
  if (dia.length >= 2 && linhas.length < 5) linhas.unshift("Hoje: " + dia.slice(0, -1).join(", ") + " e " + dia[dia.length - 1]);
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

// 27/12/2026: dia sem nada. No lugar de "Dia livre", o aviso diz o próximo acontecimento da lista (plantão, pagamento do hospital ou
// conta), sem valor: "Próximo: UPA Norte deve pagar dia 10/01". Sem nada à frente, devolve null.
function proximoDaLista(items, hoje) {
  const peso = { plantao: 0, escala: 0, receita: 1, despesa: 2 };
  const l = (items || []).filter((i) => i && i.nome && String(i.date || "") > hoje && peso[i.tipo] !== undefined)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || peso[a.tipo] - peso[b.tipo]);
  const i = l[0]; if (!i) return null;
  const dia = "dia " + remDm(i.date);
  if (i.tipo === "receita") return i.nome + " deve pagar " + dia;
  if (i.tipo === "despesa") return i.nome + " vence " + dia;
  return "plantão " + dia + " · " + i.nome;
}

// ---- Carteira (08/12/2026): dividendos que caem hoje, dividendos novos anunciados e notícias dos papéis ----
// O app guarda em __lembretes.json os códigos que a pessoa tem (carteira) e quais avisos ela quer (tipos).
// Os dividendos que caem hoje já vêm na lista (tipo "provento"). Os anúncios e as notícias são buscados aqui,
// nas funções públicas do Sallos (só os códigos vão junto). O que já foi visto fica em __carteira-vistos.json;
// na primeira vez, só guarda o que existe, sem avisar (para não chegar uma enxurrada de coisas velhas).
const SB_FN = "https://hhqxkizvcgnohklztkef.supabase.co/functions/v1/";
const reaisTotal = (v) => "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reais = (v) => { let t = Number(v).toFixed(Number(v) < 1 ? 4 : 2); if (Number(v) < 1) t = t.replace(/0{1,2}$/, ""); return "R$ " + t.replace(".", ","); };
let COTAS = null; // códigos de FII/ETF mandados pelo app (units de ações, como TAEE11, são ações)
const unidade = (t) => (COTAS ? (COTAS.includes(t) ? "por cota" : "por ação") : /11$/.test(t) ? "por cota" : "por ação");
const nomeTipo = (tp) => (/JRS|JUROS|JCP/i.test(tp) ? "JCP" : /REND/i.test(tp) ? "rendimento" : "dividendo");
async function buscarJson(url) { try { const r = await fetch(url); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function checarCarteira(now) {
  const hoje = remIso(now), out = [];
  const data = await remRead("./__lembretes.json", null);
  if (!data || !data.on) return out;
  const tipos = data.tipos || {}, tks = Array.isArray(data.carteira) ? data.carteira.slice(0, 30) : [];
  COTAS = Array.isArray(data.cotas) ? data.cotas : null;
  const sent = await remRead("./__lembretes-enviados.json", {});
  // o que foi visto só é gravado depois de o aviso aparecer (gravar), para nada se perder se o aviso falhar
  const gravacoes = [];
  out.gravar = async () => { for (const g of gravacoes) await g(); };
  // 1) dividendos que caem hoje (um aviso por dia)
  if (tipos.div !== false && !sent["div|" + hoje]) {
    const doDia = (data.items || []).filter((i) => i.tipo === "provento" && i.date === hoje);
    const caem = [...new Set(doDia.map((i) => i.nome))];
    const total = doDia.reduce((s, i) => s + (Number(i.valor) || 0), 0);
    if (caem.length) {
      gravacoes.push(async () => { const s2 = await remRead("./__lembretes-enviados.json", {}); s2["div|" + hoje] = hoje; await remWrite("./__lembretes-enviados.json", s2); });
      // 12/12/2026: diz quanto cai na conta (com "Ocultar valores" ligado, continua sem o valor)
      const nomes = caem.slice(0, 4).join(", ") + (caem.length > 4 ? " e mais " + (caem.length - 4) : "");
      const comValor = !data.discreto && total > 0;
      out.push({
        titulo: comValor ? (caem.length === 1 ? "Cai hoje: " + reaisTotal(total) + " de " + caem[0] : "Caem hoje: " + reaisTotal(total) + " em dividendos") : (caem.length === 1 ? "Dividendo cai hoje · " + caem[0] : "Dividendos caem hoje"),
        corpo: comValor ? (caem.length === 1 ? "Dividendo na sua conta hoje." : nomes + ".") : (caem.length === 1 ? "" : nomes + ". ") + "Toque para ver quanto.",
        tag: "sallos-div-" + hoje, url: "?atalho=dividendos" });
    }
  }
  if (!tks.length) return out;
  const vistos = await remRead("./__carteira-vistos.json", null);
  const v = vistos || { prov: {}, not: {} };
  // cada tipo desligado volta a contar como "primeira vez": ao religar, só guarda o que existe, sem enxurrada
  v.ini = v.ini || (vistos ? { div: true, not: true } : {});
  const primeiraDiv = !v.ini.div, primeiraNot = !v.ini.not;
  if (tipos.div === false) v.ini.div = false;
  if (tipos.not === false) v.ini.not = false;
  if (tipos.div === false && tipos.not === false) { gravacoes.push(() => remWrite("./__carteira-vistos.json", v)); return out; }
  const limite = remAdd(hoje, -45);
  // 2) dividendos novos anunciados (a função "proventos" já existe e guarda a B3 por 12 h)
  const anunciados = [];
  if (tipos.div !== false) {
    v.ini.div = true;
    for (let k = 0; k < tks.length; k += 5) {
      await Promise.all(tks.slice(k, k + 5).map(async (t) => {
        const j = await buscarJson(SB_FN + "proventos?t=" + encodeURIComponent(t));
        if (!j || !Array.isArray(j.proventos)) return;
        j.proventos.forEach((x) => {
          if (!x || !x.data_com || x.data_com < limite || /AMORT/i.test(String(x.tipo || ""))) return;
          const ch = t + "|" + (x.pagamento && !/^9999/.test(x.pagamento) ? x.pagamento + "|" + (x.ref || "") : x.data_com) + "|" + x.tipo + "|" + x.valor; // a B3 repete o mesmo provento com datas com diferentes
          const chVelha = t + "|" + x.data_com + "|" + x.tipo + "|" + x.valor; // jeito antigo de guardar (antes de 08/12/2026)
          if (v.prov[ch] || v.prov[chVelha]) { v.prov[ch] = v.prov[ch] || hoje; return; }
          v.prov[ch] = hoje;
          if (!primeiraDiv) anunciados.push({ t, valor: Number(x.valor), tipo: nomeTipo(String(x.tipo || "")), pag: x.pagamento && !/^9999/.test(x.pagamento) ? x.pagamento : "" });
        });
      }));
    }
  }
  // 12/12/2026: com a quantidade que a pessoa tem, diz quanto vai cair na conta (JCP já sem o imposto:
  // 17,5% para pagamento a partir de 01/01/2026, 15% antes; sem data marcada, vale a regra nova). Igual ao provLiquido do app.
  const qtd = data.qtd || {};
  anunciados.slice(0, 3).forEach((a) => {
    const q = Number(qtd[a.t]) || 0, liq = a.valor * q * (a.tipo === "JCP" ? ((a.pag || "9999") >= "2026-01-01" ? 0.825 : 0.85) : 1);
    const unid = unidade(a.t) === "por cota" ? (q === 1 ? "cota" : "cotas") : (q === 1 ? "ação" : "ações");
    if (q > 0 && liq >= 0.01 && !data.discreto) out.push({ titulo: a.t + " anunciou " + a.tipo + ": " + reaisTotal(liq) + " para você", corpo: (a.pag ? "Cai na sua conta dia " + remDm(a.pag) + ". " : "Data de pagamento ainda não marcada. ") + reais(a.valor) + " " + unidade(a.t) + " × " + q.toLocaleString("pt-BR") + " " + unid + (a.tipo === "JCP" ? ", já sem o imposto." : "."), tag: "sallos-anuncio-" + a.t, url: "?atalho=dividendos" });
    else out.push({ titulo: a.t + " anunciou " + a.tipo, corpo: reais(a.valor) + " " + unidade(a.t) + (a.pag ? " · paga em " + remDm(a.pag) : " · data de pagamento ainda não marcada"), tag: "sallos-anuncio-" + a.t, url: "?atalho=dividendos" });
  });
  if (anunciados.length > 3) out.push({ titulo: "Mais " + (anunciados.length - 3) + " dividendos anunciados", corpo: anunciados.slice(3, 8).map((a) => a.t).join(", "), tag: "sallos-anuncio-mais", url: "?atalho=dividendos" });
  // 3) notícias: fato relevante, comunicado ao mercado, aviso aos investidores, relatório gerencial (função "noticias")
  if (tipos.not !== false) {
    v.ini.not = true;
    const j = await buscarJson(SB_FN + "noticias?t=" + encodeURIComponent(tks.join(",")));
    const novas = [], jaRaiz = new Set();
    if (j && j.itens) Object.keys(j.itens).forEach((t) => {
      const raiz = t.slice(0, 4);
      (j.itens[t] || []).forEach((n) => {
        if (!n || !n.id || v.not[n.id] || String(n.em).slice(0, 10) < remAdd(hoje, -5)) { if (n && n.id && !v.not[n.id]) v.not[n.id] = hoje; return; }
        v.not[n.id] = hoje;
        if (primeiraNot || jaRaiz.has(raiz + n.id)) return;
        jaRaiz.add(raiz + n.id);
        // o aviso de dividendo já saiu acima: o "aviso aos investidores" do mesmo papel fica de fora
        if (n.tipo === "Aviso aos investidores" && anunciados.some((a) => a.t.slice(0, 4) === raiz)) return;
        novas.push({ t, ...n });
      });
    });
    const peso = (n) => (n.tipo === "Fato relevante" ? 0 : n.tipo === "Comunicado ao mercado" ? 1 : 2);
    novas.sort((a, b) => peso(a) - peso(b) || String(b.em).localeCompare(String(a.em)));
    // 12/12/2026: o assunto (lido do documento pela função "noticias") vai no título: "HGLG11 · Compra de imóvel"
    novas.slice(0, 3).forEach((n) => out.push({
      titulo: n.assunto ? n.t + " · " + n.assunto : n.tipo + " · " + n.t,
      corpo: n.assunto ? n.tipo + " de " + remDm(String(n.em).slice(0, 10)) + (n.url ? ". Toque para ler." : ".") : (n.titulo && n.titulo.toLowerCase() !== n.tipo.toLowerCase() ? n.titulo + " · " : "") + "publicado em " + remDm(String(n.em).slice(0, 10)) + (n.url ? ". Toque para ler." : ""),
      tag: "sallos-not-" + n.id, url: n.url || "" }));
    if (novas.length > 3) out.push({ titulo: "Mais " + (novas.length - 3) + " novidades na sua carteira", corpo: [...new Set(novas.slice(3).map((n) => n.t))].slice(0, 6).join(", "), tag: "sallos-not-mais", url: "" });
  }
  // não deixa a lista crescer para sempre
  Object.keys(v.prov).forEach((k) => { if (v.prov[k] < remAdd(hoje, -120)) delete v.prov[k]; });
  Object.keys(v.not).forEach((k) => { if (v.not[k] < remAdd(hoje, -60)) delete v.not[k]; });
  gravacoes.push(() => remWrite("./__carteira-vistos.json", v));
  return out;
}
async function mostrarCarteira(lista) {
  for (const n of lista) {
    const externo = /^https:\/\/(www\.rad\.cvm\.gov\.br|fnet\.bmfbovespa\.com\.br)\//.test(n.url || ""); // só documento oficial (CVM ou B3)
    await self.registration.showNotification(n.titulo, { body: n.corpo, icon: "sallos-192.png", badge: "sallos-badge.png", tag: n.tag, timestamp: Date.now(), data: { url: externo ? n.url : self.registration.scope + (n.url || ""), externo } });
  }
  return lista.length;
}
async function checkReminders(agora, aberto) {
  const now = agora || new Date(), hoje = remIso(now);
  // dividendos e notícias: só com o app fechado (aberto, a pessoa já está vendo a carteira)
  if (now.getHours() >= 6 && !aberto && typeof Notification !== "undefined" && Notification.permission === "granted") {
    try { const l = await checarCarteira(now); await mostrarCarteira(l); await l.gravar(); } catch (e) {}
  }
  const sent = await remRead("./__lembretes-enviados.json", {});
  const limite = remIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 10));
  Object.keys(sent).forEach((k) => { if (sent[k] < limite) delete sent[k]; });
  const chave = "resumo|" + hoje;
  if (now.getHours() < 6) return 0;
  if (sent[chave]) return 0;
  if (aberto) { sent[chave] = hoje; await remWrite("./__lembretes-enviados.json", sent); return 0; } // a pessoa já está no app
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return 0;
  const data = await remRead("./__lembretes.json", null);
  if (!data || !data.on || !Array.isArray(data.items)) return 0;
  if (data.tipos && data.tipos.resumo === false) { sent[chave] = hoje; await remWrite("./__lembretes-enviados.json", sent); return 0; }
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
  // com "buscar" (app aberto há mais de 1 hora), procura antes a versão nova na internet
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME);
    const ler = async () => { const r = await c.match("./index.html"); return r ? versaoDe(await r.text()) : ""; };
    if (e.data.buscar) { try { await buscarNova(c, await ler()); } catch (err) {} }
    e.source.postMessage({ type: "sallos-versao", v: await ler() });
  })().catch(() => {}));
});
// Aviso pelo servidor (iPhone e Android): às 7h a função push-manha manda só um "toque", sem dado nenhum.
// O resumo é montado aqui, com a lista guardada no próprio celular. O iPhone exige que todo toque mostre um aviso.
async function resumoPush() {
  const now = new Date(), hoje = remIso(now);
  let extra = 0;
  try { extra = await mostrarCarteira(await checarCarteira(now)); } catch (e) {}
  const sent = await remRead("./__lembretes-enviados.json", {});
  const data = await remRead("./__lembretes.json", null);
  const chave = "resumo|" + hoje;
  const ja = !!sent[chave];
  sent[chave] = hoje; await remWrite("./__lembretes-enviados.json", sent);
  const semResumo = !!(data && data.tipos && data.tipos.resumo === false);
  if (semResumo) {
    if (extra) return;
    // o iPhone exige que todo toque mostre um aviso: sem resumo e sem novidade, mostra um curto e tira em seguida
    await self.registration.showNotification("Sallos", { body: "Nada novo hoje.", icon: "sallos-192.png", badge: "sallos-badge.png", tag: "sallos-vazio", silent: true });
    const l = await self.registration.getNotifications({ tag: "sallos-vazio" }); l.forEach((n) => n.close());
    return;
  }
  const r = data && data.on && Array.isArray(data.items) ? montarResumo(data.items, hoje) : null;
  const base = { icon: "sallos-192.png", badge: "sallos-badge.png", tag: "sallos-resumo", timestamp: Date.now(), data: { url: self.registration.scope, acao: r ? r.acao : null } };
  if (r) return self.registration.showNotification(r.titulo, Object.assign(base, { body: r.corpo, renotify: false, actions: r.acao ? [{ action: "feito", title: r.botao }, { action: "abrir", title: "Abrir o app" }] : [] }));
  // 26/12/2026: a lista vai até 40 dias à frente; sem abrir o app há mais de 35 dias, não dá para dizer que o dia está livre
  if (!data || !Array.isArray(data.items) || Date.now() - (Number(data.at) || 0) > 35 * 864e5) return self.registration.showNotification("Bom dia! Abra o Sallos", Object.assign(base, { body: "Faz tempo que o app não abre. Abra para atualizar os avisos." }));
  if (ja) { const ab = await self.registration.getNotifications({ tag: "sallos-resumo" }); if (ab.length) return; }
  const prox = proximoDaLista(data.items, hoje);
  if (prox) return self.registration.showNotification("Próximo: " + prox, Object.assign(base, { body: "Hoje, nenhum plantão nem conta." }));
  return self.registration.showNotification("Bom dia! Dia livre no Sallos", Object.assign(base, { body: "Nenhum plantão nem conta para hoje." }));
}
self.addEventListener("push", (e) => { e.waitUntil(resumoPush()); });
self.addEventListener("periodicsync", (e) => { if (e.tag === "mediplan-lembretes") e.waitUntil(checkReminders()); });
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {}, url = d.url || self.registration.scope;
  if (d.externo && /^https:\/\/(www\.rad\.cvm\.gov\.br|fnet\.bmfbovespa\.com\.br)\//.test(url)) { e.waitUntil(self.clients.openWindow(url)); return; } // notícia: abre o documento oficial
  const atalho = url.indexOf("?atalho=") > -1 ? url : "";
  const guardar = e.action === "feito" && d.acao ? remRead("./__acoes.json", []).then((l) => remWrite("./__acoes.json", (Array.isArray(l) ? l : []).concat([{ ...d.acao, em: Date.now() }]))) : Promise.resolve();
  e.waitUntil(guardar.then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true })).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ type: "sallos-acoes" }); if (atalho) c.postMessage({ type: "sallos-atalho", url: atalho }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
