// Telas do "Use o app agora" da /conheca: lançar, receber, pagar e investir, numa sessão só do app de verdade, com dados fictícios
// (médico que recebe uns R$ 32 mil no mês; "hoje" é sempre 16/12/2026, para as fotos saírem iguais).
// Salva ferramentas/saida/guia-site/g-NN.png e guia.json (telas, onde tocar em 390 x 844 e o saldo da Hoje em cada tela).
// Depois: python3 ferramentas/paginas/guia-webp.py e gerar a página com conheca.py.
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'guia-site'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const HOJE = '2026-12-16', D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dados', 'teste.json'), 'utf8'));
let n = 0; const S = (v, date, payDate, gross, recebido, o = {}) => ({ id: 'g' + n++, vinculoId: v, date, payDate, prazoDias: 30, gross, hours: 12, periodo: 'SD', recebido: !!recebido, ...(recebido ? { recebidoEm: payDate } : {}), ...o });
const jan = (v, dia, gross, o) => S(v, '2026-12-' + dia, '2027-01-' + dia, gross, false, o), SN = { periodo: 'SN' }, H24 = { periodo: undefined, hours: 24 };
D.vinculos = D.vinculos.filter((v) => v.id !== 'v2').map((v) => (v.id === 'v1' ? { ...v, valorMensal: 16000, startMonth: '2026-12', recebidoMonths: { '2026-12': true }, escala: [{ id: 'e1', dias: [1, 4], turno: 'manha', horas: 6 }] } : { ...v, prazoPadrao: 30 }));
D.shifts = [S('v3', '2026-11-03', '2026-12-03', 2000, 1), S('v3', '2026-11-08', '2026-12-08', 2400, 1), S('v4', '2026-11-02', '2026-12-02', 2000, 1), S('v4', '2026-11-12', '2026-12-12', 2000, 1), S('v5', '2026-11-05', '2026-12-05', 1800, 1, SN), S('v5', '2026-11-10', '2026-12-10', 1800, 1, SN),
  S('v3', '2026-11-16', HOJE, 4000, 0, H24), S('v5', '2026-11-16', HOJE, 2400, 0, SN), S('v4', '2026-11-20', '2026-12-20', 2000, 0), S('v5', '2026-11-25', '2026-12-25', 1800, 0, SN),
  jan('v3', '01', 2000), jan('v5', '04', 1800, SN), jan('v3', '09', 2000), jan('v4', '05', 2000), jan('v4', '12', 4000, H24), jan('v5', '11', 1800, SN), jan('v3', '18', 2000), jan('v4', '19', 2000), jan('v5', '22', 1800, SN)];
