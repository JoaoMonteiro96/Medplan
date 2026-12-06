// Escala do mês (06/12/2026): no calendário, "Escala do mês" lê a foto da escala (aqui o leitor é trocado por um texto
// fictício), marca os dias do nome da pessoa com SD/SN/24h, deixa tocar para tirar ou pôr, e lança tudo de uma vez com Desfazer.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, RAIZ } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  for (const w of [412, 1440]) {
    const A = await abrirApp(nav, s.url, { largura: w }); const p = A.p;
    const hoje = new Date(), mm = String(hoje.getMonth() + 1).padStart(2, '0'), aa = hoje.getFullYear();
    const texto = [`ESCALA DE PLANTÃO - HOSPITAL CENTRAL - ${mm}/${aa}`, `03/${mm} QUI SD: Dr. Paulo Lima SN: Dra. Ana Souza`, `05/${mm} SAB SD: Dra. Ana Souza SN: Dr. Paulo Lima`,
      `08/${mm} TER SD: Dr. Paulo Lima SN: Dr. Carlos Melo`, `12/${mm} SAB SD: Dr. Carlos Melo SN: Dr. Paulo Lima`, `20/${mm} DOM 24h: Dr. Paulo Lima`, `22/${mm} TER SD: Dra. Ana Souza SN: Dr. Carlos Melo`].join('\n');
    await p.evaluate((t) => { window.__mediplanOCR = async () => t; }, texto);
    if (w < 900) await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="calendario"]'); if (b) b.click(); });
    else await p.evaluate(() => { const b = [...document.querySelectorAll('[data-tab="calendario"]')].find((x) => x.offsetParent); if (b) b.click(); });
    await p.waitForTimeout(800);
    ok(!!(await p.$('#cal-escala')), w + ': botão "Escala do mês" no calendário');
    await p.click('#cal-escala'); await p.waitForTimeout(500);
    ok(!!(await p.$('#escala-sheet')), w + ': abre a escala do mês');
    await p.fill('#esc-nome', 'Paulo Lima');
    await p.setInputFiles('#escala-sheet input[type=file]', path.join(RAIZ, 'sallos-192.png')); await p.waitForTimeout(1200);
    const marc = await p.evaluate(() => [...document.querySelectorAll('.esc-d.on')].map((b) => b.dataset.dia + ':' + b.querySelector('small').textContent).join(' '));
    console.log('     marcados:', marc);
    ok(marc === '3:SD 5:SN 8:SD 12:SN 20:24h', w + ': achou os 5 dias do nome com o turno certo');
    await p.click('.esc-d[data-dia="8"]'); await p.waitForTimeout(150);
    ok(!(await p.$('.esc-d[data-dia="8"].on')), w + ': tocar tira o dia');
    await p.evaluate(() => [...document.querySelectorAll('#escala-sheet .chip')].find((b) => b.textContent.trim() === 'SN').click());
    await p.click('.esc-d[data-dia="27"]'); await p.waitForTimeout(150);
    ok(!!(await p.$('.esc-d[data-dia="27"].on')), w + ': tocar põe o dia com o turno escolhido');
    const btn = await p.textContent('#esc-lancar'); console.log('     botão:', btn);
    await p.evaluate(() => { const sh = document.querySelector('#escala-sheet'); if (sh) sh.scrollTop = 0; }); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `escala-${w}.png`) });
    const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length);
    await p.click('#esc-lancar'); await p.waitForTimeout(800);
    const novos = await p.evaluate((n0) => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.slice(n0), n0);
    ok(novos.length === 5, w + ': lançou 5 plantões (' + novos.length + ')');
    ok(novos.every((x) => x.vinculoId && x.gross > 0) && novos.find((x) => x.date.endsWith('-20')).hours === 24 && novos.find((x) => x.date.endsWith('-05')).periodo === 'SN', w + ': valor, horas e turno certos');
    const tela = await p.evaluate(() => document.body.innerText);
    ok(/5 plantões lançados/.test(tela) && /Desfazer/.test(tela), w + ': aviso com Desfazer');
    await p.screenshot({ path: path.join(OUT, `escala-${w}-depois.png`) });
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(600);
    ok((await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length)) === n0, w + ': Desfazer tira os 5');
    const sw = await p.evaluate(() => document.documentElement.scrollWidth); ok(sw <= w, w + ': nada sai da tela');
    ok(!A.erros.length, w + ': sem erros ' + A.erros.join(' | '));
    await A.ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
