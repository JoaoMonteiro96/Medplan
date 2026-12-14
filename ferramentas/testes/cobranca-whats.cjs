// WhatsApp de cobrança (13/12/2026): o número tem botão Salvar; depois de salvo aparece escrito, com Editar.
// Vale em Configurações › WhatsApp de cobrança e na janela Cobrar. Número sem DDD não salva. Só dados fictícios.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  for (const largura of [344, 412, 1440]) {
    const L = ' (' + largura + ')';
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura: largura > 1000 ? 900 : 880, escala: 1 });
    const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    const aviso = () => p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
    // Configurações › WhatsApp de cobrança
    await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const l = [...document.querySelectorAll('button, [role="button"]')].find((x) => x.offsetParent && /^WhatsApp de cobrança/.test((x.innerText || '').trim())); if (l) l.click(); }); await p.waitForTimeout(500);
    ok(await p.$('#cfg-cobranca'), 'cartão do WhatsApp de cobrança não abriu' + L);
    if (!(await p.$('#cfg-cobranca'))) { await ctx.close(); continue; }
    const id = await p.evaluate(() => (document.querySelector('#cfg-cobranca input[type="tel"]') || {}).id || '');
    ok(/^cobw-/.test(id), 'campo do WhatsApp não encontrado' + L);
    const vid = id.replace('cobw-', '');
    const salvo = async () => ((await dados()).vinculos.find((v) => String(v.id) === vid) || {}).cobrarWhats || '';
    ok(await p.$(`#${id}-salvar`), 'sem botão Salvar' + L);
    // número sem DDD: avisa e não salva
    await p.fill('#' + id, '99999'); await p.click(`#${id}-salvar`); await p.waitForTimeout(250);
    ok(/com DDD/.test(await p.innerText('#cfg-cobranca')), 'número curto devia avisar' + L);
    ok((await salvo()) === '', 'número curto não pode ser salvo' + L);
    // digitar sem tocar em Salvar não guarda
    await p.fill('#' + id, '71999998888'); await p.locator('#' + id).blur(); await p.waitForTimeout(250);
    ok((await salvo()) === '', 'só deve guardar ao tocar em Salvar' + L);
    await p.click(`#${id}-salvar`); await p.waitForTimeout(400);
    ok((await salvo()) === '71999998888', 'Salvar não guardou o número' + L + ': ' + (await salvo()));
    ok(/salvo/.test(await aviso()), 'sem aviso de salvo' + L);
    ok(await p.$(`#${id}-editar`) && !(await p.$('#' + id)), 'depois de salvar devia aparecer o número com Editar' + L);
    ok(/\(71\) 99999-8888/.test(await p.innerText(`#${id}-txt`)), 'número salvo não aparece escrito' + L);
    if (process.argv[2] === 'fotos') { await p.evaluate(() => document.querySelector('#cfg-cobranca').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await p.screenshot({ path: `ferramentas/saida/cobranca-whats-${largura}.png` }); }
    ok((await sobra(p)) <= 0, 'algo saiu da tela' + L);
    // Editar: volta o campo, troca o número
    await p.click(`#${id}-editar`); await p.waitForTimeout(250);
    ok((await p.inputValue('#' + id)) === '(71) 99999-8888', 'Editar devia trazer o número no campo' + L);
    await p.fill('#' + id, '(71) 98888-7777'); await p.click(`#${id}-salvar`); await p.waitForTimeout(400);
    ok((await salvo()) === '71988887777', 'Editar e Salvar não trocou o número' + L);
    // apagar o número: campo vazio + Salvar
    await p.click(`#${id}-editar`); await p.waitForTimeout(200); await p.fill('#' + id, ''); await p.click(`#${id}-salvar`); await p.waitForTimeout(400);
    ok((await salvo()) === '' && await p.$('#' + id), 'campo vazio + Salvar devia apagar o número' + L);
    ok(erros.length === 0, 'erros na página' + L + ': ' + erros.join(' | '));
    await ctx.close();
  }
  // janela Cobrar (recebimento atrasado): Salvar ali mesmo, e Enviar abre a conversa com o número
  {
    const iso = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 900, escala: 1, mexer: (d) => { const v = d.vinculos.find((x) => x.tipo !== 'mensal') || d.vinculos[0]; d.shifts.push({ id: 'atras1', vinculoId: v.id, date: iso(-20), hours: 12, valor: 1500, payDate: iso(-5), recebido: false }); } });
    await p.addInitScript(() => { window.__abriu = []; window.open = (u) => { window.__abriu.push(u); return null; }; });
    await p.evaluate(() => { window.__abriu = []; window.open = (u) => { window.__abriu.push(u); return null; }; });
    await irPara(p, 'calendario'); await p.waitForTimeout(300);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test((x.innerText || '').trim())); if (b) b.click(); }); await p.waitForTimeout(600);
    const abriu = await p.evaluate(() => { const b = [...document.querySelectorAll('.pl-cob, button')].find((x) => x.offsetParent && /^Cobrar$/.test((x.innerText || '').trim())); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return true; } return false; }); await p.waitForTimeout(600);
    ok(abriu && await p.$('#cobrar-sheet'), 'janela Cobrar não abriu');
    if (await p.$('#cobrar-sheet')) {
      ok(await p.$('#cob-num') && await p.$('#cob-num-salvar'), 'janela Cobrar sem campo ou sem Salvar');
      await p.fill('#cob-num', '11987654321'); await p.click('#cob-num-salvar'); await p.waitForTimeout(400);
      const d = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).vinculos.filter((v) => v.cobrarWhats).map((v) => v.cobrarWhats));
      ok(d.length === 1 && d[0] === '11987654321', 'Salvar na janela Cobrar não guardou: ' + JSON.stringify(d));
      ok(await p.$('#cob-num-editar') && await p.$('#cobrar-sheet'), 'depois de salvar, a janela devia continuar aberta com Editar');
      // tom da mensagem (14/12/2026): Cordial, Direto e Firme trocam o texto
      ok(await p.$('#cob-tom [data-tom="firme"]'), 'janela Cobrar sem o tom da mensagem');
      if (await p.$('#cob-tom [data-tom="firme"]')) { const t0 = await p.inputValue('#cob-txt'); await p.click('#cob-tom [data-tom="firme"]'); await p.waitForTimeout(200); const t1 = await p.inputValue('#cob-txt'); ok(t1 !== t0 && /em atraso/.test(t1) && /até amanhã/.test(t1), 'tom Firme não trocou o texto: ' + t1.slice(0, 80)); if (process.argv[2] === 'fotos') await p.screenshot({ path: 'ferramentas/saida/levas/cobranca-firme.png' }); await p.click('#cob-tom [data-tom="cordial"]'); await p.waitForTimeout(200); }
      if (process.argv[2] === 'fotos') await p.screenshot({ path: 'ferramentas/saida/cobranca-whats-janela.png' });
      await p.click('#cob-enviar'); await p.waitForTimeout(400);
      const u = await p.evaluate(() => window.__abriu);
      ok(u.length === 1 && /^https:\/\/wa\.me\/5511987654321\?text=/.test(u[0]), 'Enviar devia abrir a conversa com o número salvo: ' + JSON.stringify(u).slice(0, 120));
    }
    ok(erros.length === 0, 'erros na janela Cobrar: ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: WhatsApp de cobrança com Salvar e Editar.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
