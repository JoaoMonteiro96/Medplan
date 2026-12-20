// Renda fixa com rendimento estimado (19/12/2026): a pessoa liga no título e diz quanto rende (% do CDI, prefixado ou IPCA +).
// Confere a conta, o saldo informado como novo ponto de partida, o vencimento sem inventar saldo, desligar, sem internet e as larguras.
// CDI e IPCA de mentira (0,05% por dia útil e 0,4% por mês). `fotos` salva em ferramentas/saida/rf.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, sobra } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'rf'), FOTOS = process.argv.includes('fotos');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HOJE = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia na Bahia
const ha = (n) => { const d = new Date(HOJE + 'T12:00:00'); d.setDate(d.getDate() - n); return iso(d); };
const CDI = []; { const d = new Date('2025-01-02T12:00:00'); while (iso(d) < HOJE) { if (d.getDay() !== 0 && d.getDay() !== 6) CDI.push({ data: iso(d), taxa: 0.05 }); d.setDate(d.getDate() + 1); } }
const IPCA = []; { const d = new Date('2025-01-01T12:00:00'); while (iso(d).slice(0, 7) < HOJE.slice(0, 7)) { IPCA.push({ mes: iso(d).slice(0, 7) + '-01', taxa: 0.4 }); d.setMonth(d.getMonth() + 1); } }
const fatorCdi = (d1, pct) => CDI.filter((x) => x.data >= d1 && x.data < HOJE).reduce((f) => f * (1 + 0.0005 * pct / 100), 1);
const num = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.'));

async function abrir(nav, url, { w = 412, h = 900, tema = 'claro', internet = true, mexer }) {
  const d = dadosDeTeste('completo');
  d.investments.push({ id: 'cdb1', description: 'CDB Banco Azul', category: 'Renda Fixa', tipo: 'compra', qty: 0, price: 0, amount: 10000, date: ha(200), posicaoInicial: true });
  d.investments.push({ id: 'cdb2', description: 'CDB Prefixado 2028', category: 'Renda Fixa', tipo: 'compra', qty: 0, price: 0, amount: 5000, date: ha(365), posicaoInicial: true });
  d.investments.push({ id: 'lci1', description: 'LCI Banco Verde', category: 'Reserva de oportunidade', tipo: 'compra', qty: 0, price: 0, amount: 20000, date: ha(90) });
  d.investments.push({ id: 'fd1', description: 'Fundo Horizonte', category: 'Fundos', tipo: 'compra', qty: 0, price: 0, amount: 8000, date: ha(90) });
  if (mexer) mexer(d);
  const cel = w < 721;
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: cel, hasTouch: cel, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript(([d, t]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-tema', t); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, tema]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  if (internet) await p.route(/supabase\.co\/rest\/v1\/(cdi_diario|ipca_mensal)/, (r) => {
    const u = new URL(r.request().url()), q = u.searchParams;
    if (/cdi_diario/.test(u.pathname)) { const f = q.get('data') || '', off = Number(q.get('offset') || 0), lim = Number(q.get('limit') || 1000);
      const l = CDI.filter((x) => (f.startsWith('gt.') ? x.data > f.slice(3) : x.data >= f.slice(4))); return r.fulfill({ json: l.slice(off, off + lim) }); }
    const f = (q.get('mes') || '').slice(4); return r.fulfill({ json: IPCA.filter((x) => x.mes >= f) });
  });
  await p.goto(url); await p.waitForTimeout(2300);
  await p.addStyleTag({ content: '#splash{display:none!important} *,*::before,*::after{animation:none!important;transition:none!important}' });
  if (cel) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.dk-item[data-tab="investimentos"]').click()); }
  else await p.evaluate(() => [...document.querySelectorAll('.dsb-i[data-tab="investimentos"]')].find((x) => x.offsetParent).click());
  await p.waitForTimeout(900);
  await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /Ativos/.test(b.textContent)).click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('.cl-card:not(.open) .cl-head').forEach((b) => b.click())); await p.waitForTimeout(400); // abre todas as classes
  return { ctx, p, erros };
}
const abrirAtivo = async (p, nome) => { await p.evaluate((n) => { const a = document.querySelector(`[data-asset="${n}"]`); if (!a.classList.contains('open')) a.querySelector('.ac-top').click(); }, nome); await p.waitForTimeout(350); };
const valorDe = (p, nome) => p.evaluate((n) => document.querySelector(`[data-asset="${n}"] .tb-s b`).textContent, nome).then(num);
const linha = (p, nome) => p.evaluate((n) => { const a = document.querySelector(`[data-asset="${n}"]`); return { sub: a.querySelector('.tb-id small').textContent, pill: (a.querySelector('.tb-s .tb-r-cel') || a.querySelector('.tb-r') || {}).textContent || '' }; }, nome);
const dados = async (p) => JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2')));
const ligar = async (p, nome, tipo, v) => {
  await abrirAtivo(p, nome);
  await p.evaluate((n) => { const a = document.querySelector(`[data-asset="${n}"]`); (a.querySelector('[data-rf-est]') || a.querySelector('[data-rf-est-mudar]')).click(); }, nome); await p.waitForTimeout(250);
  await p.click(`[data-asset="${nome}"] [data-rf-tipo="${tipo}"]`); await p.fill(`[data-asset="${nome}"] [data-rf-est-v]`, v);
  await p.click(`[data-asset="${nome}"] [data-rf-est-usar]`); await p.waitForTimeout(900);
};
const perto = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;

