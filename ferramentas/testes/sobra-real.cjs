process.env.TZ = "America/Bahia";
// Início do computador: o quadro embaixo dos anéis parte do que caiu de verdade (30/12/2026: com salário atrasado, ele dizia "sobrou R$ 14 mil"
// de dinheiro que não tinha caído). Uso: node ferramentas/testes/sobra-real.cjs [fotos]
const fs = require('fs'); const { chromium } = require('playwright'); const { servidor, abrirApp, sobra } = require('../comum.cjs');
const fotos = process.argv.includes('fotos'), pasta = 'ferramentas/saida/sobra-real';
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = []; if (fotos) fs.mkdirSync(pasta, { recursive: true });
  const mk = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
  const nadaCaiu = (d) => { d.shifts.forEach((x) => { x.recebido = false; }); d.vinculos.forEach((v) => { if (v.recebidoMonths) delete v.recebidoMonths[mk]; }); d.extraRecurringIncomes = []; (d.oneOffIncomes || []).forEach((x) => { x.recebido = false; }); };
  const n = (t) => { const v = Number(String(t).replace(/[^\d]/g, '')) || 0; return /−/.test(String(t)) ? -v : v; };
  const um = async (nome, o, mexer, ir) => {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: fotos ? 2 : 1, ...o, mexer }); const ok = (c, m) => { if (!c) falhas.push(nome + ': ' + m); };
    if (ir) { await p.click(`[aria-label="${ir}"]`); await p.waitForTimeout(700); } await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const q = {}; document.querySelectorAll('#fluxo-sobra [data-fs]').forEach((e) => { q[e.dataset.fs] = { v: e.querySelector('b').textContent, t: e.innerText.replace(/\s+/g, ' ') }; });
      const a = {}; document.querySelectorAll('#pc-hero [data-anel]').forEach((e) => { a[e.dataset.anel] = e.querySelector('b').textContent; });
      const corta = [...document.querySelectorAll('#fluxo-sobra small, #fluxo-sobra b, #fluxo-sobra em')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent); return { q, a, corta, txt: document.querySelector('#fluxo-sobra').innerText }; });
    ok(!r.corta.length, 'texto cortado: ' + r.corta.join(' / ')); ok(!/Sobra do mês|Ainda livre|Receita líquida/.test(r.txt), 'voltou o quadro antigo'); ok(!erros.length, erros.join()); ok(await sobra(p) <= 1, 'sai da tela');
    if (r.q.real) { const real = n(r.q.real.v), certo = n(r.a.rec) - n(r.a.pag) - n(r.a.inv); ok(Math.abs(real - certo) <= 2, `"até hoje" ${real} não bate com os anéis ${certo}`); }
    if (r.q.fim) ok(Math.abs(n(r.q.fim.v) - ((r.q.real ? n(r.q.real.v) : 0) + (r.q.entra ? n(r.q.entra.v) : 0) - (r.q.sai ? n(r.q.sai.v) : 0))) <= 3, 'a conta não fecha');
    if (nome.startsWith('atraso')) { ok(/Faltou até hoje/.test(r.txt) && n(r.q.real.v) < 0, 'nada caiu e não disse "Faltou"'); ok(/já era para ter caído/.test(r.txt), 'não disse que está atrasado');
      if (o.largura === undefined) { await p.click('#hoje-semanas .sb-cab .link-btn'); await p.waitForTimeout(500); const t = await p.$eval('#sem-sobrou', (e) => e.innerText.replace(/\s+/g, ' ')); ok(/Faltou até hoje/.test(t) && Math.abs(n(t) - n(r.q.real.v)) <= 1, 'a tabela semana a semana diz outro valor: ' + t); if (fotos) await (await p.$('#hoje-semanas')).screenshot({ path: `${pasta}/${nome}-semanas.png` }); } }
    if (nome === 'mes-que-vem') ok(!r.q.real && /Previsto/.test(r.txt), 'mês que vem devia ser só o previsto');
    if (nome === 'mes-passado') ok(/Sobrou em /.test(r.txt) && !r.q.fim, 'mês passado sem nada pendente devia dizer só quanto sobrou');
    if (fotos) await (await p.$('#pc-hero')).screenshot({ path: `${pasta}/${nome}.png` });
    await ctx.close();
  };
  await Promise.all([um('normal', {}, null), um('atraso', {}, nadaCaiu), um('atraso-1100', { largura: 1100 }, nadaCaiu)]);
  await Promise.all([um('atraso-escuro', { largura: 1280, tema: 'escuro' }, nadaCaiu), um('mes-passado', {}, null, 'Mês anterior'), um('mes-que-vem', {}, null, 'Próximo mês')]);
  await nav.close(); s.fechar(); console.log(falhas.length ? falhas.join('\n') : 'Tudo certo'); process.exit(falhas.length ? 1 : 0);
})();
