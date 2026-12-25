// Hospital que paga todo dia N do mês seguinte, calendário começando na segunda e clique no plantão (computador) abrindo a edição.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
const prox = (iso, dia) => { const [y, m] = iso.split('-').map(Number); const t = new Date(y, m, 1); const ult = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(Math.min(dia, ult)).padStart(2, '0')}`; };
// dia fixo em botões (17/12/2026): clica no botão do valor; se não houver, "Outro" e a lista
const prazoEsc = async (p, g, v) => { const b = await p.$(`[data-prazo-${g}] [data-v="${v}"]`); if (b) return b.click(); await p.click(`[data-prazo-${g}] [data-v="outro"]`); await p.waitForTimeout(100); await p.selectOption(`[data-prazo-${g}-lista]`, String(v)); };
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const d = dadosDeTeste('completo');
  const dias = { 'Hospital Central': 15, 'Hospital São Lucas': 10, 'UPA Norte': 20 };
  d.vinculos.forEach((v) => { if (dias[v.nome]) v.prazoPadrao = -dias[v.nome]; });
  d.shifts.forEach((x) => { const v = d.vinculos.find((y) => y.id === x.vinculoId); if (v && dias[v.nome]) { x.prazoDias = -dias[v.nome]; x.payDate = prox(x.date, dias[v.nome]); } });
  d.contab = { ...(d.contab || {}), semanaSegunda: true };
  for (const [nome, w, h] of [['pc', 1440, 1000], ['cel', 390, 844]]) {
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w > 900 ? 1 : 2, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => { ok = false; console.log('ERRO', e.message); });
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    if (w > 900) await irPara(p, 'calendario'); else await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click());
    await p.waitForTimeout(800);
    const cab = await p.evaluate(() => [...document.querySelectorAll('.weekday-label')].map((x) => x.textContent).join(''));
    if (cab !== 'STQQSSD') { ok = false; console.log(nome, 'semana não começa na segunda:', cab); }
    const g = await p.$('.calendar-grid'); await g.screenshot({ path: path.join(OUT, `dia-fixo-${nome}.png`) });
    if (w > 900) {
      const pag = await p.evaluate(() => [...document.querySelectorAll('.cl-in')].map((x) => x.textContent));
      const dup = pag.filter((t, i) => pag.indexOf(t) !== i && /^Pagamento/.test(t)).length;
      console.log(nome, 'linhas de pagamento no mês:', pag.filter((t) => /^Pagamento/.test(t)).length);
      // clique no plantão abre a edição com o valor
      await p.click('[data-plt]'); await p.waitForTimeout(600);
      const editando = await p.evaluate(() => !!document.querySelector('[data-editar-plantao]'));
      if (!editando) { ok = false; console.log('clique no plantão não abriu a edição'); }
      await p.screenshot({ path: path.join(OUT, 'dia-fixo-editar.png') });
    }
    await ctx.close();
  }
  // o prazo "dia fixo" no cadastro calcula a data certa
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, dadosDeTeste('completo'));
  const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(600);
  await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === '3'); c.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250);
  await p.evaluate(() => document.querySelector('.dia-rap-b.outro').click()); await p.waitForTimeout(500);
  await p.click('#lz-pag'); await p.waitForTimeout(300); await p.waitForTimeout(200);
  await p.click('[data-prazo-fixo]'); await p.waitForTimeout(200);
  await prazoEsc(p, 'dia', '15'); await p.waitForTimeout(200);
  const hint = await p.evaluate(() => (document.querySelector('#lz-prazo .lz-cai') || {}).textContent || '');
  // 17/12/2026: hospital que conta o mês de 3 a 2: o plantão do dia 3 fecha no mês seguinte e cai dois meses depois
  const mes0 = new Date().toISOString().slice(0, 7) + '-03', br = (iso) => iso.split('-').reverse().join('/');
  const leHint = () => p.evaluate(() => (document.querySelector('#lz-prazo .lz-cai') || {}).textContent || '');
  await prazoEsc(p, 'corte', '2'); await p.waitForTimeout(200);
  const h2 = await leHint(), e2 = br(prox(prox(mes0, 1), 15));
  if (!h2.includes(e2)) { ok = false; console.log('mês de 3 a 2: data errada', h2, 'esperado', e2); }
  const ex = await p.evaluate(() => (document.querySelector('[data-prazo-ex]') || {}).textContent || '');
  if (!/Plantão de \d\d\/\d\d cai \d\d\/\d\d · de \d\d\/\d\d cai/.test(ex)) { ok = false; console.log('sem o exemplo do fechamento:', ex); }
  await prazoEsc(p, 'mes', '1'); await p.waitForTimeout(200);
  const h3 = await leHint(), e3 = br(prox(mes0, 15));
  if (!h3.includes(e3)) { ok = false; console.log('mesmo mês do fechamento: data errada', h3, 'esperado', e3); }
  // pagar no dia 15 com o mês fechando no 15: "do mesmo mês" cairia antes do plantão, então some
  await prazoEsc(p, 'corte', '15'); await p.waitForTimeout(200);
  if (await p.$('[data-prazo-mes]')) { ok = false; console.log('"do mesmo mês" aparece com pagamento antes do fechamento'); }
  const h4 = await leHint(), e4 = br(prox(mes0, 15));
  if (!h4.includes(e4)) { ok = false; console.log('fecha 15, paga 15: data errada', h4, 'esperado', e4); }
  await prazoEsc(p, 'corte', '2'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('.prazo-fixo').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, 'dia-fixo-corte.png') });
  console.log('fechamento:', ex);
  await prazoEsc(p, 'corte', '0'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('.prazo-fixo').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, 'dia-fixo-form.png') });
  const esperado = prox(new Date().toISOString().slice(0, 7) + '-03', 15).split('-').reverse().join('/');
  if (!hint.includes(esperado)) { ok = false; console.log('data errada no cadastro:', hint, 'esperado', esperado); }
  await p.click('#lz-ir'); await p.waitForTimeout(600);
  const ult = await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts; return x[x.length - 1]; });
  if (ult.prazoDias !== -15 || !String(ult.payDate).endsWith('-15')) { ok = false; console.log('plantão salvo sem o dia fixo', JSON.stringify(ult)); }
  console.log('cadastro:', hint, '| salvo:', ult.payDate);
  console.log(ok ? 'Tudo certo' : 'FALHOU');
  await nav.close(); s.fechar(); process.exit(ok ? 0 : 1);
})();
