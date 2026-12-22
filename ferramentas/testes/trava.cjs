// 22/12/2026 (revisão): trava do app. 5 códigos errados fazem esperar; "Esqueci o código" não tira a trava de quem tem conta
// neste aparelho sem a senha da conta (ou a digital); sem conta, tira com um toque e os dados continuam.
// Aceita "fotos" (ferramentas/saida/trava). Só dados fictícios.
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const fs = require('fs'); const FOTOS = process.argv.includes('fotos'); const out = __dirname + '/../saida/trava'; if (FOTOS) fs.mkdirSync(out, { recursive: true });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = []; const ok = (c, m) => { if (!c) falhas.push(m); };
  const hash = (p, pin) => p.evaluate(async (x) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mediplan:' + x)); return Array.from(new Uint8Array(b)).map((v) => v.toString(16).padStart(2, '0')).join(''); }, pin);
  const digitar = async (p, pin) => { await p.fill('#trava input', pin); await p.click('#trava .btn-primary'); await p.waitForTimeout(250); };
  for (const [w, h, tema] of [[412, 900, 'claro'], [344, 740, 'escuro']]) {
    const L = ` (${w} ${tema})`;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema });
    // liga a trava (código 1234) e abre de novo
    const hx = await hash(p, '1234');
    await p.goto(s.url + 'manifest.json'); await p.evaluate((x) => { localStorage.setItem('mediplan-pin', x); }, hx);
    await p.goto(s.url); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    ok(!!(await p.$('#trava')), 'a trava não apareceu' + L);
    // 5 erros: tem que esperar
    for (let i = 0; i < 4; i++) await digitar(p, '0000');
    ok(!(await p.evaluate(() => document.querySelector('#trava input').disabled)), 'travou antes de 5 erros' + L);
    await digitar(p, '0000');
    const txt = await p.evaluate(() => (document.querySelector('#trava-erro') || {}).innerText || '');
    ok(/Muitas tentativas/.test(txt), 'depois de 5 erros não pediu para esperar: ' + txt + L);
    ok(await p.evaluate(() => document.querySelector('#trava input').disabled), 'campo do código não travou' + L);
    if (FOTOS) await p.screenshot({ path: `${out}/espera-${w}-${tema}.png` });
    // a espera continua depois de recarregar
    await p.reload(); await p.waitForTimeout(2000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    ok(await p.evaluate(() => document.querySelector('#trava input').disabled), 'recarregar zerou a espera' + L);
    // com conta neste aparelho e sem a conta aberta: não tira a trava
    await p.evaluate(() => { localStorage.setItem('mediplan-owner', 'conta-de-teste'); localStorage.removeItem('mediplan-trava-erros'); });
    await p.reload(); await p.waitForTimeout(2000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.click('#trava-esqueci'); await p.waitForTimeout(300);
    ok(!!(await p.$('#trava-espera')) && !(await p.$('#trava-tirar-ok')), 'com conta no aparelho, deu para tirar a trava sem prova' + L);
    ok(!!(await p.evaluate(() => localStorage.getItem('mediplan-pin'))), 'a trava saiu sozinha' + L);
    if (FOTOS) await p.screenshot({ path: `${out}/conta-${w}-${tema}.png` });
    await p.click('#trava-voltar'); await p.waitForTimeout(200);
    // sem conta: tira com um toque, dados continuam
    await p.evaluate(() => { localStorage.removeItem('mediplan-owner'); });
    await p.reload(); await p.waitForTimeout(2000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.click('#trava-esqueci'); await p.waitForTimeout(300);
    if (FOTOS) await p.screenshot({ path: `${out}/sem-conta-${w}-${tema}.png` });
    ok(!!(await p.$('#trava-tirar-ok')), 'sem conta, faltou o botão de tirar a trava' + L);
    await p.click('#trava-tirar-ok'); await p.waitForTimeout(800);
    ok(!(await p.$('#trava')) && !(await p.$('#trava-tirar')), 'a trava não saiu' + L);
    ok(!(await p.evaluate(() => localStorage.getItem('mediplan-pin'))), 'o código continuou guardado' + L);
    ok(await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length > 0; } catch (e) { return false; } }), 'os dados sumiram ao tirar a trava' + L);
    // código certo abre
    await p.goto(s.url + 'manifest.json'); await p.evaluate((x) => { localStorage.setItem('mediplan-pin', x); }, hx);
    await p.goto(s.url); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await digitar(p, '1234'); await p.waitForTimeout(500);
    ok(!(await p.$('#trava')), 'o código certo não abriu' + L);
    if (erros.length) falhas.push('erro na página: ' + erros[0] + L);
    await ctx.close();
  }
  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: trava com espera depois de 5 erros e sem atalho para quem tem conta.');
  process.exit(0);
})();
