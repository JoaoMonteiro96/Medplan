// iPhone simulado nas telas feitas de 23 a 26/12/2026: Lançar (com "Quando esse hospital paga?"), editar plantão na Agenda (Salvar preso),
// segurar um modelo, novo investimento, Ajuda e criar conta. 375, 390 e 430, no Safari e na Tela de Início.
// Confere: campos com letra de 16 px ou mais, rodapés presos inteiros na tela, nada saindo para o lado.
// node ferramentas/testes/iphone-telas-novas.cjs [fotos]
// LIMITE: não é um iPhone. Teclado aberto, menu de copiar ao segurar, gesto de voltar e elástico só o aparelho mostra.
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, dadosDeTeste, sobra, irPara, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'iphone-novas'); fs.mkdirSync(DIR, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
let ruins = 0, avisos = 0; const ok = (c, t) => { if (!c) { ruins++; console.log('FALHA ' + t); } };
const hoje = new Date(), iso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;

async function abrir(nav, url, w, h, inst, conta) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, userAgent: UA, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  const d = dadosDeTeste('completo');
  d.shifts.push({ id: 'ip1', vinculoId: d.vinculos.find((v) => v.tipo === 'plantao').id, date: iso, gross: 1500, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: iso });
  await ctx.addInitScript(([d, inst, conta]) => {
    Object.defineProperty(navigator, 'standalone', { get: () => inst, configurable: true });
    if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1');
    if (conta) return; // pessoa nova: cai na tela de entrar
    localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-instalado', '1'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
  }, [d, inst, conta]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(url + (conta ? 'index.html' : '')); await p.waitForTimeout(2600);
  await p.addStyleTag({ content: '#splash{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}' });
  return { ctx, p, erros };
}
// campos visíveis com letra pequena + quanto passa para o lado
async function confere(p, onde, raiz, foto) {
  const r = await p.evaluate((q) => {
    const el = document.querySelector(q); if (!el) return null;
    const campos = [...el.querySelectorAll('input,select,textarea')].filter((c) => !/checkbox|radio|file|hidden|range/.test(c.type) && c.getClientRects().length);
    return { n: campos.length, pequenos: campos.filter((c) => parseFloat(getComputedStyle(c).fontSize) < 16).map((c) => `${c.id || c.getAttribute('aria-label') || c.placeholder || c.tagName} ${getComputedStyle(c).fontSize}`),
      lado: el.scrollWidth - el.clientWidth, dir: el.getBoundingClientRect().right - innerWidth };
  }, raiz);
  if (!r) return ok(false, `${onde}: não achei ${raiz}`);
  // aviso, não falha: no iPhone a página usa maximum-scale=1, que segura o zoom; 16 px é a segunda proteção
  if (r.pequenos.length) { avisos++; console.log(`AVISO ${onde}: letra menor que 16 px: ${r.pequenos.join('; ')}`); }
  ok(await sobra(p) <= 1 && r.dir <= 1, `${onde}: sai da tela para o lado`);
  if (FOTOS && foto) await p.screenshot({ path: path.join(DIR, foto + '.png') });
}
const inteiro = async (p, onde, sel) => { const r = await p.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: innerHeight }; }, sel); ok(r && r.t >= 0 && r.b <= r.h + 1, `${onde}: ${sel} não está inteiro na tela ${JSON.stringify(r)}`); };

