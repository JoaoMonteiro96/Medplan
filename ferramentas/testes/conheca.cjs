// Página /conheca (no ar desde 01/01/2027, a escolhida pelo Fernando): nada sai da tela, tudo carrega, os botões levam para "Criar conta",
// as três telas do celular trocam no lugar, as perguntas abrem e o texto não promete o que o app não faz.
// Uso: node ferramentas/testes/conheca.cjs [390,1440] [https://sallos.com.br/]
const { chromium } = require("playwright"); const { servidor } = require("../comum.cjs");
const fora = process.argv.find((a) => /^https?:/.test(a)), so = process.argv.slice(2).filter((x) => /^[\d,]+$/.test(x)).join().split(",").filter(Boolean).map(Number);
const PROIBIDO = /Plano Pro|App Store|Google Play|tempo real|assinatura|mensalidade|por mês|revolucion|potencializ|rendimento garantido/i;
(async () => {
  const s = fora ? { url: fora, fechar() {} } : await servidor(), u = s.url.replace(/\/?$/, "/") + "conheca/", b = await chromium.launch(); let falhas = 0;
  const ok = (c, t) => { if (!c) falhas++; console.log((c ? "OK     " : "FALHOU ") + t); };
  await Promise.all((so.length ? so : [344, 390, 707, 768, 1440]).map(async (w) => {
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 780 : 900 }, hasTouch: w < 700, isMobile: w < 700, serviceWorkers: "block" }), p = await c.newPage(), er = [];
    p.on("pageerror", (e) => er.push(e.message)); p.on("response", (r) => { if (r.status() >= 400) er.push(r.status() + " " + r.url()); });
    await p.goto(u); await p.waitForTimeout(1500);
    const a = await p.evaluate(() => { const bt = document.querySelector("a.bt"), r = bt.getBoundingClientRect(); return { h1: document.querySelector("h1").innerText.replace(/\s+/g, " ").trim(), cabe: r.top > 0 && r.bottom <= innerHeight, fontes: ["Gabarito", "Figtree"].every((f) => document.fonts.check("16px " + f)) }; });
    ok(/Sua vida de plantão num só lugar\./.test(a.h1) && a.cabe && a.fontes, `${w}: abertura com o botão na primeira tela ${JSON.stringify(a)}`);
    let maior = 0; const alt = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < alt; y += 450) { await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await p.waitForTimeout(160); maior = Math.max(maior, await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth + Math.abs(scrollX))); }
    ok(maior <= 1, `${w}: nada sai para o lado (${maior})`); await p.waitForTimeout(500);
    const f = await p.evaluate(() => ({ quebradas: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), txt: document.body.textContent, hrefs: [...document.querySelectorAll("a")].map((x) => x.getAttribute("href")), contas: [...document.querySelectorAll("a")].filter((x) => /Criar/.test(x.textContent)).map((x) => x.getAttribute("href")) }));
    ok(!f.quebradas.length, `${w}: imagens carregam ${f.quebradas}`); ok(f.contas.length >= 2 && f.contas.every((h) => h === "https://sallos.com.br/?criar=1"), `${w}: "Criar conta" leva ao lugar certo`);
    ok(["https://sallos.com.br/privacidade/", "https://sallos.com.br/termos/"].every((h) => f.hrefs.includes(h)) && !f.hrefs.some((h) => h === "#"), `${w}: Privacidade e Termos`);
    ok(!PROIBIDO.test(f.txt) && /Gratuito na fase de testes/.test(f.txt) && /Não é recomendação de investimento/.test(f.txt), `${w}: sem promessa nem preço ${(f.txt.match(PROIBIDO) || [""])[0]}`);
    if (w < 700) { const lx = []; for (let i = 0; i < 3; i++) { await p.evaluate((i) => { document.querySelector("#tmt").scrollIntoView({ block: "start", behavior: "instant" }); document.querySelectorAll("#tmt button")[i].click(); }, i); await p.waitForTimeout(700); lx.push(await p.evaluate(() => scrollX)); }
      ok(lx.every((x) => x === 0), `${w}: as três telas trocam no lugar`); }
    else { const r = await p.evaluate(async () => { const t = document.querySelector("#tri"), v = []; t.scrollIntoView({ block: "center", behavior: "instant" }); for (const b of document.querySelectorAll("#pt button")) { b.click(); await new Promise((f) => setTimeout(f, 600)); v.push(document.querySelector("#cap .on h2").textContent + document.querySelectorAll(".pal .ph .v").length); } return { telas: t.offsetHeight / innerHeight, v: v.join() }; });
      ok(r.telas < 1.3 && r.v === "Sua escala.1,Quem tá te devendo.1,Suas contas.1", `${w}: as três telas trocam no lugar e não prendem a rolagem ${JSON.stringify(r)}`); }
    const q = await p.evaluate(() => { const d = [...document.querySelectorAll(".faq details")]; d.forEach((x) => (x.open = true)); return d.length + "|" + d.filter((x) => x.querySelector("p").offsetHeight > 15).length; }); ok(q === "6|6", `${w}: seis perguntas com resposta (${q})`);
    ok(!er.length, `${w}: sem erro ${er}`); await c.close();
  }));
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falha(s)" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log("FALHOU", e.message.slice(0, 500)); process.exit(1); });
