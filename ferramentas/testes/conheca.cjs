// Página /conheca: nada sai da tela, imagens e fontes carregam, a conta e as abas funcionam, links certos.
// Uso: node ferramentas/testes/conheca.cjs [fotos] [https://sallos.com.br/]
const { chromium } = require("playwright"); const path = require("path"); const fs = require("fs");
const { servidor } = require("../comum.cjs");
const fotos = process.argv.includes("fotos"), fora = process.argv.find((a) => /^https?:/.test(a));
const saida = path.join(__dirname, "..", "saida", "conheca-pagina");
(async () => {
  const s = fora ? { url: fora, fechar() {} } : await servidor(); const u = s.url.replace(/\/?$/, "/") + "conheca/";
  if (fotos) fs.mkdirSync(saida, { recursive: true });
  const b = await chromium.launch(); let falhas = 0;
  const ok = (c, t) => { if (!c) { falhas++; console.log("FALHOU", t); } };
  await Promise.all([344, 360, 390, 412, 600, 720, 1024, 1440, 1920].map(async (w) => {
    const p = await b.newPage({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: w < 700 ? 2 : 1 });
    const er = []; p.on("pageerror", (e) => er.push(e.message)); p.on("response", (r) => { if (r.status() >= 400) er.push(r.status() + " " + r.url()); });
    await p.goto(u); const l1 = await p.evaluate(() => document.fonts.ready.then(() => ["Gabarito", "Figtree"].every((f) => document.fonts.check("16px " + f))));
    ok(l1, w + " fontes");
    const alt = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < alt; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ vaza: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll("body *")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && !e.closest(".p3,.tabs") && (q.right > innerWidth + 1 || q.left < -1); }).length, img: [...document.images].filter((i) => !i.hidden && !i.naturalWidth).map((i) => i.src) }));
    ok(r.vaza <= 0 && !r.fora && !r.img.length, w + " " + JSON.stringify(r));
    await p.evaluate(() => { for (const [i, v] of [["pl", 14], ["va", 1600], ["pr", 60]]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event("input")); } });
    ok(/44\.800/.test(await p.textContent("#fim")) && (await p.textContent("#np")) === "28 plantões", w + " conta");
    for (let i = 0; i < 5; i++) { await p.click("#t" + i); await p.waitForFunction((i) => document.querySelectorAll("#tela .cel img")[i].naturalWidth > 0, i, { timeout: 6000 }).catch(() => ok(0, w + " aba " + i)); }
    ok((await p.$$('#historia .hist li')).length === 3 && (await p.$$('.bag .zap')).length === 2, w + ' história e conversas');
    // a moldura preta dos celulares é igual em todos (em % ela engrossava na abertura)
    const bordas = await p.$$eval('.cel', (l) => l.filter((c) => c.offsetWidth).map((c) => Math.round([...c.querySelectorAll('img')].find((i) => i.offsetWidth).getBoundingClientRect().left - c.getBoundingClientRect().left)));
    ok(bordas.length > 3 && bordas.every((x) => x === 7), w + ' moldura igual em todos: ' + bordas.join(','));
    // relógio do tempo perdido: roda sozinho até o fim, e os botões refazem a conta
    await p.evaluate(() => document.getElementById("rel").scrollIntoView({ block: "center" }));
    ok(await p.waitForFunction(() => document.getElementById("hrs").textContent === "60h", null, { timeout: 12000 }).then(() => 1, () => 0), w + " relógio");
    await p.click("#tl li:nth-child(1) button:last-of-type"); await p.click("#tl li:nth-child(1) button:last-of-type"); await p.waitForTimeout(900);
    ok((await p.textContent("#hrs")) === "69h" && /^Mais de 5 plantões/.test(await p.textContent("#rs")) && (await p.$$("#vol i")).length === 6, w + " relógio ajustado");
    for (let i = 0; i < 24; i++) await p.evaluate(() => document.querySelectorAll("#tl li button:first-of-type").forEach((b) => b.click()));
    ok((await p.textContent("#hrs")) === "0h" && /Nenhuma/.test(await p.textContent("#rs")), w + " relógio zerado");
    await p.evaluate(() => { for (let i = 0; i < 24; i++) document.querySelectorAll("#tl li button:last-of-type").forEach((b) => b.click()); }); await p.waitForTimeout(900);
    ok((await p.textContent("#hrs")) === "416h" && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), w + " relógio no máximo");
    await p.click("summary"); ok(await p.$eval("details", (d) => d.open), w + " pergunta");
    const lk = await p.$$eval("a[href]", (a) => [...new Set(a.map((x) => x.getAttribute("href")))]); ok(lk.every((x) => ["/", "#topo", "/privacidade/", "/termos/", "mailto:sallossuporte@gmail.com"].includes(x)), "links " + lk);
    ok(!er.length, w + " erros " + er.join(" | "));
    if (fotos && [390, 1440].includes(w)) { await p.reload(); await p.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(saida, w + ".png"), fullPage: true }); }
    await p.close();
  }));
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falhas" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})();
