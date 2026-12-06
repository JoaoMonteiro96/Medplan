// Fatura do Nubank em CSV (date,title,amount), fictícia: acentos estragados ("CrÃ©dito"), lojas que o app aprendeu,
// "Valor pendente do mês anterior" ignorado (não é compra nova) e pagamento ignorado.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const CSV = path.join(__dirname, '..', 'dados', 'fatura-nubank-teste.csv');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const A = await abrirApp(nav, s.url, { largura: 412 }); const p = A.p;
  const tocar = (re, sel = 'button, a') => p.evaluate(([r, s2]) => { const b = [...document.querySelectorAll(s2)].find((x) => x.offsetParent && new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, [re, sel]);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn')].find((x) => /Mais/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  await tocar('^Importar'); await p.waitForTimeout(700);
  await tocar('Fatura do cart', 'button'); await p.waitForTimeout(500);
  for (const i of await p.$$('input[type=file]')) { const acc = (await i.getAttribute('accept')) || ''; if (/csv/.test(acc)) { await i.setInputFiles(CSV); break; } }
  await p.waitForTimeout(1500);
  const linhas = await p.evaluate(() => [...document.querySelectorAll('.imp-row')].map((r) => ({ d: r.querySelector('.imp-desc').textContent, acao: (r.querySelectorAll('select')[0] || {}).value || '', cat: (r.querySelectorAll('select')[1] || {}).value || '' })));
  const de = (n) => linhas.find((l) => l.d.startsWith(n)) || {};
  ok(linhas.length === 9, 'leu as 9 linhas: ' + linhas.length);
  ok(de('Pix no Crédito').d, 'acento consertado: ' + linhas.map((l) => l.d).filter((d) => /Pix/.test(d)).join(''));
  ok(de('Valor pendente do mês').acao === 'ignorar', 'saldo do mês anterior ignorado: ' + de('Valor pendente').acao);
  ok(de('Pagamento recebido').acao === 'ignorar', 'pagamento ignorado');
  ok(de('Deltaexpresso').cat === 'restaurante', 'café: ' + de('Deltaexpresso').cat);
  ok(de('Limp Car').cat === 'transporte', 'lava-jato: ' + de('Limp Car').cat);
  ok(de('Estudios Wellness').cat === 'academia', 'academia: ' + de('Estudios Wellness').cat);
  ok(de('Mpest').cat === 'moradia', 'dedetização: ' + de('Mpest').cat);
  ok(de('Brapi').cat === 'assinaturas', 'assinatura: ' + de('Brapi').cat);
  ok(de('Dl *Uberrides').cat === 'transporte', 'Uber: ' + de('Dl *Uberrides').cat);
  ok(!A.erros.length, 'sem erros na página ' + A.erros.join(' | '));
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
