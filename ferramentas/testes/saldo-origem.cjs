// De onde vem o saldo em caixa (06/12/2026, SaldoConta, origemCaixa): tocar em "Saldo em caixa" na Hoje abre a conta
// separada por origem (plantões, cargo fixo, receitas, dividendos, vendas de investimentos com o lucro, contas, compras),
// antes deste mês e no mês, e "Maior parte veio de". A soma das linhas bate com o saldo. Celular (344, 412) e computador.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const d = dadosDeTeste('completo'); const t = new Date(); const ant = new Date(t.getFullYear(), t.getMonth() - 1, 12);
  const iso = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  // duas vendas com lucro no mês passado (ITSA4 comprado a 11,17)
  d.investments.push({ id: 'v1', description: 'ITSA4', category: 'Ações', tipo: 'venda', qty: 500, price: 13.5, amount: -6750, date: iso(ant) });
  d.investments.push({ id: 'v2', description: 'ITSA4', category: 'Ações', tipo: 'venda', qty: 400, price: 14, amount: -5600, date: iso(new Date(ant.getFullYear(), ant.getMonth(), 20)) });
  for (const [w, tema] of [[412, 'claro'], [344, 'escuro'], [1440, 'claro']]) {
    const cel = w < 721;
    const ctx = await nav.newContext({ viewport: { width: w, height: cel ? 915 : 1000 }, deviceScaleFactor: 2, isMobile: cel, hasTouch: cel, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, tema]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    if (erros.length) console.log('ERROS', erros); if (cel) await p.click('.hj-saldo-bt'); else await p.click('.hj-conta-ver');
    await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!document.querySelector('#saldo-conta.simples .hj-cl.in') && !!document.querySelector('#saldo-conta.simples .hj-cl.out') && !document.querySelector('#saldo-conta .hj-gb, #saldo-conta .hj-gt, #saldo-det')), w + ': conta simples (linhas com + e −), sem barras nem títulos');
    const r = await p.evaluate(() => {
      const c = document.querySelector('#saldo-conta'); if (!c) return null;
      const num = (t) => { const n = Number(t.replace(/[^\d,]/g, '').replace(',', '.')); return /−/.test(t) ? -n : n; };
      const linhas = [...c.querySelectorAll('.hj-cl[data-orig]')].map((l) => ({ g: l.dataset.orig, t: l.innerText.replace(/\s+/g, ' '), v: num(l.querySelector('.hj-cv').textContent) * (l.classList.contains('out') ? -1 : 1) }));
      const tot = num(c.querySelector('.hj-ctot b').textContent);
      const corte = [...c.querySelectorAll('.hj-cv, .hj-ch b, .hj-ctot b')].some((b) => b.getBoundingClientRect().height > 26);
      return { linhas, tot, top: (c.querySelector('.hj-ctop') || {}).innerText || '', corte, txt: c.innerText };
    });
    console.log('     ' + (r ? r.txt.replace(/\n/g, ' | ') : '(sem conta)'));
    ok(!!r, w + ': abre a conta do saldo');
    if (r) {
      const vend = r.linhas.find((l) => l.g === 'vendas');
      ok(!!vend && !/lucro/.test(vend.t), w + ': mostra as vendas de investimentos numa linha só');
      ok(r.linhas.some((l) => l.g === 'trabalho') && r.linhas.some((l) => l.g === 'contas') && r.linhas.length <= 5, w + ': enxuto: no máximo 5 linhas');
      ok(Math.abs(r.linhas.reduce((a, l) => a + l.v, 0) - r.tot) < 3, w + ': as linhas somam o saldo (' + r.linhas.reduce((a, l) => a + l.v, 0).toFixed(2) + ' = ' + r.tot + ')');
      ok(!r.corte, w + ': valores numa linha só (fonte não quebra)');
    }
    await p.evaluate(() => document.querySelector('#saldo-conta').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `saldo-origem-${w}-${tema}.png`), fullPage: false });
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ': nada sai da tela');
    ok(!erros.length, w + ': sem erros ' + erros.join(' | '));
    await ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
