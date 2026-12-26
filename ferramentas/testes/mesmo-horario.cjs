// Dois trabalhos no mesmo horário (25/12/2026, pedido do João): o app avisa, sem travar.
//  1. tela Lançar: faixa "Em DD/MM você já tem UPA Norte SN nesse horário" (#lz-bate); muda com o turno; na repetição conta os dias
//  2. cargo fixo com escala de manhã: plantão SD no mesmo dia avisa, SN não
//  3. atalho do dia na Agenda: lança e o aviso diz com quem bate, com Desfazer
//  4. Voice: a confirmação mostra o mesmo aviso (#voz-bate)
// Uso: node ferramentas/testes/mesmo-horario.cjs [fotos]   (fotos salva em ferramentas/saida/horario)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/horario');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };
const foto = async (p, nome) => { if (!FOTOS) return; fs.mkdirSync(DIR, { recursive: true }); await p.screenshot({ path: path.join(DIR, nome + '.png') }); };
const txt = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e && e.offsetParent ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));

// datas no mês que vem: D1 e D2 (quintas) têm UPA Norte SN; QUA é a primeira quarta, dia de escala do cargo (manhã)
const pad = (n) => String(n).padStart(2, '0'), h = new Date(), px = new Date(h.getFullYear(), h.getMonth() + 1, 1);
const iso = (d) => `${px.getFullYear()}-${pad(px.getMonth() + 1)}-${pad(d)}`, dm = (d) => `${pad(d)}/${pad(px.getMonth() + 1)}`;
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][px.getMonth()];
let QUA = 1; while (new Date(px.getFullYear(), px.getMonth(), QUA).getDay() !== 3) QUA++;
const D1 = QUA + 8, D2 = D1 + 7; // quintas: fora do dia do cargo
const mexer = (d) => {
  d.shifts.push({ id: 't-sn1', vinculoId: 'v5', date: iso(D1), gross: 1500, hours: 12, periodo: 'SN', prazoDias: 30 }, { id: 't-sn2', vinculoId: 'v5', date: iso(D2), gross: 1500, hours: 12, periodo: 'SN', prazoDias: 30 },
    { id: 't-hc', vinculoId: 'v3', date: iso(27), gross: 1800, hours: 12, periodo: 'SN', prazoDias: 0 }); // o último do Hospital Central é SN: o atalho e a tela abrem em SN
  const c = d.vinculos.find((v) => v.id === 'v1'); c.escala = [{ id: 'e1', dias: [3], turno: 'manha', horas: 6 }];
};
const abrirLancar = async (p) => {
  await p.click('.dock .dk-novo, #dsb-novo, .dsb-novo').catch(() => {}); await p.waitForTimeout(500);
  await p.click('.add-op[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500);
  await p.click('#lancar-sheet [data-local="Hospital Central"]'); await p.click('#lancar-sheet [aria-label="Próximo mês"]'); await p.waitForTimeout(300);
};
const turno = async (p, t) => { await p.click(`#lancar-sheet [data-turno="${t}"]`); await p.waitForTimeout(250); };

(async () => {
  const s = await servidor(), nav = await chromium.launch();

  { // 1 e 2. tela Lançar no celular
    const { ctx, p, erros } = await abrirApp(nav, s.url, { mexer }); await p.waitForTimeout(900);
    await abrirLancar(p);
    ok(!(await txt(p, '#lz-bate')), 'sem dia marcado, sem aviso');
    await p.click(`#lancar-sheet [data-dia="${iso(D1)}"]`); await p.waitForTimeout(300);
    const a = await txt(p, '#lz-bate');
    ok(a === `Em ${dm(D1)} você já tem UPA Norte SN nesse horário`, 'SN no dia do SN da UPA Norte avisa: "' + a + '"');
    ok(await p.evaluate(() => !document.querySelector('#lz-ir').disabled), 'o botão Lançar continua livre (é só aviso)');
    ok(await p.evaluate(() => { const b = document.querySelector('#lz-bate').getBoundingClientRect(), f = document.querySelector('.lz-pe').getBoundingClientRect(); return b.bottom <= f.top + 1 && b.right <= innerWidth + 1 && b.height < 64; }), 'a faixa fica logo acima do rodapé, dentro da tela');
    await foto(p, 'lancar-412');
    await turno(p, 'SD'); ok(!(await txt(p, '#lz-bate')), 'trocando para SD o aviso some (de dia não bate com a noite)');
    await turno(p, '24'); ok(/UPA Norte SN/.test(await txt(p, '#lz-bate')), '24h no mesmo dia avisa');
    await turno(p, 'outro'); ok(!(await txt(p, '#lz-bate')), 'turno "Outro" (só horas) não avisa: o app não sabe o horário');
    await turno(p, 'SN');
    await p.click('#lancar-sheet [data-grupo="rep"] [data-v="1"]'); await p.waitForTimeout(300);
    const r = await txt(p, '#lz-bate');
    ok(r === `Em 2 dias você já tem trabalho nesse horário: ${dm(D1)}, ${dm(D2)}`, 'na repetição semanal conta os dias: "' + r + '"');
    await foto(p, 'lancar-repete-412');
    await p.click('#lancar-sheet [data-grupo="rep"] [data-v="0"]'); await p.waitForTimeout(200);
    // 2. cargo fixo de manhã
    await p.click(`#lancar-sheet [data-dia="${iso(D1)}"]`); await p.click(`#lancar-sheet [data-dia="${iso(QUA)}"]`); await turno(p, 'SD');
    const c = await txt(p, '#lz-bate');
    ok(c === `Em ${dm(QUA)} você já tem Diarismo Hospital Norte manhã nesse horário`, 'SD no dia do cargo de manhã avisa: "' + c + '"');
    await foto(p, 'lancar-cargo-412');
    await turno(p, 'SN'); ok(!(await txt(p, '#lz-bate')), 'SN no dia do cargo de manhã não avisa');
    // lança mesmo com o aviso
    await p.click(`#lancar-sheet [data-dia="${iso(QUA)}"]`); await p.click(`#lancar-sheet [data-dia="${iso(D1)}"]`); await p.waitForTimeout(200);
    await p.click('#lz-ir'); await p.waitForTimeout(900);
    const d = await dados(p);
    ok(d.shifts.some((x) => x.vinculoId === 'v3' && x.date === iso(D1) && x.periodo === 'SN'), 'e o plantão entra mesmo assim');
    ok(erros.length === 0, 'tela Lançar sem erros: ' + erros.join(' | ')); await ctx.close(); }

  for (const [largura, altura] of [[412, 915], [344, 760]]) { // 3. atalho do dia na Agenda
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, mexer }); await p.waitForTimeout(900);
    await irPara(p, 'calendario'); await p.waitForTimeout(700);
    await p.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Próximo mês"]')].find((x) => x.offsetParent); b && b.click(); }); await p.waitForTimeout(900);
    await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); if (c) c.click(); }, D1); await p.waitForTimeout(600);
    if (await p.$('#dia-lancar-mais')) { await p.tap('#dia-lancar-mais'); await p.waitForTimeout(400); }
    await p.tap('#dia-rapido .dia-rap-b[data-rapido="Hospital Central"]'); await p.waitForTimeout(700);
    const a = await p.evaluate(() => { const e = document.querySelector('.aviso'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }); // o aviso é fixo na tela: não tem offsetParent
    ok(/Lançado · bate com UPA Norte SN/.test(a), largura + ': atalho do dia: o aviso diz com quem bate: "' + a + '"');
    ok(/Desfazer/.test(a), 'e tem Desfazer');
    ok(await p.evaluate(() => { const t = document.querySelector('.aviso .aviso-t'); return !!t && t.scrollHeight <= t.clientHeight + 1 && t.scrollWidth <= t.clientWidth + 1; }), largura + ': o texto do aviso aparece inteiro');
    await foto(p, 'atalho-' + largura);
    ok((await dados(p)).shifts.some((x) => x.vinculoId === 'v3' && x.date === iso(D1)), 'o plantão foi lançado');
    ok(erros.length === 0, 'atalho do dia sem erros: ' + erros.join(' | ')); await ctx.close(); }

  { // 4. Voice (regras do aparelho)
    const { ctx, p, erros } = await abrirApp(nav, s.url, { mexer }); await p.waitForTimeout(900);
    await p.click('.dock .dk-novo'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet'); await p.waitForTimeout(600);
    await p.fill('#voz-txt', `plantão SN no Hospital Central dia ${D1} de ${MES}`); await p.click('#voz-entender'); await p.waitForTimeout(1200);
    const a = await txt(p, '#voz-bate');
    ok(a === `Em ${dm(D1)} você já tem UPA Norte SN nesse horário`, 'Voice: a confirmação avisa: "' + a + '"');
    await p.evaluate(() => { const e = document.querySelector('#voz-bate'); e && e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300);
    await foto(p, 'voz-412');
    await p.fill('#voz-txt', `plantão SD no Hospital Central dia ${D1} de ${MES}`).catch(() => {});
    ok(erros.length === 0, 'Voice sem erros: ' + erros.join(' | ')); await ctx.close(); }

  // 5. 344 escuro e computador: a faixa cabe
  for (const [largura, altura, tema, nome] of [[344, 760, 'escuro', 'lancar-344-escuro'], [1440, 900, 'claro', 'lancar-1440']]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema, mexer }); await p.waitForTimeout(900);
    if (largura >= 1100) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Novo lançamento|Lançar|Novo/.test(x.innerText) && x.closest('.dsb')); b && b.click(); }); await p.waitForTimeout(500);
      await p.click('.add-op[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500);
      await p.click('#lancar-sheet [data-local="Hospital Central"]'); await p.click('#lancar-sheet [aria-label="Próximo mês"]'); await p.waitForTimeout(300); }
    else await abrirLancar(p);
    await p.click(`#lancar-sheet [data-dia="${iso(D1)}"]`); await p.waitForTimeout(300);
    ok(/UPA Norte SN/.test(await txt(p, '#lz-bate')), `${largura} ${tema}: a faixa aparece`);
    ok(await p.evaluate(() => { const b = document.querySelector('#lz-bate'), r = b.getBoundingClientRect(), sp = b.querySelector('span'); return r.left >= 0 && r.right <= innerWidth + 1 && sp.scrollWidth <= sp.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }), `${largura} ${tema}: nada cortado nem fora da tela`);
    await foto(p, nome);
    ok(erros.length === 0, `${largura} sem erros: ` + erros.join(' | ')); await ctx.close(); }

  await nav.close(); s.fechar && s.fechar();
  console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
