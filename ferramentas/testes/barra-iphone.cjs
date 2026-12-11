// Barra de baixo no iPhone (11/12/2026): no Safari a parte de baixo da tela "fixa" pode ficar atrás da
// barra do navegador e a barra do Sallos aparecia cortada. Simula a parte visível 45 px menor
// (visualViewport) e confere que a barra sobe e fica inteira à vista; sem isso, nada muda.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const fotos = process.argv[2] === 'fotos';
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  for (const esconde of [0, 45]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block', deviceScaleFactor: fotos ? 2 : 1 });
    await ctx.addInitScript(([d, esc]) => {
      if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }
      if (esc) { const real = window.visualViewport; const falso = { get height() { return innerHeight - esc; }, get width() { return innerWidth; }, offsetTop: 0, offsetLeft: 0, scale: 1, addEventListener: real.addEventListener.bind(real), removeEventListener: real.removeEventListener.bind(real) }; Object.defineProperty(window, 'visualViewport', { get: () => falso }); }
    }, [dadosDeTeste('completo'), esconde]);
    const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    const r = await p.evaluate(() => { const d = document.querySelector('.dock.v2').getBoundingClientRect(); return { fundo: d.bottom, alto: innerHeight }; });
    const visivel = r.alto - esconde;
    if (r.fundo > visivel - 8) falhas.push(`escondendo ${esconde}px: barra termina em ${Math.round(r.fundo)}, parte visível acaba em ${visivel}`);
    if (!esconde && r.alto - r.fundo > 30) falhas.push('sem nada escondido, a barra subiu demais: ' + Math.round(r.alto - r.fundo));
    if (fotos) { if (esconde) await p.addStyleTag({ content: `body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:${esconde}px;background:rgba(0,0,0,.55);z-index:99999}` }); await p.screenshot({ path: `ferramentas/saida/barra-iphone-${esconde}.png` }); }
    await ctx.close();
  }
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
