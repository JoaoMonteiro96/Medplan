// Dividendos › Mês a mês (17/12/2026): linhas finas com valores redondos ao lado das barras
// (ex.: 500, 1.000), alinhadas com a altura das barras. 412, 344 com letra grande e 1440, claro e escuro.
// Uso: node ferramentas/testes/dividendos-grade.cjs [fotos]   (fotos em ferramentas/saida/dividendos)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
const SAIDA = path.join(__dirname, '..', 'saida', 'dividendos'); if (FOTOS) fs.mkdirSync(SAIDA, { recursive: true });
const iso = (d) => d.toISOString().slice(0, 10);
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const hoje = new Date(); const mes = (n, d) => iso(new Date(hoje.getFullYear(), hoje.getMonth() - n, d));
  const valores = { MXRF11: 0.1, HGLG11: 1.1, PSSA3: 0.8, ITSA4: 0.15, BOVA11: 0.5 };
  const d = dadosDeTeste('completo');
  d.investments = [['MXRF11', 'FII', 3000, 10], ['HGLG11', 'FII', 400, 160], ['PSSA3', 'Ações', 600, 30], ['ITSA4', 'Ações', 500, 10], ['BOVA11', 'ETF', 20, 120]]
    .map(([t, c, q, pr], i) => ({ id: 'o' + i, description: t, category: c, date: mes(10, 2), tipo: 'compra', qty: q, price: pr, amount: q * pr }));
  const casos = [{ w: 412, nome: 'celular' }, { w: 344, nome: 'fold' }, { w: 1440, nome: 'computador' }];
  for (const tema of ['claro', 'escuro']) for (const c of casos) {
    const ctx = await nav.newContext({ viewport: { width: c.w, height: c.w > 1000 ? 900 : 860 }, isMobile: c.w < 1000, hasTouch: c.w < 1000, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url();
      if (/functions\/v1\/proventos/.test(u)) {
        const t = new URL(u).searchParams.get('t'); const v = valores[t] || 0; const lista = [];
        for (let n = 1; n <= 9; n++) if (t.endsWith('11') && !/BOVA/.test(t) || n % 3 === 0) lista.push({ data_com: mes(n, 1), pagamento: mes(n, 14), valor: v * (1 + (n % 4) * 0.15), tipo: 'RENDIMENTO' });
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: lista }) });
      }
      return r.abort();
    });
    await ctx.addInitScript(([d, tema]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', tema); const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url + '?atalho=dividendos'); await p.waitForTimeout(4000); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.waitForSelector('.dv-barras', { timeout: 10000 }).catch(() => {});
    const r = await p.evaluate(() => {
      const b = document.querySelector('.dv-barras'); if (!b) return { erro: 'sem gráfico' };
      const linhas = [...b.querySelectorAll('.dv-gr')].map((g) => ({ y: g.getBoundingClientRect().top, v: Number(g.querySelector('span').innerText.replace(/\./g, '').replace(' mil', '000')), sp: g.querySelector('span').getBoundingClientRect() }));
      const cols = [...b.querySelectorAll('.dv-col')].map((c) => { const pl = c.querySelector('.dv-pilha'); const is = [...pl.querySelectorAll('i')]; const v = Number((c.getAttribute('aria-label') || '').split('R$')[1]?.replace(/\s/g, '').replace(/\./g, '').replace(',', '.') || 0); return { v, topo: is.length ? Math.min(...is.map((i) => i.getBoundingClientRect().top)) : null, base: pl.getBoundingClientRect().bottom }; });
      return { linhas, cols, br: b.getBoundingClientRect().left, larg: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    if (r.erro) { falhas.push(c.nome + ' ' + tema + ': ' + r.erro); await ctx.close(); continue; }
    if (r.linhas.length < 2 || r.linhas.length > 6) falhas.push(`${c.nome} ${tema}: ${r.linhas.length} linhas de valor`);
    if (r.larg) falhas.push(`${c.nome} ${tema}: página larga`);
    if (r.linhas.some((l) => l.sp.left < r.br - 1)) falhas.push(`${c.nome} ${tema}: valor da linha sai do cartão`);
    // a barra de valor V tem que bater com a escala: base + (V / Vlinha) * (yLinha - base)
    const base = r.cols[0].base; const L = r.linhas[r.linhas.length - 1];
    r.cols.filter((k) => k.topo !== null && k.v > 0).forEach((k) => { const esp = base - (k.v / L.v) * (base - L.y); if (Math.abs(esp - k.topo) > 2.5) falhas.push(`${c.nome} ${tema}: barra de ${k.v} em ${k.topo.toFixed(1)}, escala diz ${esp.toFixed(1)}`); });
    if (erros.length) falhas.push(c.nome + ': ' + erros.join(' | '));
    if (FOTOS) { const el = await p.$('.dv-ch'); if (el) await el.screenshot({ path: path.join(SAIDA, `mes-a-mes-${c.nome}-${tema}.png`) }); }
    console.log(`${c.nome} ${tema}: linhas ${r.linhas.map((l) => l.v).join(', ')}`);
    await ctx.close();
  }
  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo'); process.exit(0);
})();
