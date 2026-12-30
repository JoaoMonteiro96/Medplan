// Página /conheca: nada sai da tela nem rola para o lado, imagens e fontes carregam, as três telas principais e a simulação funcionam, links certos.
// Uso: node ferramentas/testes/conheca.cjs [390,1440] [sem-extras] [fotos] [https://sallos.com.br/]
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
    // abertura: tocar fora não anda; três toques (um deles duplo) somam e tiram do caixa, e o fim leva ao teste com o lugar do toque à vista
    const hx = await (await p.$("#ht")).boundingBox(); await p.waitForTimeout(1100); await p.mouse.click(hx.x + hx.width / 2, hx.y + 30); ok(/1 de 3/.test(await p.textContent("#hb")), w + " abertura: toque fora");
    for (const [i, v] of [[1, "+ R$ 3.400"], [2, "+ R$ 2.040"], [3, "− R$ 2.900"]]) { const hq = await (await p.$("#ha")).boundingBox(); await p.mouse.click(hq.x + hq.width / 2, hq.y + hq.height / 2); /* toque no ponto, sem a rolagem automática do teste, que com a máquina ocupada empurrava a página por cima da abertura */ await p.evaluate(() => document.getElementById("ha").click()); await p.waitForTimeout(300);
      ok((await p.textContent("#hgd")).replace(/\u00a0/g, " ") === v, w + " abertura: selo do toque " + i); await p.waitForFunction((t) => document.getElementById("hb").textContent.includes(t) && !document.getElementById("ht").classList.contains("conta"), i < 3 ? `${i + 1} de 3` : "Você só marcou", { timeout: 4000 }).catch(() => ok(0, w + " abertura: depois do toque " + i)); }
    const fa = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), g = q("hb"), t = q("ht"); return { dentro: g.top >= t.top && g.bottom <= t.bottom && g.left >= t.left - 1 && g.right <= t.right + 1, n: getComputedStyle(document.getElementById("hgv")).visibility, claro: !document.querySelector(".h h1").hasAttribute("data-saiu") }; }); ok(fa.dentro && fa.n === "hidden" && fa.claro, w + " abertura: fim " + JSON.stringify(fa));
    await p.click("#hb a"); await p.waitForTimeout(1300); ok(await p.evaluate(() => { const r = document.querySelector("#dor h2").getBoundingClientRect(); return r.top >= 50 && r.bottom < innerHeight; }), w + " fim da abertura leva às conversas");
    await p.evaluate(() => document.querySelector('a[href="#lancar"]').click()); await p.waitForTimeout(1500); ok(await p.evaluate(() => { const r = document.getElementById("ga").getBoundingClientRect(), b = document.getElementById("gb").getBoundingClientRect(); return Math.min(r.top, b.top) >= 60 && r.bottom <= innerHeight; }), w + " link Testar: o lugar do toque aparece");
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const alt = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < alt; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ vaza: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll("body *")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && !e.closest(".h") && (q.right > innerWidth + 1 || q.left < -1); }).length, img: [...document.images].filter((i) => !i.hidden && i.src && !i.naturalWidth).map((i) => i.src) }));
    ok(r.vaza <= 0 && !r.fora && !r.img.length, w + " " + JSON.stringify(r));
    // um jeito só de navegar: nada na página rola para o lado
    ok(await p.evaluate(() => ![...document.querySelectorAll("body *")].some((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1)), w + " nada rola para o lado");
    // as três telas: pergunta do colega, resposta, frase e a tela inteira dentro do cartão, sem nada cortado
    const pil = await p.evaluate(async () => { await Promise.all([...document.querySelectorAll(".pil,.pil *")].flatMap((x) => x.getAnimations()).map((x) => x.finished.catch(() => 0)));
      return [...document.querySelectorAll(".pil")].map((c) => { const r = c.getBoundingClientRect(), i = c.querySelector(".cel").getBoundingClientRect(), g = c.querySelector("img"), t = c.querySelector(".pt").getBoundingClientRect(); return { id: c.id, q: !!c.querySelector(".pq").textContent && !!c.querySelector("h3").textContent && !!c.querySelector(".ps").textContent, img: g.naturalWidth > 0, dentro: i.top >= r.top && i.bottom <= r.bottom + 1 && i.left >= r.left && i.right <= r.right, livre: t.bottom <= i.top + 1 || t.right <= i.left + 1, larg: Math.round(i.width), vis: getComputedStyle(c).opacity }; }); });
    ok(pil.map((x) => x.id).join() === "agenda,recebimentos,hoje" && pil.every((x) => x.q && x.img && x.dentro && x.livre && x.larg >= 200 && x.vis === "1"), w + " três telas " + JSON.stringify(pil));
    ok((await p.$$(".tm li")).length === 6 && (await p.$$eval(".tm li", (l) => l.every((x) => x.querySelector("b").textContent && x.offsetHeight < 140))), w + " o resto citado em seis linhas curtas");
    // a ordem da página: o problema e as três telas, o teste, o que mais faz, quem fez, dúvidas, convite
    const tit = await p.$$eval("main > section h2", (l) => l.map((x) => x.textContent.slice(0, 11)).join("|")); ok(tit === "Você deu o |Com o Sallo|Teste agora|E ele ainda|A gente cri|Antes de co|Veja quem t", w + " ordem: " + tit);
    const dor = await p.evaluate(async () => { const b = document.querySelector("#dor .bag"); b.scrollIntoView({ block: "center" }); await new Promise((f) => setTimeout(f, 400)); await Promise.all([...b.querySelectorAll("*"), b].flatMap((x) => x.getAnimations()).map((x) => x.finished.catch(() => 0)));
      const r = document.querySelector("#dor").getBoundingClientRect(); return { zap: b.querySelectorAll(".zap").length, bal: b.querySelectorAll(".bal").length, lin: b.querySelectorAll(".ext div").length, nao: b.querySelectorAll(".ext .nao").length, img: document.querySelectorAll("#dor img").length, vis: [...b.querySelectorAll("figure,.bal,.ext div")].every((x) => getComputedStyle(x).opacity === "1"), alt: Math.round(r.height / innerHeight * 10) / 10 }; });
    ok(dor.zap === 2 && dor.bal === 6 && dor.lin === 3 && dor.nao === 2 && dor.img === 0 && dor.vis && dor.alt <= 1.45, w + " a dor: duas conversas e o que caiu, sem tela do app " + JSON.stringify(dor));
    ok((await p.$$('#historia .dep figure')).length === 2 && (await p.$$('.fim .lnk .bt')).length === 1, w + ' quem fez e o convite');
    // a moldura preta dos celulares é igual em todos (em % ela engrossava na abertura)
    const bordas = await p.$$eval('.cel', (l) => l.filter((c) => c.offsetWidth).map((c) => parseFloat(getComputedStyle(c).paddingLeft)));
    ok(bordas.length === 5 && bordas.every((x) => x === 7), w + ' moldura igual em todos: ' + bordas.join(','));
    // use o app agora: tocar fora não anda; lançar, cobrar quem não pagou e investir, com o caixa mudando de verdade
    const etapas = [["Lançar", 7, null], ["Cobrar", 2, null], ["Investir", 6, "− R$\u00a04.000"]];
    await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center" })); await p.waitForFunction(() => [...document.querySelectorAll("#gt img")].slice(0, 8).every((i) => i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => ok(0, w + " telas do toque guiado"));
    const gx = await (await p.$("#gt")).boundingBox(); await p.mouse.click(gx.x + 12, gx.y + 12); ok(/1 de 7/.test(await p.textContent("#gb")), w + " toque fora");
    for (const [k, [nome, qt, fim]] of etapas.entries()) {
      ok((await p.textContent('#ge [aria-pressed="true"]')).includes(nome), w + " etapa " + nome);
      for (let i = 1; i <= qt; i++) {
        await p.evaluate(() => Promise.all(["ga", "gb"].flatMap((i) => document.getElementById(i).getAnimations()).map((x) => x.finished.catch(() => 0)))); // o destaque parou de deslizar
        const m = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"), t = q("gt"); return { n: document.getElementById("gb").textContent, sai: g.left < t.left || g.right > t.right + 1 || g.top < t.top || g.bottom > t.bottom || a.left < t.left - 1 || a.right > t.right + 1, cobre: !(g.bottom <= a.top || g.top >= a.bottom), img: document.querySelectorAll("#gt img.on").length }; });
        ok(m.n.includes(i + " de " + qt) && !m.sai && !m.cobre && m.img === 1, w + " " + nome + " toque " + i + " " + JSON.stringify(m));
        if (fotos && [390, 1440].includes(w)) { await p.waitForTimeout(1500); await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-${i}.png`) }); }
        await p.click("#ga"); await p.waitForFunction((k) => document.getElementById("gb").textContent.includes(k) || !document.querySelector("#gt .balg:not(.acaba)"), `${i + 1} de`, { timeout: 4000 }).catch(() => ok(0, w + " não andou"));
      }
      if (fim) { // conta do valor antigo até o novo, sem sair do celular, e depois mostra a foto de verdade
        await p.waitForTimeout(350); const c = await p.evaluate(() => { const v = document.getElementById("gv"), d = document.getElementById("gd"), r = d.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { v: getComputedStyle(v).visibility, d: d.textContent, dentro: r.right <= t.right && r.left > t.left, livre: v.getBoundingClientRect().right <= r.left + 1 }; });
        ok(c.v === "visible" && c.d === fim && c.dentro && c.livre, w + " conta do caixa " + nome + " " + JSON.stringify(c)); if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-conta.png`) });
      }
      await p.waitForTimeout(1500); const f = await p.evaluate(() => { const g = document.getElementById("gb"), a = g.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { cor: getComputedStyle(g).color, dentro: a.top >= t.top && a.bottom <= t.bottom, conta: getComputedStyle(document.getElementById("gv")).visibility, alvo: document.getElementById("ga").hidden, bt: !!g.querySelector("button") }; });
      ok(f.cor === "rgb(15, 34, 25)" && f.dentro && f.conta === "hidden" && f.alvo && f.bt, w + " fim de " + nome + " " + JSON.stringify(f));
      if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-fim.png`) });
      await p.click("#gb button"); await p.waitForTimeout(200);
    }
    ok(/1 de 7/.test(await p.textContent("#gb")), w + " fazer de novo");
    await p.click("#ge button:nth-child(3)"); await p.waitForTimeout(150); ok(/1 de 6/.test(await p.textContent("#gb")), w + " pular para Investir");
    if (w < 700) { // celular baixo: depois de cada toque, o próximo lugar fica à vista sem a pessoa rolar
      await p.setViewportSize({ width: w, height: 600 });
      for (const [k, [nome, qt]] of etapas.entries()) { await p.click(`#ge button:nth-child(${k + 1})`); await p.waitForTimeout(700);
        for (let i = 1; i <= qt; i++) { const v = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"); return Math.min(a.top, g.top) >= 60 && Math.max(a.bottom, g.bottom) <= innerHeight; }); ok(v, w + " baixo: " + nome + " toque " + i + " fora da vista"); await p.waitForFunction(() => !document.getElementById("gt").classList.contains("conta")); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(700); }
        ok(await p.evaluate(() => { const g = document.querySelector("#gb button").getBoundingClientRect(), v = document.getElementById("gd"), r = v.getBoundingClientRect(); return g.bottom <= innerHeight && (!v.classList.contains("vai") || r.top >= 0); }), w + " baixo: fim de " + nome + " à vista"); }
      await p.setViewportSize({ width: w, height: 800 });
    }
    await p.click("summary"); ok(await p.$eval("details", (d) => d.open), w + " pergunta");
    const lk = await p.$$eval("a[href]", (a) => [...new Set(a.map((x) => x.getAttribute("href")))]); ok(lk.every((x) => ["/", "/?criar=1", "#topo", "#dor", "#telas", "#lancar", "#historia", "#duvidas", "/privacidade/", "/termos/", "mailto:sallossuporte@gmail.com"].includes(x)), "links " + lk);
    ok(!er.length, w + " erros " + er.join(" | "));
    if (fotos && [390, 1440].includes(w)) { await p.reload(); await p.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(saida, w + ".png"), fullPage: true }); }
    await p.close();
  }));
  if (!process.argv.includes("sem-extras")) { // o que a revisão de 26/12/2026 achou e não pode voltar
  const nova = async (o, f) => { const c = await b.newContext(o), p = await c.newPage(); await f(p); await c.close(); };
  await Promise.all([
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // internet lenta: a tela só troca quando a próxima chegou
      await p.route(/g-\d+\.webp/, async (r) => { if (!/g-08/.test(r.request().url())) await new Promise((f) => setTimeout(f, 1200)); await r.continue(); }); await p.goto(u); await p.click("#ha"); await p.waitForTimeout(300);
      ok(await p.evaluate(() => { const i = document.querySelector("#ht img.on"); return i.complete && i.naturalWidth > 0; }), "internet lenta: a tela não fica em branco"); await p.waitForFunction(() => /2 de 3/.test(document.getElementById("hb").textContent), null, { timeout: 6000 }).catch(() => ok(0, "internet lenta: anda quando a tela chega")); }),
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // a internet cai na hora do toque e volta: o botão continua valendo
      let cai = 1; await p.route(/g-(09|01)\.webp/, (r) => (cai ? r.abort() : r.continue())); await p.goto(u); await p.waitForTimeout(700); await p.click("#ha"); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(500); cai = 0;
      await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(900); ok(/2 de 7/.test(await p.textContent("#gb")), "internet volta: o teste anda"); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(500); await p.click("#ha"); await p.waitForTimeout(1500); ok(/2 de 3/.test(await p.textContent("#hb")), "internet volta: a abertura anda"); }),
    nova({ viewport: { width: 390, height: 664 }, reducedMotion: "reduce" }, async (p) => { // menos movimento e teclado: chega ao fim e o foco não se perde
      await p.goto(u); await p.waitForTimeout(500); await p.focus("#ha"); for (let i = 0; i < 3; i++) { await p.keyboard.press("Enter"); await p.waitForTimeout(450); }
      ok(await p.evaluate(() => document.activeElement.matches("#hb a") && !document.getAnimations().some((a) => a.effect.getTiming().iterations === Infinity)), "menos movimento: foco no botão do fim"); }),
    nova({ viewport: { width: 1440, height: 900 } }, async (p) => { // teclado de volta: a abertura não fica com o foco escondido atrás da página
      await p.goto(u); await p.waitForTimeout(400); await p.focus("#ge button"); await p.waitForTimeout(800); await p.keyboard.press("Shift+Tab"); await p.waitForTimeout(1200);
      ok(await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && document.activeElement.contains(e); }), "teclado: foco à vista"); }),
    ...[[344, 640], [390, 664], [932, 430], [915, 330], [1229, 584], [1280, 600]].map(([l, a]) => nova({ viewport: { width: l, height: a } }, async (p) => { // celular deitado e notebook baixo
      await p.goto(u); await p.waitForTimeout(500); const r = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), t = q("ht"), g = q("hb"); return { larg: Math.round(t.width), saldo: g.top >= t.top + t.height * 236 / 844 - 1, dentro: g.left >= t.left - 1 && g.right <= t.right + 1, sim: q("ha").width }; });
      ok(await p.evaluate(() => document.querySelector("#hb small").innerText.includes("exemplo")), l + "x" + a + " a abertura diz que é exemplo"); ok(r.larg >= 215 && r.saldo && r.dentro && r.sim >= 30, l + "x" + a + " abertura " + JSON.stringify(r)); })),
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // a barra do navegador some no meio da conta: o número continua
      await p.goto(u); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center", behavior: "instant" })); await p.click("#ge button:nth-child(3)"); await p.waitForTimeout(400);
      for (let i = 0; i < 6; i++) { await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(i === 4 ? 1400 : i === 5 ? 250 : 480); } await p.setViewportSize({ width: 390, height: 740 }); await p.waitForTimeout(100);
      ok(await p.evaluate(() => getComputedStyle(document.getElementById("gv")).visibility === "visible"), "a conta não para quando a altura da tela muda"); }),
    fora ? 0 : nova({ viewport: { width: 390, height: 800 } }, async (p) => { // "Criar minha conta" abre em Criar conta, e "Entrar" em Entrar
      await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); for (const [q, t] of [["?criar=1", "criar"], ["", "entrar"]]) { if (t === "entrar") await p.evaluate(() => localStorage.setItem("mediplan-ja-entrou", "1")); /* desde 27/12/2026, celular que nunca entrou abre em Criar conta: "Entrar" vale para quem já entrou */ await p.goto(s.url + q); const v = await p.waitForSelector(t === "criar" ? "#auth-nome" : ".auth-card", { timeout: 9000 }).then(() => p.$$("#auth-nome")).catch(() => null); ok(v && !!v.length === (t === "criar"), "app abre em " + t + " (" + q + ")"); } }),
  ]); }
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falhas" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})();
