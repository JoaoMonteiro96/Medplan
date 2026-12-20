// Consertos de 13/12/2026:
// 1) valor colado num campo de dinheiro ("1500" vira R$ 1.500,00; digitando, os números continuam entrando pela direita);
// 2) carnê-leão do aluguel vence no último dia útil do mês (não no dia 31 de fim de semana ou sem banco);
// 3) "puxar para atualizar" só fica travado no iPhone e no iPad (no Android volta a funcionar);
// 4) repetição "a cada 4 semanas" no lugar de "todo mês"; prazo e repetição em botões iguais; cargo fixo sem texto quebrado.
// 5) bolinhas do calendário na mesma linha quando o dia tem cargo lançado à mão e escala fixa.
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
  // letra sempre no tamanho do app: não acompanha a "letra grande" do celular (20/12/2026, print de um S24 com tudo 30% maior)
  const tsa = await p.evaluate(() => { const c = getComputedStyle(document.documentElement); return c.textSizeAdjust || c.webkitTextSizeAdjust; });
  ok(tsa === '100%', 'a letra não acompanha a letra grande do celular', String(tsa));
  ok(a.html !== 'none' && a.body !== 'none' && !a.ios, 'Android e computador: a tela pode ser puxada para atualizar', JSON.stringify(a));
  const ctxI = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const pi = await ctxI.newPage(); await pi.goto(srv.url); await pi.waitForTimeout(2600);
  const i = await trava(pi);
  ok(i.ios && i.html === 'none' && i.body === 'none', 'iPhone: a tela continua sem esticar', JSON.stringify(i));
  ok(/maximum-scale=1/.test(i.vp), 'iPhone: continua sem o zoom ao tocar num campo');
  await ctxI.close();

  // ---- 4) repetição: "a cada 4 semanas" no lugar de "todo mês"; prazo e repetição em botões iguais ----
  const semMov = '*,*::before,*::after{animation:none!important;transition:none!important}';
  for (const larg of [412, 344]) {
    const escala = (d) => { const v = d.vinculos.find((x) => x.tipo === 'mensal'); v.escala = [{ id: 'a', dias: [1, 2, 4, 5], turno: 'manha', horas: 4 }, { id: 'b', dias: [6, 0], turno: 'tarde', horas: 6, cada: 'mes', ordem: 1 }, { id: 'c', dias: [3], turno: 'manha', horas: 6, cada: 2, inicio: '2026-12-16' }]; };
    const r = await abrirApp(nav, srv.url, { largura: larg, mexer: escala }); const q = r.p; await q.addStyleTag({ content: semMov });
    const clicarDia = async (n) => { await q.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); c.click(); }, n); await q.waitForTimeout(600); };
    const apertado = () => q.evaluate(() => [...document.querySelectorAll('.pz-b')].filter((e) => e.offsetParent && [...e.children].some((c) => c.scrollWidth > c.clientWidth + 1 || c.getBoundingClientRect().width > e.clientWidth - 2)).map((e) => e.textContent));
    await irPara(q, 'calendario'); await q.waitForTimeout(500);
    // plantão pelo dia
    await clicarDia(22);
    await q.evaluate(() => { const m = document.querySelector('#dia-lancar-mais'); if (m) m.click(); }); await q.waitForTimeout(300);
    await q.evaluate(() => { const o = document.querySelector('#day-add-abrir'); o && o.click(); }); await q.waitForTimeout(500);
    await q.evaluate(() => { const o = [...document.querySelectorAll('button')].find((x) => /^Plantão/.test(x.textContent.trim()) && x.offsetParent); o && o.click(); }); await q.waitForTimeout(500);
    await q.evaluate(() => { const m = [...document.querySelectorAll('.plf-mais')].find((x) => x.offsetParent); m && m.click(); }); await q.waitForTimeout(400);
    const reps = await q.evaluate(() => [...document.querySelectorAll('#pl-rep [data-rep]')].map((o) => o.getAttribute('data-rep')).join(','));
    ok(reps === 'nao,1,2,3,4', `${larg}: repetição do plantão sem "todo mês" e com "a cada 4 semanas"`, reps);
    await q.evaluate(() => document.querySelector('#pl-rep [data-rep="4"]').click()); await q.waitForTimeout(300);
    const resumo = await q.evaluate(() => (document.querySelector('#pl-resumo') || {}).textContent || '');
    const dts = (resumo.match(/\d\d\/\d\d/g) || []).slice(0, 3).map((x) => { const [d, m] = x.split('/').map(Number); return { d, m }; });
    const hj = new Date(); const dt = (o, base) => { const y = base.getFullYear() + (o.m < base.getMonth() + 1 ? 1 : 0); return new Date(y, o.m - 1, o.d, 12); };
    const d0 = dts[0] ? dt(dts[0], hj) : null, d1 = dts[1] && d0 ? dt(dts[1], d0) : null;
    ok(d0 && d1 && Math.round((d1 - d0) / 864e5) === 28, `${larg}: "a cada 4 semanas" lança de 28 em 28 dias`, resumo);
    ok(!(await apertado()).length, `${larg}: botões de prazo e repetição sem texto apertado`, JSON.stringify(await apertado()));
    ok(await q.evaluate(() => { const g = document.querySelector('.pz.dias'); if (!g) return false; const ws = [...g.children].map((c) => Math.round(c.getBoundingClientRect().width)); return ws.length === 6 && Math.max(...ws) - Math.min(...ws) <= 1; }), `${larg}: "Quando você recebe?" em 6 botões do mesmo tamanho`);
    if (FOTOS) { await q.evaluate(() => document.querySelector('#pl-rep').scrollIntoView({ block: 'center' })); await q.waitForTimeout(200); await q.screenshot({ path: path.join(__dirname, `../saida/conserto-plantao-${larg}.png`) }); }
    // cargo fixo pelo dia
    await q.goto(srv.url + 'manifest.json'); await q.goto(srv.url); await q.waitForTimeout(2600); await q.addStyleTag({ content: '#splash{display:none!important}' + semMov });
    await irPara(q, 'calendario'); await q.waitForTimeout(500); await clicarDia(14);
    await q.evaluate(() => { const b = [...document.querySelectorAll('.dia-it .dia-row')].find((x) => /Diarismo Hospital Norte/.test(x.textContent)); b && b.click(); }); await q.waitForTimeout(400);
    await q.evaluate(() => { const b = document.querySelector('[data-editar-cargo]'); b && b.click(); }); await q.waitForTimeout(400);
    await q.evaluate(() => { const b = document.querySelector('.dia-cargo-form .plf-mais'); b && b.click(); }); await q.waitForTimeout(400);
    ok(await q.evaluate(() => { const g = document.querySelector('.dia-cargo-form .pz.meses'); if (!g) return false; const tops = new Set([...g.children].map((c) => Math.round(c.getBoundingClientRect().top))); return g.children.length === 5 && tops.size === 1; }), `${larg}: "O mês trabalhado cai quando?" numa linha só, 5 botões`);
    ok(!(await apertado()).length, `${larg}: botões do cargo sem texto apertado`, JSON.stringify(await apertado()));
    ok(await q.evaluate(() => [...document.querySelectorAll('.dia-cargo-form .esc-sum-b b')].every((b) => b.getBoundingClientRect().height < 26)), `${larg}: cada período da escala com o dia numa linha só`);
    ok(await q.evaluate(() => { const f = document.querySelector('.dia-cargo-form .mini-form'); const c = getComputedStyle(f); return c.borderTopWidth === '0px' && c.paddingLeft === '0px'; }), `${larg}: edição do cargo sem caixa dentro de caixa`);
    if (FOTOS) { await q.evaluate(() => { const e = document.querySelector('.dia-cargo-form .vf-liq') || document.querySelector('.dia-cargo-form .plf-mais'); e.scrollIntoView({ block: 'start' }); }); await q.waitForTimeout(300); await q.screenshot({ path: path.join(__dirname, `../saida/conserto-cargo-${larg}.png`) }); }
    await q.evaluate(() => document.querySelector('.dia-cargo-form [data-escala="c"] .esc-sum-b').click()); await q.waitForTimeout(300);
    const fq = await q.evaluate(() => [...document.querySelectorAll('.dia-cargo-form .esc-rep option')].map((o) => o.value).join(','));
    ok(fq === '1,2,3,4', `${larg}: escala nova sem "Mensal" e com "A cada 4 semanas"`, fq);
    await q.evaluate(() => { const b = [...document.querySelectorAll('.dia-cargo-form .esc-btns button')].find((x) => /Pronto/.test(x.textContent)); b.click(); }); await q.waitForTimeout(200);
    await q.evaluate(() => document.querySelector('.dia-cargo-form [data-escala="b"] .esc-sum-b').click()); await q.waitForTimeout(300);
    const fq2 = await q.evaluate(() => [...document.querySelectorAll('.dia-cargo-form .esc-rep option')].map((o) => o.value).join(','));
    ok(fq2 === '1,2,3,4,mes', `${larg}: quem já tinha período "Mensal" continua com ele`, fq2);
    ok(!r.erros.length, `${larg}: sem erros ` + r.erros.join(' | ')); await r.ctx.close();
  }
  // ---- 5) bolinhas do calendário na mesma linha (dia lançado à mão + escala fixa no mesmo dia) ----
  const hojeIso = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  const doisNoDia = (d) => {
    d.shifts = []; const todos = [0, 1, 2, 3, 4, 5, 6];
    d.vinculos[0].escala = [{ id: 'a1', dias: todos, turno: 'manha', horas: 6 }];
    d.vinculos[1].escala = [{ id: 'b1', dias: todos, turno: 'tarde', horas: 6 }];
    d.presencas = [{ id: 'pz1', vinculoId: 'v2', date: hojeIso, hours: 4, turno: 'tarde' }];
  };
  for (const larg of [690, 412, 344]) {
    const r = await abrirApp(nav, srv.url, { largura: larg, mexer: doisNoDia }); const q = r.p;
    await irPara(q, 'calendario'); await q.waitForTimeout(500);
    // desde 19/12/2026 o celular mostra etiquetas com a sigla do hospital no lugar das bolinhas: uma por linha, alinhadas
    const cel = await q.evaluate(() => [...document.querySelectorAll('.cal-cell')].filter((c) => c.querySelector('.cal-tags')).map((c) => ({ dia: c.querySelector('.cal-day-num').textContent, lados: [...c.querySelectorAll('.cal-tag')].map((x) => Math.round(x.getBoundingClientRect().left * 2) / 2), alturas: [...c.querySelectorAll('.cal-tag')].map((x) => Math.round(x.getBoundingClientRect().height)), siglas: [...c.querySelectorAll('.cal-tag b')].map((x) => x.textContent).join() })));
    ok(cel.length > 0 && cel.every((c) => c.siglas === 'HN,CS'), `${larg}: cada dia mostra o cargo da manhã e o da tarde, nessa ordem`, JSON.stringify(cel.filter((c) => c.siglas !== 'HN,CS').slice(0, 3)));
    const tortos = cel.filter((c) => new Set(c.lados).size > 1 || new Set(c.alturas).size > 1);
    ok(!tortos.length, `${larg}: etiquetas do mesmo dia alinhadas e do mesmo tamanho`, JSON.stringify(tortos.slice(0, 3)));
    if (FOTOS) await (await q.$('.calendar-grid')).screenshot({ path: path.join(__dirname, `../saida/conserto-bolinhas-${larg}.png`) });
    ok(!r.erros.length, `${larg}: sem erros no calendário ` + r.erros.join(' | ')); await r.ctx.close();
  }
  ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); srv.fechar(); process.exit(falhas ? 1 : 0);
})();
