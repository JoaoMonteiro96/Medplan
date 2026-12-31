// Página /conheca (refeita em 30/12/2026): nada sai da tela nem rola para o lado, imagens e fontes carregam, a abertura tem um botão só e nenhum celular,
// as três datas contam 63 dias, a cena "Sem o Sallos / Com o Sallos" troca de estado sem recado em cima de recado, o teste anda pelas quatro etapas e os links estão certos.
// Uso: node ferramentas/testes/conheca.cjs [390,1440] [sem-extras] [fotos] [https://sallos.com.br/]
const { chromium } = require("playwright"); const path = require("path"); const fs = require("fs");
const { servidor } = require("../comum.cjs");
const fotos = process.argv.includes("fotos"), fora = process.argv.find((a) => /^https?:/.test(a));
const saida = path.join(__dirname, "..", "saida", "conheca-pagina");
const PROIBIDAS = /revolucion|potencializ|transforme|descomplic|solução completa|de última geração|próximo nível|eleve seu|no mundo atual|em conclusão/i;
const PRECO = /assinatura|por mês|\/mês|mensalidade|7 dias grátis|plano (anual|mensal)|R\$\s?\d+,\d\d/i;
(async () => {
  const s = fora ? { url: fora, fechar() {} } : await servidor(); const u = s.url.replace(/\/?$/, "/") + "conheca/";
  if (fotos) fs.mkdirSync(saida, { recursive: true });
  const b = await chromium.launch(); let falhas = 0;
  const ok = (c, t) => { if (!c) { falhas++; console.log("FALHOU", t); } };
  // espera as transições e entradas de um pedaço da página terminarem
  const assentou = (p) => p.evaluate(() => new Promise((fim) => { let y = scrollY, igual = 0, voltas = 0; const id = setInterval(() => { voltas++; if (scrollY === y) igual++; else { igual = 0; y = scrollY; } if (igual >= 4 || voltas > 80) { clearInterval(id); fim(); } }, 50); })); // a página parou de rolar sozinha (com a máquina ocupada a rolagem suave demora mais que um tempo fixo)
  const parou = (p, sel) => p.evaluate((sel) => Promise.all([...document.querySelectorAll(sel)].flatMap((x) => x.getAnimations({ subtree: true })).map((x) => x.finished.catch(() => 0))), sel);
  // a cena: liga um estado pela chave e devolve o que está à vista
  const cena = async (p, e) => { await p.click(`.chave [data-e=${e}]`); await p.waitForTimeout(60); await parou(p, "#cena"); await p.waitForTimeout(60);
    return p.evaluate(() => { const c = document.getElementById("cena"), cr = c.getBoundingClientRect(), o = [...c.querySelectorAll(".ob")], rs = o.map((x) => x.getBoundingClientRect()), vis = (x) => { const g = getComputedStyle(x); return g.visibility !== "hidden" && +g.opacity > .99; };
      const bate = []; rs.forEach((a, i) => rs.forEach((d, j) => { if (i < j && a.left < d.right && d.left < a.right && a.top < d.bottom && d.top < a.bottom) bate.push(i + "x" + j); }));
      const ch = document.querySelector(".chave").getBoundingClientRect(), tit = document.querySelector("#telas h2").getBoundingClientRect();
      return { e: c.dataset.e, alt: c.offsetHeight, recados: o.filter(vis).length, linhas: [...c.querySelectorAll(".li")].filter(vis).length, folha: vis(c.querySelector(".fl")), bate,
        dentro: rs.every((r) => r.left >= cr.left - 6 && r.right <= cr.right + 6 && r.top >= cr.top - 8 && r.bottom <= cr.bottom + 8 && r.left >= 0 && r.right <= innerWidth),
        longeDoTitulo: rs.every((r) => r.top >= Math.min(ch.bottom, cr.top - 8) || r.left >= tit.right), onde: o.map((x) => x.querySelector("figcaption").textContent).join("|"),
        letra: Math.min(...[...c.querySelectorAll(".ob *")].filter((x) => x.childNodes.length && [...x.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())).map((x) => parseFloat(getComputedStyle(x).fontSize))),
        apertado: [...document.querySelectorAll(".chave button")].map((x) => x.getAttribute("aria-pressed")).join(), semLeitor: document.getElementById("csem").getAttribute("aria-hidden"), comLeitor: document.getElementById("ccom").getAttribute("aria-hidden") }; }); };
  const lista = process.argv.slice(2).filter((x) => /^[\d,]+$/.test(x)).join().split(",").filter(Boolean).map(Number); // só algumas larguras: conheca.cjs 390,1440
  await Promise.all((lista.length ? lista : [344, 360, 390, 412, 600, 720, 1024, 1440, 1920]).map(async (w) => {
    const p = await b.newPage({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: w < 700 ? 2 : 1 });
    const er = []; p.on("pageerror", (e) => er.push(e.message)); p.on("response", (r) => { if (r.status() >= 400) er.push(r.status() + " " + r.url()); });
    await p.goto(u); const l1 = await p.evaluate(() => document.fonts.ready.then(() => ["Gabarito", "Figtree"].every((f) => document.fonts.check("16px " + f))));
    ok(l1, w + " fontes");
    // abertura: a frase, um botão só, a micro-objeção colada nele, nenhum celular e nenhuma foto; cabe na primeira tela e, no celular, a parte seguinte já aparece
    await p.waitForTimeout(1500);
    const ab = await p.evaluate(() => { const h = document.getElementById("h"), q = (s) => h.querySelector(s), r = (x) => x.getBoundingClientRect(), bt = [...h.querySelectorAll("a,button")], m = q(".mes");
      return { h1: q("h1").innerText.replace(/\s+/g, " ").trim(), bts: bt.map((x) => x.textContent.trim() + " " + x.getAttribute("href")).join(), cel: h.querySelectorAll(".cel,img").length, micro: q(".ac small").textContent, juntos: r(q(".ac small")).top - r(q(".ac .bt")).bottom < 24,
        naTela: r(q(".ac .bt")).bottom <= innerHeight && r(q("h1")).top >= 60, pinta: getComputedStyle(q(".mt"), "::before").backgroundColor, visivel: [q("h1"), q(".s"), q(".ac")].every((x) => +getComputedStyle(x).opacity > .99),
        mes: m.offsetWidth ? m.querySelectorAll("li").length : 0, espia: r(document.querySelector("#dor h2")).top < innerHeight, linhas: [...h.querySelectorAll(".l")].every((l) => l.scrollWidth <= l.clientWidth + 1 && l.offsetHeight < parseFloat(getComputedStyle(l).fontSize) * 1.6), entrar: document.getElementById("nb").innerText.trim() + " " + document.getElementById("nb").getAttribute("href") }; });
    ok(ab.h1 === "Cada hospital paga num dia. O boleto não espera." && ab.bts === "Criar minha conta /?criar=1" && !ab.cel && /Gratuito na fase de testes\. Não pede cartão nem senha de banco\./.test(ab.micro) && ab.naTela && ab.visivel && ab.pinta === "rgb(212, 248, 113)" && ab.linhas && ab.entrar === "Entrar /", w + " abertura " + JSON.stringify(ab));
    ok(w >= 900 ? ab.mes === 6 : ab.mes === 0 && ab.espia, w + " abertura: o mês de exemplo só no computador; no celular a parte seguinte aparece " + JSON.stringify([ab.mes, ab.espia]));
    // a cena começa em "Sem o Sallos" e passa sozinha para "Com", uma vez, quando a caixa está à vista
    const antes = await p.evaluate(() => document.getElementById("cena").dataset.e); await p.evaluate(() => document.getElementById("cena").scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForFunction(() => document.getElementById("cena").dataset.e === "com", null, { timeout: 5000 }).catch(() => 0); await p.waitForTimeout(1500);
    const auto = await p.evaluate(() => ({ e: document.getElementById("cena").dataset.e, linhas: [...document.querySelectorAll("#cena .li")].every((x) => +getComputedStyle(x).opacity > .99), recados: [...document.querySelectorAll("#cena .ob")].every((x) => getComputedStyle(x).visibility === "hidden") }));
    ok(antes === "sem" && auto.e === "com" && auto.linhas && auto.recados, w + " a cena passa sozinha de sem para com " + antes + " " + JSON.stringify(auto));
    if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `cena-${w}-com.png`) });
    // a chave de dois botões: liga e desliga os dois estados quantas vezes a pessoa quiser; em "Sem", cinco recados que não se encostam; a caixa não muda de altura
    const fl = await p.evaluate(() => { const c = document.getElementById("cena"), n = (t) => +t.replace(/\D/g, ""), g = [...c.querySelectorAll(".fg")]; return { perguntas: g.map((x) => x.querySelector("h3").firstChild.nodeValue).join("|"), total: n(g[1].querySelector("h3 span").textContent), soma: [...g[1].querySelectorAll(".vl")].reduce((a, x) => a + n(x.textContent), 0), caixa: document.querySelector("#l-cx b").textContent.replace(/\u00a0/g, " "),
      ambar: [...document.querySelectorAll("main *")].filter((x) => getComputedStyle(x).color === "rgb(180, 83, 9)" && x.children.length === 0).map((x) => x.textContent).join(), chave: [...document.querySelectorAll(".chave button")].map((x) => x.textContent + ":" + Math.round(x.getBoundingClientRect().height)).join(), nota: document.querySelector("#telas .nota").textContent, celular: c.querySelectorAll("img,.cel").length }; });
    ok(fl.perguntas === "Quando é o plantão.|Quem te deve.|Quanto sobra." && fl.total === 14790 && fl.soma === 14790 && fl.caixa === "R$ 13.350" && fl.ambar === "atrasado" && /^Sem o Sallos:(4[4-9]|[5-9]\d)(\.\d+)?,Com o Sallos:(4[4-9]|[5-9]\d)/.test(fl.chave) && /exemplo/.test(fl.nota) && !fl.celular, w + " a folha " + JSON.stringify(fl));
    const c1 = await cena(p, "sem"); if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `cena-${w}-sem.png`) });
    ok(c1.e === "sem" && c1.recados === 5 && !c1.folha && !c1.linhas && !c1.bate.length && c1.dentro && c1.longeDoTitulo && c1.onde === "na cabeça|no grupo|no e-mail|no banco|no boleto" && c1.letra >= 13 && c1.apertado === "true,false" && c1.semLeitor === "false" && c1.comLeitor === "true", w + " sem o Sallos " + JSON.stringify(c1));
    const c2 = await cena(p, "com"); ok(c2.e === "com" && !c2.recados && c2.folha && c2.linhas === 6 && c2.alt === c1.alt && c2.apertado === "false,true" && c2.semLeitor === "true" && c2.comLeitor === "false", w + " com o Sallos " + JSON.stringify(c2));
    const c3 = await cena(p, "sem"), c4 = await cena(p, "com"); ok(c3.recados === 5 && !c3.bate.length && c4.linhas === 6 && c4.alt === c1.alt, w + " a chave vai e volta " + JSON.stringify([c3.recados, c3.bate, c4.linhas]));
    // no meio do caminho nenhum recado passa por cima do título
    await p.click(".chave [data-e=sem]"); await parou(p, "#cena"); await p.click(".chave [data-e=com]"); let alto = 1; for (let i = 0; i < 6; i++) { await p.waitForTimeout(110); alto = alto && await p.evaluate(() => { const t = document.querySelector(".chave").getBoundingClientRect(), c = document.getElementById("cena").getBoundingClientRect(); return [...document.querySelectorAll("#cena .ob")].every((x) => { const r = x.getBoundingClientRect(); return getComputedStyle(x).visibility === "hidden" || r.top >= c.top - 12; }) && c.top >= t.bottom - 1 || innerWidth >= 900; }); }
    ok(alto, w + " no caminho, os recados ficam dentro da caixa"); await parou(p, "#cena");
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('a[href="#lancar"]').click()); await p.waitForTimeout(1500); ok(await p.evaluate(() => { const r = document.getElementById("ga").getBoundingClientRect(), b = document.getElementById("gb").getBoundingClientRect(); return Math.min(r.top, b.top) >= 60 && r.bottom <= innerHeight; }), w + " link Testar: o lugar do toque aparece");
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const alt = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < alt; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ vaza: document.documentElement.scrollWidth - innerWidth, fora: [...document.querySelectorAll("body *")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && getComputedStyle(e).visibility !== "hidden" && (q.right > innerWidth + 1 || q.left < -1); }).length, img: [...document.images].filter((i) => !i.hidden && i.src && !i.naturalWidth).map((i) => i.src) }));
    ok(r.vaza <= 0 && !r.fora && !r.img.length, w + " " + JSON.stringify(r));
    // um jeito só de navegar: nada na página rola para o lado, nada fica preso na rolagem (só a barra de cima) e nada anda sozinho em laço
    ok(await p.evaluate(() => ![...document.querySelectorAll("body *")].some((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1)), w + " nada rola para o lado");
    const preso = await p.evaluate(() => ({ presos: [...document.querySelectorAll("body *")].filter((e) => /sticky|fixed/.test(getComputedStyle(e).position)).map((e) => e.id || e.className).join(), laco: document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity).length }));
    ok(preso.presos === "nav" && !preso.laco, w + " só a barra de cima fica presa e nada anda em laço " + JSON.stringify(preso));
    // tudo o que entra com a rolagem chegou: nada fica invisível depois de a página passar
    ok(await p.evaluate(() => [...document.querySelectorAll(".ent,.zap .bal,.lnk")].every((x) => +getComputedStyle(x).opacity > .99)), w + " tudo o que entra ao rolar ficou à vista");
    ok((await p.$$(".tm li")).length === 6 && (await p.$$eval(".tm li", (l) => l.every((x, i) => x.querySelector("b").textContent && x.querySelector("i").textContent === String(i + 1).padStart(2, "0") && x.offsetHeight < 140))) && !(await p.$$("#mais svg,#mais img")).length, w + " o resto citado em seis linhas numeradas, sem ícone");
    // a ordem da página: a dor, quem fez, sem/com, o teste, o que mais faz, dúvidas, convite
    const tit = await p.$$eval("main > section h2", (l) => l.map((x) => x.textContent.slice(0, 11)).join("|")); ok(tit === "Você deu o |A gente cri|Com o Sallo|Teste agora|E ele ainda|Antes de co|Veja quem t", w + " ordem: " + tit);
    // a dor: três datas enormes, a do meio só no contorno, sem nome de hospital, sem tela e sem objeto; a régua conta até 63 conforme a página rola
    const dor = await p.evaluate(async () => { const d = document.getElementById("dor"), re = document.getElementById("re"), c = () => +document.getElementById("cont").textContent, y = (k) => re.getBoundingClientRect().top + scrollY + re.offsetHeight * k - innerHeight * .66, esp = (ms) => new Promise((f) => setTimeout(f, ms));
      scrollTo({ top: y(-.3), behavior: "instant" }); await esp(700); const c0 = c(); scrollTo({ top: y(.5), behavior: "instant" }); await esp(900); const c1 = c(), enche = document.getElementById("ref").getBoundingClientRect().height / re.offsetHeight; scrollTo({ top: y(1.3), behavior: "instant" }); await esp(1100); const c2 = c();
      const n = [...d.querySelectorAll(".num")], r = d.getBoundingClientRect();
      return { datas: n.map((x) => x.textContent).join("|"), frases: [...d.querySelectorAll(".leg")].map((x) => x.textContent).join("|"), oco: [...d.querySelectorAll("li")].map((x) => +x.classList.contains("oco")).join(""), grande: Math.round(parseFloat(getComputedStyle(n[0]).fontSize)), cabem: n.every((x) => x.scrollWidth <= x.clientWidth + 1),
        conta: [c0, c1, c2], enche: Math.round(enche * 100), soma: d.querySelector(".soma").innerText.replace(/\s+/g, " "), nota: d.querySelector(".nota").textContent, coisas: d.querySelectorAll("img,.cel,figure").length, nomes: /Hospital|UPA/.test(d.innerText), vis: [...d.querySelectorAll(".num,.leg,.soma")].every((x) => +getComputedStyle(x).opacity > .99), alt: Math.round(r.height / innerHeight * 10) / 10 }; });
    ok(dor.datas === "09/12|10/01|10/02" && dor.frases === "Você deu o plantão.|O aluguel venceu.|O dinheiro do plantão caiu." && dor.oco === "010" && dor.grande >= Math.min(96, w * .26) && dor.cabem && dor.conta[0] === 0 && dor.conta[1] > 20 && dor.conta[1] < 45 && dor.conta[2] === 63 && dor.enche > 30 && dor.enche < 70 && /^63 dias entre o plantão e o dinheiro\.$/.test(dor.soma) && dor.nota === "Datas de exemplo." && !dor.coisas && !dor.nomes && dor.vis && dor.alt <= 1.45, w + " a dor em três datas " + JSON.stringify(dor));
    const fez = await p.$$eval("#historia .dep figure", (l) => l.map((x) => x.querySelector("figcaption b").textContent + (x.querySelector(".mt") ? ":" + x.querySelector(".mt").textContent : "")).join("|"));
    ok(fez === "Fernando Sampaio|João Vitor Monteiro:num lugar só" && !(await p.$$("#historia img")).length && (await p.$$(".fim .lnk .bt")).length === 1, w + " quem fez e o convite " + fez);
    // um celular só na página inteira: o do teste, com a moldura preta fina
    const cels = await p.evaluate(() => ({ molduras: [...document.querySelectorAll(".cel")].map((c) => parseFloat(getComputedStyle(c).paddingLeft) + ":" + (c.closest("section") || {}).id).join(), fotosFora: [...document.images].filter((i) => !i.closest("#gt")).length }));
    ok(cels.molduras === "7:lancar" && !cels.fotosFora, w + " um celular só, o do teste " + JSON.stringify(cels));
    // teste agora: tocar fora não anda; marcar, lançar, cobrar quem não pagou e investir, com o caixa mudando de verdade
    const etapas = [["Marcar", 3, "− R$\u00a02.900", ["+ R$\u00a03.400", "+ R$\u00a02.040", "− R$\u00a02.900"]], ["Lançar", 7, null], ["Cobrar", 2, null], ["Investir", 6, "− R$\u00a04.000"]];
    await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center" })); await p.waitForFunction(() => [...document.querySelectorAll("#gt img")].slice(8, 12).every((i) => i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => ok(0, w + " telas do teste"));
    const eb = await p.$$eval("#ge button", (l) => l.map((x) => { const r = x.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && x.scrollWidth <= x.clientWidth + 1; })); ok(eb.length === 4 && eb.every(Boolean), w + " os quatro botões das etapas cabem " + eb);
    const gx = await (await p.$("#gt")).boundingBox(); await p.mouse.click(gx.x + 12, gx.y + 12); ok(/1 de 3/.test(await p.textContent("#gb")), w + " toque fora");
    for (const [k, [nome, qt, fim, selos]] of etapas.entries()) {
      ok((await p.textContent('#ge [aria-pressed="true"]')).includes(nome), w + " etapa " + nome);
      for (let i = 1; i <= qt; i++) {
        await p.waitForFunction(() => !document.getElementById("gt").classList.contains("conta"), null, { timeout: 4000 }).catch(() => 0);
        await p.evaluate(() => Promise.all(["ga", "gb"].flatMap((i) => document.getElementById(i).getAnimations()).map((x) => x.finished.catch(() => 0)))); // o destaque parou de deslizar
        const m = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"), t = q("gt"); return { n: document.getElementById("gb").textContent, sai: g.left < t.left || g.right > t.right + 1 || g.top < t.top || g.bottom > t.bottom || a.left < t.left - 1 || a.right > t.right + 1, cobre: !(g.bottom <= a.top || g.top >= a.bottom), img: document.querySelectorAll("#gt img.on").length }; });
        ok(m.n.includes(i + " de " + qt) && !m.sai && !m.cobre && m.img === 1, w + " " + nome + " toque " + i + " " + JSON.stringify(m));
        if (fotos && [390, 1440].includes(w)) { await p.waitForTimeout(1500); await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-${i}.png`) }); }
        await p.waitForTimeout(380); /* a página ignora dois toques em menos de 350 ms (toque duplo não pula passo) */ await p.click("#ga"); await p.waitForFunction((k) => document.getElementById("gb").textContent.includes(k) || !document.querySelector("#gt .balg:not(.acaba)"), `${i + 1} de`, { timeout: 4000 }).catch(() => ok(0, w + " não andou"));
        if (selos) { await p.waitForTimeout(300); const d = await p.evaluate(() => { const d = document.getElementById("gd"), r = d.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { t: d.textContent, vai: d.classList.contains("vai"), dentro: r.right <= t.right && r.left > t.left }; }); ok(d.t === selos[i - 1] && d.vai && d.dentro, w + " Marcar: selo do toque " + i + " " + JSON.stringify(d)); }
      }
      if (fim) { // conta do valor antigo até o novo, sem sair do celular, e depois mostra a foto de verdade
        await p.waitForTimeout(selos ? 0 : 350); const c = await p.evaluate(() => { const v = document.getElementById("gv"), d = document.getElementById("gd"), r = d.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { v: getComputedStyle(v).visibility, d: d.textContent, dentro: r.right <= t.right && r.left > t.left, livre: v.getBoundingClientRect().right <= r.left + 1 }; });
        ok(c.v === "visible" && c.d === fim && c.dentro && c.livre, w + " conta do caixa " + nome + " " + JSON.stringify(c)); if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-conta.png`) });
      }
      await p.waitForTimeout(1500); const f = await p.evaluate(() => { const g = document.getElementById("gb"), a = g.getBoundingClientRect(), t = document.getElementById("gt").getBoundingClientRect(); return { cor: getComputedStyle(g).color, dentro: a.top >= t.top && a.bottom <= t.bottom, conta: getComputedStyle(document.getElementById("gv")).visibility, alvo: document.getElementById("ga").hidden, bt: !!g.querySelector("button"), txt: g.innerText.replace(/\s+/g, " ") }; });
      ok(f.cor === "rgb(15, 34, 25)" && f.dentro && f.conta === "hidden" && f.alvo && f.bt, w + " fim de " + nome + " " + JSON.stringify(f));
      if (k === 0) ok(/O Sallos fez a conta\. Entrou R\$\s5\.440\. Saiu R\$\s2\.900\. Você só marcou\. Agora, lance um plantão/.test(f.txt), w + " fim de Marcar: " + f.txt);
      if (fotos && [390, 1440].includes(w)) await p.screenshot({ path: path.join(saida, `guia-${w}-${k + 1}-fim.png`) });
      await p.click("#gb button"); await p.waitForTimeout(200);
    }
    ok(/1 de 3/.test(await p.textContent("#gb")), w + " fazer de novo");
    await p.click("#ge button:nth-child(4)"); await p.waitForTimeout(150); ok(/1 de 6/.test(await p.textContent("#gb")), w + " pular para Investir");
    if (w < 700) { // celular baixo: depois de cada toque, o próximo lugar fica à vista sem a pessoa rolar
      await p.setViewportSize({ width: w, height: 600 }); await assentou(p);
      for (const [k, [nome, qt]] of etapas.entries()) { await assentou(p); await p.evaluate((n) => document.querySelector(`#ge button:nth-child(${n})`).click(), k + 1); /* toque sem a rolagem do Playwright: o clique dele traz a etapa para o meio da tela com rolagem suave e leva o lugar do toque embora; aqui só a página pode rolar */ await p.waitForTimeout(700);
        for (let i = 1; i <= qt; i++) { await p.waitForFunction(() => !document.getElementById("gt").classList.contains("conta")); await p.waitForTimeout(350); await assentou(p); const v = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), a = q("ga"), g = q("gb"); return Math.min(a.top, g.top) >= 60 && Math.max(a.bottom, g.bottom) <= innerHeight; }); ok(v, w + " baixo: " + nome + " toque " + i + " fora da vista"); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(700); }
        await assentou(p);
        ok(await p.evaluate(() => { const g = document.querySelector("#gb button").getBoundingClientRect(), v = document.getElementById("gd"), r = v.getBoundingClientRect(); return g.bottom <= innerHeight && (!v.classList.contains("vai") || r.top >= 0); }), w + " baixo: fim de " + nome + " à vista"); }
      await p.setViewportSize({ width: w, height: 800 });
    }
    // antes de começar: para quem é e para quem não é, e as perguntas (a do contador saiu: a resposta está no "não é")
    const duv = await p.evaluate(() => { const d = document.getElementById("duvidas"); return { e: d.querySelectorAll(".pqc:not(.nao) li").length, nao: [...d.querySelectorAll(".nao b")].map((x) => x.textContent).join("|"), perguntas: [...d.querySelectorAll("summary")].map((x) => x.textContent).join("|"), dados: d.querySelector(".dad").textContent, icones: d.querySelectorAll("svg,img").length }; });
    ok(duv.e === 3 && duv.nao === "um banco|um contador|uma corretora" && duv.perguntas.split("|").length === 4 && !/contador\?/.test(duv.perguntas) && /^É pago\?/.test(duv.perguntas) && /Seus dados ficam no aparelho e, com conta, na nuvem do Sallos\. Você apaga quando quiser\./.test(duv.dados) && !duv.icones, w + " antes de começar " + JSON.stringify(duv));
    await p.click("summary"); ok(await p.$eval("details", (d) => d.open), w + " pergunta");
    // depois da abertura, "Entrar" vira "Criar conta"; os links são só os da lista
    const nb = await p.evaluate(() => { const n = document.getElementById("nb"); return n.innerText.trim() + " " + n.getAttribute("href"); }); ok(nb === "Criar conta /?criar=1", w + " barra de cima depois da abertura: " + nb);
    const lk = await p.$$eval("a[href]", (a) => [...new Set(a.map((x) => x.getAttribute("href")))]); ok(lk.every((x) => ["/", "/?criar=1", "#topo", "#telas", "#lancar", "#historia", "#duvidas", "/privacidade/", "/termos/", "mailto:sallossuporte@gmail.com"].includes(x)) && lk.includes("/privacidade/") && lk.includes("/termos/"), "links " + lk);
    // textos: sem preço, sem palavra proibida, sem emoji; perto de valor, a palavra "exemplo"; letra de 13 px para cima; botões e links com 44 px
    const txt = await p.evaluate(() => { const t = document.body.innerText, vis = (x) => x.offsetWidth && getComputedStyle(x).visibility !== "hidden";
      return { t, emoji: /\p{Extended_Pictographic}/u.test(t.replace(/[“”→©]/g, "")), exemplo: ["h", "dor", "telas", "lancar"].every((i) => /exemplo/i.test(document.getElementById(i).innerText) || !/\d{2}\/\d{2}|R\$/.test(document.getElementById(i).innerText)),
        letra: [...document.querySelectorAll("body *")].filter((x) => vis(x) && !x.closest(".tg-t,.so,svg") && [...x.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())).map((x) => [parseFloat(getComputedStyle(x).fontSize), x.textContent.slice(0, 20)]).filter((x) => x[0] < 13),
        alvos: [...document.querySelectorAll("a,button,summary")].filter((x) => vis(x) && !x.closest(".tg-t")).map((x) => [Math.round(x.getBoundingClientRect().height), x.textContent.trim().slice(0, 16)]).filter((x) => x[0] < 44) }; });
    ok(!PROIBIDAS.test(txt.t) && !PRECO.test(txt.t) && !txt.emoji && txt.exemplo && !txt.letra.length && !txt.alvos.length, w + " textos " + JSON.stringify({ proibida: (txt.t.match(PROIBIDAS) || [])[0], preco: (txt.t.match(PRECO) || [])[0], emoji: txt.emoji, exemplo: txt.exemplo, letra: txt.letra, alvos: txt.alvos }));
    ok(!er.length, w + " erros " + er.join(" | "));
    if (fotos && [390, 1440].includes(w)) { await p.reload(); await p.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(saida, w + ".png"), fullPage: true }); }
    await p.close();
  }));
  if (!process.argv.includes("sem-extras")) { // o que as revisões acharam e não pode voltar
  const nova = async (o, f) => { const c = await b.newContext(o), p = await c.newPage(); await f(p); await c.close(); };
  const aoTeste = async (p) => { await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center", behavior: "instant" })); await p.waitForTimeout(400); };
  await Promise.all([
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // internet lenta: a tela só troca quando a próxima chegou
      await p.route(/g-\d+\.webp/, async (r) => { if (!/g-08/.test(r.request().url())) await new Promise((f) => setTimeout(f, 1200)); await r.continue(); }); await p.goto(u); await aoTeste(p); await p.click("#ga"); await p.waitForTimeout(300);
      ok(await p.evaluate(() => { const i = document.querySelector("#gt img.on"); return i.complete && i.naturalWidth > 0; }), "internet lenta: a tela não fica em branco"); await p.waitForFunction(() => /2 de 3/.test(document.getElementById("gb").textContent), null, { timeout: 6000 }).catch(() => ok(0, "internet lenta: anda quando a tela chega")); }),
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // a internet cai na hora do toque e volta: o botão continua valendo
      let cai = 1; await p.route(/g-09\.webp/, (r) => (cai ? r.abort() : r.continue())); await p.goto(u); await p.waitForTimeout(700); await aoTeste(p); await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(500); ok(/1 de 3/.test(await p.textContent("#gb")), "internet caiu: o teste espera na mesma tela"); cai = 0;
      await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(1200); ok(/2 de 3/.test(await p.textContent("#gb")), "internet volta: o teste anda"); }),
    nova({ viewport: { width: 390, height: 664 }, reducedMotion: "reduce" }, async (p) => { // menos movimento: tudo pronto e parado, a chave e o teste funcionam, e pelo teclado o foco não se perde
      await p.goto(u); await p.waitForTimeout(500);
      const q = await p.evaluate(() => ({ js: document.documentElement.classList.contains("js"), e: document.getElementById("cena").dataset.e || "com", linhas: [...document.querySelectorAll("#cena .li")].every((x) => +getComputedStyle(x).opacity === 1), dias: document.getElementById("cont").textContent, regua: document.getElementById("ref").getBoundingClientRect().height >= document.getElementById("re").offsetHeight - 1, escondido: [...document.querySelectorAll("main h2,.num,.leg,.soma,.cit,.tm li,.faq details,.bal,.lnk,h1,.s,.ac")].filter((x) => +getComputedStyle(x).opacity < 1).length, rodando: document.getAnimations().length }));
      ok(!q.js && q.e === "com" && q.linhas && q.dias === "63" && q.regua && !q.escondido && !q.rodando, "menos movimento: a página já vem pronta " + JSON.stringify(q));
      const a = await cena(p, "sem"), d = await cena(p, "com"); ok(a.recados === 5 && !a.bate.length && !a.folha && d.linhas === 6 && d.folha && !d.recados, "menos movimento: a chave troca na hora " + JSON.stringify([a.recados, a.bate, d.linhas]));
      await aoTeste(p); await p.focus("#ga"); for (let i = 0; i < 3; i++) { await p.keyboard.press("Enter"); await p.waitForTimeout(450); }
      ok(await p.evaluate(() => document.activeElement.matches("#gb button") && !document.getAnimations().some((a) => a.effect.getTiming().iterations === Infinity)), "menos movimento: foco no botão do fim"); }),
    nova({ viewport: { width: 1440, height: 900 } }, async (p) => { // teclado: a chave liga com Enter e o foco fica à vista
      await p.goto(u); await p.waitForTimeout(400); await p.focus("#ge button"); await p.waitForTimeout(800); await p.keyboard.press("Shift+Tab"); await p.waitForTimeout(1200);
      ok(await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && document.activeElement.contains(e) && document.activeElement.matches(".chave button") && getComputedStyle(document.activeElement).outlineStyle !== "none"; }), "teclado: foco à vista na chave");
      await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Enter"); await p.waitForTimeout(1300); ok(await p.evaluate(() => document.getElementById("cena").dataset.e === "sem" && /sem o sallos/.test(document.getElementById("cst").textContent)), "teclado: a chave liga com Enter e avisa o leitor de tela"); }),
    ...[[344, 640], [390, 664], [932, 430], [915, 330], [1229, 584], [1280, 600]].map(([l, a]) => nova({ viewport: { width: l, height: a } }, async (p) => { // celular baixo, celular deitado e notebook baixo
      await p.goto(u); await p.waitForTimeout(1500); const r = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), h = q("#h h1"), b = q("#h .ac .bt"); return { vaza: document.documentElement.scrollWidth - innerWidth, titulo: h.top >= 60 && h.right <= innerWidth && h.left >= 0, botao: Math.round(b.bottom), larg: Math.round(b.width), linhas: [...document.querySelectorAll("#h .l")].every((x) => x.scrollWidth <= x.clientWidth + 1) }; });
      ok(r.vaza <= 0 && r.titulo && r.linhas && (a < 500 || r.botao <= a), l + "x" + a + " abertura: título e botão na primeira tela " + JSON.stringify(r));
      await p.evaluate(() => document.getElementById("gt").scrollIntoView({ block: "center", behavior: "instant" })); await p.waitForTimeout(500); const t = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), t = q("gt"), g = q("gb"); return { larg: Math.round(t.width), dentro: g.left >= t.left - 1 && g.right <= t.right + 1, alvo: q("ga").width, exemplo: /exemplo/.test(document.querySelector("#lancar .sb").textContent) }; });
      ok(t.larg >= 215 && t.dentro && t.alvo >= 30 && t.exemplo, l + "x" + a + " teste " + JSON.stringify(t)); })),
    nova({ viewport: { width: 390, height: 664 } }, async (p) => { // a barra do navegador some no meio da conta: o número continua
      await p.goto(u); await p.waitForTimeout(500); await aoTeste(p); await p.click("#ge button:nth-child(4)"); await p.waitForTimeout(400);
      for (let i = 0; i < 6; i++) { await p.evaluate(() => document.getElementById("ga").click()); await p.waitForTimeout(i === 4 ? 1400 : i === 5 ? 250 : 480); } await p.setViewportSize({ width: 390, height: 740 }); await p.waitForTimeout(100);
      ok(await p.evaluate(() => getComputedStyle(document.getElementById("gv")).visibility === "visible"), "a conta não para quando a altura da tela muda"); }),
    nova({ viewport: { width: 390, height: 800 }, javaScriptEnabled: false }, async (p) => { // sem JavaScript: a primeira tela completa, as datas em 63, a folha pronta; a chave e o teste (que precisam dele) não aparecem
      await p.goto(u); await p.waitForTimeout(600); const el = async (s) => p.$eval(s, (x) => { const g = getComputedStyle(x); return g.display !== "none" && g.visibility !== "hidden" && +g.opacity === 1 && x.offsetWidth > 0; }).catch(() => false);
      ok(await el("#h h1") && await el("#h .ac .bt") && await el(".soma") && await el("#l-cx") && await el(".fl") && await el(".tm li") && await el(".lnk .bt") && !(await el(".chave")) && !(await el("#lancar")) && !(await el(".ob")) && (await p.textContent("#cont")) === "63", "sem JavaScript: a página vem completa"); }),
    fora ? 0 : nova({ viewport: { width: 390, height: 800 } }, async (p) => { // "Criar minha conta" abre em Criar conta, e "Entrar" em Entrar
      await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); for (const [q, t] of [["?criar=1", "criar"], ["", "entrar"]]) { if (t === "entrar") await p.evaluate(() => localStorage.setItem("mediplan-ja-entrou", "1")); /* desde 27/12/2026, celular que nunca entrou abre em Criar conta: "Entrar" vale para quem já entrou */ await p.goto(s.url + q); const v = await p.waitForSelector(t === "criar" ? "#auth-nome" : ".auth-card", { timeout: 9000 }).then(() => p.$$("#auth-nome")).catch(() => null); ok(v && !!v.length === (t === "criar"), "app abre em " + t + " (" + q + ")"); } }),
  ]); }
  await b.close(); s.fechar(); console.log(falhas ? falhas + " falhas" : "Tudo certo"); process.exit(falhas ? 1 : 0);
})();
