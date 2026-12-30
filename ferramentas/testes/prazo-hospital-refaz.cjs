// Mudar o prazo (ou o fechamento do mês) de um hospital refaz a data de pagamento dos plantões AINDA NÃO recebidos
// e não mexe nos já recebidos (17/12/2026). Hospital de teste só com plantões de meses à frente (fica em "Outros hospitais").
// Uso: node ferramentas/testes/prazo-hospital-refaz.cjs
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
// dia fixo em botões (17/12/2026): clica no botão do valor; se não houver, "Outro" e a lista
const prazoEsc = async (p, g, v) => (g === 'mes' ? p.selectOption('[data-prazo-mes]', String(v)) : p.fill(`[data-prazo-${g}]`, g === 'corte' && String(v) === '0' ? '' : String(v)));
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let ok = true;
  const falha = (m) => { ok = false; console.log('FALHA', m); };
  const hj = new Date(); const y = hj.getFullYear(), m = hj.getMonth();
  const iso = (a, b, c) => `${a}-${String(b + 1).padStart(2, '0')}-${String(c).padStart(2, '0')}`;
  const { p, ctx, erros } = await abrirApp(nav, s.url, { largura: 412, mexer: (d) => {
    d.vinculos.push({ id: 'v-fecha', tipo: 'plantao', nome: 'Hospital Fecha', cor: '#7C3AED', prazoPadrao: 30, forma: 'pf' });
    // dois plantões a receber (15/03 e 16/03 de 2028, longe de hoje) e um já recebido
    const base = (id, date, rec) => ({ id, vinculoId: 'v-fecha', date, gross: 1000, hours: 12, recebido: !!rec, prazoDias: 30, payDate: date.replace(/-\d\d$/, '-28') });
    d.shifts.push(base('sf1', '2028-03-15'), base('sf2', '2028-03-16'), { ...base('sf3', '2028-03-10', true), payDate: '2028-04-09' });
  } });
  await irPara(p, 'faturamento').catch(() => {});
  // abre pelo menu Plantões > Recebimentos
  await p.evaluate(() => { const b = document.querySelector('.dock .dk-btn[data-tab="calendario"]'); if (b) b.click(); }); await p.waitForTimeout(500);
  const abriu = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Recebimentos/.test(x.textContent) && x.offsetParent); if (b) { b.click(); return true; } return false; });
  await p.waitForTimeout(700);
  await p.evaluate(() => { const b = document.querySelector('#fz-adicionar'); });
  const abreFicha = async (pg, nome) => { const cl = (s) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); return true; } return false; }, s);
  // 30/12/2026: a ficha do hospital abre tocando nele (o botão "Hospitais e cargos" saiu)
  if (await cl(`[data-sem="${nome}"] .pl-t`)) return true; if (!(await cl(`[data-abre-pl="${nome}"]`)) && !(await cl(`[data-abre-pl-ant="${nome}"]`)) && !(await cl(`.pl-it[data-grupo="${nome}"] .pl-t, .pl-it[data-ant="${nome}"] .pl-t`))) return false;
  await pg.waitForTimeout(400); return cl(`[data-ed-hosp="${nome}"]`); }, gav = await abreFicha(p, 'Hospital Fecha');
  await p.waitForTimeout(500);
  if (!gav) { console.log('NÃO VERIFICADO: não achei a gaveta "Outros hospitais" (tela mudou?)', abriu); await nav.close(); s.fechar(); process.exit(2); }
  await p.waitForTimeout(400); await p.click('#hosp-form [data-ve="cai"]'); await p.waitForTimeout(300); await prazoEsc(p, 'corte', '15'); await prazoEsc(p, 'dia', '10'); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.fz-ed button')].find((x) => /Salvar alterações/.test(x.textContent)); b.click(); }); await p.waitForTimeout(800);
  const sh = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.filter((x) => x.vinculoId === 'v-fecha').reduce((o, x) => (o[x.id] = x, o), {}));
  const pad = (n) => String(n).padStart(2, '0');
  if (sh.sf1.payDate !== '2028-04-10') falha('15/03 fechando dia 15 deveria cair 10/04/2028, caiu ' + sh.sf1.payDate);
  if (sh.sf2.payDate !== '2028-05-10') falha('16/03 deveria cair 10/05/2028, caiu ' + sh.sf2.payDate);
  if (sh.sf3.payDate !== '2028-04-09') falha('plantão já recebido foi mexido: ' + sh.sf3.payDate);
  if (sh.sf1.prazoDias !== -1510) falha('prazoDias guardado errado: ' + sh.sf1.prazoDias);
  if (erros.length) falha('erro na página: ' + erros[0]);
  console.log(JSON.stringify(Object.values(sh).map((x) => [x.id, x.payDate, x.prazoDias])));
  console.log(ok ? 'Tudo certo' : 'FALHOU');
  await ctx.close(); await nav.close(); s.fechar(); process.exit(ok ? 0 : 1);
})();
