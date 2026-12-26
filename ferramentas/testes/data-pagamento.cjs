// 26/12/2026 (pedido do João): data de pagamento por perguntas (como funciona o mês, depois o dia ou a data), sempre no mês seguinte por padrão,
// e hospital que paga mais de um mês depois marcado em Quem me deve. node ferramentas/testes/data-pagamento.cjs [parte] [fotos]
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, isoDaqui, RAIZ } = require('../comum.cjs');
const arg = process.argv.slice(2), FOTOS = arg.includes('fotos'), SO = arg.filter((x) => x !== 'fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'data-pagamento'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
const vai = (x) => !SO.length || SO.includes(x), dados = async (p) => { await p.waitForTimeout(600); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
const foto = async (p, n, sel) => { if (!FOTOS) return; if (sel) await p.evaluate((q) => { const e = document.querySelector(q); if (e) e.scrollIntoView({ block: 'end' }); }, sel); await p.waitForTimeout(400); await p.screenshot({ path: path.join(DIR, n + '.png') }); };
const BR = (iso) => iso.split('-').reverse().join('/');
const cai = (p) => p.evaluate(() => { const e = document.querySelector('[data-prazo-ex] b'); return e ? e.innerText.trim() : ''; });
const t = async (p, sel) => { await p.locator(sel).first().click(); await p.waitForTimeout(180); };
const somaMes = (iso, n, dia) => { const [y, m] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, dia)).toISOString().slice(0, 10); };
(async () => {
  const s = await servidor(), nav = await chromium.launch(), hoje = isoDaqui(0);
  if (vai('lancar')) for (const [w, h, tema] of [[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']]) {
    const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: w, altura: h, tema, escala: FOTOS ? 2 : 1 });
    await irPara(p, 'calendario'); await p.evaluate(() => { const v = [...document.querySelectorAll('.dk-mais, .dk-fab, .dsb-novo, .fab, button')].filter((x) => x.offsetParent); const b = v.find((x) => /^(Adicionar|Lançar|Novo|Novo lançamento)$/.test((x.getAttribute('aria-label') || x.textContent).trim())); if (b) b.click(); else throw new Error('sem +: ' + v.map((x) => x.getAttribute('aria-label') || x.textContent.trim()).slice(0, 40).join('/')); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('[data-add="plantao"]') || [...document.querySelectorAll('.add-op')].find((x) => /Plantão/.test(x.textContent)); b.click(); }); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(400);
    await t(p, '#lz-novo'); await p.fill('#lz-nome', 'UPA Girassol'); await t(p, '.lz-dias .hj'); await t(p, '#lz-ir'); await p.waitForTimeout(400); await p.fill('#lz-valor', '150000');
    ok(await p.locator('.ph button').count() === 1 && await p.locator('.ph-lin label').count() === 3, w + ': três linhas para preencher, sem botões de escolha'); await foto(p, w + '-1-vazio', '.ph');
    ok(await p.isDisabled('#lz-ir'), w + ': sem o dia não lança');
    await p.fill('[data-prazo-dia]', '10'); ok(await cai(p) === BR(somaMes(hoje, 1, 10)), w + ': dia 10, mês até o fim, cai no mês seguinte (' + await cai(p) + ')'); await foto(p, w + '-2-dia10', '.ph');
    // o exemplo do João: conta até o dia 25; depois disso já é do mês que vem
    await p.fill('[data-prazo-corte]', '25'); const d0 = Number(hoje.slice(8)); ok(await cai(p) === BR(somaMes(hoje, d0 > 25 ? 2 : 1, 10)), w + ': conta até o dia 25, cai em ' + await cai(p)); await foto(p, w + '-3-ate25', '.ph');
    ok(await sobra(p) === 0, w + ': nada sai da tela');
    // atraso de sempre: 3 meses depois
    await p.fill('[data-prazo-corte]', ''); await p.fill('[data-prazo-dia]', '20'); await p.selectOption('[data-prazo-mes]', '2');
    ok(await cai(p) === BR(somaMes(hoje, 3, 20)), w + ': 3 meses depois, dia 20: ' + await cai(p)); ok(/Paga 3 meses depois/.test(await p.innerText('[data-prazo-atraso]')), w + ': avisa os 3 meses'); await foto(p, w + '-5-3meses', '.ph');
    await p.fill('[data-prazo-dia]', '45'); await p.locator('[data-prazo-dia]').blur(); await p.waitForTimeout(200); ok(await p.inputValue('[data-prazo-dia]') === '20', w + ': dia 45 não vale, volta o 20');
    await t(p, '#lz-ir'); await p.waitForTimeout(800); const d = await dados(p), v = d.vinculos.find((x) => x.nome === 'UPA Girassol'), pl = d.shifts.find((x) => v && x.vinculoId === v.id);
    ok(pl && pl.payDate === somaMes(hoje, 3, 20) && v.prazoPadrao === -2000020, w + ': gravou ' + (pl && pl.payDate) + ' e o hospital guarda o jeito de pagar (' + (v && v.prazoPadrao) + ')');
    await irPara(p, 'deve').catch(() => {}); if (!(await p.$('#quem-deve-tela'))) { await p.evaluate(() => { const m = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (m) m.click(); }); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.dk-sheet [data-tab="deve"], .dsb [data-tab="deve"]').click()); } await p.waitForTimeout(900);
    const g = await p.evaluate(() => { const e = document.querySelector('#qdt-tarde'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/UPA Girassol/.test(g) && /Paga 3 meses depois, dia 20/.test(g) && new RegExp('cai ' + BR(somaMes(hoje, 3, 20)).slice(0, 5)).test(g), w + ': Quem me deve marca o hospital: ' + g);
    ok(!(await p.evaluate(() => /Girassol/.test((document.querySelector('#qdt-lista') || {}).innerText || ''))), w + ': e não repete na outra lista'); ok(await sobra(p) === 0, w + ': nada sai da tela em Quem me deve'); await foto(p, w + '-6-quem-deve', '#qdt-tarde');
    if (w === 1440) { await irPara(p, 'faturamento'); await p.waitForTimeout(700); ok(await p.locator('#quem-deve .qdt-tarde').count() >= 1, 'computador: selo no quadro Quem me deve'); await foto(p, '1440-7-recebimentos', '#quem-deve'); }
    ok(!erros.length, w + ': sem erros ' + erros.join(' | ')); await ctx.close();
  }
  if (vai('antigo')) {
    const { p, ctx, erros } = await abrirApp(nav, s.url, { escala: FOTOS ? 2 : 1, mexer: (d) => { d.vinculos.find((v) => v.id === 'v5').prazoPadrao = -100030; d.shifts = [{ id: 'a', vinculoId: 'v5', date: hoje, gross: 1200, hours: 12, periodo: 'SD', recebido: false, prazoDias: -100030, payDate: '2099-01-30' }]; } });
    await irPara(p, 'calendario'); await p.evaluate(() => { const c = document.querySelector('.cal-cell.hoje, .cal-cell.today') || [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(new Date().getDate())); c.click(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.sheet button')].find((x) => /UPA Norte/.test(x.textContent) && !/Recebi/.test(x.textContent)); b.click(); }); await p.waitForTimeout(500);
    const salva = async () => { await p.click('[data-salvar]'); await p.waitForTimeout(500); }, reabre = async () => { await p.evaluate(() => document.querySelector('.dia-row').click()); await p.waitForTimeout(400); await t(p, '[data-mudar-prazo]'); };
    ok(await p.locator('[data-mudar-prazo]').count() === 1, 'plantão aberto mostra a data que cai, com Mudar'); await t(p, '[data-mudar-prazo]');
    ok(/30 dias depois do fim do mês/.test(await p.innerText('[data-prazo-hoje]')), 'prazo antigo continua valendo e aparece como está hoje'); await foto(p, '412-8-antigo', '.ph');
    await p.fill('[data-prazo-dia]', '10'); await p.fill('[data-prazo-corte]', '15'); await salva(); const x = (await dados(p)).shifts[0], d0 = Number(hoje.slice(8));
    ok(x.prazoDias === -1510 && x.payDate === somaMes(hoje, d0 > 15 ? 2 : 1, 10), 'trocou para dia 10, contando até o dia 15: ' + x.payDate);
    await reabre(); await p.selectOption('[data-prazo-mes]', '2'); await foto(p, '412-9-trocado', '.ph'); await salva(); ok((await dados(p)).shifts[0].payDate === somaMes(hoje, d0 > 15 ? 4 : 3, 10), 'e 3 meses depois: ' + (await dados(p)).shifts[0].payDate);
    await reabre(); await t(p, '[data-prazo-outro]'); await p.fill('[data-prazo-num]', '0'); await salva(); ok((await dados(p)).shifts[0].payDate === hoje, 'paga de outro jeito: 0 dias = no dia do plantão');
    await reabre(); if (!(await p.locator('[data-prazo-num]').count())) await t(p, '[data-prazo-outro]'); await p.fill('[data-prazo-num]', '45'); await salva(); ok((await dados(p)).shifts[0].prazoDias === 45, 'ou 45 dias depois');
    ok(!erros.length, 'sem erros ' + erros.join(' | ')); await ctx.close();
  }
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('ERRO', e.message.split('\n').slice(0, 4).join(' | ')); process.exit(1); });
