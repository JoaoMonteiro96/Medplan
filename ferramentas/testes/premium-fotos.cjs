// Fotos de antes e depois do pacote "cara de app premium" (dez/2026). Uso: node ferramentas/testes/premium-fotos.cjs antes|depois
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, abrirApp } = require('../comum.cjs');
const nome = process.argv[2] || 'depois';
const SAIDA = path.join(__dirname, '..', 'saida', 'premium', nome); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  for (const [largura, altura, tema] of [[412, 915, 'claro'], [412, 915, 'escuro'], [1440, 900, 'claro']]) {
    const { ctx, p } = await abrirApp(nav, srv.url, { largura, altura, tema, escala: largura < 721 ? 2 : 1 });
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    const ir = async (aba) => {
      await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, aba);
      if (largura < 721 && !(await p.evaluate((a) => !!document.querySelector(`.dock .dk-btn[data-tab="${a}"]`), aba))) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-item[data-tab="${a}"]`); if (b) b.click(); }, aba); }
      await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    };
    const foto = async (n, cheia) => { await p.screenshot({ path: path.join(SAIDA, `${n}-${largura}-${tema}.png`), fullPage: !!cheia }); };
    await p.waitForTimeout(600); await foto('hoje'); if (largura < 721 && tema === 'claro') await foto('hoje-cheia', true);
    if (tema === 'claro') {
      for (const aba of ['despesas', 'calendario', 'investimentos', 'contabilidade', 'metas']) { await ir(aba); await foto(aba); }
    }
    await ctx.close();
  }
  await nav.close(); srv.fechar(); console.log('Fotos em', SAIDA);
})().catch((e) => { console.error(e); process.exit(1); });
