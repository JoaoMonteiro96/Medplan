// Contato de cobrança (13/12/2026): o número tem botão Salvar; depois de salvo aparece escrito, com Editar.
// Vale em Configurações › Hospitais › Contato de cobrança e na janela Cobrar. Número sem DDD não salva. Só dados fictícios.
// Desde 20/12/2026 (pedido do João): em cada hospital, Celular (WhatsApp) ou E-mail; por e-mail, Enviar abre o app de e-mail com a mensagem.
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
    // Configurações › Hospitais (imposto padrão + WhatsApp de cobrança, juntos desde 20/12/2026)
    await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const l = document.querySelector('[data-cfg="hospitais"]'); if (l) l.click(); }); await p.waitForTimeout(500);
    ok(await p.$('#cfg-cobranca'), 'cartão do Contato de cobrança não abriu' + L);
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
    // E-mail (20/12/2026): trocar para E-mail mostra o campo de e-mail; inválido avisa; válido salva e a escolha fica guardada
    const hosp = async () => (await dados()).vinculos.find((v) => String(v.id) === vid) || {};
    ok(await p.$(`#cobv-${vid} [data-via="email"]`), 'sem a escolha Celular ou E-mail' + L);
    if (await p.$(`#cobv-${vid} [data-via="email"]`)) {
      ok(/Celular/.test(await p.innerText(`#cobv-${vid} [data-via="whats"]`)) && /E-mail/.test(await p.innerText(`#cobv-${vid} [data-via="email"]`)), 'nomes das opções' + L);
      await p.click(`#cobv-${vid} [data-via="email"]`); await p.waitForTimeout(700);
      ok(await p.$('#cobe-' + vid) && !(await p.$('#cobw-' + vid)), 'E-mail devia trocar o campo' + L);
      ok((await hosp()).cobrarVia === 'email', 'a escolha E-mail não ficou guardada' + L);
      await p.fill('#cobe-' + vid, 'financeiro@'); await p.click(`#cobe-${vid}-salvar`); await p.waitForTimeout(250);
      ok(/Confira o e-mail/.test(await p.innerText('#cfg-cobranca')), 'e-mail errado devia avisar' + L);
      ok(!(await hosp()).cobrarEmail, 'e-mail errado não pode ser salvo' + L);
      await p.fill('#cobe-' + vid, 'Financeiro@HospitalCentral.com.br'); await p.click(`#cobe-${vid}-salvar`); await p.waitForTimeout(400);
      ok((await hosp()).cobrarEmail === 'financeiro@hospitalcentral.com.br', 'Salvar não guardou o e-mail: ' + (await hosp()).cobrarEmail + L);
      ok(/E-mail de .* salvo/.test(await aviso()), 'sem aviso de e-mail salvo: ' + (await aviso()) + L);
      ok(await p.$(`#cobe-${vid}-editar`) && /financeiro@hospitalcentral\.com\.br/.test(await p.innerText(`#cobe-${vid}-txt`)), 'e-mail salvo não aparece escrito com Editar' + L);
      ok((await sobra(p)) <= 0, 'e-mail salvo saiu da tela' + L);
      const cabe = await p.evaluate((i) => { const t = document.querySelector('#' + i + '-txt'), l = t.closest('.cob-cfg-l').getBoundingClientRect(), b = document.querySelector('#' + i + '-editar').getBoundingClientRect(); return b.right <= l.right + 1 && t.getBoundingClientRect().left >= l.left - 1; }, 'cobe-' + vid);
      ok(cabe, 'e-mail salvo ou o Editar vazam da linha' + L);
      if (process.argv[2] === 'fotos') { await p.evaluate(() => document.querySelector('#cfg-cobranca').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await p.screenshot({ path: `ferramentas/saida/cobranca-email-${largura}.png` }); }
      // voltar para Celular: o e-mail continua guardado e o campo do WhatsApp volta
      await p.click(`#cobv-${vid} [data-via="whats"]`); await p.waitForTimeout(700);
      ok(await p.$('#cobw-' + vid) && (await hosp()).cobrarVia === 'whats' && (await hosp()).cobrarEmail === 'financeiro@hospitalcentral.com.br', 'voltar para Celular não pode apagar o e-mail' + L);
    }
    ok(erros.length === 0, 'erros na página' + L + ': ' + erros.join(' | '));
    await ctx.close();
  }
  // janela Cobrar (recebimento atrasado): Salvar ali mesmo, e Enviar abre a conversa com o número
  {
    const iso = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 900, escala: 1, mexer: (d) => { const v = d.vinculos.find((x) => x.tipo !== 'mensal') || d.vinculos[0]; d.shifts.push({ id: 'atras1', vinculoId: v.id, date: iso(-20), hours: 12, gross: 1500, valor: 1500, payDate: iso(-5), recebido: false }); } });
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
      // por e-mail (20/12/2026): abrir de novo, escolher E-mail, salvar e enviar abre o app de e-mail com assunto e mensagem
      await p.waitForTimeout(500);
      await p.evaluate(() => { window.__abriu = []; const b = [...document.querySelectorAll('.pl-cob, button')].find((x) => x.offsetParent && /^Cobrar$/.test((x.innerText || '').trim())); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }); await p.waitForTimeout(600);
      ok(await p.$('#cobrar-sheet') && await p.$('#cob-via [data-via="email"]'), 'janela Cobrar sem a escolha Celular ou E-mail');
      if (await p.$('#cob-via [data-via="email"]')) {
        ok(/Enviar pelo WhatsApp/.test(await p.innerText('#cob-enviar')), 'com Celular o botão devia dizer WhatsApp');
        await p.click('#cob-via [data-via="email"]'); await p.waitForTimeout(300);
        ok(await p.$('#cob-mail') && !(await p.$('#cob-num')), 'E-mail devia trocar o campo na janela Cobrar');
        ok(/Enviar por e-mail/.test(await p.innerText('#cob-enviar')), 'com E-mail o botão devia dizer Enviar por e-mail');
        await p.fill('#cob-mail', 'financeiro@upanorte.com.br'); await p.click('#cob-mail-salvar'); await p.waitForTimeout(400);
        const h = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).vinculos.filter((v) => v.cobrarEmail).map((v) => [v.cobrarEmail, v.cobrarVia, v.cobrarWhats]));
        ok(h.length === 1 && h[0][0] === 'financeiro@upanorte.com.br' && h[0][1] === 'email' && h[0][2] === '11987654321', 'e-mail e escolha não ficaram guardados (ou o WhatsApp sumiu): ' + JSON.stringify(h));
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'janela Cobrar por e-mail sai da tela');
        if (process.argv[2] === 'fotos') await p.screenshot({ path: 'ferramentas/saida/cobranca-email-janela.png' });
        await p.click('#cob-enviar'); await p.waitForTimeout(400);
        const m = await p.evaluate(() => window.__abriu);
        ok(m.length === 1 && /^mailto:financeiro@upanorte\.com\.br\?subject=Pagamento%20de%20plant%C3%A3o%20em%20aberto&body=Ol%C3%A1/.test(m[0]), 'Enviar por e-mail devia abrir o e-mail com assunto e mensagem: ' + JSON.stringify(m).slice(0, 160));
        // a escolha fica: abrir de novo já vem em E-mail
        await p.waitForTimeout(500);
        await p.evaluate(() => { const b = [...document.querySelectorAll('.pl-cob, button')].find((x) => x.offsetParent && /^Cobrar$/.test((x.innerText || '').trim())); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }); await p.waitForTimeout(600);
        ok(await p.$('#cob-mail-editar') && /Enviar por e-mail/.test(await p.innerText('#cob-enviar')), 'a janela devia abrir de novo já em E-mail, com o e-mail salvo');
      }
    }
    ok(erros.length === 0, 'erros na janela Cobrar: ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: contato de cobrança (celular ou e-mail) com Salvar e Editar.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
