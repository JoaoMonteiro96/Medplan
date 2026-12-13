// Consertos de 13/12/2026:
// 1) valor colado num campo de dinheiro ("1500" vira R$ 1.500,00; digitando, os números continuam entrando pela direita);
// 2) carnê-leão do aluguel vence no último dia útil do mês (não no dia 31 de fim de semana ou sem banco);
// 3) "puxar para atualizar" só fica travado no iPhone e no iPad (no Android volta a funcionar).
// Aceita "fotos" (salva em ferramentas/saida).
const { chromium } = require('playwright');
const path = require('path');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
(async () => {
  const srv = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m, extra) => { console.log((c ? 'OK   ' : 'FALHA ') + m + (c || !extra ? '' : ' → ' + extra)); if (!c) falhas++; };
  const aluguel = (d) => { d.extraRecurringIncomes = (d.extraRecurringIncomes || []).concat([{ id: 'alug1', description: 'Aluguel da sala', amount: 9000, diaRecebimento: 5, startMonth: '2026-01', tipoReceita: 'aluguel', taxOverride: 0 }]); };
  const { ctx, p, erros } = await abrirApp(nav, srv.url, { mexer: aluguel });

  // ---- 1) colar valor ----
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await irPara(p, 'despesas'); await p.waitForTimeout(900);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#desp-form button')].find((x) => /Nova despesa/.test(x.textContent)); b && b.click(); });
  await p.waitForTimeout(900);
  const campo = p.locator('#desp-form input[inputmode="numeric"]').first();
  ok(await campo.count() === 1, 'cadastro de despesa aberto com o campo de valor');
  const colar = async (txt) => {
    await campo.fill(''); await campo.focus();
    await p.evaluate((t) => { const el = document.activeElement; const dt = new DataTransfer(); dt.setData('text/plain', t); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, txt);
    await p.waitForTimeout(150); return campo.inputValue();
  };
  for (const [txt, quer] of [['1500', '1.500,00'], ['1.500,00', '1.500,00'], ['R$ 1.234,56', '1.234,56'], ['1500,5', '1.500,50'], ['89.90', '89,90'], ['2.500', '2.500,00'], ['12', '12,00']]) {
    const v = await colar(txt); ok(v === quer, `colar "${txt}" vira ${quer}`, v);
  }
  const antes = await colar('750'); const lixo = await (async () => { await campo.focus(); await p.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'sem número'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await p.waitForTimeout(150); return campo.inputValue(); })();
  ok(antes === '750,00' && lixo === '750,00', 'colar texto sem número não mexe no valor', lixo);
  await campo.fill(''); await campo.focus(); await p.keyboard.type('1500', { delay: 30 });
  ok(await campo.inputValue() === '15,00', 'digitando 1500, continua entrando pela direita (15,00)', await campo.inputValue());
  await p.keyboard.type('00', { delay: 30 });
  ok(await campo.inputValue() === '1.500,00', 'digitando mais 00, chega a 1.500,00', await campo.inputValue());
  if (FOTOS) await p.screenshot({ path: path.join(__dirname, '../saida/conserto-colar.png') });
  await p.keyboard.press('Escape').catch(() => {});

  // ---- 2) carnê-leão no último dia útil ----
  const pc = await abrirApp(nav, srv.url, { largura: 1440, altura: 900, mexer: aluguel });
  await irPara(pc.p, 'contabilidade'); await pc.p.waitForTimeout(1500);
  const guia = await pc.p.evaluate(() => { const l = [...document.querySelectorAll('.ct-l')].find((x) => /Carnê-leão do aluguel/.test(x.textContent)); return l ? l.textContent : ''; });
  const hj = new Date(), fim = new Date(hj.getFullYear(), hj.getMonth() + 1, 0, 12);
  while (fim.getDay() === 0 || fim.getDay() === 6 || (fim.getMonth() === 11 && fim.getDate() === 31)) fim.setDate(fim.getDate() - 1);
  const quer = String(fim.getDate()).padStart(2, '0') + '/' + String(fim.getMonth() + 1).padStart(2, '0');
  console.log('     ' + guia);
  ok(/Carnê-leão/.test(guia), 'guia do carnê-leão aparece em Impostos');
  ok(new RegExp('vence ' + quer.replace('/', '\\/')).test(guia) || new RegExp('vence ' + fim.getDate() + ' ').test(guia), `carnê-leão vence no último dia útil (${quer})`, guia);
  if (FOTOS) await pc.p.screenshot({ path: path.join(__dirname, '../saida/conserto-carne-leao.png') });
  ok(!pc.erros.length, 'sem erros no computador ' + pc.erros.join(' | ')); await pc.ctx.close();

  // ---- 3) puxar para atualizar: travado só no iPhone e no iPad ----
  const trava = (pg) => pg.evaluate(() => ({ html: getComputedStyle(document.documentElement).overscrollBehaviorY, body: getComputedStyle(document.body).overscrollBehaviorY, ios: document.documentElement.classList.contains('ios'), vp: document.querySelector('meta[name="viewport"]').content }));
  const a = await trava(p);
  ok(a.html !== 'none' && a.body !== 'none' && !a.ios, 'Android e computador: a tela pode ser puxada para atualizar', JSON.stringify(a));
  const ctxI = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const pi = await ctxI.newPage(); await pi.goto(srv.url); await pi.waitForTimeout(2600);
  const i = await trava(pi);
  ok(i.ios && i.html === 'none' && i.body === 'none', 'iPhone: a tela continua sem esticar', JSON.stringify(i));
  ok(/maximum-scale=1/.test(i.vp), 'iPhone: continua sem o zoom ao tocar num campo');
  await ctxI.close();

  ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); srv.fechar(); process.exit(falhas ? 1 : 0);
})();
