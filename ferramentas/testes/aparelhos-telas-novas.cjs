// Telas novas de 23 a 26/12 (que o aparelhos.cjs não abre) em 4 aparelhos, no padrão e com a letra a 130%:
// Lançar e o passo do dinheiro (data escrita), segurar o modelo, treino, editar plantão com o Salvar preso,
// aviso de baixo, pergunta de apagar, Recebimentos, Quem me deve, guia de abertura e Criar conta.
// Confere nada fora da tela, nada cortado e o botão principal à vista. É simulação: não substitui o aparelho.
// Uso: node ferramentas/testes/aparelhos-telas-novas.cjs [fotos] [so=lancar]   (fotos em ferramentas/saida/aparelhos-novas)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, RAIZ } = require('../comum.cjs');
const SO = (process.argv.find((x) => x.startsWith('so=')) || '').slice(3), FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'aparelhos-novas'); if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
const APARELHOS = [['fold344', 344, 882], ['galaxy360', 360, 780], ['iphonese375', 375, 667], ['grande430', 430, 932]];
const pad = (n) => String(n).padStart(2, '0'), h = new Date(), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const HOJE = iso(h), noMes = (m, d) => iso(new Date(h.getFullYear(), h.getMonth() + m, d, 12));
const PL = (id, date, o = {}) => ({ id, vinculoId: 'v5', date, gross: 1500, hours: 12, periodo: 'SD', recebido: false, prazoDias: -10, payDate: noMes(1, 10), ...o });
const V = (id, nome, cor) => ({ id, nome, cor, tipo: 'plantao', taxOverride: 0, prazoPadrao: -10 });
const limpa = (d) => { d.vinculos = [V('v5', 'Hospital Central', '#0EA5E9'), V('v6', 'UPA Norte', '#16A34A'), V('v7', 'Hospital São Lucas', '#DB2777')]; d.presencas = []; d.expenses = []; d.recurringExpenses = []; d.extraRecurringIncomes = []; d.oneOffIncomes = []; d.investments = [];
  d.shifts = [PL('h', HOJE), PL('a1', noMes(-1, 5), { payDate: noMes(0, 1) }), PL('a2', noMes(-1, 12), { payDate: noMes(0, 1) }), PL('a3', noMes(-1, 19), { payDate: noMes(0, 1) }), PL('b', noMes(-3, 8), { vinculoId: 'v6', prazoDias: -2000020, payDate: noMes(0, 20) })]; };
