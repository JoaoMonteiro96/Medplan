// Telas do "Toque guiado" da /conheca (lançar um plantão em 7 toques), com dados fictícios.
// Salva ferramentas/saida/lancar-site/l-0..7.png e pontos.json (onde tocar em cada tela, em 390 x 844).
// Depois: converter para conheca/img/l-N.webp (qualidade 84), passar os pontos e os dias para a lista PASSOS do conheca.py e gerar a página.
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { servidor, abrirApp, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'lancar-site'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const s = await servidor(), nav = await chromium.launch(); const { p } = await abrirApp(nav, s.url, { largura: 390, altura: 844, escala: 2 });
  await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' });
  await irPara(p, 'calendario'); await p.waitForTimeout(700); const pts = [], dias = []; let n = 0;
  const passo = async (sel) => {
    await p.waitForTimeout(650); await p.screenshot({ path: path.join(OUT, `l-${n++}.png`) }); if (!sel) return;
    const b = await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.closest('#saidas')); const r = e.getBoundingClientRect(); e.click(); return e.dataset.dia ? [r.x + (r.width - r.height) / 2, r.y, r.height, r.height] : [r.x, r.y, Math.min(r.right, 384) - r.x, r.height]; }, sel);
    pts.push(b.map(Math.round));
  };
  await passo('.dk-novo'); await passo('[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await passo('#lancar-sheet [data-local="UPA Norte"]'); await passo('[data-turno="SN"]');
  // dois dias sem plantão, de hoje em diante (ou os últimos livres do mês)
  const l = await p.evaluate(() => { const h = document.querySelector('.lz-dias .hj'), t = [...document.querySelectorAll('.lz-dias [data-dia]')], v = t.filter((x) => !x.querySelector('i, em, svg') || !x.innerHTML.includes('style')), i = h ? h.dataset.dia : ''; const f = v.filter((x) => x.dataset.dia > i); return (f.length > 1 ? f.slice(0, 2) : v.slice(-2)).map((x) => x.dataset.dia); });
  for (const d of l) { dias.push(Number(d.slice(8))); await passo(`.lz-dias [data-dia="${d}"]`); }
  await passo('#lz-ir'); await p.waitForTimeout(9000); await passo(null); // espera o aviso sair, para a agenda aparecer inteira
  fs.writeFileSync(path.join(OUT, 'pontos.json'), JSON.stringify({ pts, dias })); console.log(JSON.stringify({ pts, dias })); await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
