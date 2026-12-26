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
  const lista = process.argv.slice(2).filter((x) => /^[\d,]+$/.test(x)).join().split(",").filter(Boolean).map(Number); // só algumas larguras: conheca.cjs 390,1440
  await Promise.all((lista.length ? lista : [344, 360, 390, 412, 600, 720, 1024, 1440, 1920]).map(async (w) => {
    const p = await b.newPage({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: w < 700 ? 2 : 1 });
    const er = []; p.on("pageerror", (e) => er.push(e.message)); p.on("response", (r) => { if (r.status() >= 400) er.push(r.status() + " " + r.url()); });
    await p.goto(u); const l1 = await p.evaluate(() => document.fonts.ready.then(() => ["Gabarito", "Figtree"].every((f) => document.fonts.check("16px " + f))));
    ok(l1, w + " fontes");
    const alt = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < alt; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ vaza: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll("body *")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && !e.closest(".tabs,.h,.trilho,.mural,.bag") && (q.right > innerWidth + 1 || q.left < -1); }).length, img: [...document.images].filter((i) => !i.hidden && i.src && !i.naturalWidth).map((i) => i.src) }));
    ok(r.vaza <= 0 && !r.fora && !r.img.length, w + " " + JSON.stringify(r));
    await p.evaluate(() => { for (const [i, v] of [["pl", 14], ["va", 1600], ["pr", 60]]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event("input")); } });
    ok(/44\.800/.test(await p.textContent("#fim")) && (await p.textContent("#np")) === "28 plantões", w + " conta");
    // cada aba traz o seu cartão para o meio, com a tela inteira
    ok((await p.$$(".cart:not(.eco)")).length === 4 && (await p.$$(".cart:not(.eco) img")).length === 5, w + " quatro cartões, cinco telas");
    for (let i = 0; i < 4; i++) { await p.click("#t" + i); await p.waitForFunction((i) => { const c = document.getElementById("c" + i), r = c.getBoundingClientRect(), v = [...c.querySelectorAll("img")].filter((x) => x.offsetWidth); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 3 && document.getElementById("t" + i).getAttribute("aria-pressed") === "true" && document.querySelectorAll('.tabs [aria-pressed="true"]').length === 1 && v.length === 1 && v[0].naturalWidth > 0 && v[0].getBoundingClientRect().bottom <= r.bottom && v[0].getBoundingClientRect().top >= r.top; }, i, { timeout: 6000 }).catch(() => ok(0, w + " aba " + i)); }
    ok(await p.evaluate(() => { const t = document.querySelector(".tabs"); return t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }), w + " as quatro abas à vista");
    // Investimentos tem duas telas: cotação e dividendos
    await p.click("#t1"); await p.waitForTimeout(900); await p.click(".duo button:nth-child(2)"); await p.waitForTimeout(800); ok(await p.evaluate(() => { const v = [...document.querySelectorAll("#c1 img")].filter((x) => x.offsetWidth); return v.length === 1 && /dividendos/.test(v[0].src) && document.querySelector(".duo button:nth-child(2)").getAttribute("aria-pressed") === "true"; }), w + " dividendos na segunda tela"); await p.click(".duo button:nth-child(1)"); await p.click("#t0");
    // abertura: cinco celulares, um no meio; pausar para tudo
    ok((await p.$$("#leque .cel")).length === 5 && (await p.$$eval("#leque .cel", (l) => l.filter((x) => x.style.getPropertyValue("--k").trim() === "0").length)) === 1, w + " leque");
    await p.evaluate(() => document.querySelector(".pausa").click()); ok((await p.$$eval(".pausa", (l) => l.every((x) => x.getAttribute("aria-pressed") === "true"))), w + " pausar");
    // a ordem da página conta uma história: problema, custo, solução, o que mais faz, quem fez, dúvidas, convite
    const tit = await p.$$eval("main > section h2", (l) => l.map((x) => x.textContent.slice(0, 11)).join("|")); ok(tit === "Você deu o |Quanto isso|Com o Sallo|E ele ainda|A gente cri|Antes de co|Acompanhe o", w + " ordem: " + tit);
    ok((await p.$$('.bag .zap')).length === 2 && (await p.$$('#historia .dep figure')).length === 2, w + ' conversas e quem fez');
    // a conversa entre médicos: cada pergunta traz a resposta e a tela, inteiras dentro da janela, também em celular baixo; e volta certo
    for (const alto of w < 700 ? [600, 800] : [640, 900]) { await p.setViewportSize({ width: w, height: alto });
      for (const k of [0, 1, 2, 1]) { await p.evaluate((k) => { document.documentElement.style.scrollBehavior = "auto"; const m = document.getElementById("mural").getBoundingClientRect(); scrollBy(0, m.top + ((k + 0.5) / 3) * (m.height - innerHeight)); }, k);
        await p.waitForFunction((k) => { const i = [...document.querySelectorAll("#cvc img")], f = [...document.querySelectorAll("#fio>*")], v = document.querySelector("#cvc").getBoundingClientRect(), r = document.querySelector("#fio").parentNode.getBoundingClientRect(), a = f[k * 2].getBoundingClientRect(), z = f[k * 2 + 1].getBoundingClientRect(); const na = f[k * 2 + 1].getAnimations().length + document.getElementById("fio").getAnimations().length;
          return !na && i.filter((x) => x.classList.contains("v")).length === 1 && i[k].classList.contains("v") && i[k].naturalWidth > 0 && f.filter((x) => x.classList.contains("v")).length === k * 2 + 2 && !document.querySelector("#fio .dig") && a.top >= r.top && z.bottom <= r.bottom + 1 && r.top >= 60 && Math.max(v.bottom, r.bottom) <= innerHeight + 1 && v.top >= 60 && v.height > 250; }, k, { timeout: 5000 }).catch(() => ok(0, w + "x" + alto + " conversa " + k)); } }
    await p.setViewportSize({ width: w, height: w < 700 ? 800 : 900 });
    // a moldura preta dos celulares é igual em todos (em % ela engrossava na abertura)
    const bordas = await p.$$eval('.cel', (l) => l.filter((c) => c.offsetWidth).map((c) => parseFloat(getComputedStyle(c).paddingLeft)));
    ok(bordas.length >= 11 && bordas.every((x) => x === 7), w + ' moldura igual em todos: ' + bordas.join(','));
    // use o app agora: tocar fora não anda; lançar, receber, pagar e investir, com o caixa mudando de verdade
    const etapas = [["Lançar", 7, null], ["Receber", 2, "+ R$ 2.040"], ["Pagar", 3, "− R$ 2.900"], ["Investir", 6, "− R$ 4.000"]];
    await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center" })); await p.waitForFunction(() => [...document.querySelectorAll("#gt img")].slice(0, 8).every((i) => i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => ok(0, w + " telas do toque guiado"));
    const gx = await (await p.$("#gt")).boundingBox(); await p.mouse.click(gx.x + 12, gx.y + 12); ok(/1 de 7/.test(await p.textContent("#gb")), w + " toque fora");
    for (const [k, [nome, qt, fim]] of etapas.entries()) {
      ok((await p.textContent('#ge [aria-pressed="true"]')).includes(nome), w + " etapa " + nome);
      for (let i = 1; i <= qt; i++) {
        await p.evaluate(() => Promise.all(["ga", "gb"].flatMap((i) => document.getElementById(i).getAnimations()).map((x) => x.finished.catch(() => 0)))); // o destaque parou de deslizar
        const m = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"), t = q("gt"); return { n: document.getElementById("gb").textContent, sai: g.left < t.left || g.right > t.right + 1 || g.top < t.top || g.bottom > t.bottom || a.left < t.left - 1 || a.right > t.right + 1, cobre: !(g.bottom <= a.top || g.top >= a.bottom), img: document.querySelectorAll("#gt img.on").length }; });
        ok(m.n.includes(i + " de " + qt) && !m.sai && !m.cobre && m.img === 1, w + " " + nome + " toque " + i + " " + JSON.stringify(m));
        if (fotos && [390, 1440].includes(w)) { await p.waitForTimeout(1500); await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-${i}.png`) }); }
        await p.click("#ga");
      }
      if (fim) { // conta do valor antigo até o novo, sem sair do celular, e depois mostra a foto de verdade
        await p.waitForTimeout(500); const c = await p.evaluate(() => { const v = document.getElementById("gv"), d = document.getElementById("gd"), r = d.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { v: getComputedStyle(v).visibility, d: d.textContent, dentro: r.right <= t.right && r.left > t.left, livre: v.getBoundingClientRect().right <= r.left + 1 }; });
        ok(c.v === "visible" && c.d === fim && c.dentro && c.livre, w + " conta do caixa " + nome + " " + JSON.stringify(c)); if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-conta.png`) });
      }
      await p.waitForTimeout(1500); const f = await p.evaluate(() => { const g = document.getElementById("gb"), a = g.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { cor: getComputedStyle(g).color, dentro: a.top >= t.top && a.bottom <= t.bottom, conta: getComputedStyle(document.getElementById("gv")).visibility, alvo: document.getElementById("ga").hidden, bt: !!g.querySelector("button") }; });
      ok(f.cor === "rgb(15, 34, 25)" && f.dentro && f.conta === "hidden" && f.alvo && f.bt, w + " fim de " + nome + " " + JSON.stringify(f));
      if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-fim.png`) });
      await p.click("#gb button");
    }
    ok(/1 de 7/.test(await p.textContent("#gb")), w + " fazer de novo");
    await p.click("#ge button:nth-child(3)"); ok(/1 de 3/.test(await p.textContent("#gb")), w + " pular para Pagar");
    if (w < 700) { // celular baixo: depois de cada toque, o próximo lugar fica à vista sem a pessoa rolar
      await p.setViewportSize({ width: w, height: 600 });
      for (const [k, [nome, qt]] of etapas.entries()) { await p.click(`#ge button:nth-child(${k + 1})`); await p.waitForTimeout(700);
        for (let i = 1; i <= qt; i++) { const v = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"); return Math.min(a.top, g.top) >= 60 && Math.max(a.bottom, g.bottom) <= innerHeight; }); ok(v, w + " baixo: " + nome + " toque " + i + " fora da vista"); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(700); }
        ok(await p.evaluate(() => { const g = document.querySelector("#gb button").getBoundingClientRect(), v = document.getElementById("gd"), r = v.getBoundingClientRect(); return g.bottom <= innerHeight && (!v.classList.contains("vai") || r.top >= 0); }), w + " baixo: fim de " + nome + " à vista"); }
      await p.setViewportSize({ width: w, height: 800 });
    }
    // relógio do tempo perdido: roda sozinho até o fim, e os botões refazem a conta
    await p.evaluate(() => document.getElementById("rel").scrollIntoView({ block: "center" }));
    ok(await p.waitForFunction(() => document.getElementById("hrs").textContent === "60h", null, { timeout: 12000 }).then(() => 1, () => 0), w + " relógio");
    for (const [m, h, f, r] of [["100", "86h", /^Mais de 7 plantões/, "1h40"], ["0", "0h", /^Nenhuma/, "0 min"], ["10", "8h", /^Quase um/, "10 min"], ["480", "416h", /^Mais de 34/, "8h"]]) {
      await p.fill("#mi", m); await p.waitForTimeout(700); const t = await p.evaluate(() => ["hrs", "rs", "omi"].map((i) => document.getElementById(i).textContent));
      ok(t[0] === h && f.test(t[1]) && t[2] === r && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), w + " relógio " + m + ": " + t);
    }
    await p.click("summary"); ok(await p.$eval("details", (d) => d.open), w + " pergunta");
    const lk = await p.$$eval("a[href]", (a) => [...new Set(a.map((x) => x.getAttribute("href")))]); ok(lk.every((x) => ["/", "#topo", "#lancar", "/privacidade/", "/termos/", "mailto:sallossuporte@gmail.com"].includes(x)), "links " + lk);
    ok(!er.length, w + " erros " + er.join(" | "));
    if (fotos && [390, 1440].includes(w)) { await p.reload(); await p.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(saida, w + ".png"), fullPage: true }); }
    await p.close();
  }));
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falhas" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})();
