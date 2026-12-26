// 26/12/2026 (pedido do João): segurar um modelo de lançar (tela Lançar ou atalho do dia) mostra "Apagar modelo"; os plantões já lançados ficam.
// node ferramentas/testes/apagar-modelo.cjs [fotos]
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'apagar-modelo'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
const pad = (n) => String(n).padStart(2, '0'), h = new Date(), dia = (n) => { const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + n, 12); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const PL = (id, vinculoId, date, o = {}) => ({ id, vinculoId, date, gross: 1500, hours: 12, periodo: 'SD', recebido: false, prazoDias: -10, payDate: dia(40), ...o });
const mexer = (d) => { d.vinculos = [{ id: 'v5', nome: 'Hospital Central', cor: '#0EA5E9', tipo: 'plantao', taxOverride: 6, prazoPadrao: -10 }, { id: 'v6', nome: 'UPA Norte', cor: '#16A34A', tipo: 'plantao', taxOverride: 6, prazoPadrao: -10 }, { id: 'c1', nome: 'Rotina', cor: '#7C3AED', tipo: 'mensal', forma: 'clt', valorMensal: 5000, diaRecebimento: 5, startMonth: dia(-60).slice(0, 7), escala: [], recebidoMonths: {} }];
  d.shifts = [PL('a', 'v5', dia(-7)), PL('b', 'v5', dia(7)), PL('c', 'v6', dia(-3))]; d.presencas = []; d.expenses = []; d.recurringExpenses = []; d.extraRecurringIncomes = []; d.oneOffIncomes = []; d.investments = []; };
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
(async () => {
  const s = await servidor(), nav = await chromium.launch();
  await Promise.all([[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']].map(async ([w, alt, tema]) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: w, altura: alt, tema, escala: FOTOS ? 2 : 1, mexer });
    const foto = async (n) => { ok(await sobra(p) === 0, `${w}: ${n}: nada sai da tela`); if (FOTOS) { await p.waitForTimeout(450); await p.screenshot({ path: path.join(DIR, `${w}-${n}.png`) }); } };
    // segura de verdade: toque no celular, mouse no computador
    const cdp = await ctx.newCDPSession(p);
    const segura = async (sel, ms = 750, anda = 0) => { const b = await p.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      if (w > 1100) { await p.mouse.move(x, y); await p.mouse.down(); if (anda) await p.mouse.move(x - anda, y); await p.waitForTimeout(ms); await p.mouse.up(); }
      else { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); if (anda) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - anda, y }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      await p.waitForTimeout(500); };
    const desfaz = async () => { await p.evaluate(() => [...document.querySelectorAll('.aviso button')].find((b) => /Desfazer/.test(b.textContent)).click()); await p.waitForTimeout(500); };
    const lancar = async (op) => { await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Novo lançamento/.test(b.getAttribute('aria-label') || b.textContent) && b.offsetParent).click()); await p.waitForTimeout(500); await p.evaluate((o) => [...document.querySelectorAll('.add-op')].find((x) => x.textContent.includes(o)).click(), op); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500); };
    const antes = JSON.stringify((await dados(p)).shifts);
    // tela Lançar
    await lancar('Plantão'); await segura('[data-local="UPA Norte"]', 150); ok(!(await p.locator('#apagar-modelo').count()) && await p.getAttribute('[data-local="UPA Norte"]', 'aria-pressed') === 'true', w + ': toque comum só escolhe');
    await segura('[data-local="Hospital Central"]', 750, 40); ok(!(await p.locator('#apagar-modelo').count()), w + ': arrastar a fila não abre'); await p.waitForTimeout(400);
    await segura('[data-local="Hospital Central"]'); ok(await p.locator('#apagar-modelo').count() === 1 && await p.locator('#lancar-sheet').count() === 1, w + ': segurar mostra a opção e ela fica aberta'); await foto('1-segurou');
    await p.click('[data-apagar-modelo]'); await p.waitForTimeout(700); let d = await dados(p); ok(!(await p.locator('[data-local="Hospital Central"]').count()) && await p.locator('#lancar-sheet').count() === 1, w + ': o modelo sai da lista e a tela continua aberta'); ok(JSON.stringify(d.shifts) === antes && d.vinculos.length === 3 && d.vinculos[0].semModelo === true, w + ': plantões e hospital ficam'); await foto('2-apagado');
    ok(await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)).getBoundingClientRect(), t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return /Desfazer/.test(t.textContent) && !!t.closest('.aviso'); }), w + ': dá para tocar em Desfazer'); await desfaz(); ok(await p.locator('[data-local="Hospital Central"]').count() === 1, w + ': Desfazer traz o modelo');
    // apagado, escrever o mesmo nome traz de volta, sem hospital repetido
    await segura('[data-local="Hospital Central"]'); await p.click('[data-apagar-modelo]'); await p.waitForTimeout(500); await p.click('#lz-novo'); await p.fill('#lz-nome', 'hospital central'); await p.waitForTimeout(300); ok((await p.innerText('#lz-ir')) === 'Trazer de volta', w + ': mesmo nome: Trazer de volta'); await foto('3-volta'); await p.click('#lz-ir'); await p.waitForTimeout(600);
    d = await dados(p); ok(await p.getAttribute('[data-local="Hospital Central"]', 'aria-pressed') === 'true' && d.vinculos.length === 3 && !('semModelo' in d.vinculos[0]) && await p.locator('#lz-pag').count() === 1, w + ': voltou com o valor, sem repetir o hospital');
    // cargo fixo
    await p.click('[data-tipo="cargo"]'); await p.waitForTimeout(400); await segura('[data-local="Rotina"]'); await p.click('[data-apagar-modelo]'); await p.waitForTimeout(500); d = await dados(p); ok(d.vinculos[2].semModelo && d.vinculos[2].valorMensal === 5000, w + ': cargo: o salário continua'); await p.click('#lancar-sheet [aria-label="Fechar"]'); await p.waitForTimeout(500);
    // atalhos do dia na Agenda
    await irPara(p, 'calendario'); await p.waitForTimeout(400); await p.evaluate((x) => [...document.querySelectorAll('.cal-cell:not(.empty)')].find((c) => c.firstElementChild && c.firstElementChild.textContent.trim() === String(x)).click(), h.getDate()); await p.waitForTimeout(600);
    ok(!(await p.locator('[data-rapido-cargo="Rotina"]').count()), w + ': cargo apagado também sai dos atalhos do dia'); await p.waitForFunction(() => !document.querySelector('.aviso'), null, { timeout: 15000 }); await segura('[data-rapido="UPA Norte"]'); d = await dados(p); ok(await p.locator('#apagar-modelo').count() === 1 && d.shifts.length === 3, w + ': segurar o atalho mostra a opção e não lança'); await foto('4-atalho-do-dia');
    await p.click('[data-apagar-modelo]'); await p.waitForTimeout(600); d = await dados(p); ok(!(await p.locator('[data-rapido="UPA Norte"]').count()) && JSON.stringify(d.shifts) === antes, w + ': atalho sai, plantões ficam');
    await p.reload(); await p.waitForTimeout(2500); d = await dados(p); ok(d.vinculos.find((v) => v.id === 'v6').semModelo && JSON.stringify(d.shifts) === antes, w + ': continua assim ao abrir de novo'); ok(!erros.length, w + ': sem erros ' + erros.slice(0, 2)); await ctx.close();
  }));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
