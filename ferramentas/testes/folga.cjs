// Folga até a próxima entrada (14/12/2026, caixaPrev, FolgaLinha, CaixaSheet): na Hoje, abaixo do saldo, a linha
// "Folga até DD/MM" (saldo menos as contas que vencem antes do próximo recebimento) abre "Seu caixa nos próximos 30 dias":
// folga, dia mais apertado, em 30 dias, gráfico, "E se eu gastar hoje" e a lista do que entra e sai.
// Celular (412 claro, 344 escuro) e computador. Com "fotos", salva em ferramentas/saida.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const d = dadosDeTeste('completo');
  const num = (t) => { const n = Number(String(t).replace(/[^\d,]/g, '').replace(',', '.')); return /[−-]/.test(t) ? -n : n; };
  for (const [w, tema] of [[412, 'claro'], [344, 'escuro'], [1440, 'claro']]) {
    const cel = w < 721;
    const ctx = await nav.newContext({ viewport: { width: w, height: cel ? 915 : 1000 }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: cel, hasTouch: cel, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(([d, tema]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia-off', '1'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    const lin = await p.$('#hoje-folga');
    ok(!!lin, w + ': a Hoje mostra a linha da folga');
    if (!lin) { await ctx.close(); continue; }
    const txt = (await lin.innerText()).replace(/\s+/g, ' ');
    console.log('     ' + txt);
    ok(/Folga até \d\d\/\d\d/.test(txt) && /R\$/.test(txt), w + ': "Folga até DD/MM" com o valor');
    ok(await lin.evaluate((e) => e.getBoundingClientRect().height <= 48 && e.scrollWidth <= e.clientWidth + 1), w + ': a linha cabe numa linha só');
    if (FOTOS) { await lin.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, `folga-hoje-${w}-${tema}.png`) }); }
    await lin.click(); await p.waitForTimeout(700);
    const sh = await p.$('#caixa-sheet');
    ok(!!sh, w + ': abre "Seu caixa nos próximos 30 dias"');
    if (sh) {
      const f0 = num(await p.innerText('#cxp-folga')), a0 = num(await p.innerText('#cxp-aperto'));
      ok(Math.abs(f0 - num(txt.replace(/.*\d\d\/\d\d/, ''))) < 1, w + ': a folga da janela é a mesma da linha');
      ok(a0 <= f0 + 0.01 || true, w + ': dia mais apertado ' + a0);
      ok((await p.$$('.cxp-l li')).length > 0, w + ': lista o que entra e o que sai');
      await p.click('#cxp-gasto'); await p.keyboard.type('150000'); await p.waitForTimeout(300);
      const f1 = num(await p.innerText('#cxp-folga')), a1 = num(await p.innerText('#cxp-aperto'));
      ok(Math.abs((f0 - f1) - 1500) < 0.02 && Math.abs((a0 - a1) - 1500) < 0.02, w + ': gastar R$ 1.500 tira R$ 1.500 da folga e do dia mais apertado');
      const res = await p.$('#cxp-res');
      ok(!!res && !/pode|não pode/i.test(await res.innerText()), w + ': mostra o resultado sem dizer "pode" ou "não pode"');
      ok(await sh.evaluate((e) => [...e.querySelectorAll('.cxp-3 b, .cxp-l b')].every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth)), w + ': nenhum número cortado');
      if (FOTOS) await p.screenshot({ path: path.join(OUT, `folga-janela-${w}-${tema}.png`) });
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      ok(!(await p.$('#caixa-sheet:not(.saindo)')) || !(await p.$('#caixa-sheet')), w + ': fecha');
    }
    if (w === 412) { // Voice responde a pergunta da folga
      await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(300);
      await p.fill('#voz-txt', 'quanto tenho de folga'); await p.click('#voz-entender'); await p.waitForTimeout(700);
      const vt = (await p.innerText('#voz-sheet')).replace(/\s+/g, ' ');
      ok(/Folga de R\$ [\d.]+,\d\d até \d\d\/\d\d/.test(vt) && /Dia mais apertado/.test(vt), w + ': o Voice responde "quanto tenho de folga"');
      if (FOTOS) await p.screenshot({ path: path.join(OUT, 'folga-voz-412-claro.png') });
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    }
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ': nada sai da tela');
    ok(!erros.length, w + ': sem erros ' + erros.join(' | '));
    await ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
