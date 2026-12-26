// 26/12/2026: prazo "30/60 dias após o fim do mês" e o pagamento do hospital num valor só (a soma dos plantões).
// node ferramentas/testes/pagamento-unico.cjs [fotos]
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'pagamento'); if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, dm = (x) => x.slice(8, 10) + '/' + x.slice(5, 7);
const H = new Date(); H.setHours(12, 0, 0, 0);
const doMes = (k, dia) => iso(new Date(H.getFullYear(), H.getMonth() + k, dia, 12));
const fimMais = (x, n) => { const [y, m] = x.split('-').map(Number); return iso(new Date(y, m, n, 12)); }; // último dia do mês + n
const num = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.'));
// três hospitais: Central (já era para ter caído, 3 plantões), São Lucas (cai neste mês ou depois, 4 plantões), UPA (um plantão só, no dia)
const hoje = iso(H), ontem = iso(new Date(+H - 864e5)), pagCentral = ontem;
const mexer = (d) => {
  const mk = (id, v, date, gross, o) => ({ id, vinculoId: v, date, gross, hours: 12, periodo: 'SD', recebido: false, ...o });
  d.shifts = [
    ...[3, 10, 17].map((dia, i) => mk('c' + i, 'v3', doMes(-1, dia), 1000 + i * 100, { prazoDias: 5, payDate: pagCentral })),
    ...[2, 9, 16, 20].map((dia, i) => mk('l' + i, 'v4', doMes(0, dia), 1600, { prazoDias: -100030, payDate: fimMais(doMes(0, dia), 30), periodo: i % 2 ? 'SN' : 'SD' })),
    mk('u0', 'v5', ontem, 1200, { prazoDias: 0 }),
  ];
  d.vinculos.find((v) => v.id === 'v4').prazoPadrao = -100030;
};
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
const foto = async (p, n) => { if (FOTOS) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(DIR, n + '.png') }); } };
(async () => {
  const s = await servidor(), nav = await chromium.launch();
  const mes = doMes(0, 1).slice(0, 7), virou = pagCentral.slice(0, 7) !== mes;
  // celular
  for (const [L, A, tema] of [[412, 915, 'claro'], [344, 882, 'escuro']]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: L, altura: A, tema, mexer });
    const pg = await p.evaluate(() => (document.querySelector('#hoje-card') || {}).innerText || '');
    await foto(p, `${L}-1-hoje`);
    ok(/plantões/.test(pg) || /UPA/.test(pg), `${L}: Hoje pergunta pelo pagamento (${pg.replace(/\s+/g, ' ').slice(0, 90)})`);
    await irPara(p, 'calendario'); await p.waitForTimeout(500);
    // dia de um plantão que cai junto com outros: total, sem Recebi
    await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); if (c) c.click(); }, Number(doMes(0, 9).slice(8)));
    await p.waitForTimeout(600);
    const junto = await p.evaluate(() => { const e = document.querySelector('[data-dia-junto]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/5\.440,00/.test(junto) && /total de 4 plantões/.test(junto), `${L}: dia da agenda mostra o total do hospital (${junto})`);
    ok(await sobra(p) === 0, `${L}: nada sai da tela no dia`);
    await foto(p, `${L}-2-agenda-dia`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.waitForTimeout(300);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.seg-btn, button')].find((x) => x.offsetParent && x.innerText.trim() === 'Recebimentos'); if (b) b.click(); }); await p.waitForTimeout(700);
    const lin = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it')].map((x) => x.innerText.replace(/\s+/g, ' ')));
    const cen = lin.filter((x) => /^Hospital Central/.test(x));
    ok(cen.length === 1 && /3 plantões/.test(cen[0]) && num((cen[0].match(/R\$\s?[\d.,]+/) || [''])[0]) === 2805, `${L}: Hospital Central numa linha só, com a soma (${cen.join(' | ')})`);
    await p.evaluate(() => document.querySelector('#fat-plantoes').scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -160));
    await foto(p, `${L}-3-recebimentos`);
    // abrir: os três plantões
    await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => /Hospital Central/.test(x.innerText)).querySelector('.pl-t').click()); await p.waitForTimeout(400);
    ok(await p.locator('.pg-partes .pg-p').count() === 3, `${L}: tocar mostra os 3 plantões`);
    await foto(p, `${L}-4-aberto`);
    ok(await sobra(p) === 0, `${L}: nada sai da tela em Recebimentos`);
    // Recebi marca os três; Outro valor divide; Desfazer volta
    await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => /Hospital Central/.test(x.innerText)).querySelector('.pl-rb').click()); await p.waitForTimeout(900);
    let d = await dados(p); const c = () => d.shifts.filter((x) => x.vinculoId === 'v3');
    ok(c().every((x) => x.recebido && x.recebidoEm), `${L}: Recebi marca os 3`);
    await p.evaluate(() => document.querySelector('#aviso-outro').click()); await p.waitForTimeout(600);
    const esp = await p.evaluate(() => document.querySelector('.vcaiu-sub').innerText); ok(/2\.805,00/.test(esp), `${L}: "Outro valor?" espera a soma (${esp})`);
    await p.fill('#valor-caiu-v', '250001'); await p.click('#valor-caiu-ok'); await p.waitForTimeout(900);
    d = await dados(p); const tot = Math.round(c().reduce((a, x) => a + x.recebidoValor, 0) * 100) / 100; ok(tot === 2500.01, `${L}: o valor que caiu é dividido sem perder centavo (${tot})`);
    await p.evaluate(() => [...document.querySelectorAll('.aviso button')].find((b) => /Desfazer/.test(b.innerText)).click()); await p.waitForTimeout(900);
    d = await dados(p); ok(c().every((x) => !x.recebidoValor), `${L}: Desfazer volta o valor`);
    ok(erros.length === 0, `${L}: sem erro na página ${erros.join('; ')}`);
    await ctx.close();
  }
  // o mês em que o São Lucas paga e o Lançar
  {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 915, mexer });
    await p.goto(s.url + '?atalho=plantao'); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.waitForSelector('#lancar-sheet'); await p.click('#lz-novo'); await p.waitForTimeout(300); await p.fill('#lz-nome', 'Hospital Novo');
    await p.evaluate((x) => { const b = document.querySelector(`#lancar-sheet [data-dia="${x}"]`) || [...document.querySelectorAll('#lancar-sheet [data-dia]')][9]; b.click(); }, doMes(0, 12));
    await p.waitForTimeout(200); await p.click('#lz-ir'); await p.waitForTimeout(500);
    ok(await p.locator('#lz-prazo [data-prazo-fim="30"]').count() === 1 && await p.locator('#lz-prazo [data-prazo-fim="60"]').count() === 1, 'Lançar: 30 e 60 dias após o fim do mês');
    await p.click('#lz-prazo [data-prazo-fim="30"]'); await p.waitForTimeout(250);
    const t = await p.evaluate(() => document.querySelector('#lancar-sheet').innerText.replace(/\s+/g, ' ')), esp30 = dm(fimMais(doMes(0, 12), 30));
    ok(t.includes(esp30), `Lançar: 30 dias após o fim do mês cai ${esp30}`);
    await p.evaluate(() => document.querySelector('#lz-prazo').scrollIntoView({ block: 'center' })); await foto(p, '412-5-lancar-prazo');
    await p.click('#lz-prazo [data-prazo-fim="60"]'); await p.waitForTimeout(250);
    const esp60 = dm(fimMais(doMes(0, 12), 60)); ok((await p.evaluate(() => document.querySelector('#lancar-sheet').innerText)).includes(esp60), `Lançar: 60 dias cai ${esp60}`);
    ok(erros.length === 0, 'Lançar: sem erro ' + erros.join('; ')); await ctx.close();
  }
  // computador
  {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1440, altura: 1000, mexer });
    await irPara(p, 'faturamento'); await p.waitForTimeout(1200);
    const lin = await p.evaluate(() => [...document.querySelectorAll('#fat-tabela .rc-l')].filter((x) => /Hospital Central/.test(x.innerText)).map((x) => x.innerText.replace(/\s+/g, ' ')));
    ok(lin.length === 1 && /3 plantões/.test(lin[0]) && /2\.805,00/.test(lin[0]) && /36h/.test(lin[0]), `1440: tabela com um valor por hospital (${lin.join(' | ')})`);
    await foto(p, '1440-1-recebimentos');
    await p.evaluate(() => [...document.querySelectorAll('#fat-tabela .rc-l')].find((x) => /Hospital Central/.test(x.innerText)).querySelector('.fz-pen').click()); await p.waitForTimeout(400);
    ok(await p.locator('#fat-tabela .pg-p').count() === 3, '1440: abrir mostra os 3 plantões'); await foto(p, '1440-2-aberto');
    ok(await sobra(p) === 0 && erros.length === 0, '1440: nada sai da tela, sem erro ' + erros.join('; ')); await ctx.close();
  }
  await nav.close(); s.fechar(); console.log(virou ? '(virada de mês)' : '', ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
