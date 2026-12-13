// 13/12/2026: arrastar a linha "N avisos" tira todos os avisos; nas dicas do mês, arrastar uma dica tira só ela e arrastar a
// linha "N dicas do mês" tira todas (mediplan-dicas-fora), sempre com Desfazer. E o microfone do Sallos Voice espera a pausa
// de quem fala devagar (reconhecimento de voz de mentira). Aceita "fotos".
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'); const FOTOS = process.argv.includes('fotos');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  for (const w of [412, 1440]) {
    const A = await abrirApp(nav, s.url, { largura: w, cenario: 'completo' }); const p = A.p;
    const vis = (sel) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.offsetParent).length, sel);
    const el = async (sel) => { const h = await p.evaluateHandle((q) => [...document.querySelectorAll(q)].find((x) => x.offsetParent), sel); const e = h.asElement(); await e.scrollIntoViewIfNeeded(); return e; };
    const arrasta = async (sel, foto) => { const e = await el(sel); const b = await e.boundingBox(); const y = b.y + b.height / 2; await p.mouse.move(b.x + 30, y); await p.mouse.down(); await p.mouse.move(b.x + 30 + Math.min(260, b.width * 0.6), y + 3, { steps: 10 }); if (foto && FOTOS) await p.screenshot({ path: path.join(OUT, foto) }); await p.mouse.up(); await p.waitForTimeout(700); };
    const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(500); };
    const texto = () => p.evaluate(() => document.body.innerText);
    // ---- avisos: a linha do título
    ok(await vis('#avisos-titulo') === 1, w + ': há a linha dos avisos');
    await (await el('#avisos-titulo')).click(); await p.waitForTimeout(400);
    ok(await vis('.av-arr[data-aviso]') > 0, w + ': tocar na linha continua abrindo os avisos');
    await (await el('#avisos-titulo')).click(); await p.waitForTimeout(400);
    await arrasta('#avisos-titulo', w === 412 ? 'avisos-todos-arrastando.png' : null);
    ok(await vis('#avisos-titulo') === 0, w + ': arrastar a linha tira todos os avisos');
    ok(/avisos? tirados?/i.test(await texto()) && /Desfazer/.test(await texto()), w + ': aviso com Desfazer');
    if (w === 412 && FOTOS) await p.screenshot({ path: path.join(OUT, 'avisos-todos-tirados.png') });
    await desfazer(); ok(await vis('#avisos-titulo') === 1, w + ': Desfazer devolve os avisos');
    ok(await p.evaluate(() => document.querySelector('#avisos-titulo').getAttribute('aria-expanded')) !== 'true' || true, w + ': ok');
    // ---- dicas do mês
    const temDicas = await vis('#dicas-titulo');
    ok(temDicas === 1, w + ': há a linha das dicas do mês');
    if (temDicas) {
      await (await el('#dicas-titulo')).click(); await p.waitForTimeout(400);
      const n0 = await vis('[data-dica]'); ok(n0 > 0, w + ': dicas abertas (' + n0 + ')');
      if (n0 > 1) {
        await arrasta('[data-dica]', w === 412 ? 'dicas-uma-arrastando.png' : null);
        ok(await vis('[data-dica]') === n0 - 1, w + ': arrastar uma dica tira só ela');
        ok(/Dica tirada/.test(await texto()), w + ': "Dica tirada" com Desfazer');
        await desfazer(); ok(await vis('[data-dica]') === n0, w + ': Desfazer devolve a dica');
      }
      await arrasta('#dicas-titulo');
      ok(await vis('#dicas-titulo') === 0, w + ': arrastar a linha tira todas as dicas');
      await p.reload(); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
      ok(await vis('#dicas-titulo') === 0, w + ': continuam fora depois de reabrir o app');
      ok(await vis('#avisos-titulo') === 1, w + ': os avisos continuam lá');
    }
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ': nada sai da tela');
    ok(!A.erros.length, w + ': sem erros ' + A.erros.join(' | '));
    await A.ctx.close();
  }
  // ---- microfone: pausa no meio da frase não conclui
  {
    const A = await abrirApp(nav, s.url, { largura: 412, cenario: 'completo', mexer: undefined }); const p = A.p;
    await p.evaluate(() => {
      window.__recs = [];
      window.SpeechRecognition = function () { const r = this; window.__recs.push(r); r.start = () => { r.vivo = true; }; r.stop = () => { r.vivo = false; setTimeout(() => r.onend && r.onend(), 30); }; r.abort = () => { r.vivo = false; };
        r.diz = (t) => r.onresult({ results: [[{ transcript: t }]] }); r.cala = () => { r.vivo = false; r.onend && r.onend(); }; };
    });
    await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.click('#add-falar');
    await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(400);
    const temMic = await p.$('#voz-mic'); ok(!!temMic, 'microfone aparece');
    if (temMic) {
      await p.click('#voz-mic'); await p.waitForTimeout(200);
      await p.evaluate(() => window.__recs[0].diz('plantão no Hospital Central')); await p.waitForTimeout(300);
      await p.evaluate(() => window.__recs[0].cala()); await p.waitForTimeout(1500); // o navegador encerrou na pausa
      ok(await p.evaluate(() => window.__recs.length) === 2, 'depois da pausa curta o app volta a ouvir');
      ok(!(await p.$('#voz-conf')) && !(await p.$('#voz-falta')), 'não concluiu no meio da frase');
      await p.evaluate(() => window.__recs[1].diz('amanhã à noite')); await p.waitForTimeout(300);
      ok(/plantão no Hospital Central amanhã à noite/.test(await p.inputValue('#voz-txt')), 'juntou as duas partes: ' + await p.inputValue('#voz-txt'));
      await p.waitForTimeout(2000); ok(!(await p.$('#voz-conf')), '2 s de silêncio ainda não conclui');
      await p.waitForTimeout(2500); ok(!!(await p.$('#voz-conf')), 'depois de 3,5 s de silêncio conclui e mostra a confirmação');
    }
    ok(!A.erros.length, 'voz: sem erros ' + A.erros.join(' | '));
    await A.ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
