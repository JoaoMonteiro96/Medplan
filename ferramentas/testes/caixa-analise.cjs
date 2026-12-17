// Sua semana › "Como fechar o mês" (17/12/2026): as contas do caixa são feitas no app e a IA só interpreta.
// Confere os números mandados para a IA (7, 15, 30 dias e fim do mês, falta, o que já foi trabalhado e o que é só previsto),
// o cenário (equilibrado, falta passageira, falta no período), que nada da carteira vai junto, que as opções da tela
// não falam de reserva, resgate ou investimento, e que o texto é refeito quando o caixa muda.
// Uso: node ferramentas/testes/caixa-analise.cjs [fotos]   (fotos em ferramentas/saida/caixa-analise)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { servidor, abrirApp } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos');
const OUT = path.join(__dirname, '..', 'saida', 'caixa-analise'); if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
const iso = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
const TEXTO = 'Pelo que está lançado, seu caixa fecha o mês. Comece cobrando o que já passou do dia combinado e confira as datas do que está para cair.';
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas.push(m); };
  const perto = (a, b) => Math.abs(a - b) < 1.5;
  const abrir = async (mexer, largura = 412, tema = 'claro') => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, tema, mexer });
    await p.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important}' });
    await p.evaluate((t) => { window.__chamadas = 0; window.__sallosSemanaIA = async (n) => { window.__chamadas++; window.__n = n; return t; }; }, TEXTO);
    return { ctx, p, erros };
  };
  const ler = async (p) => { await p.click('#hoje-semana'); await p.waitForSelector('#semana-sheet'); await p.waitForTimeout(700); return p.evaluate(() => window.__n); };

  // A) dados de teste como estão: fecha o mês
  let { ctx, p, erros } = await abrir(null);
  let n = await ler(p);
  ok(!!n && ['equilibrado', 'despesas_acima_da_media', 'depende_de_plantao_futuro'].includes(n.cenario), 'A: cenário sem falta (' + (n && n.cenario) + ')');
  ok(n.falta === 0 && n.plantoesParaCobrir === 0, 'A: sem falta, sem plantão extra');
  ok(perto(n.saldo30, n.caixaHoje + n.receber30 - n.contas30), 'A: saldo em 30 dias = caixa + a receber − contas');
  ok(n.receberJaTrabalhado30 + n.receberPlantaoFuturo30 + n.receberFixo30 <= n.receber30 + 1, 'A: a receber separado em já trabalhado, plantão futuro e fixo');
  ok(n.menorSaldoSemPlantaoFuturo <= n.menorSaldo30 + 1, 'A: sem contar plantão futuro o caixa não fica melhor');
  ok(n.contas7 <= n.contas15 + 0.01 && n.contas15 <= n.contas30 + 0.01 && n.receber7 <= n.receber15 + 0.01 && n.receber15 <= n.receber30 + 0.01, 'A: 7, 15 e 30 dias em ordem');
  ok(typeof n.saldoFimMes === 'number' && n.diasAteFimMes >= 0 && n.diasAteFimMes <= 30 && typeof n.despesasVsMediaPct === 'number' && typeof n.diasSemMarcar === 'number', 'A: fim do mês, comparação com a média e dias sem marcar');
  ok(!['reserva', 'reservaMeses', 'rendaFixa', 'investTotal', 'maiorPosPct', 'maiorClassePct', 'aporteMedio', 'investido'].some((k) => k in n), 'A: nada da carteira vai para a IA');
  ok(!Object.values(n).some((v) => typeof v === 'string' && /Hospital|UPA|Lucas/.test(v)), 'A: nenhum nome de hospital vai para a IA');
  ok(/Como fechar o mês/.test(await p.innerText('#semana-principal h3')) && (await p.innerText('#semana-principal p')).trim() === TEXTO, 'A: "Como fechar o mês" mostra o parágrafo da IA');
  ok(!(await p.$('#semana-carteira')), 'A: sem a linha da carteira');
  // mesma situação: abrir de novo não chama a IA outra vez
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); await ler(p);
  ok(await p.evaluate(() => window.__chamadas) === 1, 'A: reabrir sem mudança não chama a IA de novo');
  // mudou o caixa (pagou uma conta): o texto é refeito
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const sim = await p.$('.hj-perg .hj-bt.v');
  if (sim) { const c0 = n.caixaHoje; for (let k = 0; k < 6; k++) { const b = await p.$('.hj-perg .hj-bt.v'); if (!b) break; await b.click(); await p.waitForTimeout(350); }
    const n2 = await ler(p); ok(await p.evaluate(() => window.__chamadas) === 2 && !perto(n2.caixaHoje, c0), 'A: depois de marcar recebido/pago, o caixa muda e a IA é chamada de novo'); }
  ok(erros.length === 0, 'A: sem erros ' + erros.join(' | '));
  const caixa = n.caixaHoje; await ctx.close();

  // B) conta grande que nem o que vai entrar cobre: falta no período, com plantões extras para o resto
  ({ ctx, p, erros } = await abrir((d) => { d.expenses.push({ id: 'cxB', description: 'Reforma', amount: caixa + 90000, category: 'casa', date: iso(10), dueDate: iso(10), paid: false }); }));
  n = await ler(p);
  ok(n.cenario === 'falta_no_periodo' && n.falta > 0 && perto(n.falta, -n.menorSaldo30), 'B: falta no período (' + n.cenario + ', falta ' + Math.round(n.falta) + ')');
  ok(n.saldo30 < 0 && n.faltaSeAtrasadoCair <= n.falta && n.plantoesParaCobrir > 0, 'B: saldo em 30 dias negativo e plantões para cobrir o resto');
  const opB = await p.innerText('#semana-sug');
  ok(/O que dá para fazer/.test(opB) && !/reserva|resgat|renda fixa|invest/i.test(opB), 'B: opções sem reserva, resgate ou investimento: ' + opB.replace(/\n+/g, ' | ').slice(0, 160));
  ok(await p.$eval('#semana-sheet', (e) => e.scrollWidth <= e.clientWidth + 1), 'B: janela não vaza para o lado');
  if (FOTOS) { await p.screenshot({ path: path.join(OUT, 'falta-412-claro.png') }); const sg = await p.$('#semana-sug'); await sg.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, 'falta-opcoes-412-claro.png') }); }
  await ctx.close();

  // C) a conta vence antes de um recebimento que cobre: falta passageira (datas que não casam), sem mandar trabalhar mais
  ({ ctx, p, erros } = await abrir((d) => { d.expenses.push({ id: 'cxC', description: 'Entrada do carro', amount: caixa + 6000, category: 'transporte', date: iso(3), dueDate: iso(3), paid: false }); d.oneOffIncomes.push({ id: 'cxR', description: 'Venda do carro antigo', amount: 90000, date: iso(12), recebido: false }); }, 344, 'escuro'));
  n = await ler(p);
  ok(n.cenario === 'falta_passageira' && n.falta > 0 && n.saldo30 >= 0, 'C: falta passageira (' + n.cenario + ', falta ' + Math.round(n.falta) + ', em 30 dias ' + Math.round(n.saldo30) + ')');
  ok(await p.$eval('#semana-sheet', (e) => e.scrollWidth <= e.clientWidth + 1), 'C: 344 escuro sem vazar');
  if (FOTOS) await p.screenshot({ path: path.join(OUT, 'passageira-344-escuro.png') });
  ok(erros.length === 0, 'C: sem erros ' + erros.join(' | '));
  await ctx.close();

  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('\nFALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo'); process.exit(0);
})();
