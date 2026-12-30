process.env.TZ = "America/Bahia";
// "Semana a semana" com toque e Hoje sem "Seu mês" (30/12/2026, pedido do João: "Tira seu mês, ficou redundante,
// coloque o gráfico interativo com toque"). Tocar numa semana do gráfico mostra o que entrou e saiu nela (e o que
// falta), na linha da legenda; tocar de novo desmarca; no computador, passar o mouse mostra e sair tira. Os valores do balão são os
// mesmos da tabela que abre em "Abrir". Aceita "fotos" (salva em ferramentas/saida/semana-toque).
const fs = require('fs');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv.includes('fotos');
  if (fotos) fs.mkdirSync('ferramentas/saida/semana-toque', { recursive: true });
  const num = (t) => Number(String(t).replace(/[^\d,-]/g, '').replace(',', '.')) || 0;

  for (const [largura, altura, tema] of [[412, 915, 'claro'], [344, 882, 'escuro'], [716, 900, 'claro'], [1440, 900, 'claro']]) {
    const tag = `${largura}${tema === 'escuro' ? 'e' : ''}`;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema });
    const cel = largura < 721; // o navegador de teste só tem toque até 720 px
    ok(!(await p.$('#hoje-blocos')), `${tag}: "Seu mês" devia ter saído da Hoje`);
    ok(!(await p.evaluate(() => [...document.querySelectorAll('.hj-sec h3')].some((h) => h.textContent.trim() === 'Seu mês'))), `${tag}: ainda há o título "Seu mês"`);
    await p.$eval('#hoje-semanas', (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    const n = await p.$$eval('#hoje-semanas .sb-col', (l) => l.length);
    ok(n >= 4, `${tag}: o gráfico devia ter as semanas do mês (${n})`);
    ok(!(await p.$('#sb-leg.lido')), `${tag}: os valores não deviam aparecer antes do toque`);
    // os valores da tabela, para comparar
    await p.click('#hoje-semanas .sb-cab .link-btn'); await p.waitForTimeout(400);
    const tab = await p.$$eval('#hoje-semanas .sem-l:not(.sem-tot)', (l) => l.map((b) => [...b.querySelectorAll('.sem-v')].map((v) => v.textContent)).filter((v) => v.length === 2));
    await p.click('#hoje-semanas .sb-cab .link-btn'); await p.waitForTimeout(300);
    const centro = async (k) => { const b = await (await p.$(`#hoje-semanas .sb-col[data-sem="${k}"]`)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tocar = async (k) => { const [x, y] = await centro(k); if (cel) await p.touchscreen.tap(x, y); else await p.mouse.move(x, y); await p.waitForTimeout(350); };
    for (const k of [0, 1, n - 1]) {
      await tocar(k);
      const t = await p.evaluate(() => { const e = document.querySelector('#sb-leg.lido'); if (!e) return null; const r = e.getBoundingClientRect(); return { tit: e.querySelector('.sb-sem').textContent, linhas: [...e.querySelectorAll('span')].map((x) => x.textContent), e: r.left, d: innerWidth - r.right, corta: [...e.children].some((x) => x.getBoundingClientRect().right > r.right + 1) }; });
      ok(!!t, `${tag}: tocar na semana ${k + 1} devia mostrar os valores dela`);
      if (!t) continue;
      ok(/^\d+ a \d+$/.test(t.tit), `${tag}: devia dizer a semana (${t.tit})`);
      const entrou = num((t.linhas.find((x) => /^Entrou/.test(x)) || '')), saiu = num((t.linhas.find((x) => /^Saiu/.test(x)) || ''));
      if (tab[k]) ok(entrou === num(tab[k][0]) && saiu === num(tab[k][1]), `${tag}: semana ${k + 1}: o balão (${entrou} e ${saiu}) devia bater com a tabela (${tab[k].join(' e ')})`);
      ok(t.e >= 0 && t.d >= 0, `${tag}: o balão da semana ${k + 1} sai da tela (${Math.round(t.e)} / ${Math.round(t.d)})`);
      ok(!t.corta, `${tag}: texto cortado no balão da semana ${k + 1}`);
      ok(await p.$eval(`#hoje-semanas .sb-col[data-sem="${k}"]`, (e) => e.classList.contains('sel')), `${tag}: a semana tocada devia ficar marcada`);
      if (fotos && k === 1) await p.screenshot({ path: `ferramentas/saida/semana-toque/${tag}.png` });
    }
    if (cel) { await tocar(n - 1); ok(!(await p.$('#sb-leg.lido')), `${tag}: tocar de novo na mesma semana devia desmarcar`); }
    else { await p.mouse.move(10, 10); await p.waitForTimeout(300); ok(!(await p.$('#sb-leg.lido')), `${tag}: tirar o mouse do gráfico devia voltar à legenda`); }
    ok(await sobra(p) <= 1, `${tag}: a tela sai para o lado`);
    ok(!erros.length, `${tag}: erro na tela: ${erros.join(' | ')}`);
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n' + falhas.join('\n')); process.exit(1); }
  console.log('Tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });
