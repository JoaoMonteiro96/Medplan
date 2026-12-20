// "Vale a pena?" no computador abre como página (com a barra lateral marcada); no celular continua a janela que sobe.
// Uso: node ferramentas/testes/vale-pagina.cjs [fotos]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, abrirApp } = require('../comum.cjs');
const FOTOS = process.argv[2] === 'fotos'; const SAIDA = path.join(__dirname, '..', 'saida'); fs.mkdirSync(SAIDA, { recursive: true });
const ok = (c, m) => { if (!c) { console.error('FALHOU:', m); process.exitCode = 1; } else console.log('ok -', m); };
(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  for (const [largura, altura, tema] of [[1440, 900, 'claro'], [1440, 900, 'escuro'], [412, 915, 'claro']]) {
    const { ctx, p } = await abrirApp(nav, srv.url, { largura, altura, tema, cenario: 'completo' });
    if (largura > 900) {
      await p.click('#dsb-vale'); await p.waitForTimeout(400);
      ok(await p.$('#vale-pagina'), `${tema}: abre como página`);
      ok(!(await p.$('.sheet.vale')), `${tema}: sem janela por cima`);
      ok(await p.$eval('#dsb-vale', (b) => b.classList.contains('on')), `${tema}: barra lateral marca Vale a pena?`);
      ok((await p.textContent('.tb-title')).includes('Vale a pena'), `${tema}: título no topo`);
      if (FOTOS) await p.screenshot({ path: path.join(SAIDA, `vale-pagina-vazia-${tema}.png`) });
      await p.click('#vale-valor'); await p.keyboard.type('160000'); await p.waitForTimeout(400);
      ok(await p.$('#vale-pagina .vale-res'), `${tema}: mostra a conta`);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tema}: nada sai para o lado`);
      if (FOTOS) await p.screenshot({ path: path.join(SAIDA, `vale-pagina-${tema}.png`) });
      await p.click('#dsb-config'); await p.waitForTimeout(300);
      await p.goBack(); await p.waitForTimeout(400);
      ok(await p.$('#vale-pagina'), `${tema}: voltar retorna à página`);
    } else {
      await p.click('.dk-novo'); await p.waitForTimeout(500);
      await p.click('#add-vale'); await p.waitForTimeout(700);
      ok(await p.$('.sheet.vale'), 'celular: continua a janela que sobe');
      ok(!(await p.$('#vale-pagina')), 'celular: sem página');
      if (FOTOS) await p.screenshot({ path: path.join(SAIDA, 'vale-celular.png') });
    }
    await ctx.close();
  }
  await nav.close(); srv.fechar(); console.log(process.exitCode ? 'Com falhas' : 'Tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });
