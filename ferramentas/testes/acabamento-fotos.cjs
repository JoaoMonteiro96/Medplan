// Fotos das telas num dia fixo (16/01/2027), para comparar antes e depois de um acabamento.
// Uso: node ferramentas/testes/acabamento-fotos.cjs antes|depois [412 | 344 | 1440 | 412-escuro ...]
const nome = process.argv[2] || 'depois', so = (process.argv[3] || '').split(',').filter(Boolean);
const AGORA = new Date('2027-01-16T10:20:00-03:00').getTime(), D0 = Date;
global.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(AGORA); } static now() { return AGORA; } };
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const SAIDA = path.join(__dirname, '..', 'saida', 'acabamento', nome); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const srv = await servidor(), nav = await chromium.launch(), dados = dadosDeTeste();
  const lista = [['412', 412, 915, 'light'], ['344', 344, 760, 'light'], ['412-escuro', 412, 915, 'dark'], ['690', 690, 840, 'light'], ['1440', 1440, 900, 'light']].filter((l) => !so.length || so.includes(l[0]));
  await Promise.all(lista.map(async ([rot, w, h, cor]) => {
    const cel = w < 721, ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: cel ? 2 : 1, isMobile: cel, hasTouch: cel, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block', colorScheme: cor });
    await ctx.addInitScript(([d, t, agora]) => {
      const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(agora); } static now() { return agora; } };
      if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear();
      localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
    }, [dados, cor === 'dark' ? 'escuro' : 'claro', AGORA]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log(rot, 'ERRO', e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(srv.url); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    const foto = async (n) => { // a tela inteira: aumenta a janela em vez de rolar, para nada ficar pela metade
      const alto = await p.evaluate(() => document.documentElement.scrollHeight);
      await p.addStyleTag({ content: '.dock{display:none!important}' }).then(async (s) => { await p.setViewportSize({ width: w, height: Math.min(alto, 5200) }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(SAIDA, `${n}-${rot}.png`) }); await s.evaluate((e) => e.remove()); });
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    };
    const ir = async (aba) => {
      const ok = await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); return !!b; }, aba);
      if (!ok) { const m = await p.$('button[aria-label="Mais seções"]'); if (m) { await m.click(); await p.waitForTimeout(400); } await p.evaluate((a) => { const b = [...document.querySelectorAll(`[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, aba); }
      await p.waitForTimeout(1300); await p.evaluate(() => scrollTo(0, 0));
    };
    await foto('hoje');
    for (const aba of ['calendario', 'faturamento', 'despesas', 'investimentos', 'contabilidade', 'metas']) {
      if (aba === 'faturamento' && cel) await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Recebimentos' && x.offsetParent); if (b) b.click(); }).then(() => p.waitForTimeout(1000));
      else await ir(aba);
      await foto(aba);
    }
    await ctx.close();
  }));
  await nav.close(); srv.fechar(); console.log('Fotos em', SAIDA);
})().catch((e) => { console.error(e); process.exit(1); });
