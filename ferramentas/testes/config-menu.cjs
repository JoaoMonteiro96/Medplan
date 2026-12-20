// 20/12/2026 (pedido do João: "compile esse menu de configurações... retire isso de tela de imposto"):
// menu das Configurações mais curto. Saiu "Tela Impostos" (a tela aparece sempre no Completo, mesmo para quem tinha escondido);
// "Hospitais" junta Imposto padrão e WhatsApp de cobrança; "Seus dados" junta Backup, Posição inicial (só no Completo) e Apagar dados.
// Aceita "fotos" (ferramentas/saida/config). Só dados fictícios.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const fs = require('fs'); const FOTOS = process.argv.includes('fotos'); const out = __dirname + '/../saida/config'; if (FOTOS) fs.mkdirSync(out, { recursive: true });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const abrirCfg = async (p) => { await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(700); };
  for (const [w, h, tema, cenario] of [[412, 900, 'claro', 'completo'], [344, 740, 'escuro', 'completo'], [412, 900, 'claro', 'simples'], [1440, 900, 'claro', 'completo']]) {
    const L = ` (${w} ${tema} ${cenario})`;
    // quem tinha a tela Impostos escondida (contab.aba = false) volta a ver
    const { ctx, p, erros } = await abrirApp(nav, s.url, { cenario, largura: w, altura: h, tema, mexer: (d) => { d.contab = { ...(d.contab || {}), aba: false }; } });
    await abrirCfg(p);
    if (FOTOS && w < 1100) await p.addStyleTag({ content: '.dock{opacity:0!important}' }); // a foto é da página inteira: a barra de baixo ficaria no meio
    const ids = await p.evaluate(() => [...document.querySelectorAll('.cfg-row')].filter((x) => x.offsetParent).map((x) => x.getAttribute('data-cfg')));
    for (const fora of ['contababa', 'imposto', 'cobranca', 'backup', 'apagar', 'carteira']) if (ids.includes(fora)) falhas.push('linha antiga ainda no menu: ' + fora + L);
    for (const tem of ['modo', 'nuvem', 'aparencia', 'calendario', 'privacidade', 'lembretes', 'hospitais', 'dados', 'convidar', 'contato']) if (!ids.includes(tem)) falhas.push('falta a linha ' + tem + L);
    const max = w >= 1100 ? 11 : 11; if (ids.length > max) falhas.push('menu com ' + ids.length + ' linhas' + L);
    if (await p.evaluate(() => /Tela Impostos/.test(document.querySelector('.cfg') ? document.querySelector('.cfg').innerText : ''))) falhas.push('"Tela Impostos" ainda escrito' + L);
    const larg = await p.evaluate(() => document.documentElement.scrollWidth); if (larg > w + 1) falhas.push('menu sai da tela (' + larg + ')' + L);
    if (FOTOS) await p.screenshot({ path: `${out}/menu-${w}-${tema}-${cenario}.png`, fullPage: w < 1100 });
    // Hospitais: imposto padrão + WhatsApp de cobrança
    await p.click('[data-cfg="hospitais"]'); await p.waitForTimeout(500);
    if (!(await p.$('#cfg-tax'))) falhas.push('Hospitais sem o imposto padrão' + L);
    if (!(await p.$('#cfg-cobranca'))) falhas.push('Hospitais sem o WhatsApp de cobrança' + L);
    if (await p.evaluate(() => document.querySelector('#cfg-tax').disabled)) falhas.push('imposto padrão travado' + L);
    await p.fill('#cfg-tax', '12'); await p.waitForTimeout(300);
    let l2 = await p.evaluate(() => document.documentElement.scrollWidth); if (l2 > w + 1) falhas.push('Hospitais sai da tela (' + l2 + ')' + L);
    if (FOTOS) await p.screenshot({ path: `${out}/hospitais-${w}-${tema}-${cenario}.png`, fullPage: w < 1100 });
    await p.click('.cfg-back'); await p.waitForTimeout(400);
    const sub = await p.evaluate(() => { const r = document.querySelector('[data-cfg="hospitais"] small'); return r ? r.innerText : ''; });
    if (!/12%/.test(sub)) falhas.push('linha Hospitais não mostra o imposto novo: ' + sub + L);
    // Seus dados: backup + (carteira no Completo) + apagar
    await p.click('[data-cfg="dados"]'); await p.waitForTimeout(500);
    const txt = await p.evaluate(() => document.querySelector('.cfg-sub').innerText);
    if (!/Backup dos dados/.test(txt)) falhas.push('Seus dados sem o backup' + L);
    if (!/Baixar backup/.test(txt) || !/Importar backup/.test(txt)) falhas.push('Seus dados sem os botões do backup' + L);
    if (!/Apagar/.test(txt)) falhas.push('Seus dados sem Apagar dados' + L);
    const temCart = !!(await p.$('#posicao-card'));
    if (cenario === 'completo' && !temCart) falhas.push('Seus dados sem a posição inicial no Completo' + L);
    if (cenario === 'simples' && temCart) falhas.push('posição inicial aparecendo no Simples' + L);
    l2 = await p.evaluate(() => document.documentElement.scrollWidth); if (l2 > w + 1) falhas.push('Seus dados sai da tela (' + l2 + ')' + L);
    if (FOTOS) await p.screenshot({ path: `${out}/dados-${w}-${tema}-${cenario}.png`, fullPage: w < 1100 });
    await p.click('.cfg-back'); await p.waitForTimeout(400);
    // a tela Impostos aparece no Completo mesmo com contab.aba = false guardado
    if (cenario === 'completo') {
      if (w < 1100) { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await p.evaluate(() => { const b = document.querySelector('.dk-sheet [data-tab="contabilidade"]'); if (b) b.click(); }); await p.waitForTimeout(1500); } else { await irPara(p, 'contabilidade'); await p.waitForTimeout(1200); }
      const imp = await p.evaluate(() => /Guias para pagar|Imposto/.test(document.querySelector('.main, .app').innerText) && !!document.querySelector('.ct-hero, #imp-ajuste, [data-ct-aba], .ct-tabs'));
      if (!imp) falhas.push('tela Impostos não abriu para quem tinha escondido' + L);
      if (FOTOS && w === 412) await p.screenshot({ path: `${out}/impostos-${w}.png` });
    }
    if (erros.length) falhas.push('erro na tela: ' + erros[0] + L);
    await ctx.close();
  }
  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n - ' + falhas.join('\n - ')); process.exit(1); }
  console.log('Tudo certo: Configurações mais curtas, sem "Tela Impostos".');
  process.exit(0);
})();
