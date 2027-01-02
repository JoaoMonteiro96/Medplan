// Tocar num mês do gráfico do patrimônio mostra como ele foi (01/01/2027) e "Quem te deve" alinhado na Hoje.
// Uso: node ferramentas/testes/patrimonio-mes.cjs [fotos] [412 344 690 1440]
const { chromium } = require('playwright'); const fs = require('fs');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const SO = process.argv.slice(2).filter((x) => /^\d+$/.test(x)), FOTOS = process.argv.includes('fotos'), AGORA = new Date('2027-01-20T14:00:00-03:00');
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = []; if (FOTOS) fs.mkdirSync('ferramentas/saida/patrimonio-mes', { recursive: true });
  const ok = (c, t) => { if (!c) falhas.push(t); };
  const d = dadosDeTeste('completo');
  d.investments = [
    { id: 'pm1', description: 'PETR4', category: 'Ações', date: '2026-08-03', tipo: 'compra', qty: 400, price: 30, amount: 12000 },
    { id: 'pm2', description: 'HGLG11', category: 'FII', date: '2026-10-09', tipo: 'compra', qty: 1000, price: 150, amount: 150000 },
    { id: 'pm3', description: 'ITSA4', category: 'Ações', date: '2026-11-10', tipo: 'compra', qty: 2000, price: 10, amount: 20000 },
    { id: 'pm4', description: 'ITSA4', category: 'Ações', date: '2026-12-15', tipo: 'venda', qty: 500, price: 10, amount: -5000 },
  ];
  // out: começa a acompanhar no dia 9 com 162.000 e termina com 163.000 (+1.000); nov: +20.000 comprados, termina 181.000 (−2.000);
  // dez: vende 5.000, termina 179.500 (+3.500); jan: hoje = 400×31 + 1000×152 + 1500×10,2 = 179.700 (+200)
  const H = [['2026-10-09', 162000, 162000, 0], ['2026-10-30', 163000, 162000, 0], ['2026-11-09', 162500, 162000, 0], ['2026-11-10', 182500, 182000, 0], ['2026-11-30', 181000, 182000, 0], ['2026-12-14', 183000, 182000, 0], ['2026-12-15', 178000, 182000, 5000], ['2026-12-30', 179500, 182000, 5000], ['2027-01-08', 179000, 182000, 5000]];
  d.cotacoes = { PETR4: 31, HGLG11: 152, ITSA4: 10.2, __hist: H.map(([a, v, b, x]) => ({ d: a, v, b, s: x })) };
  for (const [nome, w, tema] of [['412', 412, 'claro'], ['344', 344, 'escuro'], ['690', 690, 'claro'], ['1440', 1440, 'claro']]) {
    if (SO.length && !SO.includes(nome)) continue;
    const cel = w < 1100, ctx = await nav.newContext({ viewport: { width: w, height: 915 }, isMobile: cel, hasTouch: cel, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(([x, t]) => { localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-prov', JSON.stringify({ em: 1800468000000, tks: 'HGLG11,ITSA4,PETR4', dados: { HGLG11: [{ data_com: '2026-10-31', pagamento: '2026-11-13', tipo: 'RENDIMENTO', valor: 1.1 }] } })); localStorage.setItem('mediplan-data-v2', JSON.stringify(x)); }, [d, tema]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); await p.clock.setFixedTime(AGORA);
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort()); await p.goto(s.url); await p.waitForTimeout(2200); await p.addStyleTag({ content: '#splash{display:none!important}' });
    if (cel) { // Quem te deve: o primeiro cartão alinhado com os cartões de cima
      const q = await p.evaluate(async () => { const r = document.querySelector('.qd-rolo'); if (!r) return null; r.scrollIntoView({ block: 'center' }); await new Promise((f) => setTimeout(f, 300)); return { a: r.firstElementChild.getBoundingClientRect().left, b: document.querySelector('#hoje-card').getBoundingClientRect().left, s: r.scrollLeft, n: r.children.length }; });
      ok(q && Math.abs(q.a - q.b) < 2.5, nome + ': Quem te deve fora do lugar ' + JSON.stringify(q));
      if (FOTOS) await p.screenshot({ path: `ferramentas/saida/patrimonio-mes/deve-${nome}.png` });
    }
    if (w < 721) { await p.tap('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.tap('.dk-item[data-tab="investimentos"]'); }
    else await p.evaluate(() => [...document.querySelectorAll('[data-tab="investimentos"]')].find((x) => x.offsetParent).click());
    await p.waitForTimeout(1300);
    const topo = await p.textContent('.pat-v');
    const toca = async (dia) => { const b = `.pat-hit [data-hit="${dia}"]`; if (cel) await p.tap(b); else await p.click(b); await p.waitForTimeout(350); return (await p.$('#pat-mes')) ? (await p.innerText('#pat-mes')).replace(/\s+/g, ' ') : ''; };
    const y0 = await p.evaluate(() => document.querySelector('.pat-bars').getBoundingClientRect().top + scrollY);
    const conf = async (dia, tem, nao = []) => { const t = await toca(dia); tem.forEach((x) => ok(t.includes(x), `${nome} ${dia}: falta "${x}" em "${t}"`)); nao.forEach((x) => ok(!t.includes(x), `${nome} ${dia}: não devia ter "${x}"`)); };
    await conf('2026-09-30', ['Setembro de 2026', 'Antes de o app acompanhar', '12.000,00'], ['Rendeu', 'Entrou']);
    await conf('2026-10-30', ['Outubro de 2026', 'Rendeu desde 09/10', '1.000,00', '+0,62%', 'Entrou na carteira', '150.000,00', 'Terminou com', '163.000,00']);
    await conf('2026-11-30', ['Novembro de 2026', 'Perdeu no mês', '2.000,00', 'Começou com', '163.000,00', '20.000,00', '181.000,00', 'Dividendos que caíram', '1.100,00'], ['Saiu']);
    if (FOTOS) { await p.evaluate(() => scrollTo(0, innerWidth < 1100 ? 130 : 0)); await p.waitForTimeout(250); } if (FOTOS) await p.screenshot({ path: `ferramentas/saida/patrimonio-mes/nov-${nome}.png` });
    await conf('2026-12-30', ['Rendeu no mês', '3.500,00', 'Saiu da carteira', '5.000,00', '179.500,00'], ['Entrou', 'Dividendos']);
    await conf('2027-01-20', ['Janeiro de 2027', 'Rendeu até hoje', '200,00', 'Hoje está com', '179.700,00'], ['Entrou', 'Saiu']);
    ok((await p.textContent('.pat-v')) === topo, nome + ': o topo mudou ao tocar');
    ok(Math.abs(y0 - await p.evaluate(() => document.querySelector('.pat-bars').getBoundingClientRect().top + scrollY)) < 1, nome + ': o gráfico pulou');
    const cort = await p.evaluate(() => [document.documentElement.scrollWidth > innerWidth + 1 && 'tela', ...[...document.querySelectorAll('#pat-mes b,#pat-mes small,#pat-mes strong,#pat-mes dt,#pat-mes dd')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent)].filter(Boolean)); ok(!cort.length, nome + ': cortado: ' + cort.join(' | '));
    ok((await toca('2027-01-20')) === '', nome + ': tocar de novo não fechou');
    await toca('2026-12-30'); await p.click('.pm-x'); ok(!(await p.$('#pat-mes')), nome + ': X não fechou');
    await p.evaluate(() => [...document.querySelectorAll('.pat-f button')].find((x) => x.textContent === '1M').click()); await p.waitForTimeout(300);
    const dd = await toca('2027-01-08'); ok(/8 de jan/.test(dd) && dd.includes('500,00') && !/no mês/.test(dd), nome + ': dia no 1M: ' + dd);
    ok(!erros.length, nome + ': ' + erros.join(' | ')); await ctx.close();
  }
  await nav.close(); s.fechar(); if (falhas.length) { console.log('Problemas:\n- ' + falhas.join('\n- ')); process.exit(1); } console.log('Tudo certo: mês do patrimônio e Quem te deve');
})();
