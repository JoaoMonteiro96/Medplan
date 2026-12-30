// Apagar cargo fixo em Recebimentos (30/12/2026, vídeo do João): com "1 mês depois", o que cai em dezembro é o salário de novembro.
// Apagar em dezembro encerrava o cargo a partir de dezembro e a linha continuava. Agora a pergunta diz o mês e a linha tocada some.
// Uso: node ferramentas/testes/apagar-cargo.cjs [fotos]   (fotos em ferramentas/saida/apagar-cargo)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { RAIZ, servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'apagar-cargo');
const base = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas', 'dados', 'teste.json'), 'utf8'));
base.shifts = []; base.oneOffIncomes = []; base.cotacoes = {}; base.investments = [];
base.vinculos = [{ id: 'c9', nome: 'Coordenação Clínica Sul', cor: '#FACC15', tipo: 'mensal', forma: 'socio', taxSocio: 15, valorMensal: 4200, diaRecebimento: 10, prazoMeses: 1, startMonth: '2026-10', recebidoMonths: { '2026-10': true } },
  { id: 'c8', nome: 'Diarismo Clínica Sul', cor: '#2563EB', tipo: 'mensal', forma: 'pj', valorMensal: 9000, diaRecebimento: 5, prazoMeses: 0, startMonth: '2026-12', recebidoMonths: {} }];
base.extraRecurringIncomes = [{ id: 'e1', description: 'Aluguel sala', amount: 1000, diaRecebimento: 3, prazoMeses: 1, startMonth: '2026-10', recebidoMonths: { '2026-10': true } }];
let ruins = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ruins++; };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch();
  for (const [W, tema] of [[412, 'claro'], [344, 'escuro'], [690, 'claro'], [1440, 'claro']]) {
    const d = JSON.parse(JSON.stringify(base)); d.contab = { ...(d.contab || {}), modoApp: W >= 1100 ? 'simples' : 'completo' };
    const ctx = await nav.newContext({ viewport: { width: W, height: 915 }, isMobile: W < 721, hasTouch: W < 721, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await ctx.addInitScript(([d, t]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-resumo-visto', '2026-12'); localStorage.setItem('mediplan-retro-visto', '2026-completo'); localStorage.setItem('mediplan-ja-entrou', '1'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('dialog', (x) => { erros.push('caixa do navegador: ' + x.message()); x.dismiss(); });
    await p.clock.install({ time: new Date(2026, 11, 30, 12) }); await p.goto(s.url); await p.waitForTimeout(3200);
    await p.addStyleTag({ content: '#splash{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}' });
    if (W < 1100) { await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(600); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test(x.textContent.trim())); b && b.click(); }); }
    else await p.evaluate(() => document.querySelector('.dsb [data-tab="faturamento"]').click());
    await p.waitForTimeout(1300);
    const L = W + ' ' + tema, tem = (n) => p.evaluate((n) => [...document.querySelectorAll('#fat-plantoes .pl-it')].filter((x) => x.innerText.includes(n)).length, n);
    const dados = async () => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
    const abrir = async (n) => { await p.evaluate((n) => [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => x.innerText.includes(n)).querySelector('.pl-t').click(), n); await p.waitForTimeout(400); await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .fz-del')].find((b) => b.offsetParent).click()); await p.waitForTimeout(500); return p.evaluate(() => [...document.querySelectorAll('#apagar-cargo .apd-op b')].map((x) => x.textContent)); };
    const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(500); };
    const N = 'Coordenação Clínica Sul', cg = (d, id) => d.vinculos.find((v) => v.id === (id || 'c9'));
    ok(await tem(N) === 1 && /salário de novembro/.test(await p.innerText('#fat-plantoes')), `${L}: o salário de novembro aparece em dezembro, com o mês escrito`);
    let o = await abrir(N); ok(o.join('|') === 'Só o salário de novembro|De novembro em diante|O cargo inteiro', `${L}: a pergunta diz o mês (${o.join(' | ')})`);
    const fora = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('#apagar-cargo b, #apagar-cargo small')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent)]);
    ok(fora.length === 1 && fora[0] === 0, `${L}: nada cortado na pergunta ${fora.join(' ')}`);
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `${W}-${tema}.png`) });
    await p.click('[data-apagar="diante"]'); let dd = await dados(); ok(await tem(N) === 0 && cg(dd).endMonth === '2026-10' && cg(dd).recebidoMonths['2026-10'], `${L}: de novembro em diante: some da tela e outubro fica`);
    await desfazer(); dd = await dados(); ok(await tem(N) === 1 && !cg(dd).endMonth, `${L}: Desfazer volta`);
    await abrir(N); await p.click('[data-apagar="um"]'); dd = await dados(); ok(await tem(N) === 0 && cg(dd).semMes['2026-11'] && !cg(dd).endMonth, `${L}: só novembro: some da tela e o cargo continua`);
    await p.evaluate(() => { const b = document.querySelector('[aria-label="Próximo mês"], [aria-label="Mês seguinte"]'); b && b.click(); }); await p.waitForTimeout(900); ok(await tem(N) === 1, `${L}: o salário de dezembro continua em janeiro`);
    await p.evaluate(() => { const b = document.querySelector('[aria-label="Mês anterior"]'); b && b.click(); }); await p.waitForTimeout(700);
    await desfazer(); dd = await dados(); if (cg(dd).semMes) { ok(true, `${L}: (o aviso já tinha saído)`); }
    // receita de todo mês
    o = await abrir('Aluguel sala'); ok(o[0] === 'Só a de novembro' && o.length === 3, `${L}: receita de todo mês pergunta igual (${o.join(' | ')})`);
    await p.click('[data-apagar="diante"]'); dd = await dados(); ok(await tem('Aluguel sala') === 0 && dd.extraRecurringIncomes[0].endMonth === '2026-10', `${L}: receita some da tela`);
    // cargo no primeiro mês: sem "em diante"; apagar tudo
    o = await abrir('Diarismo Clínica Sul'); ok(o.join('|') === 'Só o salário de dezembro|O cargo inteiro', `${L}: primeiro mês (${o.join(' | ')})`);
    await p.click('[data-apagar="tudo"]'); dd = await dados(); ok(!cg(dd, 'c8') && await tem('Diarismo Clínica Sul') === 0, `${L}: o cargo inteiro some`);
    await desfazer(); dd = await dados(); ok(!!cg(dd, 'c8'), `${L}: Desfazer traz o cargo de volta`);
    // mudar o prazo diz em que mês cai
    await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => x.innerText.includes('Diarismo Clínica Sul')).querySelector('.pl-t').click()); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#fat-plantoes [data-ve="cai"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pz-b')].find((b) => /\+3/.test(b.textContent)).click()); await p.waitForTimeout(200);
    await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes button')].find((b) => /Salvar alterações/.test(b.textContent)).click()); await p.waitForTimeout(500);
    const av = await p.evaluate(() => (document.querySelector('.aviso') || {}).innerText || ''); ok(/Dezembro cai em março/.test(av) && /Desfazer/.test(av) && await p.evaluate(() => [...document.querySelectorAll('.aviso *')].every((x) => x.scrollHeight <= x.clientHeight + 2 || !x.clientHeight)), `${L}: o aviso diz em que mês cai (${av.replace(/\s+/g, ' ')})`);
    if (FOTOS) await p.screenshot({ path: path.join(DIR, `${W}-${tema}-aviso.png`) });
    ok(!erros.length, `${L}: sem erro ${erros.slice(0, 2).join(' | ')}`); await ctx.close();
  }
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})();