D.oneOffIncomes = []; D.presencas = []; D.contab = { modoApp: 'completo', hojeBlocos: ['hora', 'feitos'] }; D.investments.forEach((x) => { x.posicaoInicial = true; }); D.goals = []; D.limits = {};
const conta = (id, description, amount, category, dia, pago) => ({ id, description, amount, category, dueDate: '2026-12-' + dia, date: '2026-12-' + dia, paid: !!pago, paidDate: pago ? '2026-12-' + dia : null });
D.recurringExpenses = [];
D.expenses = [conta('c1', 'Plano de saúde', 1340, 'saude', '05', 1), conta('c2', 'Mercado', 1650, 'mercado', '08', 1), conta('c3', 'Aluguel', 4800, 'moradia', '10', 1), conta('c4', 'Cartão de crédito', 5200, 'cartao', '12', 1), conta('c5', 'Escola', 2900, 'educacao', '16'), conta('c6', 'Condomínio', 980, 'moradia', '17'), conta('c7', 'Internet', 149.9, 'moradia', '18')];
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } }), ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-convite-trava': '1', 'mediplan-instalado': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-dica-pagar': '1', 'mediplan-voz-segurou': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(HOJE + 'T10:00:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await p.goto(s.url); await p.waitForTimeout(3500);
  await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' });
  const telas = [], grupos = []; let g;
  // o número do caixa (Hoje e Contas) e do patrimônio de cada tela: a página faz ele contar por cima da foto
  const foto = async () => { await p.waitForTimeout(900); const i = telas.length; await p.screenshot({ path: path.join(OUT, `g-${String(i).padStart(2, '0')}.png`) });
    telas.push(await p.evaluate(() => { for (const [k, q] of [['hoje', '#hoje-saldo b'], ['contas', '[data-cx="livre"] .mono, [data-cx="livre"] b'], ['invest', '.pat-v']]) { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && /R\$/.test(x.innerText)); if (!e || document.querySelector('.dk-sheet, .sheet-backdrop')) continue;
      const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), c = getComputedStyle(e); if (r.top < 60 || r.bottom > 760) continue;
      return { k, r: [r.x, r.y, r.width, r.height].map((x) => Math.round(x * 10) / 10), v: Number(e.innerText.replace(/,\d\d/, '').replace(/[^0-9−-]/g, '').replace('−', '-')), txt: e.innerText, s: parseFloat(c.fontSize), p: c.fontWeight, c: c.color, l: c.letterSpacing, f: c.fontFamily.slice(0, 20) }; } return null; })); return i; };
  let mesma = false; // a etapa começa na mesma tela em que a outra terminou
  const grupo = async (nome, igual) => { mesma = !!igual; g = { nome, telas: [], pts: [] }; grupos.push(g); };
  const passo = async (sel, antes) => { if (mesma) { g.telas.push(telas.length - 1); mesma = false; } else g.telas.push(await foto()); if (!sel) return;
    const b = await p.evaluate((q) => { const vis = (x) => x.getClientRects().length && !x.closest('#saidas'), e = [...document.querySelectorAll(q)].find(vis); if (!e) return null; const r = e.getBoundingClientRect(); return e.dataset.dia && e.closest('.lz-dias') ? [r.x + (r.width - r.height) / 2, r.y, r.height, r.height] : [Math.max(6, r.x), r.y, Math.min(r.right, 384) - Math.max(6, r.x), r.height]; }, sel);
    if (!b) throw new Error('não achei ' + sel); g.pts.push(b.map(Math.round));
    if (antes) await antes(); else await p.evaluate((q) => [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.closest('#saidas')).click(), sel); };
  try {
    await grupo('lancar'); await irPara(p, 'calendario'); await p.waitForTimeout(700);
    await passo('.dk-novo'); await passo('[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await passo('#lancar-sheet [data-local="UPA Norte"]'); await passo('[data-turno="SN"]');
    await passo('.lz-dias [data-dia="2026-12-26"]'); await passo('.lz-dias [data-dia="2026-12-27"]'); await passo('#lz-ir'); await passo(null);
    await grupo('receber'); await irPara(p, 'inicio'); await p.evaluate(() => scrollTo(0, 0));
    await passo('.hj-perg .hj-bt.v'); await passo('.hj-perg .hj-bt.v'); await passo(null);
    await grupo('pagar', 1); await passo('.dk-btn[data-tab="despesas"]'); await p.evaluate(() => scrollTo(0, 0));
    await passo('[data-semana="Escola"] .cx-pag'); await passo('.dk-btn[data-tab="inicio"]'); await p.evaluate(() => scrollTo(0, 0)); await passo(null);
    await grupo('investir', 1); await passo('.dk-btn:not([data-tab])'); await passo('.dk-sheet [data-tab="investimentos"]'); await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0));
    await passo('#inv-novo'); await p.waitForTimeout(900);
    await p.evaluate(() => [...document.querySelectorAll('.chip')].find((b) => b.innerText === 'Renda Fixa').click()); await p.waitForTimeout(500);
    // renda fixa e o nome já preenchidos; tocar no valor "digita" R$ 4.000
    await p.getByPlaceholder('Escolha ou digite o título').fill('CDB do banco'); await p.keyboard.press('Tab'); await p.waitForTimeout(400); await p.evaluate(() => document.activeElement.blur());
    await passo('.app input[placeholder="0,00"]', async () => { await p.getByPlaceholder('0,00').locator('visible=true').first().fill('400000'); await p.evaluate(() => document.activeElement.blur()); });
    await passo('#inv-salvar'); await p.waitForTimeout(700); await p.evaluate(() => scrollTo(0, 0)); await passo('.dk-btn[data-tab="inicio"]'); await p.evaluate(() => scrollTo(0, 0)); await passo(null);
    // Voice com o mesmo médico da história: vira conheca/img/t-voz.webp (guia-webp.py)
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForFunction(() => window.__voz, null, { timeout: 9000 }).catch(() => {}); await p.locator('button[aria-label="Novo lançamento"]:visible').first().click(); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet');
    await p.fill('#voz-txt', 'faço SD quinzenal na UPA Norte a partir de segunda e SN toda sexta no Hospital Central'); await p.click('#voz-entender'); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(OUT, 'voz.png') });
  } catch (e) { console.log('ERRO', e.message); await p.screenshot({ path: OUT + '/erro.png' }); }
  fs.writeFileSync(path.join(OUT, 'guia.json'), JSON.stringify({ telas, grupos })); console.log(JSON.stringify({ telas, grupos })); await nav.close(); process.exit(0);
})();
