// Treino "Toque guiado": 7 toques em cima das telas de verdade, com hospitais de exemplo, sem gravar nada nos dados.
// node ferramentas/testes/treino.cjs [fotos]  (salva em ferramentas/saida/treino)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), OUT = path.join(__dirname, '..', 'saida', 'treino'); if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
const TAM = [['cel', 412, 915, 'claro'], ['escuro', 412, 915, 'escuro'], ['fold', 344, 800, 'claro'], ['iphone', 375, 667, 'claro'], ['pc', 1440, 900, 'claro']];
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = [];
  const roda = async ([n, w, h, tema], nova) => {
    const id = n + (nova ? '-nova' : ''), ok = (c, t) => { if (!c) falhas.push(id + ': ' + t); };
    const { p, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, cenario: nova ? 'novo' : undefined });
    const foto = async (x) => { if (FOTOS) { await p.waitForTimeout(450); await p.screenshot({ path: path.join(OUT, id + '-' + x + '.png') }); } };
    const dados = () => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}'); return JSON.stringify([d.shifts, d.vinculos, d.presencas]); });
    const alvo = () => p.waitForSelector('.tr-alvo', { timeout: 5000 });
    const passo = () => p.evaluate(() => (document.querySelector('.tr-pe span') || {}).textContent || '');
    if (nova) { for (let i = 0; i < 12 && (await p.$('.bv-pular')); i++) { await p.click('.bv-seguir'); await p.waitForTimeout(220); } await p.click('.gb-comecar'); await p.waitForTimeout(250); await p.click('#gbp-outro'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(400); await p.click('#lancar-sheet [aria-label="Fechar"]'); await p.waitForTimeout(600); }
    { await p.evaluate(() => [...document.querySelectorAll('[aria-label="Ajuda"], #dsb-ajuda')].find((x) => x.offsetParent).click()); await p.waitForSelector('#aj-treino'); await foto('0-ajuda'); await p.click('#aj-treino'); }
    await alvo(); const antes = await dados();
    // tocar fora do lugar aceso não faz nada
    await p.mouse.click(8, 8); await p.waitForTimeout(250); ok(await passo() === '1 de 7' && !(await p.$('.add-sheet')), 'tocar fora andou');
    for (let i = 0; i < 7; i++) {
      await p.waitForFunction((i) => document.querySelector('.tr-alvo') && document.querySelector('.tr-pe span').textContent === `${i + 1} de 7`, i, { timeout: 6000 }).catch(() => ok(false, 'não chegou ao passo ' + (i + 1)));
      await p.waitForTimeout(380);
      const m = await p.evaluate(() => { const a = document.querySelector('.tr-alvo').getBoundingClientRect(), b = document.querySelector('.tr-bal').getBoundingClientRect(); return { fora: b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight || a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight + 1, cobre: !(b.bottom <= a.top || b.top >= a.bottom), lado: document.documentElement.scrollWidth - innerWidth }; });
      ok(!m.fora && !m.cobre && m.lado <= 0, `passo ${i + 1}: ` + JSON.stringify(m)); await foto(i + 1);
      const b = await (await p.$('.tr-alvo')).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    }
    await p.waitForSelector('#tr-meu', { timeout: 5000 }).catch(() => ok(false, 'sem o final')); await p.waitForTimeout(900); await foto('8-fim');
    ok(!(await p.$('.sheet-backdrop #lz-ir')), 'a janela não fechou');
    const cab = await p.evaluate(() => { const t = [...document.querySelectorAll('.cal-tag, .cl-plt')].filter((x) => /UPA/.test(x.textContent)); const u = t[t.length - 1]; if (!u) return 'sem etiqueta'; const r = u.getBoundingClientRect(); return r.bottom < innerHeight ? '' : 'fora da vista'; });
    ok(!cab, 'plantão de exemplo na agenda: ' + cab);
    await p.waitForTimeout(700); ok(await dados() === antes, 'o treino mexeu nos dados');
    await p.click('#tr-meu'); await p.waitForSelector('#lancar-sheet', { timeout: 4000 }).catch(() => ok(false, 'Lançar o meu não abriu')); await p.waitForTimeout(500); await foto('9-meu');
    ok(!(await p.$('#treino')) && !(await p.$('[data-local^="tr-"]')), 'hospital de exemplo ficou');
    if (!nova) { // Pular e o gesto voltar saem do treino sem deixar janela aberta
      await p.keyboard.press('Escape'); await p.waitForTimeout(1200);
      for (const como of ['pular', 'voltar', 'esc']) {
        await p.evaluate(() => [...document.querySelectorAll('[aria-label="Ajuda"], #dsb-ajuda')].find((x) => x.offsetParent).click()); await p.waitForSelector('#aj-treino'); await p.click('#aj-treino'); await alvo(); await p.waitForTimeout(300); await p.click('.tr-alvo'); await p.waitForFunction(() => /^2/.test((document.querySelector('.tr-pe span') || {}).textContent || '')); await p.waitForTimeout(300);
        if (como === 'pular') await p.click('#tr-pular'); else if (como === 'esc') await p.keyboard.press('Escape'); else await p.goBack().catch(() => {});
        await p.waitForTimeout(1300); ok(!(await p.$('#treino')) && !(await p.evaluate(() => [...document.querySelectorAll('.add-sheet')].some((x) => !x.closest('#saidas')))), 'ficou aberto depois de ' + como);
        ok(await p.$('.calendar-grid'), 'saiu da agenda com ' + como);
      }
      ok(await dados() === antes, 'dados mudaram no fim');
    }
    ok(!erros || !erros.length, 'erros ' + JSON.stringify(erros));
    await p.context().close();
  };
  const fila = [...TAM.map((t) => [t, false]), [TAM[0], true], [TAM[3], true], [TAM[4], true]];
  await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) { const [t, nv] = fila.shift(); await roda(t, nv).catch((e) => falhas.push(t[0] + (nv ? '-nova' : '') + ': ' + e.message.split('\n')[0])); } }));
  await nav.close(); if (s.fechar) s.fechar();
  console.log(falhas.length ? falhas.join('\n') : 'Tudo certo'); process.exit(falhas.length ? 1 : 0);
})();
