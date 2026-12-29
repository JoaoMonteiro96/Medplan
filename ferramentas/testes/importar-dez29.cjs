// Consertos do Importar de 29/12/2026: o que se toca na tela e o que fica gravado. Aceita "fotos" (salva em ferramentas/saida/importar29).
const B = require('./importar-casos/base.cjs'), { chromium } = require('playwright'), { servidor, sobra } = require('../comum.cjs'), fs = require('fs'), path = require('path');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/importar29'); if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
let erros = 0, n = 0; const ok = (c, t) => { n++; if (!c) { erros++; console.log('ERRO: ' + t); } };
const PDF = 'application/pdf', csv = (nome, b) => ({ n: nome, m: 'text/csv', b });
const nota = (num, dia, l) => ['NOTA DE CORRETAGEM', 'Nr. nota ' + num + ' Folha 1', ...(dia ? ['Data pregão', '99999999 1 ' + dia] : []), ...l];
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
const foto = async (p, nome, sel) => { ok((await sobra(p)) <= 0, nome + ': sai da tela'); if (!FOTOS) return; if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(DIR, nome + '.png') }); };
(async () => {
  const s = await servidor(), nav = await chromium.launch(), abre = (f, op) => B.abre(nav, s.url, f, op);
  const passos = [
    async () => { // digitar 10,05 tecla por tecla; somar ou não; gravar
      const p = await abre('cplan', { mexer: (d) => { d.investments = d.investments.filter((i) => i.description !== 'ITSA4'); } });
      await B.poe(p, [csv('corretora-a.csv', 'Ativo;Quantidade;Preço médio\nITSA4;100;10,00'), csv('corretora-b.csv', 'Ativo;Quantidade;Preço médio\nITSA4;200;13,00\nCDB Banco X 2028;1;5.000,00')]);
      const r = await B.ver(p); ok(/\{300 ; 12/.test(r.linhas[0]), 'soma as duas corretoras: ' + r.linhas[0]); ok(r.linhas.length === 2, 'CDB da planilha aparece');
      await foto(p, 'somou-412', '[data-junta]');
      await p.click('[data-junta] .link-btn'); await p.waitForTimeout(200); ok(/\{200 ; 13/.test((await B.ver(p)).linhas[0]), '"é a mesma" usa o último arquivo'); await p.click('[data-junta] .link-btn'); await p.waitForTimeout(200);
      const pm = p.locator('[data-tk="ITSA4"] .ci-f input').nth(1); await pm.click(); await pm.fill(''); await pm.pressSequentially('10,05'); ok((await pm.inputValue()) === '10,05', 'digita 10,05: ' + (await pm.inputValue()));
      await p.click('text=/^Adicionar 2 ativos$/'); await p.waitForTimeout(1200); const i = (await dados(p)).investments;
      const it = i.find((x) => x.description === 'ITSA4'); ok(it && it.qty === 300 && it.price === 10.05, 'gravou 300 x 10,05'); ok(i.some((x) => x.description === 'CDB Banco X 2028' && x.amount === 5000), 'gravou o CDB'); await p.context().close();
    },
    async () => { // sinal trocado: grava as compras, não o pagamento
      const p = await abre('fatura'); await B.poe(p, csv('banco.csv', 'Data,Descrição,Valor\n2026-12-15,MERCADO BOM,-210.45\n2026-12-16,POSTO SOL,-150.00\n2026-12-17,PAGAMENTO,900.00'));
      ok(/sinal trocado/.test(await p.innerText('#imp-infos')), 'avisa que acertou o sinal'); await foto(p, 'sinal-412', '#imp-infos'); await foto(p, 'fatura-412', '.imp-card');
      await p.click('.imp-actions .btn-primary'); await p.waitForTimeout(1200); const f = (await dados(p)).expenses.filter((e) => e.imported && e.itens).pop(); ok(f && Math.abs(f.amount - 360.45) < 0.01 && f.itens.length === 2, 'fatura de 360,45 com 2 compras: ' + JSON.stringify(f && [f.amount, f.itens.length])); await p.context().close();
    },
    async () => { // nota mandada em Fatura: um toque abre no lugar certo; print em Nota vai para a carteira
      const p = await abre('fatura'); await B.poe(p, { n: 'nota.pdf', m: PDF, b: await B.pdf(nav, nota(77, '15/12/2026', ['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D'])) });
      await foto(p, 'opcao-certa-412', '#imp-saida'); await p.click('#imp-trocar'); await p.waitForSelector('.imp-row', { timeout: 15000 }); ok(/PETR4/.test((await B.ver(p)).linhas[0]), 'abriu a nota no lugar certo'); await p.context().close();
      const q = await abre('b3'); await B.poe(q, csv('minha.csv', 'Ativo;Quantidade;Preço médio\nITSA4;100;10,00')); await q.click('#imp-trocar'); await q.waitForSelector('.ci-row', { timeout: 15000 }); ok(/ITSA4/.test((await B.ver(q)).linhas[0]), 'planilha própria lida na opção certa'); await q.context().close();
    },
    async () => { // nota sem data: não importa sem a pessoa dizer o dia
      const p = await abre('nota'); await B.poe(p, { n: 'sem-data.pdf', m: PDF, b: await B.pdf(nav, nota(5, '', ['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D'])) });
      const bt = p.locator('.imp-actions .btn-primary'); ok(await bt.isDisabled(), 'sem data não importa'); await foto(p, 'sem-data-412', '#nota-data'); await p.fill('#nota-data input', '2026-12-10'); ok(!(await bt.isDisabled()), 'com a data, importa');
      await bt.click(); await p.waitForTimeout(1200); ok((await dados(p)).investments.some((i) => i.description === 'PETR4' && i.date === '2026-12-10'), 'gravou no dia escolhido'); await p.context().close();
    },
    async () => { // 3 notas: repetida fica de fora, ilegível avisa, com senha espera; a boa entra
      const b = await B.pdf(nav, nota(123, '15/12/2026', ['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D']));
      const p = await abre('nota'); await B.poe(p, [{ n: 'nota.pdf', m: PDF, b }, { n: 'nota (1).pdf', m: PDF, b }, { n: 'recibo.pdf', m: PDF, b: await B.pdf(nav, ['Recibo de consulta']) }]);
      const t = await p.innerText('#b3-avisos'); ok(/igual a um arquivo/.test(t) && /recibo\.pdf/.test(t), 'avisos na revisão: ' + t); await foto(p, 'tres-notas-412', '#b3-avisos');
      await p.click('.imp-actions .btn-primary'); await p.waitForTimeout(1200); ok((await dados(p)).investments.filter((i) => i.description === 'PETR4').length === 1, 'nota repetida gravada uma vez'); await p.context().close();
    },
    async () => { // PDF escaneado (só imagem): lido como foto
      const im = await B.tela(nav, '<div style="padding:20px;font-size:15px"><b>NOTA DE CORRETAGEM</b><br>Data pregão 15/12/2026<br><br>C VISTA PETR4 100 30,00 3.000,00 D<br><br>V VISTA VALE3 10 60,00 600,00 C</div>', 520);
      const pg = await nav.newPage(); await pg.setContent(`<img style="width:700px" src="data:image/png;base64,${im.toString('base64')}">`); await pg.waitForTimeout(300); const b = await pg.pdf({ format: 'A4' }); await pg.close();
      const p = await abre('nota'); const r = await B.poe(p, { n: 'escaneada.pdf', m: PDF, b }); ok(r.linhas.length === 2 && /PETR4/.test(r.linhas.join()) && /VALE3/.test(r.linhas.join()), 'PDF escaneado: ' + JSON.stringify(r)); await p.context().close();
    },
    async () => { // cripto pelo print grava como Cripto, e o CDB da lista com o rendimento
      const p = await abre('print'); const im = await B.tela(nav, '<h2>Carteira</h2><p>Bitcoin &nbsp; R$ 9.000,00</p><p>0,0150 BTC</p><p>CDB Banco X 110% CDI &nbsp; R$ 5.500,00</p><p>Aplicado R$ 5.000,00</p>');
      await B.poe(p, { n: 'p.png', m: 'image/png', b: im }); const pm = p.locator('[data-tk="BTC"] .ci-f input').nth(1); await pm.fill('500000'); await foto(p, 'cripto-cdb-412', '.pr-res'); await p.click('text=/^Adicionar 2 ativos$/'); await p.waitForTimeout(1200);
      const i = (await dados(p)).investments; ok(i.some((x) => x.description === 'BTC' && x.category === 'Cripto' && x.qty === 0.015 && x.amount === 7500), 'BTC como cripto'); ok(i.some((x) => /^CDB Banco X/.test(x.description) && x.amount === 5000) && i.some((x) => /^CDB Banco X/.test(x.description) && x.saldoRF === 5500), 'CDB com investido e saldo'); await p.context().close();
    },
    async () => { // telas estreita, escura e computador
      for (const [nome, op] of [['344', { largura: 344 }], ['412-escuro', { tema: 'escuro' }]]) { const p = await abre('fatura', op); await B.poe(p, { n: 'extrato-da-corretora-com-nome-muito-comprido-2026.pdf', m: PDF, b: await B.pdf(nav, nota(77, '15/12/2026', ['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D'])) }); await foto(p, 'opcao-certa-' + nome, '#imp-saida'); await p.context().close(); }
      const { p } = await require('../comum.cjs').abrirApp(nav, s.url, { largura: 1440, altura: 900 }); await require('../comum.cjs').irPara(p, 'importar'); await p.evaluate(() => [...document.querySelectorAll('.choice')].find((x) => /Fatura/.test(x.textContent)).click()); await p.waitForTimeout(300);
      await B.poe(p, { n: 'foto.png', m: 'image/png', b: await B.tela(nav, '<h2>Fatura</h2><p>15/12 MERCADO BOM R$ 210,45</p><p>16/12 POSTO SOL R$ 150,00</p>') }); ok(/lida como foto/.test(await p.innerText('#imp-infos')), 'avisa que é foto'); await foto(p, 'fatura-foto-1440'); await p.context().close();
    },
  ];
  const fila = [...passos]; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) { const f = fila.shift(); try { await f(); } catch (e) { erros++; console.log('ERRO: ' + e.message.slice(0, 260)); } } }));
  await nav.close(); s.fechar(); console.log(erros ? erros + ' erro(s)' : `Tudo certo (${n} verificações)`); process.exit(erros ? 1 : 0);
})();
