// Nova despesa (19/12/2026, pedido do João): só as categorias principais à vista (as mais usadas primeiro) e "Mais";
// sem a caixa "Dedutível no imposto de renda": o selo IR aparece sozinho (saúde e educação) e, tocado, explica;
// anexar recibo e importar a fatura do cartão ficam juntos no fim do cadastro.
// Aceita "fotos" (salva em ferramentas/saida/despesa).
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv[2] === 'fotos';
  const foto = async (p, n) => { if (fotos) await p.screenshot({ path: `ferramentas/saida/despesa/${n}.png` }); };
  const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
  const abrirForm = async (p) => { await p.evaluate(() => { const b = [...document.querySelectorAll('#desp-form .desp-bts button')].find((x) => /Nova despesa/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(500); };
  const cats = (p) => p.evaluate(() => [...document.querySelectorAll('#desp-cats .cat-btn')].map((b) => b.id === 'cat-mais' ? '+' : b.dataset.cat));
  const escrever = async (p, txt, valor) => { await p.fill('#desp-form input[placeholder^="Ex:"]', txt); if (valor) { await p.click('#desp-form .form-grid .field:nth-child(2) input'); await p.keyboard.type(valor); } await p.waitForTimeout(250); };
  const salvar = async (p) => { await p.evaluate(() => { const b = [...document.querySelectorAll('#desp-form button')].find((x) => /Salvar despesa/.test(x.innerText)); b.click(); }); await p.waitForTimeout(600); };
  const chipLinha = (p, nome) => p.evaluate((n) => !!document.querySelector(`#exp-list .xl-row[data-exp="${n}"] .ir-chip`), nome);

  for (const [largura, altura, tema] of [[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema });
    const tag = `${largura}${tema === 'escuro' ? 'e' : ''}`;
    await irPara(p, 'despesas'); await p.waitForTimeout(500);
    await abrirForm(p);
    // 0) gasto só deste mês nasce com o vencimento de hoje (19/12/2026; antes vinha sempre dia 5)
    await p.evaluate(() => [...document.querySelectorAll('#desp-form .seg-btn')].find((x) => /Só este mês/.test(x.textContent)).click()); await p.waitForTimeout(250);
    const venc = await p.evaluate(() => { const i = document.querySelector('#desp-form input[type=date]'); const h = new Date(); return { v: i && i.value, hoje: `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}` }; });
    ok(venc.v === venc.hoje, `${tag}: vencimento do gasto pontual devia ser hoje (${venc.hoje}): ${venc.v}`);
    await p.evaluate(() => [...document.querySelectorAll('#desp-form .seg-btn')].find((x) => /Todo mês/.test(x.textContent)).click()); await p.waitForTimeout(200);

    // 1) categorias: 7 + Mais, as usadas primeiro, sem a caixa do IR
    let c = await cats(p);
    ok(c.length === 8 && c[7] === '+', `${tag}: devia mostrar 7 categorias e o Mais: ${c}`);
    ok(c.slice(0, 4).every((x) => ['moradia', 'educacao', 'saude', 'cartao', 'mercado'].includes(x)), `${tag}: as mais usadas deviam vir primeiro: ${c}`);
    ok(!(await p.$('#desp-form .ct-check')), `${tag}: a caixa "Dedutível" ainda aparece`);
    ok(!(await p.$('#desp-ir')), `${tag}: selo IR sem categoria de saúde ou educação`);
    ok(!/Dedut/i.test(await p.evaluate(() => document.querySelector('#desp-form').innerText)), `${tag}: ainda fala em dedutível`);
    ok(await sobra(p) <= 1, `${tag}: a tela sai para o lado`);
    await foto(p, `${tag}-1-form`);

    // 2) categoria fora das principais, achada pelo nome, aparece marcada
    await escrever(p, 'Ração do cachorro');
    c = await cats(p);
    ok(c.length === 8 && c.includes('pets'), `${tag}: Pets devia aparecer marcada: ${c}`);
    ok(await p.evaluate(() => document.querySelector('#desp-cats [data-cat="pets"]').classList.contains('active')), `${tag}: Pets não ficou marcada`);

    // 3) Mais abre todas e fecha
    await p.click('#cat-mais'); await p.waitForTimeout(200);
    c = await cats(p);
    ok(c.length === 22 && new Set(c).size === 22 && c.includes('outros'), `${tag}: Mais devia mostrar todas: ${c.length}`);
    ok((await p.evaluate(() => document.querySelector('#cat-mais').innerText.trim())) === 'Menos', `${tag}: botão devia virar Menos`);
    await foto(p, `${tag}-2-mais`);
    await p.click('#cat-mais'); await p.waitForTimeout(200);
    ok((await cats(p)).length === 8, `${tag}: Menos não fechou`);

    // 4) saúde marca o IR sozinho; o selo explica
    // 22/12/2026: remédio é saúde mas não desconta no IR; dentista desconta
    await escrever(p, 'Farmácia');
    ok(!(await p.$('#desp-ir')), `${tag}: Farmácia não devia mostrar o selo IR (remédio não desconta)`);
    await escrever(p, 'Dentista', '8990');
    ok(!!(await p.$('#desp-ir')), `${tag}: Dentista devia mostrar o selo IR`);
    await foto(p, `${tag}-3-ir`);
    await p.click('#desp-ir'); await p.waitForTimeout(450);
    const txt = await p.evaluate(() => { const e = document.querySelector('#ir-sheet'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/Conta no imposto de renda/.test(txt) && /saúde/.test(txt) && /Não contar este/.test(txt) && /Entendi/.test(txt), `${tag}: janela do IR: ${txt}`);
    ok(await sobra(p) <= 1, `${tag}: a janela do IR sai para o lado`);
    await foto(p, `${tag}-4-janela`);
    await p.click('#ir-ok'); await p.waitForTimeout(450);
    ok(!(await p.$('#ir-sheet')), `${tag}: Entendi não fechou`);
    await salvar(p);
    let d = await dados(p);
    const far = d.recurringExpenses.find((r) => r.description === 'Dentista');
    ok(far && far.category === 'saude' && far.dedutivel === undefined, `${tag}: Dentista devia ficar sem marca gravada (IR automático): ${JSON.stringify(far)}`);
    if (largura < 1100) await p.evaluate(() => { const g = document.querySelector('#exp-list'); if (g) g.scrollIntoView({ block: 'start' }); });
    ok(await chipLinha(p, 'Dentista'), `${tag}: Dentista sem o selo IR na lista`);
    ok(!(await chipLinha(p, 'Internet')), `${tag}: Internet com selo IR`);
    await p.waitForTimeout(300); await foto(p, `${tag}-5-lista`);

    // 5) selo da lista: explica e tira, com Desfazer
    if (falhas.length) { console.log('FALHAS (parou):\n- ' + falhas.join('\n- ')); console.log(await p.evaluate(() => [...document.querySelectorAll('.xl-row')].map((r) => r.dataset.exp + ':' + !!r.querySelector('.ir-chip')))); process.exit(1); }
    await p.evaluate(() => document.querySelector('#exp-list .xl-row[data-exp="Dentista"] .ir-chip').click()); await p.waitForTimeout(450);
    ok(!!(await p.$('#ir-sheet')) && !(await p.$('.xl-edit')), `${tag}: tocar no selo devia abrir só a explicação`);
    await p.click('#ir-trocar'); await p.waitForTimeout(500);
    ok(!(await chipLinha(p, 'Dentista')), `${tag}: "Não contar este" não tirou o selo`);
    const av = await p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/Dentista não conta mais no IR/.test(av) && /Desfazer/.test(av), `${tag}: aviso: ${av}`);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(500);
    ok(await chipLinha(p, 'Dentista'), `${tag}: Desfazer não devolveu o selo`);

    // 6) na edição: IR cinza em gasto comum, tocar marca
    await p.evaluate(() => document.querySelector('#exp-list .xl-row[data-exp="Internet"] .xl-title').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const e = document.querySelector('.xl-edit .ir-chip'); return !!e && e.classList.contains('off') && !document.querySelector('.xl-edit .ct-check'); }), `${tag}: edição devia ter o IR cinza e nenhuma caixa`);
    await foto(p, `${tag}-6-editar`);
    await p.evaluate(() => document.querySelector('.xl-edit .ir-chip').click()); await p.waitForTimeout(450);
    ok(/Não conta no imposto de renda/.test(await p.evaluate(() => document.querySelector('#ir-sheet').innerText)), `${tag}: janela do IR cinza`);
    await p.click('#ir-trocar'); await p.waitForTimeout(450);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.xl-edit button')].find((x) => /^Salvar/.test(x.innerText.trim())); b.click(); }); await p.waitForTimeout(600);
    ok(await chipLinha(p, 'Internet'), `${tag}: Internet marcado à mão devia ganhar o selo`);

    // 7) importar a fatura do cartão a partir do cadastro
    await abrirForm(p);
    ok(!!(await p.$('#desp-fatura')) && !!(await p.$('#desp-form .anx-add')), `${tag}: faltou anexar ou importar fatura no cadastro`);
    await p.click('#desp-fatura'); await p.waitForTimeout(1800);
    const imp = await p.evaluate(() => { const e = document.querySelector('.choice.on'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/Fatura do cartão/.test(imp), `${tag}: devia abrir o Importar já na fatura do cartão: ${imp}`);
    await foto(p, `${tag}-7-fatura`);
    ok(erros.length === 0, `${tag}: erros: ${erros.join(' | ')}`);
    await ctx.close();
  }

  // modo Simples: também importa a fatura por aqui
  { const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 915, cenario: 'simples' });
    await irPara(p, 'despesas'); await p.waitForTimeout(500); await abrirForm(p);
    ok(!!(await p.$('#desp-fatura')), 'simples: sem importar fatura');
    await p.click('#desp-fatura'); await p.waitForTimeout(1800);
    ok(/Fatura do cartão/.test(await p.evaluate(() => { const e = document.querySelector('.choice.on'); return e ? e.innerText : ''; })), 'simples: não abriu a fatura');
    await foto(p, 'simples-fatura');
    ok(erros.length === 0, 'simples: erros: ' + erros.join(' | '));
    await ctx.close(); }

  await nav.close(); s.fechar && s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: Nova despesa com categorias principais, selo IR e fatura do cartão.');
})().catch((e) => { console.error(e); process.exit(1); });
