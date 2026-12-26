// 26/12/2026: o imposto que a pessoa põe num hospital já vem escrito no próximo hospital novo, e os outros hospitais não mudam.
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const { servidor, abrirApp, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'pagamento'); if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
(async () => {
  const s = await servidor(), nav = await chromium.launch();
  const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  const abre = async (p) => { await p.goto(s.url + '?atalho=plantao'); await p.waitForTimeout(2800); await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForSelector('#lancar-sheet'); };
  const novo = async (p, nome, taxa) => {
    await abre(p); await p.click('#lz-novo'); await p.fill('#lz-nome', nome); await p.click('.lz-dias .hj'); await p.click('#lz-ir'); await p.waitForTimeout(500);
    const veio = await p.inputValue('#lz-taxa'); await p.fill('#lz-valor', '150000'); if (taxa) await p.fill('#lz-taxa', taxa); await p.click('#lz-prazo [data-prazo-fim="30"]');
    if (FOTOS && nome === 'Hospital B') { await p.waitForTimeout(300); await p.screenshot({ path: path.join(DIR, '412-6-imposto-salvo.png') }); }
    await p.click('#lz-ir'); await p.waitForTimeout(1200); return veio;
  };
  // v3 sem porcentagem própria (vale a geral, 20) e v4 com 15: guardar o padrão não pode mexer em nenhum dos dois
  const { ctx, p, erros } = await abrirApp(nav, s.url, { mexer: (d) => { d.shifts = []; d.vinculos.find((v) => v.id === 'v3').taxOverride = null; } });
  const v1 = await novo(p, 'Hospital A', '11,5'); ok(v1 === '20', 'primeiro hospital novo vem com o padrão de antes (' + v1 + ')');
  const v2 = await novo(p, 'Hospital B', ''); ok(v2 === '11,5', 'o próximo já vem com o imposto que a pessoa pôs (' + v2 + ')');
  let d = await dados(p); const tx = (n) => d.vinculos.find((v) => v.nome === n).taxOverride;
  ok(tx('Hospital A') === 11.5 && tx('Hospital B') === 11.5, 'os dois ficaram com 11,5%');
  ok(tx('Hospital Central') === null && Number(d.taxRateGeral) === 20 && tx('Hospital São Lucas') === 15, 'o imposto dos hospitais de antes não mudou');
  const v3 = await novo(p, 'Hospital C', '9'); ok(v3 === '11,5', 'dá para mudar na hora'); const v4 = await novo(p, 'Hospital D', ''); ok(v4 === '9', 'e o novo valor passa a valer (' + v4 + ')');
  // hospital antigo mostra o imposto dele, não o padrão novo
  await abre(p); await p.evaluate(() => [...document.querySelectorAll('#lancar-sheet [data-local]')].find((b) => /Hospital Central/.test(b.innerText) || b.dataset.local === 'v3').click()); await p.waitForTimeout(400);
  if (await p.locator('#lz-pag').count()) { await p.click('#lz-pag'); await p.waitForTimeout(400); } else { await p.click('.lz-dias .hj'); await p.click('#lz-ir'); await p.waitForTimeout(400); }
  const c = await p.inputValue('#lz-taxa'); ok(c === '20', 'hospital de antes continua mostrando 20% (' + c + ')');
  ok(erros.length === 0, 'sem erro ' + erros.join('; ')); await ctx.close();
  // todos os hospitais com a mesma porcentagem: ela já é o padrão
  const B = await abrirApp(nav, s.url, { mexer: (d) => { d.shifts = []; } }); const q = await novo(B.p, 'Hospital E', ''); ok(q === '15', 'quem já tem todos com 15% começa com 15% (' + q + ')'); await B.ctx.close();
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
