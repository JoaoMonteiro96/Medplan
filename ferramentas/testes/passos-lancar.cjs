// 26/12/2026: contagem anônima de até onde a pessoa chega no 1º lançamento: só o passo, nunca o que foi escrito;
// quem já lançou, o treino e quem desligou a contagem ficam de fora. node ferramentas/testes/passos-lancar.cjs
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = [], ok = (c, t) => { if (!c) falhas.push(t); };
  const fila = (p) => p.evaluate(() => localStorage.getItem('mediplan-uso-fila') || '{}');
  const lz = async (p) => Object.keys(JSON.parse(await fila(p))).map((k) => k.split('|')[1]).filter((k) => k.startsWith('_m:lz-')).map((k) => k.slice(6)).join();
  const novo = async (off) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { cenario: 'novo', largura: 412, altura: 900 });
    if (!off) await p.evaluate(() => localStorage.removeItem('mediplan-uso-off')); await p.reload(); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    return { ctx, p, erros };
  };
  const guia = async (p) => { for (let i = 0; i < 12 && (await p.$('.bv-pular')); i++) { await p.click('.bv-seguir'); await p.waitForTimeout(220); } await p.click('.gb-comecar'); await p.waitForTimeout(300); };
  const caminho = async (p) => {
    await guia(p); await p.click('#gbp-outro'); await p.waitForSelector('#lz-nome'); await p.waitForTimeout(300); const r = [await lz(p)];
    await p.fill('#lz-nome', 'Hospital Segredo'); await p.waitForTimeout(150); r.push(await lz(p));
    await p.click('.lz-mes button:last-child'); await p.click('[data-dia$="-10"]'); await p.waitForTimeout(150); r.push(await lz(p));
    await p.click('#lz-ir'); await p.waitForTimeout(300); r.push(await lz(p));
    await p.fill('#lz-valor', '173500'); await p.waitForTimeout(150); r.push(await lz(p));
    await p.fill('#lz-prazo [data-prazo-dia]', '10'); await p.waitForTimeout(150); r.push(await lz(p));
    await p.click('#lz-ir'); await p.waitForTimeout(900); return r;
  };
  const partes = [
    async () => { // 1) cada passo entra na hora certa e nada do que foi escrito vai junto
      const { ctx, p, erros } = await novo(); const r = await caminho(p);
      const esp = ['abriu', 'abriu,onde', 'abriu,onde,dia', 'abriu,onde,dia,dinheiro', 'abriu,onde,dia,dinheiro,valor', 'abriu,onde,dia,dinheiro,valor,cai'];
      esp.forEach((e, i) => ok(r[i] === e, `passo ${i + 1}: esperava ${e}, veio ${r[i]}`));
      const f = await fila(p); ok(/_m:plantao/.test(f), 'salvar não contou'); ok(!/Segredo|1735|173500/.test(f), 'vazou o que foi escrito: ' + f);
      ok(Object.entries(JSON.parse(f)).filter(([k]) => k.includes('_m:lz-')).every(([, v]) => v === 1), 'contou o mesmo passo duas vezes');
      erros.forEach((e) => falhas.push('erro: ' + e)); await ctx.close(); },
    async () => { // 2) contagem desligada: nada
      const { ctx, p } = await novo(true); await caminho(p); ok((await fila(p)) === '{}', 'contou com a contagem desligada'); await ctx.close(); },
    async () => { // 3) quem já tem plantão abre o Lançar e não conta
      const { ctx, p } = await abrirApp(nav, s.url, { largura: 412, altura: 900 });
      await p.evaluate(() => localStorage.removeItem('mediplan-uso-off')); await p.reload(); await p.waitForTimeout(2800); await p.addStyleTag({ content: '#splash{display:none!important}' });
      await p.evaluate(() => [...document.querySelectorAll('.dk-novo, [aria-label="Novo lançamento"]')].find((x) => x.offsetParent || getComputedStyle(x).position === 'fixed').click()); await p.waitForTimeout(500);
      await p.click('[data-add=plantao]'); await p.waitForSelector('#lancar-sheet'); await p.click('.lz-mes button:last-child'); await p.click('[data-dia$="-12"]'); await p.waitForTimeout(200);
      ok((await lz(p)) === '', 'contou quem já lançou: ' + await lz(p)); ok(/_m:plantao/.test(await fila(p)), 'sem o marco de quem já lançou'); await ctx.close(); },
    async () => { // 4) treino não conta
      const { ctx, p } = await novo(); await guia(p); await p.click('.bv-seguir'); await p.waitForTimeout(700);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /ajuda/i.test(x.getAttribute('aria-label') || x.title || '')).click()); await p.waitForSelector('#aj-treino'); await p.click('#aj-treino'); await p.waitForSelector('#treino');
      for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); const c = await p.evaluate(() => { const a = document.querySelector('.tr-alvo'); if (!a) return null; const r = a.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (c) await p.mouse.click(c[0], c[1]); }
      await p.waitForTimeout(400); ok(!!(await p.$('#lancar-sheet')), 'o treino não chegou no Lançar'); ok((await lz(p)) === '', 'o treino contou: ' + await lz(p)); await ctx.close(); },
  ];
  await Promise.all(partes.map((f, i) => f().catch((e) => falhas.push(`parte ${i + 1} parou: ` + e.message.slice(0, 300)))));
  console.log(falhas.length ? 'FALHOU:\n' + falhas.join('\n') : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
