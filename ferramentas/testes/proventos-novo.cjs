// JCP recém-anunciado: o servidor responde primeiro com o que tinha guardado ("velho"), busca o novo por trás, e o app pergunta de novo
// dali a pouco. Antes, o app guardava a resposta velha por 12 h. Uso: node ferramentas/testes/proventos-novo.cjs [fotos]
const { chromium } = require('playwright'); const fs = require('fs');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const fotos = process.argv.includes('fotos'), pasta = 'ferramentas/saida/proventos';
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const antigo = { data_com: dia(-377), pagamento: dia(-272), valor: 0.140701568, tipo: 'JRS CAP PROPRIO', ref: '' };
const novo = { data_com: dia(-2), pagamento: dia(92), valor: 0.19642717547, tipo: 'JRS CAP PROPRIO', ref: '' };
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = []; if (fotos) fs.mkdirSync(pasta, { recursive: true });
  const um = async (nome, vp, modo, tema) => {
    const pc = vp.width > 1000, ctx = await nav.newContext({ viewport: vp, isMobile: !pc, hasTouch: !pc, deviceScaleFactor: fotos ? 2 : 1, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    let n = 0;
    await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => {
      const u = r.request().url(); if (!/functions\/v1\/proventos/.test(u)) return r.abort();
      const t = new URL(u).searchParams.get('t'); let corpo = { proventos: [] };
      if (t === 'VAMO3') { n++; corpo = n === 1 ? { proventos: [antigo], velho: true } : modo === 'cai' ? { erro: 'não deu para buscar agora', falhou: true, proventos: [] } : { proventos: [novo, antigo], ...(modo === 'sempre' ? { velho: true } : {}) }; }
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(corpo) });
    });
    const d = dadosDeTeste('completo');
    d.investments = [{ id: 'v1', description: 'VAMO3', category: 'Ações', date: dia(-40), tipo: 'compra', qty: 1000, price: 2.7, amount: 2700 }];
    await ctx.addInitScript(([d, tema]) => { window.__provEspera = 700; if (localStorage.getItem('mediplan-data-v2')) return; const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => falhas.push(nome + ' erro: ' + e.message));
    await p.goto(s.url + '?atalho=dividendos'); await p.waitForTimeout(4500);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-prov') || 'null'));
    // abre as gavetas para ver "Próximos pagamentos"
    await p.evaluate(() => { document.querySelectorAll('.dv-gavs button').forEach((b) => { if (/Próximos/.test(b.innerText) && b.getAttribute('aria-expanded') !== 'true') b.click(); }); }); await p.waitForTimeout(700);
    const txt = await p.evaluate(() => document.body.innerText);
    const tem = /162,05/.test(txt); // 1000 × 0,19642717547 − 17,5%
    if (modo === 'novo') { if (!tem) falhas.push(nome + ': o JCP novo (R$ 162,05) não apareceu'); if (!(g && g.dados.VAMO3.length === 2)) falhas.push(nome + ': não guardou a lista nova'); }
    if (modo === 'sempre' && g) falhas.push(nome + ': guardou por 12 h uma resposta que ainda era velha');
    if (modo === 'cai' && (g || /162,05/.test(txt))) falhas.push(nome + ': fonte fora do ar não pode ser guardada');
    if (n !== 2) falhas.push(nome + ': perguntou ' + n + ' vezes (o certo é 2)');
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) falhas.push(nome + ': sai da tela');
    if (fotos && modo === 'novo') { await p.evaluate(() => { const e = [...document.querySelectorAll('.dv-gavs button')].find((b) => /Próximos/.test(b.innerText)); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await p.screenshot({ path: pasta + '/' + nome + '.png' }); }
    await ctx.close();
  };
  await Promise.all([um('cel', { width: 412, height: 915 }, 'novo', 'claro'), um('fold', { width: 344, height: 882 }, 'novo', 'escuro'), um('pc', { width: 1440, height: 900 }, 'novo', 'claro')]);
  await Promise.all([um('sempre', { width: 412, height: 915 }, 'sempre', 'claro'), um('cai', { width: 412, height: 915 }, 'cai', 'claro')]);
  await nav.close(); s.fechar && s.fechar();
  console.log(falhas.length ? falhas.join('\n') : 'Tudo certo'); process.exit(falhas.length ? 1 : 0);
})();
