process.env.TZ = "America/Bahia";
// Início do computador (30/12/2026): sem a conta "Receita − Despesas = Sobra" (com salário atrasado ela dizia que tinham sobrado R$ 14 mil).
// No lugar, os anéis com duas colunas: "Até hoje" e "Ainda falta" (com o atrasado). Uso: node ferramentas/testes/sobra-real.cjs [fotos]
const fs = require('fs'); const { chromium } = require('playwright'); const { servidor, abrirApp, sobra } = require('../comum.cjs');
const fotos = process.argv.includes('fotos'), pasta = 'ferramentas/saida/sobra-real';
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = []; if (fotos) fs.mkdirSync(pasta, { recursive: true });
  const mk = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
  const nadaCaiu = (d) => { d.shifts.forEach((x) => { x.recebido = false; }); d.vinculos.forEach((v) => { if (v.recebidoMonths) delete v.recebidoMonths[mk]; }); d.extraRecurringIncomes = []; (d.oneOffIncomes || []).forEach((x) => { x.recebido = false; }); };
  const um = async (nome, o, mexer, ir) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: fotos ? 2 : 1, ...o, mexer }); const ok = (c, m) => { if (!c) falhas.push(nome + ': ' + m); };
    if (ir) { await p.click(`[aria-label="${ir}"]`); await p.waitForTimeout(700); } await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const h = document.querySelector('#pc-hero'), cx = (e) => e.getBoundingClientRect(), leg = h.querySelector('.hj-aneis-leg'), cort = [], junto = [];
      h.querySelectorAll('[data-anel]').forEach((b) => { const rg = document.createRange(); const pcs = [b.querySelector('.hj-leg-n'), ...b.querySelectorAll(':scope>b'), ...b.querySelectorAll('.hj-fal>*')].filter(Boolean).map((e) => { rg.selectNodeContents(e); return { t: e.textContent, r: rg.getBoundingClientRect() }; });
        pcs.forEach((a, i) => { if (a.r.right > cx(leg).right + 1) cort.push(a.t); pcs.slice(i + 1).forEach((c) => { if (a.r.left < c.r.right - 1 && c.r.left < a.r.right - 1 && a.r.top < c.r.bottom - 3 && c.r.top < a.r.bottom - 3) junto.push(a.t + ' x ' + c.t); }); }); });
      const t = [...h.querySelectorAll('.hj-fal-t>span')].slice(1).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return Math.round(g.getBoundingClientRect().right); });
      const col = (q) => { const e = h.querySelector(q); return e ? Math.round(cx(e).right) : null; };
      return { txt: h.innerText.replace(/\s+/g, ' '), cort, junto, t, c: [col('[data-anel="pag"]>b'), col('[data-anel="pag"] .hj-fal b')], quadro: !!document.querySelector('#fluxo-sobra') };
    });
    ok(!r.quadro && !/Sobra do mês|Sobrou|Faltou|Ainda livre|Se tudo cair/.test(r.txt), 'voltou a conta de sobra'); ok(!erros.length, erros.join()); ok(await sobra(p) <= 1, 'sai da tela');
    ok(!r.cort.length, 'passa da borda: ' + r.cort.join(' / ')); ok(!r.junto.length, 'textos um em cima do outro: ' + r.junto.join(' / '));
    if (nome === 'mes-passado') ok(!/Ainda falta/.test(r.txt) && /100% do mês/.test(r.txt), 'mês passado todo resolvido não devia ter a coluna "Ainda falta"');
    else { ok(/Até hoje Ainda falta/.test(r.txt), 'faltam as duas colunas'); ok(Math.abs(r.t[0] - r.c[0]) <= 2 && Math.abs(r.t[1] - r.c[1]) <= 2, 'títulos fora do alinhamento: ' + r.t + ' / ' + r.c); }
    if (nome.startsWith('atraso')) ok(/Recebido R\$ 0 R\$ [\d.]+ R\$ [\d.]+ atrasado/.test(r.txt), 'não mostrou o atrasado: ' + r.txt);
    if (nome === 'normal') ok(!/atrasado/.test(r.txt), 'disse atrasado sem ter');
    if (fotos) await (await p.$('#pc-hero')).screenshot({ path: `${pasta}/${nome}.png` });
    if (fotos && nome === 'atraso') await p.screenshot({ path: `${pasta}/tela-inteira.png` });
    await ctx.close();
  };
  await Promise.all([um('normal', {}, null), um('atraso', {}, nadaCaiu), um('atraso-1100', { largura: 1100 }, nadaCaiu)]);
  await Promise.all([um('atraso-escuro', { largura: 1280, tema: 'escuro' }, nadaCaiu), um('mes-passado', {}, null, 'Mês anterior'), um('mes-que-vem', {}, null, 'Próximo mês')]);
  await nav.close(); s.fechar(); console.log(falhas.length ? falhas.join('\n') : 'Tudo certo'); process.exit(falhas.length ? 1 : 0);
})();