(async () => {
  const s = await servidor(), nav = await chromium.launch();
  for (const [nome, w, h] of [['se', 375, 667], ['comum', 390, 844], ['promax', 430, 932]]) for (const inst of [false, true]) {
    const onde = `${nome} ${inst ? 'ícone' : 'Safari'}`, f = (n) => (!inst ? `${w}-${n}` : null);
    try {
      let X = await abrir(nav, s.url, w, h, inst), p = X.p;
      // --- Lançar
      await p.click('button[aria-label="Novo lançamento"]'); await p.waitForSelector('.add-op'); await p.evaluate(() => [...document.querySelectorAll('.add-op')].find((x) => /Plantão/.test(x.textContent)).click());
      await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(300);
      // segurar um modelo (toque de verdade, pelo protocolo do navegador)
      const m = await p.locator('[data-local]').first().boundingBox(), cdp = await X.ctx.newCDPSession(p);
      ok(await p.evaluate(() => getComputedStyle(document.querySelector('[data-local]')).userSelect) === 'none', `${onde}: o modelo deixa selecionar texto`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: m.x + 20, y: m.y + m.height / 2 }] }); await p.waitForTimeout(700);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
      ok(await p.locator('#apagar-modelo').count() === 1, `${onde}: segurar o modelo não abriu a pergunta (ou fechou ao soltar)`);
      if (await p.locator('#apagar-modelo').count()) await p.click('#apagar-modelo .apd-nao');
      await p.waitForTimeout(400);
      await p.click('#lz-novo'); await p.waitForTimeout(200); await p.fill('#lz-nome', 'Hospital de Teste'); await p.click(`[data-dia="${iso}"]`);
      await confere(p, `${onde} lançar 1`, '#lancar-sheet', f('lancar-1')); await inteiro(p, `${onde} lançar 1`, '#lz-ir');
      await p.click('#lz-ir'); await p.waitForTimeout(500); await p.fill('#lz-valor', '150000'); await p.fill('[data-prazo-dia]', '10'); await p.selectOption('[data-prazo-mes]', 'outro'); await p.fill('[data-prazo-mes-num]', '5'); await p.fill('[data-prazo-corte]', '25');
      const modos = await p.evaluate(() => [...document.querySelectorAll('#lz-valor,#lz-taxa,[data-prazo-dia],[data-prazo-corte],[data-prazo-mes-num]')].map((c) => c.getAttribute('inputmode')));
      ok(modos.length >= 4 && modos.every((x) => x === 'numeric' || x === 'decimal'), `${onde}: teclado sem ser de números: ${modos}`);
      await p.evaluate(() => document.querySelector('[data-prazo-fixo-caixa]').scrollIntoView({ block: 'end' }));
      await confere(p, `${onde} lançar 2`, '#lancar-sheet', f('lancar-2')); await inteiro(p, `${onde} lançar 2`, '#lz-ir');
      await p.click('[data-prazo-outro]'); await confere(p, `${onde} prazo de outro jeito`, '#lancar-sheet');
      await p.click('#lancar-sheet [aria-label="Fechar"]'); await p.waitForTimeout(500);
      // --- editar plantão na Agenda
      await irPara(p, 'calendario');
      await p.evaluate((x) => [...document.querySelectorAll('.cal-cell:not(.empty)')].find((c) => c.firstElementChild && c.firstElementChild.textContent.trim() === String(x)).click(), hoje.getDate()); await p.waitForTimeout(500);
      await p.evaluate(() => { const r = document.querySelector('.dia-row'); if (r.getAttribute('aria-expanded') !== 'true') r.click(); }); await p.waitForTimeout(400);
      await p.locator('.pl-ed input').first().fill('200000'); await p.click('[data-mudar-prazo]'); await p.waitForTimeout(300);
      const dentro = await p.evaluate(() => document.querySelector('[data-salvar]').closest('.sheet') ? '.sheet' : 'body');
      const raiz = dentro === '.sheet' ? '.sheet:has([data-salvar])' : 'body';
      await confere(p, `${onde} editar plantão`, raiz, f('editar-plantao')); await inteiro(p, `${onde} editar plantão`, '[data-salvar]');
      await X.ctx.close();
      // --- novo investimento e Ajuda
      X = await abrir(nav, s.url, w, h, inst); p = X.p;
      await p.evaluate(() => [...document.querySelectorAll('.dock .dk-btn')].find((b) => /Mais/.test(b.textContent)).click()); await p.waitForTimeout(400);
      await p.click('.dk-sheet [data-tab="investimentos"]'); await p.waitForSelector('#inv-novo'); await p.click('#inv-novo'); await p.waitForSelector('.inv-form'); await p.waitForTimeout(600);
      await confere(p, `${onde} novo investimento`, '.inv-form', f('novo-investimento'));
      const aj = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Ajuda$/.test((x.getAttribute('aria-label') || x.textContent).trim())); if (b) b.click(); return !!b; });
      if (aj) { await p.waitForSelector('.aj'); await p.waitForTimeout(300); await confere(p, `${onde} Ajuda`, '.aj', f('ajuda')); }
      else ok(false, `${onde}: não achei o botão Ajuda`);
      ok(!X.erros.length, `${onde}: erros ${X.erros.slice(0, 2)}`); await X.ctx.close();
      // --- pessoa nova: o que abre pelo start_url do ícone, e criar conta
      X = await abrir(nav, s.url, w, h, inst, true); p = X.p;
      await p.waitForSelector('.auth-card');
      const aba = await p.evaluate(() => (document.querySelector('.auth-tabs .on') || {}).textContent);
      if (inst && nome === 'comum') console.log(`info: aberto por index.html (o start_url do ícone) a tela vem em "${aba}"`);
      await confere(p, `${onde} entrar`, '.auth-card', f('entrar'));
      await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /Criar/.test(b.textContent)).click()); await p.waitForTimeout(300);
      await confere(p, `${onde} criar conta`, '.auth-card', f('criar-conta'));
      ok(!!(await p.$('#auth-inst')) === !inst, `${onde}: a caixa de instalar devia aparecer só no Safari`);
      if (inst && nome === 'comum') console.log(`info: dentro do ícone, a caixa de instalar ${await p.$('#auth-inst') ? 'APARECE' : 'não aparece'}`);
      await X.ctx.close();
    } catch (e) { ok(false, `${onde}: o roteiro parou: ${e.message.split('\n')[0]}`); }
  }
  await nav.close(); s.fechar(); console.log((ruins ? ruins + ' falha(s)' : 'Tudo certo') + (avisos ? `, com ${avisos} aviso(s) de letra` : '')); process.exit(ruins ? 1 : 0);
})();
