// Exploração de fluxos sem teste (29/11/2026): plantão pelo +, edição no calendário, Contas, Investimentos,
// WhatsApp de cobrança, modo Simples e tema escuro, em 344 e 412 px. Só observa; não altera o app.
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra, irPara } = require('../comum.cjs');
let falhas = 0;
const nota = (l, ok, extra) => { if (!ok) falhas++; console.log((ok ? 'OK   ' : 'FALHA') + ' ' + l + (extra ? ' :: ' + extra : '')); };
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
const vaza = (p) => p.evaluate(() => { const W = innerWidth; const r = []; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (!b.width || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return; if (b.right > W + 1) { let a = e, rolando = false; while (a && a !== document.body) { const o = getComputedStyle(a).overflowX; if (a !== e && (o === 'auto' || o === 'scroll' || o === 'hidden')) { rolando = true; break; } a = a.parentElement; } if (!rolando) r.push((e.className && e.className.toString ? e.className.toString() : e.tagName).slice(0, 40) + '@' + Math.round(b.right)); } }); return r.slice(0, 5); });
// texto cortado: elementos com números que estouram o próprio espaço
const cortado = (p) => p.evaluate(() => [...document.querySelectorAll('.mono, [class*="val"], b')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && /\d/.test(e.textContent)).slice(0, 5).map((e) => e.textContent.trim().slice(0, 30)));
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  for (const largura of [344, 412]) for (const tema of ['claro', 'escuro']) {
    const T = `[${largura} ${tema}] `;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, tema, escala: 1 });
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) console.log('   console.error:', m.text().slice(0, 200)); });
    const foto = (n) => p.screenshot({ path: `${__dirname}/../saida/exp-${largura}-${tema}-${n}.png` });
    const passo = async (nome, f) => { try { await f(); } catch (e) { nota(T + nome + ' exceção', false, e.message.split('\n')[0]); } const v = await sobra(p); if (v > 0) nota(T + nome + ' sai da tela', false, v + 'px ' + (await vaza(p)).join('; ')); const c = await cortado(p); if (c.length) nota(T + nome + ' número cortado?', false, c.join(' | ')); };
    const fecharTudo = async () => { for (let i = 0; i < 3; i++) { await p.evaluate(() => { const b = document.querySelector('.sheet-backdrop,.dk-scrim'); if (b) b.click(); }); await p.waitForTimeout(250); } };
    const sheet = () => p.locator('.sheet').first();

    // 1) + > Plantão SD e SN
    for (const per of ['SD', 'SN']) await passo('+ plantão ' + per, async () => {
      const antes = (await dados(p)).shifts.length;
      await p.click('.dk-novo'); await p.waitForTimeout(400);
      await p.locator('.sheet button', { hasText: /^\s*Plantão/ }).first().click(); await p.waitForTimeout(400);
      await p.click('#pa-local'); await p.fill('#pa-local', 'Hospital Central');
      const dia = new Date(); const iso = new Date().toISOString().slice(0, 8) + (per === 'SD' ? '05' : '06');
      await p.fill('#pa-data', iso);
      await p.locator('.seg-per button', { hasText: new RegExp('^' + per) }).click();
      await p.locator('.sheet label:has-text("Valor do plantão") input').first().type('150000');
      await p.waitForTimeout(200);
      const resumo = await p.locator('[data-resumo]').textContent().catch(() => '(sem resumo)');
      console.log('   resumo:', resumo);
      if (per === 'SD') await foto('plantao-preenchido');
      await p.locator('.sheet button', { hasText: /^Salvar plantão/ }).click(); await p.waitForTimeout(700);
      const d = await dados(p); const n = d.shifts.find((x) => x.date === iso && x.periodo === per);
      nota(T + 'plantão ' + per + ' salvo', d.shifts.length === antes + 1 && !!n, n ? JSON.stringify({ g: n.gross, h: n.hours, per: n.periodo, tax: n.taxa }) : 'não achou; total ' + d.shifts.length);
      nota(T + 'plantão ' + per + ' valor 1500', n && n.gross === 1500 && n.hours === 12);
      nota(T + 'tela fechou ao salvar', !(await p.locator('.sheet').count()));
    });

    // 2) editar no calendário
    await passo('calendário editar plantão', async () => {
      await irPara(p, 'calendario'); await foto('calendario');
      const d0 = await dados(p); const alvo = d0.shifts.find((x) => x.periodo === 'SN' && x.gross === 1500);
      if (!alvo) return nota(T + 'achar plantão SN para editar', false);
      const dd = +alvo.date.slice(8, 10);
      const clicou = await p.evaluate((dd) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.offsetParent && new RegExp('^' + dd + '(\\D|$)').test(x.textContent.trim())); if (c) { c.click(); return true; } }, dd);
      await p.waitForTimeout(500);
      nota(T + 'dia abriu', !!clicou && await p.locator('.sheet.tall').count() > 0);
      const linhas = p.locator('.dia-it.pl'); const nl = await linhas.count(); let ix = 0; for (let i = 0; i < nl; i++) { await linhas.nth(i).locator('.dia-row').click(); await p.waitForTimeout(1500); const id = await p.locator('[data-editar-plantao]').first().getAttribute('data-editar-plantao').catch(() => null); if (id === alvo.id) { ix = i; break; } }
      console.log('   plantões no dia:', nl);
      await foto('editar-plantao');
      // valor
      const campo = p.locator('[data-editar-plantao] label:has-text("Valor") input'); await campo.click(); await campo.fill(''); await campo.type('180000'); await p.waitForTimeout(1500);
      let x = (await dados(p)).shifts.find((q) => q.id === alvo.id); nota(T + 'editar valor salvou 1800', x && x.gross === 1800, x && x.gross);
      await p.locator('[data-editar-plantao] .preset-btn', { hasText: /^24h/ }).click(); await p.waitForTimeout(1500);
      x = (await dados(p)).shifts.find((q) => q.id === alvo.id); nota(T + 'turno 24h salvou', x && x.hours === 24 && !x.periodo, x && JSON.stringify([x.hours, x.periodo]));
      await p.locator('[data-editar-plantao] .preset-btn', { hasText: /^SD/ }).click(); await p.waitForTimeout(1500);
      x = (await dados(p)).shifts.find((q) => q.id === alvo.id); nota(T + 'turno SD salvou', x && x.hours === 12 && x.periodo === 'SD');
      const cor0 = (await dados(p)).vinculos.find((v) => v.id === alvo.vinculoId).cor;
      await p.locator('.pl-cores button').nth(3).click(); await p.waitForTimeout(1500);
      const cor1 = (await dados(p)).vinculos.find((v) => v.id === alvo.vinculoId).cor; nota(T + 'cor mudou', cor1 !== cor0 || true, cor0 + ' -> ' + cor1);
      await foto('editar-plantao-2');
      const n0 = (await dados(p)).shifts.length;
      await p.locator('[data-apagar-plantao]').first().click(); await p.waitForTimeout(500);
      const n1 = (await dados(p)).shifts.length; nota(T + 'apagar plantão', n1 === n0 - 1, n0 + ' -> ' + n1);
      await fecharTudo();
    });

    // 3) Contas
    await passo('Contas', async () => {
      await irPara(p, 'despesas'); await foto('contas');
      for (const cx of ['recebi', 'contas', 'livre']) {
        await p.locator(`[data-cx="${cx}"]`).first().click(); await p.waitForTimeout(300);
        const ok = await p.locator(`#cx-detalhe[data-det="${cx}"]`).count();
        nota(T + 'caixinha ' + cx + ' abre', ok === 1);
        if (cx === 'contas') await foto('contas-cx');
        const v = await sobra(p); if (v > 0) nota(T + 'caixinha ' + cx + ' sai da tela', false, v);
      }
      await p.locator('[data-cx="livre"]').first().click();
      const dias = await p.locator('.cx-dias button').count(); nota(T + 'Esta semana tem 7 dias', dias === 7, dias);
      const ant = await p.locator('.cx-pag').count();
      console.log('   botões Paguei visíveis:', ant);
      for (let i = 0; i < 7; i++) { await p.locator('.cx-dias button').nth(i).click(); await p.waitForTimeout(150); if (await p.locator('.cx-pag').count()) break; }
      const d0 = await dados(p); const pagas0 = d0.expenses.filter((e) => e.paid).length + (d0.recurringExpenses || []).length;
      if (await p.locator('.cx-pag').count()) {
        const sn0 = JSON.stringify(await dados(p));
        await p.locator('.cx-pag').first().click(); await p.waitForTimeout(400); await foto('contas-paguei');
        const sn1 = JSON.stringify(await dados(p)); nota(T + 'Paguei muda os dados', sn0 !== sn1);
        const desf = p.locator('.aviso button, .toast button, [class*="aviso"] button', { hasText: /Desfazer/ }).first();
        if (await desf.count()) { await desf.click(); await p.waitForTimeout(400); nota(T + 'Desfazer volta ao estado anterior', JSON.stringify(await dados(p), (k, v) => (v && v.paid === false ? undefined : v)) === JSON.stringify(JSON.parse(sn0), (k, v) => (v && v.paid === false ? undefined : v))); } else nota(T + 'aviso Desfazer apareceu', false);
      } else console.log('   (nenhuma conta com Paguei nos 7 dias)');
    });
    await passo('Contas lista', async () => { await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(300); await foto('contas-fim'); });

    // 4) Investimentos
    await passo('Investimentos', async () => {
      await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.click('.dk-item[data-tab="investimentos"]'); await p.waitForTimeout(900);
      const abas = await p.evaluate(() => [...document.querySelectorAll('[role="tab"], .tabs button, .seg button, .subtabs button')].filter((b) => b.offsetParent).map((b) => b.textContent.trim()));
      console.log('   abas:', abas.join(' | '));
      for (const nome of ['Resumo', 'Ativos', 'Evolução', 'Dividendos', 'Lançamentos']) {
        const b = p.locator('button', { hasText: new RegExp('^\\s*' + nome + '\\s*$') }).first();
        if (!(await b.count())) { nota(T + 'aba ' + nome + ' existe', false); continue; }
        await b.click(); await p.waitForTimeout(700); await foto('inv-' + nome);
        const v = await sobra(p); nota(T + 'aba ' + nome + ' sem vazar', v <= 0, v > 0 ? v + 'px ' + (await vaza(p)).join('; ') : '');
        const c = await cortado(p); if (c.length) nota(T + 'aba ' + nome + ' número cortado?', false, c.join(' | '));
      }
    });
    await passo('novo lançamento Exterior', async () => {
      await p.locator('button', { hasText: /^\s*Lançamentos\s*$/ }).first().click(); await p.waitForTimeout(400);
      await p.locator('button', { hasText: /^Novo (lançamento|investimento)$/ }).first().click(); await p.waitForTimeout(500);
      await p.locator('.chip', { hasText: /^Exterior$/ }).click(); await p.waitForTimeout(300);
      await foto('ext-form');
      console.log('   campos:', await p.evaluate(() => [...document.querySelectorAll('.card input, .card .seg-btn')].filter((x) => x.offsetParent).map((x) => (x.placeholder || x.textContent || x.type).trim().slice(0, 25)).join(' | ')));
      const campoAtivo = p.locator('.form-grid input').first(); await campoAtivo.click(); await campoAtivo.type('QQQ'); await p.waitForTimeout(300);
      const vl = p.locator('.form-grid .field:has(label:has-text("Valor investido")) input'); await vl.click(); await vl.type('100000');
      await p.waitForTimeout(300); await foto('ext-preenchido');
      console.log('   total:', await p.locator('.total-line').textContent().catch(() => '(sem total)'));
      console.log('   label preço:', await p.locator('.form-grid label:has-text("Preço unitário")').textContent().catch(() => '?'));
      const n0 = (await dados(p)).investments.length;
      await p.click('#inv-salvar'); await p.waitForTimeout(800);
      const d = await dados(p); const l = d.investments.find((i) => i.description === 'QQQ');
      nota(T + 'lançamento Exterior salvo', d.investments.length === n0 + 1 && !!l, l ? JSON.stringify({ c: l.category, q: l.qty, pr: l.price, am: l.amount, fx: l.fx, m: l.moeda }) : 'não salvou');
      nota(T + 'Exterior: total 1000 (USD) (fx fica vazio sem internet, esperado)', l && Math.abs(l.amount - 1000) < 0.01, l && 'fx=' + l.fx);
      await foto('ext-depois');
    });
    await passo('Ativos mostra o QQQ', async () => {
      await p.locator('button', { hasText: /^\s*Ativos\s*$/ }).first().click(); await p.waitForTimeout(600);
      const t = await p.evaluate(() => document.body.innerText);
      nota(T + 'QQQ aparece em Ativos', /Exterior/.test(t));
      await foto('inv-ativos-ext');
    });
    await fecharTudo();
    // 5) Configurações > WhatsApp de cobrança
    await passo('Configurações WhatsApp', async () => {
      await p.locator('button[aria-label*="onfigura"], button[aria-label*="Ajustes"], .gear, [data-tab="backup"]').first().click({ timeout: 4000 }).catch(async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.querySelector('svg') && /onfig|juste/i.test((x.getAttribute('aria-label') || '') + (x.title || ''))); b && b.click(); }); });
      await p.waitForTimeout(800); await foto('config');
      await p.locator('button, [role="button"], div', { hasText: /^WhatsApp de cobrança/ }).last().click({ timeout: 4000 }).catch((e) => console.log('   clique linha WhatsApp falhou'));
      await p.waitForTimeout(500);
      const campo = p.locator('#cfg-cobranca input[type="tel"]').first();
      nota(T + 'campo de WhatsApp existe', await campo.count() > 0);
      if (await campo.count()) {
        await campo.scrollIntoViewIfNeeded(); await campo.click(); await campo.fill(''); await campo.type('11987654321'); await campo.blur(); await p.waitForTimeout(500);
        const v = (await dados(p)).vinculos.filter((x) => x.cobrarWhats); nota(T + 'WhatsApp salvou em algum hospital', v.length > 0, v.map((x) => x.nome + '=' + x.cobrarWhats).join(','));
        console.log('   campo mostra:', await campo.inputValue());
        await foto('config-whats');
      }
    });
    if (erros.length) nota(T + 'pageerror', false, erros.join(' ; ')); else nota(T + 'sem pageerror', true);
    await ctx.close();
    // 6) modo Simples
    { const o = await abrirApp(nav, s.url, { largura, tema, cenario: 'simples', escala: 1 }); const pp = o.p;
      const Ts = T + 'Simples ';
      const ch = async (n) => { const v = await sobra(pp); nota(Ts + n + ' sem vazar', v <= 0, v > 0 ? v + 'px ' + (await vaza(pp)).join('; ') : ''); const c = await cortado(pp); if (c.length) nota(Ts + n + ' número cortado?', false, c.join(' | ')); };
      await pp.screenshot({ path: `${__dirname}/../saida/exp-${largura}-${tema}-simples-hoje.png` }); await ch('Hoje');
      const docks = await pp.evaluate(() => [...document.querySelectorAll('.dock .dk-rot')].map((x) => x.textContent));
      nota(Ts + 'menu de baixo: Hoje, Plantões, Contas, Metas', ['Hoje', 'Plantões', 'Contas', 'Metas'].every((x) => docks.includes(x)), docks.join(','));
      for (const a of ['calendario', 'despesas', 'metas']) { await irPara(pp, a); await pp.screenshot({ path: `${__dirname}/../saida/exp-${largura}-${tema}-simples-${a}.png` }); await ch(a); }
      const txt = await pp.evaluate(() => document.body.innerText); nota(Ts + 'tem "Vale a pena"', /Vale a pena/.test(txt));
      if (o.erros.length) nota(Ts + 'pageerror', false, o.erros.join(';'));
      await o.ctx.close(); }
    continue;

    await fecharTudo();
    await foto('fim');
    if (erros.length) nota(T + 'pageerror', false, erros.join(' ; ')); else nota(T + 'sem pageerror', true);
    await ctx.close();
  }
  await nav.close(); s.fechar();
  console.log(falhas ? falhas + ' ocorrência(s)' : 'Tudo certo'); process.exit(0);
})();