const achados = [], medidas = {};
const medir = (p, raiz, botao) => p.evaluate(([raiz, botao]) => {
  const out = [], W = innerWidth, H = innerHeight, R = [...document.querySelectorAll(raiz)].find((e) => !e.closest('#saidas') && e.getBoundingClientRect().width > 0);
  if (!R) return ['não abriu (' + raiz + ')'];
  const rola = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && a.scrollWidth > a.clientWidth + 2) return true; } return false; };
  [R, ...R.querySelectorAll('*')].forEach((e) => {
    if (e.closest('svg') || e.closest('#saidas')) return; const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || s.visibility === 'hidden' || rola(e)) return;
    const nome = (e.textContent || e.value || e.getAttribute('aria-label') || e.className || '').toString().replace(/\s+/g, ' ').trim().slice(0, 34);
    const texto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /INPUT|SELECT/.test(e.tagName);
    if ((r.right > W + 1 || r.left < -1) && (texto || e.tagName === 'BUTTON')) out.push('fora da tela: "' + nome + '"');
    if (texto && s.display !== 'inline' && e.tagName !== 'SELECT' && e.clientWidth > 4 && e.scrollWidth > e.clientWidth + 1) out.push((s.textOverflow === 'ellipsis' ? 'reticências: "' : 'texto não cabe: "') + nome + '" (' + (e.scrollWidth - e.clientWidth) + ' px)');
    if (texto && s.overflowY === 'hidden' && e.clientHeight > 4 && e.scrollHeight > e.clientHeight + 3) out.push('cortado embaixo: "' + nome + '" (' + (e.scrollHeight - e.clientHeight) + ' px)');
  });
  if (document.documentElement.scrollWidth > W + 1) out.push('a página passa ' + (document.documentElement.scrollWidth - W) + ' px');
  if (botao) { const b = [...document.querySelectorAll(botao)].find((e) => !e.closest('#saidas') && e.getBoundingClientRect().width > 0); if (!b) out.push('sem o botão ' + botao); else { const r = b.getBoundingClientRect(); const t = document.elementFromPoint(Math.min(W - 1, r.left + r.width / 2), Math.min(H - 1, r.top + r.height / 2)); if (r.bottom > H + 1 || r.top < -1) out.push('botão ' + botao + ' fora da vista (' + Math.round(r.bottom - H) + ' px abaixo)'); else if (t && t !== b && !b.contains(t) && !t.closest('.aviso')) out.push('botão ' + botao + ' coberto por ' + (t.className || t.tagName)); } }
  return [...new Set(out)].slice(0, 8);
}, [raiz, botao]);
const letra = (p, k) => p.evaluate((k) => { if (k === 1) { document.querySelectorAll('[data-fz0]').forEach((e) => { e.style.fontSize = e.dataset.fz0 === '-' ? '' : e.dataset.fz0; delete e.dataset.fz0; }); return; } const l = [...document.querySelectorAll('body *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); l.forEach(([e, f]) => { e.dataset.fz0 = e.style.fontSize || '-'; e.style.setProperty('font-size', (f * k).toFixed(2) + 'px', 'important'); }); }, k);
async function aparelho(nav, url, [ap, w, alt], k) {
  const rot = k === 1 ? 'padrao' : 'letra130', chave = `${ap} ${rot}`;
  const ver = async (p, nome, raiz, botao, extra) => { await p.waitForTimeout(380); if (k !== 1) { await letra(p, k); await p.waitForTimeout(150); } (await medir(p, raiz, botao)).forEach((x) => achados.push(`${chave} · ${nome}: ${x}`)); if (extra) await extra(); if (FOTOS) await p.screenshot({ path: path.join(DIR, `${ap}-${rot}-${nome}.jpg`), quality: 70 }); if (k !== 1) await letra(p, 1); };
  const passo = async (nome, fn) => { if (SO && nome !== SO) return; try { await fn(); } catch (e) { achados.push(`${chave} · ${nome}: NÃO CONFERIDO (${e.message.split('\n')[0].slice(0, 120)})`); } };
  const abrir = (o = {}) => abrirApp(nav, url, { largura: w, altura: alt, escala: 2, mexer: limpa, ...o });
  const mais = async (p) => { await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Novo lançamento/.test(b.getAttribute('aria-label') || '') && (b.offsetParent || getComputedStyle(b).position === 'fixed')).click()); await p.waitForTimeout(450); await p.click('[data-add=plantao]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(400); };
  // 1) Lançar, passo do dinheiro com a data escrita, segurar o modelo
  await passo('lancar', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await mais(p);
    await p.click('[data-local="UPA Norte"]'); await p.click('.lz-mes button:last-child'); await p.click('[data-dia$="-12"]'); await p.click('[data-grupo=rep] [data-v="1"]'); await ver(p, 'lancar', '#lancar-sheet', '#lz-ir');
    await p.locator('[data-local="Hospital Central"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); const b = await p.locator('[data-local="Hospital Central"]').boundingBox(), cdp = await X.ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }); await p.waitForTimeout(800); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForSelector('#apagar-modelo'); await ver(p, 'apagar-modelo', '#apagar-modelo', '[data-apagar-modelo]'); await X.ctx.close(); });
  await passo('pagamento', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await mais(p);
    await p.click('#lz-novo'); await p.fill('#lz-nome', 'Hospital Girassol'); await p.click('.lz-mes button:last-child'); await p.click('[data-dia$="-08"]'); await p.click('#lz-ir'); await p.waitForTimeout(500);
    await p.fill('#lz-valor', '180000'); await p.fill('#lz-prazo [data-prazo-dia]', '10'); await p.selectOption('[data-prazo-mes]', 'outro'); await p.fill('[data-prazo-mes-num]', '3'); await p.fill('[data-prazo-corte]', '25');
    await ver(p, 'pagamento', '#lancar-sheet', '#lz-ir'); await p.evaluate(() => document.querySelector('[data-prazo-fixo-caixa]').scrollIntoView({ block: 'end' })); await ver(p, 'data-escrita', '.ph-lin', null); await X.ctx.close(); });
  // 2) Agenda: editar com o Salvar preso, aviso de um e de dois botões, pergunta de apagar
  await passo('agenda', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await irPara(p, 'calendario');
    const dia = async () => { await p.evaluate((x) => [...document.querySelectorAll('.cal-cell:not(.empty)')].find((c) => c.firstElementChild.textContent.trim() === String(x)).click(), h.getDate()); await p.waitForTimeout(600); };
    const expande = () => p.evaluate(() => { const r = document.querySelector('.dia-row'); if (r.getAttribute('aria-expanded') !== 'true') r.click(); });
    const aviso = async (nome) => { await p.waitForSelector('.aviso'); await ver(p, nome, '.aviso', null, async () => { const m = await p.evaluate(() => [...document.querySelectorAll('.aviso button')].map((b) => `${b.textContent.trim() || 'x'} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`)); medidas[`${chave} ${nome}`] = m.join(', '); }); };
    await dia(); await expande(); await p.locator('.pl-ed input').first().fill('200000'); await ver(p, 'editar-salvar', '.pl-ed', '[data-salvar]');
    await p.click('[data-salvar]'); await aviso('aviso-salvo'); await dia();
    await p.evaluate(() => [...document.querySelectorAll('.sheet button')].find((b) => /^\s*Recebi\s*$/.test(b.textContent) && b.offsetParent).click()); await aviso('aviso-dois-botoes');
    await expande(); await p.waitForTimeout(400); await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Apagar este plantão/.test(b.textContent) && !b.closest('#saidas')).click()); await p.waitForSelector('#apagar-dia'); await ver(p, 'apagar-dia', '#apagar-dia', '[data-apagar="um"]'); await X.ctx.close(); });
  // 3) Recebimentos e Quem me deve
  await passo('recebimentos', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await irPara(p, 'calendario'); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.innerText.trim() === 'Recebimentos').click()); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('#fat-plantoes').scrollIntoView({ block: 'center' }));
    await ver(p, 'recebimentos', '#fat-plantoes', null, async () => { medidas[`${chave} linha atrasada`] = await p.evaluate(() => { const c = document.querySelector('#fat-plantoes .pl-cob'); if (!c) return 'sem linha atrasada'; let it = c; while (it && !it.classList.contains('pl-it')) it = it.parentElement; const nos = []; const w = document.createTreeWalker(it || c.parentElement, NodeFilter.SHOW_ELEMENT); for (let e = w.nextNode(); e; e = w.nextNode()) { if (e.tagName === 'BUTTON' && /Cobrar|Recebi/.test(e.textContent)) continue; if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { const g = document.createRange(); g.selectNodeContents(e); const linhas = new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size; nos.push(`"${e.textContent.trim().slice(0, 30)}" ${linhas} linha(s)`); } } return nos.join('; '); }); });
    await X.ctx.close(); });
  await passo('quem-deve', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.click('.dk-sheet [data-tab="deve"]'); await p.waitForSelector('#quem-deve-tela'); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#qdt-lista button').click()); await ver(p, 'quem-deve', '#quem-deve-tela', null); await X.ctx.close(); });
  // 4) Treino (toque guiado)
  await passo('treino', async () => { const X = await abrir(), p = X.p; p.setDefaultTimeout(5000); await p.evaluate(() => [...document.querySelectorAll('[aria-label="Ajuda"]')].find((x) => x.offsetParent).click()); await p.waitForSelector('#aj-treino'); await p.click('#aj-treino');
    for (let i = 1; i <= 7; i++) { await p.waitForFunction((i) => document.querySelector('.tr-alvo') && document.querySelector('.tr-pe span').textContent === `${i} de 7`, i); await p.waitForTimeout(380); if (k !== 1) { await letra(p, k); await p.waitForTimeout(250); }
      (await medir(p, '.tr-bal', '#tr-pular')).forEach((x) => achados.push(`${chave} · treino ${i}: ${x}`));
      const m = await p.evaluate(() => { const a = document.querySelector('.tr-alvo').getBoundingClientRect(), b = document.querySelector('.tr-bal').getBoundingClientRect(); return { fora: a.bottom > innerHeight + 1 || a.top < 0, cobre: !(b.bottom <= a.top + 1 || b.top >= a.bottom - 1) }; });
      if (m.fora) achados.push(`${chave} · treino ${i}: lugar aceso fora da tela`); if (m.cobre) achados.push(`${chave} · treino ${i}: balão cobre o lugar aceso`);
      if (FOTOS && (i === 1 || i === 4 || m.cobre || m.fora)) await p.screenshot({ path: path.join(DIR, `${ap}-${rot}-treino${i}.jpg`), quality: 70 }); if (k !== 1) await letra(p, 1);
      const b = await p.locator('.tr-alvo').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
    await X.ctx.close(); });
  // 5) Guia de abertura (pessoa nova)
  await passo('guia', async () => { const X = await abrir({ cenario: 'novo', mexer: null }), p = X.p; p.setDefaultTimeout(5000); await p.waitForSelector('#boas-vindas');
    for (let i = 1; i <= 8 && (await p.$('.bv-pular')); i++) { await ver(p, 'guia' + i, '#boas-vindas', '.bv-seguir'); await p.click('.bv-seguir'); await p.waitForTimeout(300); }
    await ver(p, 'guia-modo', '#boas-vindas', '.gb-comecar'); await p.click('.gb-comecar'); await p.waitForTimeout(400); await ver(p, 'guia-plantao', '#boas-vindas', '#bv-plantao'); await X.ctx.close(); });
  // 6) Criar conta, com a caixa de instalar
  await passo('criar-conta', async () => { const ios = /iphone|grande/.test(ap), ua = ios ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    const ctx = await nav.newContext({ viewport: { width: w, height: alt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: ua, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { localStorage.setItem('mediplan-uso-off', '1'); }); await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    const p = await ctx.newPage(); p.setDefaultTimeout(5000); await p.goto(url + '?criar=1'); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForSelector('#auth-nome');
    await ver(p, 'criar-conta', '#root', null); if (!(await p.$('#auth-inst .inst-3'))) achados.push(`${chave} · criar-conta: sem os 3 quadrinhos abertos`); await ctx.close(); });
}
(async () => {
  const s = await servidor(), nav = await chromium.launch(), t0 = Date.now(), fila = [];
  APARELHOS.forEach((a) => [1, 1.3].forEach((k) => fila.push([a, k])));
  await Promise.all([0, 1].map(async () => { while (fila.length) { const [a, k] = fila.shift(); await aparelho(nav, s.url, a, k); } }));
  await nav.close(); s.fechar();
  console.log('Medidas:'); Object.keys(medidas).sort().forEach((n) => console.log('  ' + n + ': ' + medidas[n]));
  console.log(achados.length ? 'ACHADOS (' + achados.length + '):\n- ' + achados.sort().join('\n- ') : 'Tudo certo nas telas novas, na simulação');
  console.log(Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(achados.some((x) => / padrao /.test(x)) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
