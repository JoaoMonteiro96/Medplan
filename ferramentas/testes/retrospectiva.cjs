// Retrospectiva do ano (06/12/2026): em dezembro (e janeiro, com o ano anterior), faixa "Seu AAAA no Sallos" na Hoje;
// abre telas com plantões, horas, o que entrou, quem mais pagou, contas e investimentos; a última gera a imagem para
// compartilhar (sem valores por padrão). O X guarda mediplan-retro-visto. Celular (344, 412) e computador (1440), Simples e Completo.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const mes = new Date().getMonth();
  if (mes !== 11 && mes !== 0) { console.log('Fora de dezembro/janeiro a faixa não aparece; teste só confere isso.'); }
  for (const [w, cen] of [[412, 'completo'], [344, 'completo'], [412, 'simples'], [1440, 'completo']]) {
    const A = await abrirApp(nav, s.url, { largura: w, cenario: cen }); const p = A.p; const nome = `${w}-${cen}`;
    await p.waitForTimeout(600);
    const ban = await p.$('#retro-banner');
    if (mes !== 11 && mes !== 0) { ok(!ban, nome + ': sem faixa fora da época'); await A.ctx.close(); continue; }
    ok(!!ban, nome + ': faixa "Seu ano no Sallos" na Hoje');
    if (!ban) { await A.ctx.close(); continue; }
    await p.evaluate(() => document.querySelector('#retro-banner').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `retro-faixa-${nome}.png`) });
    await p.click('.rt-ban-b'); await p.waitForTimeout(500);
    ok(!!(await p.$('#retro')), nome + ': abre a retrospectiva');
    const telas = [];
    for (let k = 0; k < 10; k++) {
      const t = await p.evaluate(() => { const c = document.querySelector('.rt-corpo'); return c ? c.dataset.tela + ' | ' + c.innerText.replace(/\s+/g, ' ') : ''; });
      telas.push(t); const tela = t.split(' | ')[0];
      await p.waitForTimeout(1400);
      if (w !== 344 || tela === 'plantoes' || tela === 'fim') await p.screenshot({ path: path.join(OUT, `retro-${nome}-${k}-${tela}.png`) });
      const sw = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.rt-corpo *')].map((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible' ? 9999 : 0)));
      if (sw > w) ok(false, nome + ': ' + tela + ' sai da tela');
      if (!(await p.$('#retro-prox'))) break;
      await p.click('#retro-prox');
    }
    telas.forEach((t) => console.log('     ' + t.slice(0, 150)));
    const ks = telas.map((t) => t.split(' | ')[0]);
    ok(ks[0] === 'abre' && ks.includes('plantoes') && ks.includes('entrou') && ks.includes('hospital') && ks.includes('contas') && ks[ks.length - 1] === 'fim', nome + ': telas na ordem');
    ok(cen === 'simples' ? !ks.includes('invest') : true, nome + ': no Simples não fala de investimento');
    ok(/\d+ plantões/.test(telas.find((t) => t.startsWith('plantoes')) || '') || /plantões/.test(telas.join(' ')), nome + ': mostra os plantões');
    // imagem: sem valores por padrão
    const img = await p.evaluate(async () => { const orig = HTMLAnchorElement.prototype.click; let baixou = null; HTMLAnchorElement.prototype.click = function () { baixou = this.download; }; navigator.canShare = () => false; document.querySelector('#retro-share').click(); for (let k = 0; k < 120 && !baixou; k++) await new Promise((r) => setTimeout(r, 100)); HTMLAnchorElement.prototype.click = orig; return { baixou, msg: (document.querySelector('.rt-msg') || {}).textContent || '' }; });
    ok(img.baixou && /^meu-\d{4}-sallos\.jpg$/.test(img.baixou), nome + ': gera a imagem para compartilhar (' + img.baixou + ')');
    const src0 = await p.getAttribute('.rt-prev img', 'src').catch(() => null);
    ok(!!src0 && !(await p.isChecked('.rt-tog input')), nome + ': prévia da imagem, sem valores por padrão');
    await p.click('.rt-tog input');
    // a prévia se refaz em 0,1 s; com a máquina ocupada o navegador pode levar até uns 7 s para entregar a imagem (por isso espera, sem tempo fixo)
    const refez = await p.waitForFunction((s0) => { const i = document.querySelector('.rt-prev img'); return !!i && i.getAttribute('src') !== s0; }, src0, { timeout: 15000 }).then(() => true, () => false);
    ok(refez, nome + ': "Mostrar quanto ganhei" refaz a imagem');
    if (w === 412 && cen === 'completo') { // imagem com valores, para conferir
      const png = await p.evaluate(async () => { let blob = null; const o = URL.createObjectURL; URL.createObjectURL = (b) => { blob = b; return o.call(URL, b); }; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {}; document.querySelector('#retro-share').click(); for (let k = 0; k < 120 && !blob; k++) await new Promise((r) => setTimeout(r, 100)); URL.createObjectURL = o; HTMLAnchorElement.prototype.click = oc; if (!blob) return null; return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); });
      if (png) require('fs').writeFileSync(path.join(OUT, 'retro-imagem.jpg'), Buffer.from(png.split(',')[1], 'base64'));
      ok(!!png, nome + ': imagem com valores gerada');
    }
    await p.click('.rt-x'); await p.waitForTimeout(300);
    ok(!(await p.$('#retro')), nome + ': fecha');
    await p.click('#retro-banner .rm-x'); await p.waitForTimeout(300);
    ok(!(await p.$('#retro-banner')), nome + ': X tira a faixa');
    // 27/12/2026: em dezembro guarda só o ano ("2026"); em janeiro, que já viu o ano inteiro ("2026-completo")
    ok(/^\d{4}(-completo)?$/.test(await p.evaluate(() => localStorage.getItem('mediplan-retro-visto')) || ''), nome + ': guarda que já viu');
    ok(!A.erros.length, nome + ': sem erros ' + A.erros.join(' | '));
    await A.ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
