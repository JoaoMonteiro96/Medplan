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
    let t = await topo(); ok(/Você recebeu em dezembro R\$ 990,00 \+ R\$ 450,00 ainda cai este mês Novembro R\$ 900,00 Média por mês R\$ [\d.,]+ Cai em janeiro/.test(t), `${W}: dezembro em destaque (${t.slice(0, 130)})`);
    await p.click('[aria-label="Mês anterior"]'); await p.waitForTimeout(700); t = await topo(); ok(/Você recebeu em novembro R\$ 900,00 Outubro R\$ 0,00 .*Dezembro R\$ 1\.440,00/.test(t) && !/ainda cai/.test(t), `${W}: muda com o mês do topo`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}: nada sai da tela`);
    await p.click('[aria-label="Próximo mês"]'); await p.waitForTimeout(500);
    if (W > 1000) await p.click('.dsb [data-tab="faturamento"]'); else { await p.click('.dk-btn[data-tab="calendario"]'); await p.waitForTimeout(700); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test(x.textContent.trim())).click()); }
    await p.waitForTimeout(1200);
    const cobra = async (n) => { await p.evaluate((n) => [...document.querySelectorAll(`[aria-label="Cobrar ${n}"]`)].find((x) => x.offsetParent).click(), n); await p.waitForTimeout(500); const r = [await p.inputValue('#cob-txt'), (await p.innerText('.cob-lista')).replace(/\s+/g, ' ')]; await p.keyboard.press('Escape'); await p.waitForTimeout(500); return r; };
    let c = await cobra('Coordenação Clínica Sul'); ok(/referente a Coordenação Clínica Sul, mês de dezembro, no valor de R\$\s3\.570,00, com vencimento em 10\/12\. Solicito/.test(c[0]) && /Salário de dezembro.*3\.570,00/.test(c[1]), `${W}: sócio cobra o que cai no Pix (${c[0]})`);
    c = await cobra('Rotina Clínica Leste'); ok(/referentes a Rotina Clínica Leste, meses de novembro e dezembro, no valor total de R\$\s8\.400,00/.test(c[0]) && /^Prezados, constam em aberto os pagamentos/.test(c[0]), `${W}: nota cobra o valor da nota, com os dois meses (${c[0]})`);
    // a mensagem da pessoa: escreve, guarda e ela volta nas outras cobranças com o pagamento e o valor de cada uma
    const abre = async (n) => { await p.evaluate((n) => [...document.querySelectorAll(`[aria-label="Cobrar ${n}"]`)].find((x) => x.offsetParent).click(), n); await p.waitForTimeout(500); };
    await abre('Coordenação Clínica Sul'); await p.click('[data-modelo="minha"]'); await p.waitForTimeout(200); const t0 = await p.inputValue('#cob-txt');
    await p.fill('#cob-txt', 'Oi, Marta! ' + t0.replace('Prezados, consta em aberto o', 'O').replace(/, com vencimento.*/, ' ainda não caiu. Era para cair em 10/12. Abraço, Ana.')); await p.click('#cob-guardar'); await p.waitForTimeout(500);
    const t1 = await p.inputValue('#cob-txt'); ok(/^Oi, Marta! O pagamento referente a Coordenação Clínica Sul, mês de dezembro, no valor de R\$\s3\.570,00 ainda não caiu/.test(t1) && await p.$('#cob-salva') && !(await p.$('#cob-guardar')), `${W}: mensagem guardada, texto igual (${t1})`);
    if (process.argv.includes('fotos')) await p.screenshot({ path: `ferramentas/saida/cobranca-minha-${W}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}: janela não sai da tela`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(900); const g = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).contab.cobrarMsg); ok(/\{Oque\}/.test(g) && !/3\.570|Coordena/.test(g), `${W}: guarda sem o valor nem o hospital (${g})`);
    c = await cobra('Rotina Clínica Leste'); ok(/^Oi, Marta! Os pagamentos referentes a Rotina Clínica Leste, meses de novembro e dezembro, no valor total de R\$\s8\.400,00 ainda não caíram.*cair em 10\/11\. Abraço, Ana\.$/.test(c[0]), `${W}: na outra cobrança, troca o pagamento, o valor e a data (${c[0]})`);
    await abre('Rotina Clínica Leste'); await p.fill('#cob-txt', 'Bom dia, faltam R$ 8.400,00.'); await p.click('#cob-guardar'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(500); c = await cobra('Coordenação Clínica Sul'); ok(/^Bom dia, faltam R\$\s3\.570,00\.$/.test(c[0]), `${W}: texto todo da pessoa, com o valor certo (${c[0]})`);
    ok(!erros.length, `${W}: sem erro ${erros.join(' ')}`); await ctx.close();
  }));
  await nav.close(); s.fechar && s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})();
