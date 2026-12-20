// Letra maior que o padrão (Android com fonte aumentada, como no Galaxy Z Fold 6 fechado): confere que nada sai da tela
// nem se sobrepõe em Contas e Investimentos (Resumo, Ativos, Dividendos e Vendas). Simula a fonte aumentada multiplicando
// o tamanho de cada letra. Uso: node ferramentas/testes/letra-grande.cjs [fotos]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { servidor, abrirApp } = require('../comum.cjs');
const FOTOS = process.argv[2] === 'fotos'; const SAIDA = path.join(__dirname, '..', 'saida', 'fold'); fs.mkdirSync(SAIDA, { recursive: true });
const irPara = async (p, a) => {
  const ok = await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) { b.click(); return true; } return false; }, a);
  if (!ok) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-item[data-tab="${a}"]`); if (b) b.click(); }, a); }
  await p.waitForTimeout(1200);
};
const aumentar = (p, k) => p.evaluate((k) => { if (k === 1) return; document.querySelectorAll('body *').forEach((e) => { if (e.dataset.fz) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f) { e.dataset.fz = f; } }); document.querySelectorAll('[data-fz]').forEach((e) => e.style.setProperty('font-size', (e.dataset.fz * k).toFixed(2) + 'px', 'important')); dispatchEvent(new Event('resize')); }, k);
// textos que se sobrepõem na mesma linha (irmãos lado a lado) e textos que passam da caixa
const problemas = (p) => p.evaluate(() => {
  const out = []; const W = innerWidth;
  if (document.documentElement.scrollWidth > W + 1) out.push('página passa da tela em ' + (document.documentElement.scrollWidth - W) + ' px');
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.offsetParent !== null; };
  // rótulos do eixo de gráficos (svg text) encostados
  document.querySelectorAll('svg').forEach((s) => { const ts = [...s.querySelectorAll('text')].filter(vis).map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() })).filter((x) => x.t.trim()); for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { const a = ts[i].r, b = ts[j].r; if (Math.abs(a.y - b.y) < 3 && a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1) out.push('rótulos encostados: "' + ts[i].t + '" e "' + ts[j].t + '"'); } });
  document.querySelectorAll('.pat-xl').forEach((x) => { const rs = [...x.children].filter((c) => c.textContent.trim()).map((c) => { const r = document.createRange(); r.selectNodeContents(c); return { t: c.textContent, r: r.getBoundingClientRect() }; }); for (let i = 1; i < rs.length; i++) if (rs[i].r.left < rs[i - 1].r.right + 2) out.push('meses encostados: "' + rs[i - 1].t + '" e "' + rs[i].t + '"'); });
  // abas e botões cujo texto passa da própria caixa
  // caixinhas de Contas: nenhum texto quebrado em duas linhas
  document.querySelectorAll('.cx-box *').forEach((e) => { if (!vis(e) || e.closest('.cx-anel') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return; const lh = parseFloat(getComputedStyle(e).fontSize) * 1.6; if (e.getBoundingClientRect().height > lh + 2) out.push('texto quebrado na caixinha: ' + e.textContent.trim().slice(0, 30)); });
  document.querySelectorAll('.subtab, .seg-btn, .inv-tab, [role="tab"], .cx-box b, .cx-box small, .btn, .pat-xl span').forEach((e) => { if (!vis(e)) return; if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'auto' && !e.closest('.pat-xl')) out.push('texto cortado em ' + (e.className || e.tagName) + ': "' + e.textContent.trim().slice(0, 30) + '"'); });
  return [...new Set(out)].slice(0, 12);
});
(async () => {
  const srv = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  // "neg": mês com conta grande já paga, "Tenho agora" negativo (− R$ X e "depois das contas: − R$ Y")
  const neg = (d) => { const h = new Date().toISOString().slice(0, 10); d.expenses.push({ id: 'neg1', description: 'Boleto carro', amount: 58000, category: 'outros', date: h, dueDate: h, paid: true }); };
  for (const [largura, k, caso] of [[344, 1], [360, 1], [344, 1.15], [374, 1.15], [390, 1.2], [412, 1.3], [374, 1, 'neg'], [412, 1, 'neg'], [344, 1.15, 'neg']]) {
    const { ctx, p, erros } = await abrirApp(nav, srv.url, { largura, altura: 860, escala: FOTOS ? 2 : 1, mexer: caso === 'neg' ? neg : null });
    const nome = `${largura}-${Math.round(k * 100)}${caso ? '-' + caso : ''}`;
    const ver = async (tela) => { await aumentar(p, k); await p.waitForTimeout(150); const pr = await problemas(p); if (pr.length) { falhas++; console.log(`  ${nome} ${tela}:\n    - ` + pr.join('\n    - ')); } if (FOTOS) await p.screenshot({ path: path.join(SAIDA, `${tela}-${nome}.png`) }); };
    await irPara(p, 'despesas'); await p.evaluate(() => scrollTo(0, 0)); await ver('contas');
    if (caso) { await ctx.close(); continue; }
    await irPara(p, 'investimentos');
    for (const aba of ['Resumo', 'Ativos', 'Dividendos', 'Vendas']) {
      await p.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === t); if (b) { b.click(); } }, aba); await p.waitForTimeout(700);
      await p.evaluate(() => { const t = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Resumo'); if (t) t.scrollIntoView({ block: 'start' }); scrollBy(0, -120); }); await p.waitForTimeout(200);
      await ver('inv-' + aba.toLowerCase());
    }
    if (erros.length) { falhas++; console.log('  erros: ' + erros.join(' | ')); }
    await ctx.close();
  }
  await nav.close(); srv.fechar();
  console.log(falhas ? `FALHOU: ${falhas} tela(s) com problema` : 'Tudo certo: letra maior sem nada cortado ou encostado');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