(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const foto = async (p, nome, sel) => { if (!FOTOS) return; if (sel) await p.evaluate((x) => document.querySelector(x).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, nome + '.png') }); };
  // ---------- 1) celular 412: ligar pelo CDI ----------
  let { ctx, p, erros } = await abrir(nav, s.url, {});
  let l = await linha(p, 'CDB Banco Azul');
  if (!/valor investido/.test(l.sub) || /%/.test(l.pill)) falhas.push('antes de ligar já mostra rentabilidade: ' + JSON.stringify(l));
  if (await p.$('[data-asset="Fundo Horizonte"] [data-rf-est]')) falhas.push('fundo fechado mostra o botão');
  await abrirAtivo(p, 'Fundo Horizonte');
  if (await p.$('[data-asset="Fundo Horizonte"] [data-rf-est]')) falhas.push('fundo de investimento não tem taxa combinada: não devia ter "Estimar o rendimento"');
  await abrirAtivo(p, 'CDB Banco Azul');
  if (!(await p.$('[data-asset="CDB Banco Azul"] [data-rf-est]'))) falhas.push('sem o botão "Estimar o rendimento"');
  await foto(p, '1-antes-412', '[data-asset="CDB Banco Azul"] [data-rf-est]');
  await p.click('[data-asset="CDB Banco Azul"] [data-rf-est]'); await p.waitForTimeout(250);
  if (!(await p.$eval('[data-asset="CDB Banco Azul"] [data-rf-est-usar]', (b) => b.disabled))) falhas.push('Usar devia estar desligado sem número');
  await p.fill('[data-asset="CDB Banco Azul"] [data-rf-est-v]', '110'); await foto(p, '2-form-412', '[data-rf-est-form]');
  await p.click('[data-asset="CDB Banco Azul"] [data-rf-est-usar]'); await p.waitForTimeout(900);
  const esp1 = Math.round(10000 * fatorCdi(ha(200), 110) * 100) / 100;
  let v = await valorDe(p, 'CDB Banco Azul'); l = await linha(p, 'CDB Banco Azul');
  if (!perto(v, esp1)) falhas.push(`CDI 110%: esperado ${esp1}, veio ${v}`);
  if (!/estimado/.test(l.sub) || !/%/.test(l.pill)) falhas.push('linha sem "estimado" ou sem a rentabilidade: ' + JSON.stringify(l));
  let x = await dados(p); let it = x.investments.filter((i) => i.description === 'CDB Banco Azul' && i.saldoRF !== undefined);
  if (it.length !== 1 || it[0].saldoRF !== 0 || !it[0].rende || it[0].rende.t !== 'cdi' || it[0].rende.v !== 110 || it[0].amount !== 0 || it[0].ajuste !== 0) falhas.push('lançamento do "quanto rende": ' + JSON.stringify(it));
  if (!x.__sujos || !JSON.stringify(x.__sujos).includes(it[0] ? it[0].id : '?')) falhas.push('o lançamento novo não ficou marcado para subir para a nuvem');
  const txt = await p.$eval('[data-asset="CDB Banco Azul"] [data-rf-est-on]', (e) => e.textContent);
  if (!/Rende 110% do CDI/.test(txt) || !/antes do imposto/.test(txt)) falhas.push('texto do cartão: ' + txt);
  const rot = await p.$eval('[data-asset="CDB Banco Azul"] [data-rf-saldo] span', (e) => e.textContent);
  if (!/estimado/.test(rot)) falhas.push('campo do saldo sem "estimado": ' + rot);
  await foto(p, '3-ligado-412', '[data-asset="CDB Banco Azul"] [data-rf-est-on]');
  if (await sobra(p) > 0) falhas.push('412: tela passando da largura');
  // aviso com Desfazer
  await ligar(p, 'CDB Banco Azul', 'cdi', '120');
  v = await valorDe(p, 'CDB Banco Azul'); if (!perto(v, Math.round(10000 * fatorCdi(ha(200), 120) * 100) / 100)) falhas.push('mudar para 120%: ' + v);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((y) => y.offsetParent && /^Desfazer$/i.test(y.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(600);
  v = await valorDe(p, 'CDB Banco Azul'); if (!perto(v, esp1)) falhas.push('Desfazer não voltou para 110%: ' + v);
  // total da carteira soma a estimativa
  // ---------- 2) saldo de verdade vira o ponto de partida ----------
  await p.fill('[data-asset="CDB Banco Azul"] [data-rf-saldo] input', '1100000'); await p.waitForTimeout(150);
  await p.click('[data-rf-salvar]'); await p.waitForTimeout(700);
  v = await valorDe(p, 'CDB Banco Azul'); if (!perto(v, 11000)) falhas.push('saldo informado hoje devia valer 11.000: ' + v);
  x = await dados(p); it = x.investments.filter((i) => i.description === 'CDB Banco Azul' && i.saldoRF !== undefined);
  if (it.length !== 1 || it[0].saldoRF !== 11000 || !it[0].rende || it[0].rende.v !== 110) falhas.push('saldo de hoje não levou o "quanto rende": ' + JSON.stringify(it));
  // vencimento não inventa saldo nem apaga o informado
  await p.fill('[data-asset="CDB Banco Azul"] input[type=date]', '2028-06-01'); await p.waitForTimeout(500);
  x = await dados(p); it = x.investments.filter((i) => i.description === 'CDB Banco Azul' && i.saldoRF !== undefined);
  if (it.length !== 1 || it[0].saldoRF !== 11000 || it[0].venc !== '2028-06-01' || !it[0].rende) falhas.push('vencimento: ' + JSON.stringify(it));
  // desligar: fica o saldo informado
  await p.click('[data-asset="CDB Banco Azul"] [data-rf-est-off]'); await p.waitForTimeout(600);
  v = await valorDe(p, 'CDB Banco Azul'); l = await linha(p, 'CDB Banco Azul');
  if (!perto(v, 11000) || /estimado/.test(l.sub)) falhas.push('desligar: ' + v + ' ' + l.sub);
  if (!(await p.$('[data-asset="CDB Banco Azul"] [data-rf-est]'))) falhas.push('desligado, o botão de estimar devia voltar');
  // ---------- 3) prefixado e IPCA + ----------
  await ligar(p, 'CDB Prefixado 2028', 'pre', '12');
  v = await valorDe(p, 'CDB Prefixado 2028'); // 365 dias corridos: entre 246 e 262 dias úteis
  if (!(v >= 5000 * Math.pow(1.12, 244 / 252) && v <= 5000 * Math.pow(1.12, 262 / 252))) falhas.push('prefixado 12% em 1 ano: ' + v);
  await ligar(p, 'LCI Banco Verde', 'ipca', '6');
  v = await valorDe(p, 'LCI Banco Verde'); // 90 dias: IPCA de uns 2 a 3 meses (0,4% ao mês) e 6% ao ano por uns 60 dias úteis
  if (!(v > 20000 * 1.008 * Math.pow(1.06, 56 / 252) && v < 20000 * 1.0125 * Math.pow(1.06, 66 / 252))) falhas.push('IPCA + 6% em 90 dias: ' + v);
  const tx = await p.$eval('[data-asset="LCI Banco Verde"] [data-rf-est-on]', (e) => e.textContent); if (!/IPCA \+ 6% ao ano/.test(tx)) falhas.push('texto IPCA: ' + tx);
  // histórico do título e Lançamentos
  const hist = await p.$$eval('[data-asset="LCI Banco Verde"] .ac-hist[data-saldo]', (r) => r.map((y) => y.textContent));
  if (!hist.some((h) => /Rendimento estimado/.test(h) && /IPCA \+ 6%/.test(h))) falhas.push('histórico do título: ' + hist.join(' | '));
  await foto(p, '4-ipca-412', '[data-asset="LCI Banco Verde"] [data-rf-est-on]');
  if (erros.length) falhas.push('412: ' + erros.join(' | '));
  await ctx.close();

  // ---------- 4) aporte depois do saldo, saldo antigo + estimativa, e vencimento antigo de saldo zero ----------
  ({ ctx, p, erros } = await abrir(nav, s.url, { mexer: (d) => {
    d.investments.push({ id: 's1', description: 'CDB Banco Azul', category: 'Renda Fixa', date: ha(100), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 10500, base: 10000, em: 1, rende: { t: 'cdi', v: 100 } });
    d.investments.push({ id: 'a2', description: 'CDB Banco Azul', category: 'Renda Fixa', tipo: 'compra', qty: 0, price: 0, amount: 2000, date: ha(50) });
    d.investments.push({ id: 's2', description: 'CDB Banco Azul', category: 'Renda Fixa', date: ha(10), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 2, venc: '2029-01-02' }); // formato novo: só o vencimento
    d.investments.push({ id: 's3', description: 'CDB Prefixado 2028', category: 'Renda Fixa', date: ha(20), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 5600, base: 5000, em: 3 });
    d.investments.push({ id: 's4', description: 'CDB Prefixado 2028', category: 'Renda Fixa', date: ha(5), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 4, venc: '2028-03-01' });
  } }));
  const esp4 = Math.round((10500 * fatorCdi(ha(100), 100) / fatorCdi(ha(50), 100) + 2000) * fatorCdi(ha(50), 100) * 100) / 100;
  v = await valorDe(p, 'CDB Banco Azul'); if (!perto(v, esp4, 0.03)) falhas.push(`saldo + aporte depois: esperado ${esp4}, veio ${v}`);
  v = await valorDe(p, 'CDB Prefixado 2028'); if (!perto(v, 5600)) falhas.push('vencimento de saldo zero apagou o saldo informado antes: ' + v);
  await abrirAtivo(p, 'CDB Banco Azul');
  const t4 = await p.$eval('[data-asset="CDB Banco Azul"] [data-rf-est-on]', (e) => e.textContent); if (!/Parte do saldo de/.test(t4)) falhas.push('não diz de que saldo parte: ' + t4);
  if (erros.length) falhas.push('caso 4: ' + erros.join(' | '));
  await ctx.close();

  // ---------- 5) sem internet: nada de estimativa inventada (CDI); prefixado funciona ----------
  ({ ctx, p, erros } = await abrir(nav, s.url, { internet: false, mexer: (d) => {
    d.investments.push({ id: 's1', description: 'CDB Banco Azul', category: 'Renda Fixa', date: ha(1), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 1, rende: { t: 'cdi', v: 110 } });
    d.investments.push({ id: 's2', description: 'CDB Prefixado 2028', category: 'Renda Fixa', date: ha(1), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 1, rende: { t: 'pre', v: 12 } });
  } }));
  v = await valorDe(p, 'CDB Banco Azul'); l = await linha(p, 'CDB Banco Azul');
  if (!perto(v, 10000) || /estimado/.test(l.sub)) falhas.push('sem internet devia mostrar só o investido: ' + v + ' ' + l.sub);
  await abrirAtivo(p, 'CDB Banco Azul');
  const t5 = await p.$eval('[data-asset="CDB Banco Azul"] [data-rf-est-on]', (e) => e.textContent); if (!/quando houver internet/.test(t5)) falhas.push('sem internet, texto: ' + t5);
  v = await valorDe(p, 'CDB Prefixado 2028'); if (!(v > 5400)) falhas.push('prefixado não precisa de internet: ' + v);
  if (erros.length) falhas.push('sem internet: ' + erros.join(' | '));
  await ctx.close();

  // ---------- 6) larguras e temas ----------
  const liga = (d) => {
    d.investments.push({ id: 's1', description: 'CDB Banco Azul', category: 'Renda Fixa', date: ha(1), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 1, rende: { t: 'cdi', v: 110 } });
    d.investments.push({ id: 's2', description: 'LCI Banco Verde', category: 'Reserva de oportunidade', date: ha(1), tipo: 'ajuste', qty: 0, price: 0, amount: 0, ajuste: 0, saldoRF: 0, base: 0, em: 1, rende: { t: 'ipca', v: 6.5 } });
  };
  for (const [w, h, tema] of [[344, 800, 'claro'], [344, 800, 'escuro'], [412, 900, 'escuro'], [690, 900, 'claro'], [1440, 900, 'claro']]) {
    ({ ctx, p, erros } = await abrir(nav, s.url, { w, h, tema, mexer: liga }));
    await abrirAtivo(p, 'CDB Banco Azul');
    const r = await p.evaluate(() => { const a = document.querySelector('[data-asset="CDB Banco Azul"]'), ar = a.getBoundingClientRect(); const fora = [...a.querySelectorAll('.rf-est *, .ac-stat *, .tb-id small')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > ar.right + 1 || b.left < ar.left - 1); }).length;
      const cort = [...a.querySelectorAll('.rf-est-t b, .tb-id small, .ac-stat > span')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent); return { fora, cort }; });
    if (r.fora || r.cort.length) falhas.push(`${w} ${tema}: fora ${r.fora}, cortado ${r.cort.join(' / ')}`);
    if (await sobra(p) > 0) falhas.push(`${w} ${tema}: tela passando da largura`);
    await foto(p, `5-ligado-${w}-${tema}`, '[data-asset="CDB Banco Azul"] [data-rf-est-on]');
    await p.click('[data-asset="CDB Banco Azul"] [data-rf-est-mudar]'); await p.waitForTimeout(250);
    const r2 = await p.evaluate(() => { const f = document.querySelector('[data-rf-est-form]'), fr = f.getBoundingClientRect(); return [...f.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > fr.right + 1 || e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON'); }).length; });
    if (r2) falhas.push(`${w} ${tema}: formulário com ${r2} coisa(s) fora ou cortada(s)`);
    await foto(p, `6-form-${w}-${tema}`, '[data-rf-est-form]');
    if (erros.length) falhas.push(`${w} ${tema}: ` + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo');
})();
