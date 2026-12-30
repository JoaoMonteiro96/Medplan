// Fotos de antes e depois da direção B (dez/2026). Uso: node ferramentas/testes/direcao-b-fotos.cjs antes|depois [so412]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, abrirApp } = require('../comum.cjs');
const nome = process.argv[2] || 'depois'; const so = process.argv[3] || '';
const SAIDA = path.join(__dirname, '..', 'saida', 'direcao-b', nome); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  const lista = [[412, 915, 'claro'], [412, 915, 'escuro'], [344, 760, 'claro'], [1440, 900, 'claro']].filter((l) => !so || so.split(',').includes(String(l[0])));
  for (const [largura, altura, tema] of lista) {
    const { ctx, p } = await abrirApp(nav, srv.url, { largura, altura, tema, escala: largura < 721 ? 2 : 1 });
    const ir = async (aba) => {
      if (aba === 'faturamento' && largura < 721) { await ir('calendario'); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Recebimentos' && x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(900); return; }
      await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, aba);
      if (largura < 721 && !(await p.evaluate((a) => !!document.querySelector(`.dock .dk-btn[data-tab="${a}"]`), aba))) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-item[data-tab="${a}"]`); if (b) b.click(); }, aba); }
      await p.waitForTimeout(1300); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    };
    const foto = async (n, cheia) => { if (cheia) await p.addStyleTag({ content: '.dock,.dk-novo,.fab2{visibility:hidden!important}' }).then((h) => p.screenshot({ path: path.join(SAIDA, `${n}-${largura}-${tema}.png`), fullPage: true }).then(() => h.evaluate((e) => e.remove()))); else await p.screenshot({ path: path.join(SAIDA, `${n}-${largura}-${tema}.png`) }); };
    await p.waitForTimeout(1500); await foto('hoje'); if (tema === 'claro') await foto('hoje-cheia', true);
    if (tema === 'claro' || largura === 412) {
      for (const aba of ['despesas', 'calendario', 'faturamento', 'investimentos', 'contabilidade', 'metas']) { await ir(aba); await foto(aba, largura < 721 && tema === 'claro' && largura === 412); }
      await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(900); await foto('config');
    }
    await ctx.close();
  }
  // tela de entrar (sem dados e sem pular a nuvem)
  for (const tema of ['claro', 'escuro']) {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block', colorScheme: tema === 'escuro' ? 'dark' : 'light' });
    await ctx.addInitScript((t) => { localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-uso-off', '1'); }, tema);
    const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(srv.url); await p.waitForTimeout(3500); await p.screenshot({ path: path.join(SAIDA, `entrar-412-${tema}.png`) }); await ctx.close();
  }
  await nav.close(); srv.fechar(); console.log('Fotos em', SAIDA);
})().catch((e) => { console.error(e); process.exit(1); });
