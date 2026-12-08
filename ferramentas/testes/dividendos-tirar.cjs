// Dividendos (08/12/2026): (1) a posição inicial ("já tinha antes") vale só para data com até 6 meses antes do lançamento:
// dividendo com data com do ano passado não aparece como se fosse da pessoa; (2) arrastar um dividendo para a esquerda mostra
// "Apagar", que pede confirmação, tira o dividendo (com Desfazer) e aparece "Trazer de volta".
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const iso = (d) => d.toISOString().slice(0, 10);
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const hoje = new Date(); const dia = (n) => iso(new Date(hoje.getTime() + n * 864e5));
  const mesPag = iso(new Date(hoje.getFullYear(), hoje.getMonth(), Math.min(28, hoje.getDate() + 0))).slice(0, 8) + '05';
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR' });
  await ctx.route(/^https?:\/\/(?!localhost|127)/, (r) => {
    if (/functions\/v1\/proventos/.test(r.request().url())) {
      const t = new URL(r.request().url()).searchParams.get('t');
      const lista = t === 'PSSA3' ? [{ data_com: dia(-400), pagamento: mesPag, valor: 1.5, tipo: 'DIVIDENDO' }, { data_com: dia(-30), pagamento: mesPag, valor: 0.5, tipo: 'DIVIDENDO' }] : [];
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: lista }) });
    }
    return r.abort();
  });
  const d = dadosDeTeste('completo');
  d.investments = (d.investments || []).filter((i) => i.description !== 'PSSA3').concat([{ id: 'pi1', description: 'PSSA3', category: 'Ações', date: dia(-5), tipo: 'compra', qty: 100, price: 30, amount: 3000, posicaoInicial: true }]);
  await ctx.addInitScript(([d]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(s.url + '?atalho=dividendos'); await p.waitForTimeout(3500); await p.addStyleTag({ content: '#splash{display:none!important}' });
  // abre "Próximos pagamentos" se o pagamento ainda não caiu; o mês selecionado já mostra o deste mês
  await p.waitForTimeout(800);
  const linhas = async () => p.evaluate(() => [...document.querySelectorAll('.dv-arr[data-prov="PSSA3"]')].map((e) => e.innerText.replace(/\s+/g, ' ')));
  let l = await linhas();
  const unit = (txt) => /1,50/.test(txt) ? 'velho' : /0,50/.test(txt) ? 'novo' : '?';
  if (l.some((x) => unit(x) === 'velho')) falhas.push('dividendo com data com do ano passado apareceu: ' + l.join(' / '));
  if (!l.some((x) => unit(x) === 'novo')) falhas.push('dividendo recente sumiu: ' + JSON.stringify(l));
  // arrasta para a esquerda com o dedo
  const box = await p.evaluate(() => { const e = document.querySelector('.dv-arr[data-prov="PSSA3"] .dv-arr-f'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.right - 30, y: r.top + r.height / 2 }; });
  if (!box) { falhas.push('linha arrastável não encontrada'); }
  else {
    await p.waitForTimeout(300);
    const b2 = await p.evaluate(() => { const r = document.querySelector('.dv-arr[data-prov="PSSA3"] .dv-arr-f').getBoundingClientRect(); return { x: r.right - 30, y: r.top + r.height / 2 }; });
    const cdp = await ctx.newCDPSession(p); const tp = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: b2.y }] });
    await tp('touchStart', b2.x); for (let i = 1; i <= 10; i++) { await tp('touchMove', b2.x - i * 14); await p.waitForTimeout(16); } await tp('touchEnd'); await p.waitForTimeout(400);
    await p.screenshot({ path: 'ferramentas/saida/dividendo-arrastar.png' });
    const visivel = await p.evaluate(() => { const b = document.querySelector('.dv-arr[data-prov="PSSA3"] .dv-arr-del'), f = document.querySelector('.dv-arr[data-prov="PSSA3"] .dv-arr-f'); return b && f && f.getBoundingClientRect().right <= b.getBoundingClientRect().left + 2; });
    if (!visivel) falhas.push('arrastar não mostrou o Apagar');
    await p.click('.dv-arr[data-prov="PSSA3"] .dv-arr-del'); await p.waitForTimeout(300);
    await p.screenshot({ path: 'ferramentas/saida/dividendo-confirmar.png' });
    if (!(await p.$('.dv-conf'))) falhas.push('não pediu confirmação');
    else { await p.click('.dv-conf-sim'); await p.waitForTimeout(500); }
    l = await linhas();
    if (l.length) falhas.push('dividendo não saiu: ' + l.join(' / '));
    const salvo = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); return Object.keys((d.contab || {}).provFora || {}); });
    if (salvo.length !== 1) falhas.push('não ficou guardado: ' + JSON.stringify(salvo));
    if (!(await p.$('#dv-voltar-fora'))) falhas.push('sem "Trazer de volta"');
    else { await p.click('#dv-voltar-fora'); await p.waitForTimeout(400); if (!(await linhas()).length) falhas.push('"Trazer de volta" não trouxe'); }
  }
  if (erros.length) falhas.push('erros: ' + erros.join(' | '));
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
