// Gesto voltar do celular: volta para a tela anterior (não sai do app) e fecha menus e janelas abertas.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
  const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2200);
  const titulo = () => p.evaluate(() => (document.querySelector('.tb-title .tb-t-curto') || {}).textContent || '');
  const tab = async (t) => { await p.evaluate((t) => document.querySelector(`.dk-btn[data-tab="${t}"]`).click(), t); await p.waitForTimeout(400); };
  const dentro = () => /localhost|127\.0\.0\.1/.test(p.url());
  // telas
  await tab('calendario'); await tab('despesas');
  if ((await titulo()) !== 'Contas') falhas.push('não abriu Contas');
  await p.goBack(); await p.waitForTimeout(500);
  if ((await titulo()) !== 'Plantões') falhas.push('voltar não foi para Plantões: ' + (await titulo()));
  await p.goBack(); await p.waitForTimeout(500);
  if ((await titulo()) !== 'Hoje') falhas.push('segundo voltar não foi para Hoje: ' + (await titulo()));
  if (!dentro()) falhas.push('saiu do app');
  // menu Mais
  await p.evaluate(() => document.querySelector('.dk-btn[aria-label="Mais seções"]').click()); await p.waitForTimeout(400);
  const aberto = await p.evaluate(() => !!document.querySelector('.dk-item'));
  await p.goBack(); await p.waitForTimeout(500);
  const fechou = await p.evaluate(() => !document.querySelector('.dk-item') || !document.querySelector('.dk-item').offsetParent);
  if (aberto && !fechou) falhas.push('voltar não fechou o menu Mais');
  if ((await titulo()) !== 'Hoje') falhas.push('fechar o menu trocou a tela: ' + (await titulo()));
  // configurações: subtela volta para a lista
  await p.click('.tb-gear'); await p.waitForTimeout(500);
  await p.click('[data-cfg="calendario"]'); await p.waitForTimeout(400);
  await p.goBack(); await p.waitForTimeout(500);
  const lista = await p.evaluate(() => !!document.querySelector('[data-cfg="calendario"]'));
  if (!lista) falhas.push('voltar não fechou a subtela das Configurações');
  await p.goBack(); await p.waitForTimeout(500);
  if ((await titulo()) !== 'Hoje') falhas.push('voltar das Configurações não foi para Hoje: ' + (await titulo()));
  if (!dentro()) falhas.push('saiu do app no fim');
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
