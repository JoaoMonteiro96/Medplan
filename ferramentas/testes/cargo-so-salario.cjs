// Cargo fixo "Só o salário" (30/12/2026, pedido do João): sem dias nem horas, para o cargo que acontece dentro do horário que a pessoa já faz.
// Uso: node ferramentas/testes/cargo-so-salario.cjs [fotos]
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { RAIZ, servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'so-salario');
const base = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas', 'dados', 'teste.json'), 'utf8'));
base.shifts = []; base.oneOffIncomes = []; base.extraRecurringIncomes = []; base.investments = []; base.cotacoes = {};
const rec = { '2026-10': true };
base.vinculos = [{ id: 'c1', nome: 'Diarismo Hospital Central', cor: '#2563EB', tipo: 'mensal', forma: 'pj', valorMensal: 9000, diaRecebimento: 5, prazoMeses: 0, startMonth: '2026-10', recebidoMonths: rec, escala: [{ id: 's1', dias: [1, 2, 3, 4, 5], turno: 'manha', horas: 4, cada: 1 }] }];
base.presencas = [{ id: 'p1', date: '2026-11-08', vinculoId: 'c1', hours: 5 }];
let ruins = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ruins++; };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch();
  await Promise.all([[412, 'claro'], [344, 'escuro'], [690, 'claro'], [1440, 'claro']].map(async ([W, tema]) => {
    const L = W + ' ' + tema, ctx = await nav.newContext({ viewport: { width: W, height: 915 }, isMobile: W < 721, hasTouch: W < 721, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await ctx.addInitScript(([d, t]) => { if (localStorage.getItem('mediplan-data-v2')) return; for (const [k, v] of Object.entries({ 'cloud-skip': '1', 'uso-off': '1', tema: t, guia: 'antigo', 'resumo-visto': '2026-12', 'retro-visto': '2026-completo', 'ja-entrou': '1', 'data-v2': JSON.stringify(d) })) localStorage.setItem('mediplan-' + k, v); }, [base, tema]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.clock.install({ time: new Date(2026, 11, 30, 12) }); await p.goto(s.url); await p.waitForTimeout(3500);
    await p.addStyleTag({ content: '#splash{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}' });
    await p.evaluate((pc) => document.querySelector(pc ? '.dsb [data-tab="calendario"]' : '.dk-btn[data-tab="calendario"]').click(), W >= 1100); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelector('[aria-label="Mês anterior"]').click()); await p.waitForTimeout(900);
    const dados = async () => { await p.waitForTimeout(1000); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
    const etiq = () => p.evaluate(() => document.querySelectorAll('.cal-tag, .cl-plt').length);
    const abre = async () => { await p.evaluate(() => [...document.querySelectorAll('.dk-novo, .fab2, .dsb-new, [aria-label="Novo lançamento"]')].find((x) => x.offsetParent || getComputedStyle(x).position === 'fixed').click()); await p.waitForTimeout(450); await p.click('[data-add=cargo]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(400); };
    const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(500); };
    const foto = (n) => FOTOS ? p.screenshot({ path: path.join(DIR, `${W}-${tema}-${n}.png`) }) : null, cortes = () => p.evaluate(() => [...document.querySelectorAll('#lancar-sheet button, #lancar-sheet b, #lancar-sheet span, #lancar-sheet small')].filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent));
    const e0 = await etiq(); ok(e0 >= 21, `${L}: o cargo com escala aparece na agenda (${e0})`);
    // cargo que já existe
    await abre(); await p.click('[data-grupo="hor"] [data-v="true"]'); await p.waitForTimeout(300);
    ok(!(await p.locator('#lancar-sheet .lz-cal').count()) && /Só o salário/.test(await p.innerText('#lancar-sheet')) && !(await cortes()).length, `${L}: "Só o salário" tira calendário e horas ${await cortes()}`); await foto('1-existente');
    await p.click('#lz-ir'); let d = await dados(); ok(d.vinculos[0].semHorario === true && d.presencas.length === 1 && d.vinculos[0].escala.length === 1 && await etiq() === 0, `${L}: sai da agenda, e os dias de antes ficam guardados (${await etiq()})`);
    await desfazer(); ok(await etiq() === e0, `${L}: Desfazer volta tudo (${await etiq()})`);
    // cargo novo, no mês que está na tela
    await abre(); await p.click('#lz-novo'); await p.fill('#lz-nome', 'Coordenação Hospital Central'); await p.click('[data-grupo="hor"] [data-v="true"]'); await p.waitForTimeout(300); await foto('2-novo');
    ok(!(await p.locator('#lancar-sheet .lz-cal, #lancar-sheet .lz-tur').count()) && !(await cortes()).length, `${L}: cargo novo sem turno, horas nem dias`);
    await p.click('#lz-ir'); await p.waitForTimeout(400); await p.fill('#lz-valor', '420000'); await p.click('[data-cai="10"]'); ok(/trabalho de novembro cai em/i.test(await p.innerText('#lancar-sheet')), `${L}: diz o mês da tela`);
    await p.click('#lz-ir'); d = await dados(); const v = d.vinculos.find((x) => /Coordenação/.test(x.nome));
    ok(v && v.semHorario && v.startMonth === '2026-11' && v.valorMensal === 4200 && !v.escala && d.presencas.length === 1 && await etiq() === e0, `${L}: salvo só com o salário, a partir de novembro`);
    // aparece em Recebimentos de novembro, e não nos atalhos do dia
    if (W < 1100) { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test(x.textContent.trim())).click()); await p.waitForTimeout(1200); ok(/Coordenação Hospital Central/.test(await p.innerText('#fat-plantoes')), `${L}: o salário aparece em Recebimentos de novembro`);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Agenda/.test(x.textContent.trim())).click()); await p.waitForTimeout(900);
      await p.evaluate(() => [...document.querySelectorAll('.cal-cell')].find((c) => ((c.querySelector('.cal-day-num') || c.firstElementChild || {}).textContent || '').trim() === '15').click()); await p.waitForTimeout(700);
      const at = await p.evaluate(() => [...document.querySelectorAll('[data-rapido-cargo]')].map((x) => x.innerText).join('|')); ok(/Diarismo Hospital Central/.test(at) && !/Coordenação/.test(at), `${L}: atalhos do dia só com quem tem horário`); }
    ok(!erros.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${L}: sem erro ${erros}`); await ctx.close();
  }));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('FALHA', e.message.slice(0, 600)); process.exit(1); });
