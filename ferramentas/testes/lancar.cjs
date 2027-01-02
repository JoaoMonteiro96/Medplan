// Tela Lançar (botão +): vários plantões de uma vez, repetição, hospital novo, cargo fixo novo, dias de um cargo que já existe e Desfazer.
// node ferramentas/testes/lancar.cjs [fotos]  (salva em ferramentas/saida/lancar)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), OUT = path.join(__dirname, '..', 'saida', 'lancar'); if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
const TAM = [['cel', 412, 915, 'claro'], ['escuro', 412, 915, 'escuro'], ['fold', 344, 800, 'claro'], ['iphone', 375, 667, 'claro'], ['pc', 1440, 900, 'claro']];
(async () => {
  const s = await servidor(), nav = await chromium.launch(); const falhas = [];
  const roda = async ([n, w, h, tema]) => {
    const ok = (c, t) => { if (!c) falhas.push(n + ': ' + t); };
    const mexer = (d) => { d.vinculos[0].escala = [{ id: 'e1', dias: [1, 3, 5], turno: 'manha', horas: 6 }]; };
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, mexer });
    await ctx.addInitScript(() => {});
    const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    const foto = async (x) => { await p.waitForTimeout(420); const r = await p.evaluate(() => { const c = document.querySelector('.lz-corpo'); return { fora: document.documentElement.scrollWidth - innerWidth, lado: c ? c.scrollWidth - c.clientWidth : 0, rola: c ? c.scrollHeight - c.clientHeight : 0, cort: [...document.querySelectorAll('.lz button, .lz b, .lz small')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline' && !e.closest('.lz-lug')).map((e) => e.textContent.slice(0, 20)) }; }); ok(r.fora <= 0 && r.lado <= 0, x + ' sai de lado'); ok(!r.cort.length, x + ' texto cortado: ' + r.cort.join('|')); if (FOTOS) { console.log(n, x, 'rola', r.rola); await p.screenshot({ path: path.join(OUT, n + '-' + x + '.png') }); } };
    const abre = async (k) => { await p.evaluate(() => { const b = [...document.querySelectorAll('.dk-novo, .fab2, .dsb-new, [aria-label="Novo lançamento"]')].find((x) => x.offsetParent || getComputedStyle(x).position === 'fixed'); b.click(); }); await p.waitForTimeout(450); if (k) { await p.click(`[data-add=${k}]`); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(350); } };
    const mais = () => p.click('.lz-mes button:last-child');
    const dia = (d) => p.click(`[data-dia$="-${String(d).padStart(2, '0')}"]`);
    const desfaz = async () => { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Desfazer').click()); await p.waitForTimeout(500); await volta(); };
    // a Agenda vai para o mês do lançamento: volta ao mês de hoje para o próximo passo
    const volta = async () => { for (let i = 0; i < 8 && !(await p.$('.cal-cell.today')); i++) { await p.evaluate(() => [...document.querySelectorAll('.topwrap [aria-label="Mês anterior"], .topbar2 [aria-label="Mês anterior"]')].find((x) => x.offsetParent).click()); await p.waitForTimeout(350); } };
    await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="calendario"], .dsb [data-tab="calendario"]'); if (b) b.click(); }); await p.waitForTimeout(500);
    // 1) quatro plantões soltos de uma vez
    const d0 = await dados();
    await abre(); await foto('0-mais'); await p.click('[data-add=plantao]'); await p.waitForSelector('#lancar-sheet'); await foto('1-abre');
    ok(await p.isDisabled('#lz-ir'), 'botão devia esperar os dias');
    await mais(); for (const d of [5, 12, 16, 21]) await dia(d); await foto('2-marcados');
    ok((await p.innerText('#lz-ir')).trim() === 'Lançar', 'texto do botão ' + await p.innerText('#lz-ir'));
    await p.click('#lz-pag'); await foto('3-pagamento'); await p.click('.lz-topo .lz-ib'); await p.waitForTimeout(300);
    ok(await p.locator('.lz-dias .on').count() === 4, 'voltar perdeu os dias');
    await p.click('#lz-ir'); await p.waitForTimeout(700); let d = await dados();
    ok(d.shifts.length === d0.shifts.length + 4, 'não lançou 4: ' + (d.shifts.length - d0.shifts.length)); ok(d.shifts.slice(-4).every((x) => x.gross > 0 && x.hours === 12 && x.payDate), 'plantão incompleto');
    await p.waitForTimeout(500); ok(await p.evaluate((x) => document.querySelector('.app').innerText.includes(x), d.shifts.slice(-1)[0].date.slice(5, 7) === '01' ? 'Jan' : ''), 'agenda não foi para o mês lançado'); await foto('4-lancado'); await desfaz(); ok((await dados()).shifts.length === d0.shifts.length, 'desfazer plantões');
    // 2) quinzenal em semanas alternadas: dois fixos
    await abre('plantao'); await mais(); await dia(5); await dia(14); await p.click('[data-grupo=rep] [data-v="2"]'); await foto('5-quinzenal'); await p.click('#lz-ir'); await p.waitForTimeout(700); d = await dados();
    const nv = d.shifts.filter((x) => !d0.shifts.some((y) => y.id === x.id)), comFixo = d.vinculos.find((v) => (v.fixos || []).length); ok(comFixo && comFixo.fixos.length === 2, 'dois fixos'); ok(nv.length >= 8 && nv.length <= 62 && Math.max(...nv.map((x) => Number(x.date.slice(5, 7)))) === 12 && new Set(nv.map((x) => x.id)).size === nv.length, 'quinzenal criou ' + nv.length);
    const t5 = nv.map((x) => x.date).sort(); ok(!t5.some((a) => { const z = new Date(a + 'T12:00:00'); z.setDate(z.getDate() + 7); return t5.includes(z.toISOString().slice(0, 10)); }), 'quinzenal repetiu na semana seguinte');
    await desfaz(); d = await dados(); ok(d.shifts.length === d0.shifts.length && !d.vinculos.some((v) => (v.fixos || []).length), 'desfazer quinzenal');
    // 3) hospital novo passa pelo pagamento
    await abre('plantao'); await p.click('#lz-novo'); await p.fill('#lz-nome', 'Hospital Girassol'); await mais(); await dia(8); await p.click('[data-turno=SN]'); await foto('6-hospital-novo'); await p.click('#lz-ir'); await p.waitForTimeout(400);
    ok(await p.isDisabled('#lz-ir'), 'sem valor não salva'); await foto('7-pag-vazio'); await p.fill('#lz-valor', '180000'); ok(await p.isDisabled('#lz-ir'), 'sem prazo não salva'); await p.fill('#lz-prazo [data-prazo-dia]', '10'); await p.fill('#lz-taxa', '10'); await foto('8-pag-cheio');
    await p.click('#lz-ir'); await p.waitForTimeout(700); d = await dados(); let v = d.vinculos.find((x) => x.nome === 'Hospital Girassol'); const pl = v && d.shifts.find((x) => x.vinculoId === v.id);
    ok(v && v.taxOverride === 10 && v.prazoPadrao === -10 && v.forma === 'pj' && pl && pl.gross === 1800 && pl.periodo === 'SN', 'hospital novo ' + JSON.stringify([v, pl])); await desfaz(); ok(!(await dados()).vinculos.some((x) => x.nome === 'Hospital Girassol'), 'desfazer hospital novo');
    // 4) cargo fixo novo, terça e quinta, toda semana, carteira assinada, cai no mês seguinte
    await abre('cargo'); await foto('9-cargo'); await p.click('#lz-novo'); await p.fill('#lz-nome', 'Diarismo Clínica Leste'); await mais(); await dia(12); await dia(14); await p.click('[data-grupo=rep] [data-v="1"]'); await foto('10-cargo-novo'); await p.click('#lz-ir'); await p.waitForTimeout(400);
    await p.fill('#lz-valor', '800000'); await foto('11-cargo-nota'); await p.click('[data-forma=clt]'); await p.click('[data-cai="10"]'); await p.click('[data-grupo=mes] [data-v="1"]'); await foto('12-cargo-clt'); await p.click('#lz-ir'); await p.waitForTimeout(700); d = await dados(); v = d.vinculos.find((x) => x.nome === 'Diarismo Clínica Leste');
    ok(v && v.tipo === 'mensal' && v.valorMensal === 8000 && v.diaRecebimento === 10 && v.prazoMeses === 1 && v.forma === 'clt' && v.clt13 && v.escala.length === 1 && v.escala[0].dias.sort().join() === (() => { const h = new Date(); return [12, 14].map((q) => new Date(h.getFullYear(), h.getMonth() + 1, q).getDay()).sort().join(); })() && Object.keys(v.escalaOff || {}).length >= 2, 'cargo novo ' + JSON.stringify(v)); await foto('13-cargo-pronto'); await desfaz(); ok(!(await dados()).vinculos.some((x) => x.nome === 'Diarismo Clínica Leste'), 'desfazer cargo');
    // 5) cargo que já existe: tirar um dia da escala e pôr outro
    await abre('cargo'); await p.click('[data-local="Diarismo Hospital Norte"]'); await mais(); await p.waitForTimeout(200);
    const lig = await p.evaluate(() => [...document.querySelectorAll('.lz-dias .on')].map((x) => x.dataset.dia)), des = await p.evaluate(() => [...document.querySelectorAll('.lz-dias button:not(.on)')].map((x) => x.dataset.dia)); ok(lig.length >= 12, 'dias da escala marcados: ' + lig.length);
    await p.click(`[data-dia="${lig[3]}"]`); await p.click(`[data-dia="${des[6]}"]`); await foto('14-cargo-dias'); await p.click('#lz-ir'); await p.waitForTimeout(700); d = await dados(); v = d.vinculos.find((x) => x.nome === 'Diarismo Hospital Norte');
    ok(v.escalaOff && v.escalaOff[lig[3]] && d.presencas.some((x) => x.vinculoId === v.id && x.date === des[6] && x.hours === 6), 'dias do cargo'); await desfaz(); d = await dados(); v = d.vinculos.find((x) => x.nome === 'Diarismo Hospital Norte'); ok(!(v.escalaOff || {})[lig[3]] && !d.presencas.length, 'desfazer dias do cargo');
    // 6) salário pelo mesmo caminho
    await abre('cargo'); await p.click('[data-local="Diarismo Hospital Norte"]'); await p.click('#lz-editar'); await foto('15-cargo-editar'); await p.click('#cargo-form [data-ve="valor"]'); await p.fill('#cargo-form .plf-campo input', '2500000'); await p.evaluate(() => [...document.querySelectorAll('#lancar-sheet button')].find((x) => /Salvar/.test(x.textContent)).click()); await p.waitForTimeout(700); v = (await dados()).vinculos[0]; ok(v.valorMensal === 25000 && v.escala.length === 1, 'salário ' + v.valorMensal);
    // 7) voltar do celular: do pagamento para os dias, dos dias para a tela
    await abre('plantao'); await p.click('#lz-pag'); await p.waitForTimeout(300); await p.goBack(); await p.waitForTimeout(500); ok(await p.locator('.lz-dias').count() === 1, 'voltar do pagamento'); await p.goBack(); await p.waitForTimeout(600); ok(await p.locator('.sheet-backdrop .lz').count() === 0 || await p.locator('#saidas .lz').count() > 0, 'voltar fecha');
    // 9) pelo dia da agenda: "Outro" abre a mesma tela com o dia marcado, também no cargo; "Evento" fica separado
    const DL = (() => { const h = new Date(); for (let q = 15; ; q++) if (![1, 3, 5].includes(new Date(h.getFullYear(), h.getMonth(), q).getDay())) return q; })(); // dia sem a escala do cargo (segunda, quarta e sexta)
    const abreDia = async (q) => { await p.evaluate((q) => [...document.querySelectorAll('.cal-cell')].find((c) => ((c.querySelector('.cal-day-num') || c.firstElementChild || {}).textContent || '').trim() === String(q)).click(), q); await p.waitForTimeout(500); if (await p.$('#dia-lancar-mais')) { await p.click('#dia-lancar-mais'); await p.waitForTimeout(250); } };
    await p.waitForTimeout(400); const n0 = (await dados()).shifts.length; await abreDia(DL); await foto('17-dia'); await p.click('#day-add-abrir'); await p.waitForSelector('#lancar-sheet'); await foto('18-dia-outro');
    ok(await p.evaluate(() => [...document.querySelectorAll('.lz-dias .on')].map((x) => x.dataset.dia.slice(8)).join()) === String(DL), 'dia não veio marcado'); await p.click('[data-tipo=cargo]'); await p.waitForTimeout(300); ok(/1 dia a mais/.test(await p.innerText('.lz-pe')), 'cargo pelo dia: ' + await p.innerText('.lz-pe')); await p.click('[data-tipo=plantao]'); await p.click('#lz-ir'); await p.waitForTimeout(800); ok((await dados()).shifts.length === n0 + 1 && !(await p.$('.sheet-backdrop #lz-ir')), 'plantão pelo dia'); await desfaz();
    await abreDia(DL); await p.click('#day-evento'); await p.waitForTimeout(300); await p.fill('#ev-tit', 'Congresso'); await foto('19-evento'); await p.click('#ev-salvar'); await p.waitForTimeout(700); ok(((await dados()).contab.eventos || []).some((x) => x.titulo === 'Congresso'), 'evento');
    // 8) pessoa nova: sem nenhum hospital
    if (n !== 'escuro') { const q = await abrirApp(nav, s.url, { largura: w, altura: h, tema, cenario: 'novo' }); const z = q.p; for (let i = 0; i < 12 && (await z.$('.bv-pular')); i++) { await z.click('.bv-seguir'); await z.waitForTimeout(220); } await z.click('.gb-comecar'); await z.waitForTimeout(250); await z.click('#gbp-outro'); await z.waitForSelector('#lancar-sheet'); await z.waitForTimeout(500); if (FOTOS) await z.screenshot({ path: path.join(OUT, n + '-16-pessoa-nova.png') });
      await z.fill('#lz-nome', 'UPA Norte'); await z.click('.lz-mes button:last-child'); await z.click('[data-dia$="-10"]'); await z.click('#lz-ir'); await z.waitForTimeout(300); await z.fill('#lz-valor', '150000'); await z.fill('#lz-prazo [data-prazo-dia]', '10'); await z.click('#lz-ir'); await z.waitForTimeout(700); const k = await z.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); ok(k.shifts.length === 1 && k.shifts[0].gross === 1500 && k.vinculos[0].nome === 'UPA Norte', 'pessoa nova'); q.erros.forEach((e) => falhas.push(n + ' erro novo: ' + e)); await q.ctx.close(); }
    erros.forEach((e) => falhas.push(n + ' erro: ' + e)); await ctx.close();
  };
  await Promise.all(TAM.map((t) => roda(t).catch((e) => falhas.push(t[0] + ' parou: ' + e.message.slice(0, 300)))));
  console.log(falhas.length ? 'FALHOU:\n' + falhas.join('\n') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
