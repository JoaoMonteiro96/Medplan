// Recebimentos numa lista só, separada por tipo (30/12/2026, pedido do João): Plantões, Cargo fixo, Receita extra e Dividendos, cada tipo com o seu total.
// Cada hospital é uma linha com o total do mês e o "Recebi" do total; a linha abre e mostra cada plantão, com o Recebi de cada um.
// Uso: node ferramentas/testes/recebimentos-tipos.cjs [fotos]   (fotos em ferramentas/saida/recebimentos)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { RAIZ, servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'recebimentos');
const hoje = new Date(), pad = (n) => String(n).padStart(2, '0'), Y = hoje.getFullYear(), M = hoje.getMonth() + 1;
const mk = Y + '-' + pad(M), ant = M === 1 ? (Y - 1) + '-12' : Y + '-' + pad(M - 1), ult = new Date(Y, M, 0).getDate();
// o dia "atrasado" é sempre 6 dias antes de hoje (ou do mês passado, no começo do mês) e o "vai cair" é o último dia do mês
const atr = new Date(hoje); atr.setDate(atr.getDate() - 6); const ATR = atr.getFullYear() + '-' + pad(atr.getMonth() + 1) + '-' + pad(atr.getDate());
const base = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas', 'dados', 'teste.json'), 'utf8'));
base.vinculos = base.vinculos.filter((v) => v.id !== 'v1');
const v2 = base.vinculos.find((v) => v.id === 'v2'); v2.startMonth = mk; v2.recebidoMonths = { [mk]: true }; v2.diaRecebimento = 1;
let n = 0; const pl = (vid, dia, gross, pay, rec, per) => ({ id: 'x' + (n++), vinculoId: vid, date: dia, gross, hours: 12, periodo: per || 'SD', recebido: !!rec, prazoDias: 0, payDate: pay });
base.shifts = [
  ...[3, 7, 12, 18, 24].map((x) => pl('v3', ant + '-' + pad(x), 1600, mk + '-01', 1)),
  ...[1, 2, 3].map((x, i) => pl('v3', ant + '-' + pad(25 + x), 1600, ATR, 0, i === 1 ? 'SN' : 'SD')),
  ...[1, 5, 9, 14, 20, 27].map((x) => pl('v5', ant + '-' + pad(x), 1400, mk + '-01', 1, 'SN')),
  ...[2, 6, 10, 13].map((x) => pl('v5', ant + '-' + pad(x), 1400, mk + '-' + pad(ult), 0, 'SN')),
  ...[4, 8, 11, 15, 19].map((x) => pl('v4', ant + '-' + pad(x), 1800, mk + '-' + pad(ult), 0)),
];
base.oneOffIncomes = [{ id: 'o1', description: 'Pix de um amigo', amount: 500, date: mk + '-01', recebido: true }];
base.extraRecurringIncomes = []; base.cotacoes = {};
base.investments = [{ id: 'i1', description: 'HGLG11', category: 'FII', date: ant + '-02', tipo: 'compra', qty: 170, price: 160, amount: 27200 }];
let ruins = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ruins++; };
(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch();
  for (const [W, tema] of [[412, 'claro'], [344, 'escuro'], [768, 'claro'], [1440, 'claro']]) {
    const L = W + ' ' + tema, d = JSON.parse(JSON.stringify(base)); if (W >= 1100) d.contab = { ...(d.contab || {}), modoApp: 'simples' }; // no computador, a lista é a do modo Simples (o Completo tem a tabela)
    const ctx = await nav.newContext({ viewport: { width: W, height: W > 1000 ? 1000 : 915 }, isMobile: W < 721, hasTouch: W < 721, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => (/functions\/v1\/proventos/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: [{ data_com: ant + '-28', pagamento: mk + '-01', valor: 1.1, tipo: 'RENDIMENTO' }] }) }) : r.abort()));
    await ctx.addInitScript(([d, t]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-guia', 'antigo'); const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4) + '-completo'); localStorage.setItem('mediplan-ja-entrou', '1'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForTimeout(3200);
    await p.addStyleTag({ content: '#splash{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}' });
    if (W < 1100) { await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(600); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Recebimentos/.test(x.textContent.trim())); b && b.click(); }); }
    else await p.evaluate(() => { const b = document.querySelector('.dsb [data-tab="faturamento"]'); b && b.click(); });
    await p.waitForTimeout(1500);
    const dados = async () => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
    const rec = (d, v) => d.shifts.filter((x) => x.vinculoId === v && x.recebido).length;
    const linhaDe = (nome) => p.evaluate((nome) => { const e = document.querySelector(`#fat-plantoes .pl-it[data-grupo="${nome}"]`); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, nome);
    const foto = async (nome) => { if (!FOTOS) return; await p.evaluate(() => { const e = document.querySelector('#fat-plantoes'); e && e.scrollIntoView({ block: 'start' }); scrollBy(0, -150); }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(DIR, `${W}-${tema}-${nome}.png`) }); };
    // 1) os quatro tipos, cada um com o total
    const secs = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .rc-sec-h')].map((x) => x.innerText.replace(/\s+/g, ' ')));
    ok(secs.length === 4 && /^Plantões · 23 R\$\s30\.430/.test(secs[0]) && /^Cargo fixo R\$\s14\.450/.test(secs[1]) && /^Receita extra R\$\s500/.test(secs[2]) && /^Dividendos R\$\s187/.test(secs[3]), `${L}: Plantões, Cargo fixo, Receita extra e Dividendos, com os totais (${secs.join(' | ')})`);
    ok(!(await p.locator('#fat-plantoes .fg, #gaveta-todo-mes, #fat-plantoes .pl-chips').count()), `${L}: sem gavetas e sem o filtro por hospital`);
    // 2) o hospital numa linha só: quantos caíram, quanto falta e o atraso
    let hc = await linhaDe('Hospital Central');
    ok(/5 de 8 recebidos/.test(hc) && /falta R\$\s4\.080/.test(hc) && /atrasado desde/.test(hc) && /R\$\s10\.880,00/.test(hc) && /Cobrar/.test(hc) && /Recebi/.test(hc), `${L}: Hospital Central numa linha com o total (${hc})`);
    const hsl = await linhaDe('Hospital São Lucas'); ok(/5 plantões · cai /.test(hsl) && /R\$\s7\.650,00/.test(hsl), `${L}: Hospital São Lucas, nada recebido ainda (${hsl})`);
    const ordem = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes [data-sec="pl"] .pl-it')].map((x) => x.dataset.grupo)); ok(ordem[0] === 'Hospital Central', `${L}: o atrasado vem primeiro (${ordem.join(', ')})`);
    await foto('1-fechada');
    // 3) abre e mostra cada plantão, com o Recebi de cada um
    await p.click('#fat-plantoes [data-abre-pl="Hospital Central"]'); await p.waitForTimeout(350);
    const partes = await p.evaluate(() => [...document.querySelectorAll('[data-partes="Hospital Central"] .pl-parte')].map((x) => x.innerText.replace(/\s+/g, ' ')));
    ok(partes.length === 8 && partes.filter((x) => /recebido/.test(x)).length === 5 && partes.filter((x) => /atrasado/.test(x) && /Recebi$/.test(x)).length === 3 && partes.some((x) => /SN/.test(x)), `${L}: aberto, os 8 plantões (5 recebidos, 3 com Recebi) (${partes.slice(4, 7).join(' | ')})`);
    const sob = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), cort = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes b, #fat-plantoes small, #fat-plantoes button')].filter((x) => x.offsetParent && x.children.length === 0 && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent));
    ok(sob === 0 && !cort.length, `${L}: nada sai para o lado e nenhum texto cortado ${cort.join(' | ')}`);
    await foto('2-aberta');
    // 4) Recebi de um plantão só
    await p.locator('[data-partes="Hospital Central"] .pl-rb').first().click(); let dd = await dados();
    hc = await linhaDe('Hospital Central'); ok(rec(dd, 'v3') === 6 && /6 de 8 recebidos/.test(hc) && /falta R\$\s2\.720/.test(hc), `${L}: Recebi de um plantão marca só ele (${hc})`);
    // 5) Recebi do total: marca o que falta; Desfazer volta
    await p.evaluate(() => document.querySelector('#fat-plantoes .pl-it[data-grupo="Hospital Central"] > .pl-rb').click()); dd = await dados();
    hc = await linhaDe('Hospital Central'); ok(rec(dd, 'v3') === 8 && /8 plantões/.test(hc) && /recebido/.test(hc) && !/Cobrar/.test(hc), `${L}: Recebi do total marca os que faltavam (${hc})`);
    const desf = await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); if (b) { b.click(); return true; } return false; }); dd = await dados();
    ok(desf && rec(dd, 'v3') === 6, `${L}: Desfazer volta os dois (${rec(dd, 'v3')} recebidos)`);
    // 6) Recebi do total num hospital que ainda vai pagar: os 5 de uma vez
    await p.evaluate(() => document.querySelector('#fat-plantoes .pl-it[data-grupo="Hospital São Lucas"] > .pl-rb').click()); dd = await dados();
    ok(rec(dd, 'v4') === 5, `${L}: Recebi do total em Hospital São Lucas marca os 5`);
    // 7) cargo, receita extra e dividendo no mesmo formato
    const outras = await p.evaluate(() => ['cg', 'ex', 'dv'].map((k) => [...document.querySelectorAll(`#fat-plantoes [data-sec="${k}"] .pl-it`)].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' / ')));
    ok(/Diarismo Clínica Sul dia 1 R\$\s14\.450,00 recebido/.test(outras[0]) && /Pix de um amigo \d\d\/\d\d R\$\s500,00 recebido/.test(outras[1]) && /Dividendos \d\d\/\d\d · HGLG11 R\$\s187,00 recebido/.test(outras[2]), `${L}: cargo, receita extra e dividendo em linhas iguais (${outras.join(' | ')})`);
    // 8) pé: Adicionar e Hospitais e cargos (todos os lugares, para editar)
    ok(await p.locator('#fz-adicionar').count() === 1 && /^Adicionar$/.test((await p.innerText('#fz-adicionar')).trim()), `${L}: botão Adicionar`);
    await p.click('#rc-lugares'); await p.waitForTimeout(300);
    const lug = await p.evaluate(() => [...document.querySelectorAll('.rc-pe .fz-out b')].map((x) => x.textContent)); ok(['Diarismo Clínica Sul', 'Hospital Central', 'Hospital São Lucas', 'UPA Norte'].every((x) => lug.includes(x)), `${L}: "Hospitais e cargos" lista todos (${lug.join(', ')})`);
    await foto('3-lugares');
    ok(!erros.length, `${L}: sem erro na página ${erros.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})();
