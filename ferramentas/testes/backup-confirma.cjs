// Restaurar backup (08/12/2026): arquivo que não é backup é recusado; backup de verdade pergunta antes
// (mostra o que tem no arquivo e no app), troca os dados ao confirmar e tem Desfazer.
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas.push(m); };
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bk-'));
  const ruim = path.join(tmp, 'outro.json'); fs.writeFileSync(ruim, JSON.stringify({ nome: 'qualquer coisa', lista: [1, 2] }));
  const bom = path.join(tmp, 'mediplan-backup.json'); fs.writeFileSync(bom, JSON.stringify({ shifts: [{ id: 'b1', date: '2026-01-10', vinculoId: 'x', valor: 100 }], expenses: [], investments: [] }));
  for (const w of [412, 1440]) {
    const d = dadosDeTeste('completo');
    const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 900, hasTouch: w < 900, locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, d);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push('erro: ' + e.message));
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
    const nPl = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length);
    const antes = await nPl();
    const inp = p.locator('input[type=file][accept="application/json"]');
    await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { const b = document.querySelector('[data-cfg="backup"]'); if (b) b.click(); }); await p.waitForTimeout(600);
    ok(await inp.count() === 1, w + ': campo de backup existe');
    await inp.setInputFiles(ruim); await p.waitForTimeout(600);
    ok(!(await p.$('#backup-confirma')) && /não é um backup do Sallos/.test(await p.evaluate(() => document.body.innerText)), w + ': arquivo errado é recusado');
    ok(await nPl() === antes, w + ': nada mudou com o arquivo errado');
    await p.waitForTimeout(6500);
    await inp.setInputFiles(bom); await p.waitForTimeout(600);
    const txt = await p.evaluate(() => { const e = document.querySelector('#backup-confirma'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/1 plantão/.test(txt) && new RegExp(antes + ' plantões').test(txt), w + ': pergunta antes, com o que tem no backup e no app (' + txt.slice(0, 120) + ')');
    ok(await nPl() === antes, w + ': ainda não trocou');
    await p.screenshot({ path: path.join(OUT, `backup-confirma-${w}.png`) });
    await p.click('#backup-ok'); await p.waitForTimeout(800);
    ok(await nPl() === 1, w + ': ao confirmar, trocou pelos dados do backup');
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(800);
    ok(await nPl() === antes, w + ': Desfazer devolve os dados de antes');
    await ctx.close();
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
