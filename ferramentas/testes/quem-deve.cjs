process.env.TZ = "America/Bahia"; // mesmo relógio do navegador do teste (depois das 21h de Brasília a máquina já está no dia seguinte)
// Quem me deve como tela (19/12/2026, pedido do João): no modo Simples fica no lugar de Metas, na barra de baixo
// e na barra do lado. Mostra o que falta receber, quanto já passou do dia e cada hospital; tocar abre os plantões,
// com Recebi (e Desfazer) e Cobrar. "Vale a pena?" do Simples foi para a janela do botão +.
// Aceita "fotos" (salva em ferramentas/saida/deve).
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv[2] === 'fotos';
  const foto = async (p, n) => { if (fotos) await p.screenshot({ path: `ferramentas/saida/deve/${n}.png` }); };
  const num = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.')) || 0;
  const total = (p) => p.evaluate(() => { const e = document.querySelector('#qdt-total'); return e ? e.innerText : ''; });

  for (const [largura, altura, tema] of [[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']]) {
    const tag = `${largura}${tema === 'escuro' ? 'e' : ''}`;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema, cenario: 'simples' });
    const barra = largura >= 1100 ? '.dsb' : '.dock';
    ok(await p.evaluate((b) => !!document.querySelector(`${b} [data-tab="deve"]`) && !document.querySelector(`${b} [data-tab="metas"]`), barra), `${tag}: a barra do Simples devia ter Quem me deve no lugar de Metas`);
    await foto(p, `${tag}-0-hoje`);
    await irPara(p, 'deve'); await p.waitForTimeout(900);
    ok(!!(await p.$('#quem-deve-tela')), `${tag}: a tela não abriu`);
    const t0 = num(await total(p));
    ok(t0 > 0, `${tag}: sem total a receber (${await total(p)})`);
    const hosp = await p.evaluate(() => [...document.querySelectorAll('#qdt-lista .qdt-h')].map((h) => h.dataset.grupo));
    ok(hosp.length >= 2, `${tag}: devia listar os hospitais: ${hosp}`);
    ok(/passou do dia|Nada atrasado/.test(await p.evaluate(() => document.querySelector('#qdt-atraso').innerText)), `${tag}: sem a linha do atraso`);
    ok(await sobra(p) <= 1, `${tag}: a tela sai para o lado`);
    await foto(p, `${tag}-1-tela`);

    // abre o primeiro hospital: plantões que faltam, Recebi com Desfazer
    await p.evaluate(() => document.querySelector('#qdt-lista .qdt-cab').click()); await p.waitForTimeout(400);
    const n0 = await p.evaluate(() => document.querySelectorAll('#qdt-lista .qdt-it').length);
    ok(n0 >= 1, `${tag}: hospital aberto sem itens`);
    ok(await sobra(p) <= 1, `${tag}: hospital aberto sai para o lado`);
    await foto(p, `${tag}-2-aberto`);
    await p.evaluate(() => document.querySelector('#qdt-lista .qdt-it .pl-rb').click()); await p.waitForTimeout(600);
    const t1 = num(await total(p));
    ok(t1 < t0 - 1, `${tag}: Recebi não tirou do total (${t0} -> ${t1})`);
    const av = await p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/Recebido/.test(av) && /Desfazer/.test(av), `${tag}: aviso: ${av}`);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(600);
    ok(Math.abs(num(await total(p)) - t0) < 0.01, `${tag}: Desfazer não devolveu (${await total(p)})`);

    // Cobrar abre a janela do WhatsApp
    const temCob = await p.evaluate(() => { const b = document.querySelector('#qdt-lista .qdt-cobrar'); if (b) b.click(); return !!b; }); await p.waitForTimeout(500);
    if (temCob) { ok(/Cobrar|WhatsApp/.test(await p.evaluate(() => { const e = document.querySelector('.sheet'); return e ? e.innerText : ''; })), `${tag}: Cobrar não abriu a janela`); await foto(p, `${tag}-3-cobrar`); await p.keyboard.press('Escape'); await p.waitForTimeout(500); }

    // "Vale a pena?" no botão + (no computador, só no +; saiu da barra do lado)
    if (largura < 1100) {
      await p.evaluate(() => document.querySelector('.dock .dk-novo').click()); await p.waitForTimeout(600);
      ok(!!(await p.$('#add-vale')), `${tag}: "Vale a pena?" não está na janela do +`);
      await foto(p, `${tag}-4-mais`);
      await p.click('#add-vale'); await p.waitForTimeout(900);
      ok(/Vale a pena/.test(await p.evaluate(() => document.body.innerText)), `${tag}: Vale a pena não abriu`);
    } else {
      ok(!(await p.$('#dsb-vale')), `${tag}: Vale a pena ainda está na barra do lado`);
      await p.click('.dsb-new'); await p.waitForTimeout(600);
      ok(!!(await p.$('#add-vale')), `${tag}: "Vale a pena?" não está na janela do + do computador`);
    }
    ok(erros.length === 0, `${tag}: erros: ${erros.join(' | ')}`);
    await ctx.close();
  }

  // com atrasos: quanto passou do dia, faixas de tempo, hospital mais atrasado primeiro e Cobrar
  const atrasar = (d) => { const iso = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    d.shifts.push({ id: 'at1', vinculoId: 'v3', date: iso(-12), gross: 1600, hours: 12, prazoDias: 0 }, { id: 'at2', vinculoId: 'v5', date: iso(-45), gross: 1400, hours: 12, prazoDias: 0 }, { id: 'at3', vinculoId: 'v5', date: iso(-80), gross: 1400, hours: 12, prazoDias: 0 }, { id: 'at4', vinculoId: 'v5', date: iso(-8), gross: 1400, hours: 12, prazoDias: 0 }); };
  for (const [largura, altura, tema] of [[412, 915, 'claro'], [344, 882, 'claro'], [412, 915, 'escuro'], [1440, 900, 'claro']]) {
    const tag = `atraso ${largura}${tema === 'escuro' ? 'e' : ''}`, arq = `atraso-${largura}${tema === 'escuro' ? 'e' : ''}`;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema, cenario: 'simples', mexer: atrasar });
    await irPara(p, 'deve'); await p.waitForTimeout(900);
    const txt = await p.evaluate(() => document.querySelector('#qdt-topo').innerText.replace(/\s+/g, ' '));
    ok(/já passou do dia de cair/.test(txt) && /1 a 30 dias/.test(txt) && /31 a 60 dias/.test(txt) && /Mais de 60 dias/.test(txt) && /No prazo/.test(txt), `${tag}: resumo dos atrasos: ${txt}`);
    const hosp = await p.evaluate(() => [...document.querySelectorAll('#qdt-lista .qdt-h')].map((h) => h.dataset.grupo + '|' + h.querySelector('.qdt-nm small').innerText));
    ok(/^UPA Norte\|.*atrasado há 80 dias/.test(hosp[0] || ''), `${tag}: o hospital que mais deve em atraso devia vir primeiro: ${hosp}`);
    ok(await sobra(p) <= 1, `${tag}: sai para o lado`);
    await foto(p, `${arq}-1`);
    await p.evaluate(() => document.querySelector('#qdt-lista .qdt-cab').click()); await p.waitForTimeout(400);
    ok((await p.evaluate(() => document.querySelectorAll('#qdt-lista .qdt-it').length)) >= 3, `${tag}: UPA Norte devia abrir 3 plantões`);
    ok(/era para cair .* há 80 dias/.test(await p.evaluate(() => document.querySelector('#qdt-lista .qdt-it small').innerText)), `${tag}: o mais antigo devia vir primeiro`);
    ok(!!(await p.$('#qdt-lista .qdt-cobrar')), `${tag}: sem Cobrar no hospital atrasado`);
    ok(await sobra(p) <= 1, `${tag}: aberto sai para o lado`);
    await foto(p, `${arq}-2`);
    await p.click('#qdt-lista .qdt-cobrar'); await p.waitForTimeout(600);
    ok(/UPA Norte/.test(await p.evaluate(() => { const e = document.querySelector('.sheet'); return e ? e.innerText : ''; })), `${tag}: Cobrar não abriu a janela do hospital`);
    await foto(p, `${arq}-3`);
    ok(erros.length === 0, `${tag}: erros: ${erros.join(' | ')}`);
    await ctx.close();
  }

  // sem nada a receber: tela vazia
  { const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 915, cenario: 'simples', mexer: (d) => { d.shifts = []; d.vinculos = d.vinculos.filter((v) => v.tipo !== 'mensal'); d.extraRecurringIncomes = []; d.oneOffIncomes = []; } });
    await irPara(p, 'deve'); await p.waitForTimeout(900);
    ok(!!(await p.$('#qdt-vazio')), 'vazio: devia mostrar "Ninguém te deve nada"');
    await foto(p, 'vazio');
    ok(erros.length === 0, 'vazio: erros: ' + erros.join(' | '));
    await ctx.close(); }

  // modo Completo: a barra de baixo não muda; "Quem me deve" entra no Mais (celular) e na barra do lado (computador)
  { const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 915, cenario: 'completo', mexer: atrasar });
    ok(await p.evaluate(() => !document.querySelector('.dock [data-tab="deve"]')), 'completo: a barra de baixo não devia mudar');
    await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.innerText)); b.click(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!document.querySelector('.dk-sheet [data-tab="metas"]') && !!document.querySelector('.dk-sheet [data-tab="deve"]')), 'completo: o Mais devia ter Metas e Quem me deve');
    ok((await sobra(p)) <= 1, 'completo: o menu Mais saiu da tela');
    await foto(p, 'completo-412-1-mais');
    await p.click('.dk-sheet [data-tab="deve"]'); await p.waitForSelector('#quem-deve-tela', { timeout: 15000 }); await p.waitForTimeout(500);
    ok(!!(await p.$('#qdt-total')), 'completo: a tela Quem me deve devia abrir pelo Mais');
    ok((await sobra(p)) <= 1, 'completo: a tela saiu da largura');
    await foto(p, 'completo-412-2-tela');
    await p.evaluate(() => document.querySelector('.dock .dk-novo').click()); await p.waitForTimeout(600);
    ok(!!(await p.$('.add-atalhos #add-vale')) && !!(await p.$('.add-atalhos #add-falar')), 'completo: microfone e "Vale a pena?" deviam estar no canto de cima da janela do +');
    ok(await p.evaluate(() => !document.querySelector('.add-lista #add-falar') && !document.querySelector('.add-lista #add-vale')), 'completo: microfone e "Vale a pena?" não deviam estar na lista');
    ok(erros.length === 0, 'completo: erros: ' + erros.join(' | '));
    await ctx.close(); }
  { const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 344, altura: 760, cenario: 'completo' });
    await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.innerText)); b.click(); }); await p.waitForTimeout(500);
    ok((await sobra(p)) <= 1, 'completo 344: o menu Mais saiu da tela');
    ok(await p.evaluate(() => [...document.querySelectorAll('.dk-sheet .dk-item')].every((b) => b.scrollWidth <= b.clientWidth + 1)), 'completo 344: nome cortado no menu Mais');
    await foto(p, 'completo-344-mais');
    ok(erros.length === 0, 'completo 344: erros: ' + erros.join(' | '));
    await ctx.close(); }
  { const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1440, altura: 900, cenario: 'completo', mexer: atrasar });
    ok(await p.evaluate(() => !!document.querySelector('.dsb [data-tab="deve"]') && !!document.querySelector('.dsb [data-tab="metas"]')), 'completo 1440: a barra do lado devia ter Quem me deve e Metas');
    await p.click('.dsb [data-tab="deve"]'); await p.waitForSelector('#quem-deve-tela', { timeout: 15000 }); await p.waitForTimeout(500);
    ok(!!(await p.$('#qdt-total')), 'completo 1440: a tela devia abrir');
    ok((await sobra(p)) <= 1, 'completo 1440: a tela saiu da largura');
    await foto(p, 'completo-1440-tela');
    ok(erros.length === 0, 'completo 1440: erros: ' + erros.join(' | '));
    await ctx.close(); }

  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: Quem me deve no modo Simples, com Recebi, Cobrar e Vale a pena no botão +.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
