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
    const r = await p.evaluate(() => ({ vaza: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll("body *")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && !e.closest(".tabs") && (q.right > innerWidth + 1 || q.left < -1); }).length, img: [...document.images].filter((i) => !i.hidden && !i.naturalWidth).map((i) => i.src) }));
    ok(r.vaza <= 0 && !r.fora && !r.img.length, w + " " + JSON.stringify(r));
    await p.evaluate(() => { for (const [i, v] of [["pl", 14], ["va", 1600], ["pr", 60]]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event("input")); } });
    ok(/44\.800/.test(await p.textContent("#fim")) && (await p.textContent("#np")) === "28 plantões", w + " conta");
    for (let i = 0; i < 6; i++) { await p.click("#t" + i); await p.waitForFunction((i) => document.querySelectorAll("#tela .cel img")[i].naturalWidth > 0, i, { timeout: 6000 }).catch(() => ok(0, w + " aba " + i)); }
    ok((await p.$$('#historia .hist li')).length === 3 && (await p.$$('.bag .zap')).length === 2, w + ' história e conversas');
    // a moldura preta dos celulares é igual em todos (em % ela engrossava na abertura)
    const bordas = await p.$$eval('.cel', (l) => l.filter((c) => c.offsetWidth).map((c) => Math.round([...c.querySelectorAll('img')].find((i) => i.offsetWidth).getBoundingClientRect().left - c.getBoundingClientRect().left)));
    ok(bordas.length === 3 && bordas.every((x) => x === 7), w + ' moldura igual em todos: ' + bordas.join(','));
    // toque guiado: tocar fora não anda; 7 toques lançam; "Fazer de novo" volta ao começo
    await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center" })); await p.waitForFunction(() => [...document.querySelectorAll("#gt img")].every((i) => i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => ok(0, w + " telas do toque guiado"));
    const gx = await (await p.$("#gt")).boundingBox(); await p.mouse.click(gx.x + 12, gx.y + 12); ok(/1 de 7/.test(await p.textContent("#gb")), w + " toque fora");
    for (let i = 1; i <= 7; i++) {
      await p.waitForTimeout(330); const m = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"), t = q("gt"); return { n: document.getElementById("gb").textContent, sai: g.left < t.left || g.right > t.right + 1 || g.top < t.top || g.bottom > t.bottom || a.left < t.left - 1 || a.right > t.right + 1, cobre: !(g.bottom <= a.top || g.top >= a.bottom), img: [...document.querySelectorAll("#gt img")].findIndex((x) => x.classList.contains("on")) }; });
      ok(m.n.includes(i + " de 7") && !m.sai && !m.cobre && m.img === i - 1, w + " toque " + i + " " + JSON.stringify(m));
      if (fotos && [390, 1440].includes(w) && [1, 4, 6, 7].includes(i)) await p.screenshot({ path: path.join(saida, `guia-${w}-${i}.png`) });
      await p.click("#ga");
    }
    await p.waitForTimeout(400); ok(/está na agenda/.test(await p.textContent("#gb")) && !(await p.isVisible("#ga")) && (await p.isVisible("#gde")), w + " fim do toque guiado");
    if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-8.png`) });
    if (w < 700) { // celular baixo: depois de cada toque, o próximo lugar fica à vista sem a pessoa rolar
      await p.setViewportSize({ width: w, height: 600 }); await p.click("#gde"); await p.evaluate(() => document.getElementById("ga").scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
      for (let i = 1; i <= 7; i++) { const v = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"); return Math.min(a.top, g.top) >= 0 && Math.max(a.bottom, g.bottom) <= innerHeight; }); ok(v, w + " baixo: toque " + i + " fora da vista"); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(900); }
      await p.setViewportSize({ width: w, height: 800 });
    }
    await p.click("#gde"); ok(/1 de 7/.test(await p.textContent("#gb")), w + " fazer de novo");
    // relógio do tempo perdido: roda sozinho até o fim, e os botões refazem a conta
    await p.evaluate(() => document.getElementById("rel").scrollIntoView({ block: "center" }));
    ok(await p.waitForFunction(() => document.getElementById("hrs").textContent === "60h", null, { timeout: 12000 }).then(() => 1, () => 0), w + " relógio");
    for (const [m, h, f, r] of [["100", "86h", /^Mais de 7 plantões/, "1h40"], ["0", "0h", /^Nenhuma/, "0 min"], ["10", "8h", /^Quase um/, "10 min"], ["480", "416h", /^Mais de 34/, "8h"]]) {
      await p.fill("#mi", m); await p.waitForTimeout(700); const t = await p.evaluate(() => ["hrs", "rs", "omi"].map((i) => document.getElementById(i).textContent));
      ok(t[0] === h && f.test(t[1]) && t[2] === r && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), w + " relógio " + m + ": " + t);
    }
    // computador: uma imagem por vez, mês ou ano
    await p.click("#pcb button:last-child"); ok(await p.waitForFunction(() => { const [a, b] = document.querySelectorAll("#pci img"); return a.hidden && !b.hidden && b.naturalWidth > 0; }, null, { timeout: 6000 }).then(() => 1, () => 0), w + " ano no computador");
    await p.click("#pcb button:first-child"); ok(await p.evaluate(() => { const [a, b] = document.querySelectorAll("#pci img"); return !a.hidden && b.hidden; }), w + " mês no computador");
    await p.click("summary"); ok(await p.$eval("details", (d) => d.open), w + " pergunta");
    const lk = await p.$$eval("a[href]", (a) => [...new Set(a.map((x) => x.getAttribute("href")))]); ok(lk.every((x) => ["/", "#topo", "/privacidade/", "/termos/", "mailto:sallossuporte@gmail.com"].includes(x)), "links " + lk);
    ok(!er.length, w + " erros " + er.join(" | "));
    if (fotos && [390, 1440].includes(w)) { await p.reload(); await p.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(saida, w + ".png"), fullPage: true }); }
    await p.close();
  }));
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falhas" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})();
