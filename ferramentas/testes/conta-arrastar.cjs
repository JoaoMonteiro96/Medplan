// Contas (13/12/2026): arrastar a conta para a esquerda mostra "Apagar"; arrastar até o fim apaga direto.
// Sempre com Desfazer. Conta de todo mês para a partir do mês aberto (os meses de antes continuam).
// No computador não há o gesto (o lápis continua). Tocar no nome continua abrindo a edição.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 915 });
  await irPara(p, 'despesas'); await p.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(p);
  const linha = (nome) => p.evaluate((n) => { const e = document.querySelector(`#exp-list .xl-arr[data-arr="${n}"] .xl-arr-f`); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.right - 60, y: r.top + r.height / 2, w: r.width }; }, nome);
  const arrastar = async (nome, dist, passos = 12) => {
    await linha(nome); await p.waitForTimeout(250); const b = await linha(nome); if (!b) return false;
    const tp = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: b.y }] });
    await tp('touchStart', b.x); for (let i = 1; i <= passos; i++) { await tp('touchMove', b.x - (dist * i) / passos); await p.waitForTimeout(16); } await tp('touchEnd'); await p.waitForTimeout(450); return true;
  };
  const tem = (nome) => p.evaluate((n) => !!document.querySelector(`#exp-list .xl-row[data-exp="${n}"]`), nome);
  const aviso = () => p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(500); };
  const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));

  // 1) arrastar um pouco mostra o Apagar; tocar nele apaga, com Desfazer
  ok(await tem('Internet'), 'conta Internet não está na lista');
  ok(await arrastar('Internet', 120), 'linha arrastável não encontrada');
  const aberto = await p.evaluate(() => { const f = document.querySelector('#exp-list .xl-arr[data-arr="Internet"] .xl-arr-f'); return f ? Math.round(new DOMMatrix(getComputedStyle(f).transform).m41) : 0; });
  ok(aberto === -88, 'arrastar um pouco não deixou o Apagar à mostra (deslocou ' + aberto + ')');
  if (process.argv[2] === 'fotos') await p.screenshot({ path: 'ferramentas/saida/conta-arrastar-1.png' });
  await p.evaluate(() => document.querySelector('#exp-list .xl-arr[data-arr="Internet"] .xl-arr-del').click()); await p.waitForTimeout(700);
  ok(!(await tem('Internet')), 'tocar em Apagar não apagou');
  ok(/Internet apagada/.test(await aviso()) && /Desfazer/.test(await aviso()), 'sem aviso com Desfazer: ' + (await aviso()));
  if (process.argv[2] === 'fotos') await p.screenshot({ path: 'ferramentas/saida/conta-arrastar-2.png' });
  await desfazer();
  ok(await tem('Internet'), 'Desfazer não trouxe a conta de volta');

  // 2) arrastar até o fim NÃO apaga: a linha anda só o tamanho do botão; conta de todo mês só para a partir deste mês
  const antes = (await dados()).recurringExpenses.find((r) => r.description === 'Escola');
  ok(antes && !antes.endMonth, 'Escola devia estar ativa');
  ok(await tem('Escola'), 'conta Escola não está na lista'); await arrastar('Escola', 300, 14); await p.waitForTimeout(500);
  ok(await tem('Escola'), 'arrastar até o fim não devia apagar direto');
  const m2 = await p.evaluate(() => { const a = document.querySelector('#exp-list .xl-arr[data-arr="Escola"]'), f = a.querySelector('.xl-arr-f'), b = a.querySelector('.xl-arr-del'); return { dx: Math.round(new DOMMatrix(getComputedStyle(f).transform).m41), w: Math.round(b.getBoundingClientRect().width), vis: getComputedStyle(b).visibility }; });
  ok(m2.dx === -88 && m2.w === 88 && m2.vis === 'visible', 'aberta, a linha devia andar só os 88 px do botão vermelho: ' + JSON.stringify(m2));
  // com a linha no lugar o vermelho não aparece (nem uma risca entre as contas)
  ok(await p.evaluate(() => [...document.querySelectorAll('#exp-list .xl-arr:not(.ab) .xl-arr-del')].every((b) => getComputedStyle(b).visibility === 'hidden')), 'o vermelho do Apagar aparece com a linha fechada');
  // tocar fora fecha a linha aberta
  await p.evaluate(() => document.querySelector('.card-title, h2, h3').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(350);
  ok(await p.evaluate(() => !document.querySelector('#exp-list .xl-arr[data-arr="Escola"]').classList.contains('ab')), 'tocar fora não fechou a linha');
  await arrastar('Escola', 300, 14); await p.evaluate(() => document.querySelector('#exp-list .xl-arr[data-arr="Escola"] .xl-arr-del').click()); await p.waitForTimeout(700);
  ok(!(await tem('Escola')), 'tocar em Apagar não tirou a conta do mês');
  const depois = (await dados()).recurringExpenses.find((r) => r.description === 'Escola');
  ok(depois && !!depois.endMonth, 'conta de todo mês devia parar a partir deste mês, sem apagar os anteriores: ' + JSON.stringify(depois && depois.endMonth));
  ok(/Escola: parada a partir de/.test(await aviso()), 'aviso da conta de todo mês: ' + (await aviso()));
  await desfazer();
  ok(await tem('Escola'), 'Desfazer não trouxe a Escola');
  ok(!((await dados()).recurringExpenses.find((r) => r.description === 'Escola') || {}).endMonth, 'Desfazer não reativou a Escola');

  // 3) arrasto curto volta; arrasto para baixo não abre
  await arrastar('Internet', 30);
  const voltou = await p.evaluate(() => { const f = document.querySelector('#exp-list .xl-arr[data-arr="Internet"] .xl-arr-f'); return f ? Math.round(new DOMMatrix(getComputedStyle(f).transform).m41) : 0; });
  ok(voltou === 0, 'arrasto curto devia voltar ao lugar (ficou em ' + voltou + ')');

  // 4) tocar no nome continua abrindo a edição
  await p.evaluate(() => { const t = document.querySelector('#exp-list .xl-row[data-exp="Internet"] .xl-title'); t.scrollIntoView({ block: 'center' }); t.click(); }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.querySelector('#exp-list .xl-edit')), 'tocar no nome não abriu a edição');
  ok((await sobra(p)) <= 0, 'algo saiu da tela para o lado');
  ok(erros.length === 0, 'erros na página: ' + erros.join(' | '));
  await ctx.close();

  // 5) no computador não há o gesto
  const d = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: 1 });
  await irPara(d.p, 'despesas'); await d.p.waitForTimeout(500);
  ok((await d.p.evaluate(() => document.querySelectorAll('#exp-list .xl-arr').length)) === 0, 'o gesto não devia existir no computador');
  ok((await d.p.evaluate(() => document.querySelectorAll('#exp-list .xl-row[data-exp]').length)) > 0, 'lista de contas vazia no computador');
  ok(d.erros.length === 0, 'erros no computador: ' + d.erros.join(' | '));
  await d.ctx.close();

  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: arrastar a conta para o lado apaga, com Desfazer.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
