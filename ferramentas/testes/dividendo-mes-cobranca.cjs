// 30/12/2026: em Dividendos o número grande é o do mês (muda com o mês do topo); a cobrança de cargo diz o nome e o mês, e o sócio cobra o valor que cai no Pix.
// Uso: node ferramentas/testes/dividendo-mes-cobranca.cjs
const { chromium } = require('playwright'); const { servidor, dadosDeTeste } = require('../comum.cjs');
let ruins = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ruins++; };
(async () => {
  const s = await servidor(), nav = await chromium.launch(), d = dadosDeTeste('completo');
  d.vinculos.push(...[['c9', 'Coordenação Clínica Sul', 'socio', { taxSocio: 15 }], ['c8', 'Rotina Clínica Leste', 'pj', { taxOverride: 15 }]].map(([id, nome, forma, x]) => ({ id, nome, forma, ...x, cor: '#6B5CC4', tipo: 'mensal', valorMensal: 4200, diaRecebimento: 10, prazoMeses: 0, startMonth: '2026-11', recebidoMonths: id === 'c9' ? { '2026-11': true } : {} })));
  d.investments = [{ id: 'o1', description: 'HGLG11', category: 'FII', date: '2026-11-01', tipo: 'compra', qty: 900, price: 160, amount: 144000 }];
  await Promise.all([412, 344, 1440].map(async (W) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, isMobile: W < 1000, hasTouch: W < 1000, locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => (/v1\/proventos/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: [['2026-11-02', '2026-11-14', 1], ['2026-12-01', '2026-12-14', 1.1], ['2026-12-02', '2026-12-28', 0.5]].map(([a, b, v]) => ({ data_com: a, pagamento: b, valor: v, tipo: 'RENDIMENTO' })) }) }) : r.abort()));
    await ctx.addInitScript(([d]) => { if (localStorage.getItem('mediplan-data-v2')) return; for (const [k, v] of [['cloud-skip', '1'], ['uso-off', '1'], ['guia', 'antigo'], ['ja-entrou', '1'], ['resumo-visto', '2026-12']]) localStorage.setItem('mediplan-' + k, v); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); await p.clock.install({ time: new Date('2026-12-20T12:00:00-03:00') });
    await p.goto(s.url + '?atalho=dividendos'); await p.waitForTimeout(4500); await p.addStyleTag({ content: '#splash,.aviso{display:none!important}' });
    const topo = async () => (await p.innerText('.dv-res')).replace(/\s+/g, ' ');
    let t = await topo(); ok(/Dividendos de dezembro R\$ 1\.440,00/.test(t) && /Já caiu R\$ 990,00/.test(t) && /Falta cair R\$ 450,00/.test(t) && /Média por mês/.test(t), `${W}: dezembro em destaque (${t.slice(0, 130)})`);
    await p.click('[aria-label="Mês anterior"]'); await p.waitForTimeout(700); t = await topo(); ok(/Dividendos de novembro R\$ 900,00/.test(t) && !/Falta cair/.test(t), `${W}: muda com o mês do topo`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}: nada sai da tela`);
    await p.click('[aria-label="Próximo mês"]'); await p.waitForTimeout(500);
    if (W > 1000) await p.click('.dsb [data-tab="faturamento"]'); else { await p.click('.dk-btn[data-tab="calendario"]'); await p.waitForTimeout(700); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test(x.textContent.trim())).click()); }
    await p.waitForTimeout(1200);
    const cobra = async (n) => { await p.evaluate((n) => [...document.querySelectorAll(`[aria-label="Cobrar ${n}"]`)].find((x) => x.offsetParent).click(), n); await p.waitForTimeout(500); const r = [await p.inputValue('#cob-txt'), (await p.innerText('.cob-lista')).replace(/\s+/g, ' ')]; await p.keyboard.press('Escape'); await p.waitForTimeout(500); return r; };
    let c = await cobra('Coordenação Clínica Sul'); ok(/referente a Coordenação Clínica Sul, mês de dezembro \(R\$\s3\.570,00\)/.test(c[0]) && /Salário de dezembro.*3\.570,00/.test(c[1]), `${W}: sócio cobra o que cai no Pix (${c[0]})`);
    c = await cobra('Rotina Clínica Leste'); ok(/referentes a Rotina Clínica Leste, meses de novembro e dezembro \(total de R\$\s8\.400,00\)/.test(c[0]), `${W}: nota cobra o valor da nota, com os dois meses (${c[0]})`);
    ok(!erros.length, `${W}: sem erro ${erros.join(' ')}`); await ctx.close();
  }));
  await nav.close(); s.fechar && s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})();
