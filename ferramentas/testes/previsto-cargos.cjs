// "Previsto" da Agenda soma também os cargos sem dia no calendário (coordenação, preceptoria, CLT) (01/01/2027, pedido do João).
// Uso: node ferramentas/testes/previsto-cargos.cjs [fotos]
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { RAIZ, servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'previsto');
const b = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas', 'dados', 'teste.json'), 'utf8'));
Object.assign(b, { shifts: [], presencas: [], oneOffIncomes: [], extraRecurringIncomes: [], investments: [], cotacoes: {} });
const m = (id, nome, cor, valorMensal, x = {}) => ({ id, nome, cor, tipo: 'mensal', forma: 'clt', taxOverride: 0, valorMensal, diaRecebimento: 5, prazoMeses: 0, startMonth: '2026-10', recebidoMonths: {}, ...x });
// só o primeiro tem dias no calendário: 4h de segunda a sexta. Os encerrados, os que começam depois e o mês apagado ficam fora
b.vinculos = [m('c1', 'Diarismo Hospital Central', '#2563EB', 10000, { escala: [{ id: 's1', dias: [1, 2, 3, 4, 5], turno: 'manha', horas: 4, cada: 1 }] }),
  m('c2', 'Coordenação UPA Norte', '#7C3AED', 4000, { semHorario: true, recebidoMonths: { '2026-12': true } }), m('c3', 'Preceptoria', '#F59E0B', 2500), m('c4', 'CLT Prefeitura', '#0EA5E9', 6000, { valorMes: { '2026-12': 6500 } }),
  m('c5', 'Cargo encerrado', '#DC2626', 9000, { endMonth: '2026-11' }), m('c6', 'Cargo futuro', '#DC2626', 9000, { startMonth: '2027-02' }), m('c7', 'CLT Clínica', '#DC2626', 9000, { semMes: { '2026-12': true } }),
  // quem paga depois vale pelo mês em que o dinheiro cai: começou em outubro e paga 3 meses depois = nada em dezembro, 8.500 em janeiro
  m('c8', 'Coordenação geral', '#0F766E', 8500, { semHorario: true, prazoMeses: 3, diaRecebimento: 10 })];
b.contab = { ...(b.contab || {}), calMostra: 'plantoes' };
let ruins = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) ruins++; };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true }); const s = await servidor(), nav = await chromium.launch();
  await Promise.all([[412, 'claro'], [344, 'escuro'], [690, 'claro'], [1440, 'claro']].map(async ([W, tema]) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: W > 1100 ? 1300 : 1700 }, isMobile: W < 721, hasTouch: W < 721, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await ctx.addInitScript(([d, t]) => { for (const [k, v] of Object.entries({ 'cloud-skip': '1', 'uso-off': '1', tema: t, guia: 'antigo', 'ja-entrou': '1', 'data-v2': JSON.stringify(d) })) localStorage.setItem('mediplan-' + k, v); }, [b, tema]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); await p.clock.install({ time: new Date(2026, 11, 30, 12) }); await p.goto(s.url); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.evaluate((pc) => document.querySelector(pc ? '.dsb [data-tab="calendario"]' : '.dk-btn[data-tab="calendario"]').click(), W >= 1100); await p.waitForTimeout(1000);
    const limpo = (x) => x.replace(/[\s\u00a0]+/g, ' '), T = W >= 1100 ? '#plantoes-resumo' : '#pl-hospitais', lista = limpo(await p.innerText(T));
    const topo = limpo(W >= 1100 ? await p.innerText('.kpi-row') : await p.innerText('#pl-resumo'));
    ok(/23\.000/.test(topo), `${W}: previsto = 10.000 + 4.000 + 2.500 + 6.500 (${topo})`);
    ok(/Coordenação UPA Norte/.test(lista) && /Preceptoria/.test(lista) && /CLT Prefeitura/.test(lista) && !/encerrado|futuro|Clínica|geral/.test(lista), `${W}: os três aparecem por hospital, e só eles`);
    if (W < 1100) { ok(/23 turnos|22\/23|turnos/.test(topo + lista) && /R\$ ?109 por hora/.test(topo), `${W}: por hora só com quem tem horas (10.000 em 92h)`); ok((lista.match(/Só o salário/g) || []).length === 3 && /Só o salário · era dia 5/.test(lista), `${W}: "Só o salário" nos três, e "era dia 5" no que já passou`); }
    if (FOTOS) await p.screenshot({ path: path.join(DIR, W + '.png') });
    await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /próximo mês|mês seguinte|próximo/i.test(x.getAttribute('aria-label') || '')).click()); await p.waitForTimeout(900);
    const jan = limpo(await p.innerText(T)); ok(/Coordenação geral/.test(jan) && /8\.500/.test(jan) && (W >= 1100 || /cai dia 10/.test(jan)), `${W}: em janeiro o salário de outubro cai e aparece (${jan.slice(0, 260)})`);
    ok(!erros.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${W}: sem erro ${erros}`);
    if (FOTOS) await p.screenshot({ path: path.join(DIR, W + '-jan.png') }); await ctx.close();
  }));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('FALHA', e.message.slice(0, 600)); process.exit(1); });
