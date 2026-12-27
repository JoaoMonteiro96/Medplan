// Site no computador (13/12/2026): Visão do ano, busca (Ctrl+K), Recebimentos em tabela, "Quem me deve",
// plantões por hospital abaixo do calendário, Contas que ordena pelo cabeçalho e as planilhas para baixar.
// Confere também que o celular não ganhou nada disso e que nada sai da tela em 1100, 1280 e 1440.
// Uso: node ferramentas/testes/computador.cjs [fotos]   (fotos salva em ferramentas/saida/computador)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'); const OUT = path.join(__dirname, '..', 'saida', 'computador');
if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
const num = (t) => Number(String(t).replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.')) || 0;

(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const erro = (m) => { falhas.push(m); console.log('  FALHA:', m); };
  const hoje = new Date(); const ANO = hoje.getFullYear(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const mesAnt = (hoje.getMonth() + 11) % 12;

  // ---------- 1) computador, modo Completo ----------
  {
    // um plantão já feito e ainda não pago, com a data de pagamento vencida há 20 dias: tem que aparecer como atrasado
    // o app roda no fuso de Brasília/Bahia (UTC-3): a data do atraso é contada nesse fuso; os plantões de 12h ganham turno (SD/SN)
    const mexer = (d) => { const v = d.vinculos.find((x) => x.tipo !== 'mensal'); const dia = new Date(Date.now() - 3 * 3600e3 - 20 * 86400e3).toISOString().slice(0, 10); d.shifts.forEach((x, i) => { if (!x.periodo && Number(x.hours) === 12) x.periodo = i % 3 === 0 ? 'SN' : 'SD'; }); d.shifts.push({ id: 'atraso-teste', vinculoId: v.id, date: dia, hours: 12, gross: 1500, recebido: false, prazoDias: 0, periodo: 'SN' }); };
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1440, altura: 900, escala: FOTOS ? 2 : 1, mexer });
    const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    const foto = async (n) => { if (FOTOS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
    console.log('Computador (1440), Completo');

    // barra de cima nova
    if (!(await p.$('#tb-busca'))) erro('sem o botão Buscar na barra de cima');
    if (await p.evaluate(() => [...document.querySelectorAll('.topbar2 .tb-gear, .topbar2 .tb-ajuda')].some((x) => x.offsetParent))) erro('engrenagem ou Ajuda ainda na barra de cima do computador');
    if (!(await p.evaluate(() => /Bom dia|Boa tarde|Boa noite/.test(document.querySelector('.tb-title').innerText)))) erro('Hoje sem o cumprimento no título');
    await foto('01-hoje');

    // Visão do ano
    await irPara(p, 'ano'); await p.waitForTimeout(900);
    if (!(await p.$('#visao-ano'))) erro('a Visão do ano não abriu');
    else {
      const t = await p.evaluate(() => { const tb = document.querySelector('#an-meses .an-tb'); const cab = [...tb.querySelectorAll('thead th')].map((x) => x.innerText.trim()); const l = tb.querySelector('tr[data-linha="liq"]'); const c = [...l.querySelectorAll('td')].map((x) => x.innerText.trim()); return { cab, c, rotulos: [...tb.querySelectorAll('tbody th')].map((x) => x.innerText.trim()) }; });
      if (t.cab.filter((x) => /^(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)$/i.test(x)).length !== 12) erro('a tabela do ano não tem os 12 meses: ' + t.cab.join(' '));
      // limpa por padrão: só três linhas e o gráfico; o resto em "Mais detalhes" e nas abas
      if (t.rotulos.join('|') !== 'Receita líquida|Despesas|Sobra') erro('o resumo do ano devia abrir só com Receita líquida, Despesas e Sobra: ' + t.rotulos.join('|'));
      if ((await p.$$('#an-meses .an-graf td button')).length !== 12) erro('faltam as 12 barras do gráfico do ano');
      await p.click('#an-mais'); await p.waitForTimeout(300);
      const r2 = await p.evaluate(() => [...document.querySelectorAll('#an-meses .an-tb tbody th')].map((x) => x.innerText.trim()));
      for (const r of ['Receita bruta', 'Impostos', 'Receita líquida', 'Despesas', 'Sobra', 'Investido', 'Ainda livre']) if (!r2.includes(r)) erro('falta a linha "' + r + '" em Mais detalhes');
      await p.click('#an-mais'); await p.waitForTimeout(300);
      await p.click('[data-an-aba="plantoes"]'); await p.waitForTimeout(300);
      const r3 = await p.evaluate(() => [...document.querySelectorAll('#an-plantoes .an-tb tbody th')].map((x) => x.innerText.trim()));
      for (const r of ['Plantões', 'Horas', 'Ganho por hora']) if (!r3.includes(r)) erro('falta a linha "' + r + '" na aba Plantões');
      await p.click('[data-an-aba="resumo"]'); await p.waitForTimeout(300);
      const meses = t.c.slice(0, 12).map(num), total = num(t.c[t.c.length - 1]), mesHoje = new Date(Date.now() - 3 * 3600e3).getUTCMonth(), ano12 = meses.reduce((a, v) => a + v, 0);
      const ateHoje = meses.slice(0, mesHoje + 1).reduce((a, v) => a + v, 0); // a última coluna soma só até o mês de hoje
      if (Math.abs(ateHoje - total) > 12) erro(`total da receita líquida não bate com a soma dos meses até hoje: ${ateHoje} x ${total}`);
      if (!(total > 0)) erro('receita líquida do ano zerada');
      // o total da tabela tem que ser o mesmo do cartão de cima quando o ano já acabou de ser lançado (aqui: só confere que o cartão existe)
      if ((await p.$$('#visao-ano .an-kpis .kpi-box')).length !== 4) erro('faltam os 4 números do topo da visão do ano');
      await p.click('[data-an-aba="hospitais"]'); await p.waitForTimeout(300);
      if (!(await p.$('#an-hospitais'))) erro('a aba Por hospital não abriu');
      else {
        const h = await p.evaluate(() => [...document.querySelectorAll('#an-hospitais tbody th')].map((x) => x.innerText.trim()));
        if (!h.some((x) => /Hospital Central/.test(x))) erro('Hospital Central fora da tabela por hospital: ' + h.join(', '));
        await p.click('[data-an-aba="despesas"]'); await p.waitForTimeout(300);
        if (!(await p.$('#an-despesas'))) erro('a aba Despesas não abriu');
        else { await p.click('#an-despesas .seg-btn:nth-child(2)'); await p.waitForTimeout(300); if (!(await p.$('#an-despesas .an-tb.com-pago'))) erro('"Contas fixas" não abriu'); }
      }
      await p.click('[data-an-aba="resumo"]'); await p.waitForTimeout(300);
      if (await sobra(p)) erro('visão do ano sai da tela em 1440');
      await foto('02-visao-ano');
      // planilha
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#an-baixar')]);
      if (!dl) erro('a planilha do ano não baixou');
      else {
        const arq = await dl.path(); const txt = fs.readFileSync(arq, 'utf8');
        if (!/sallos-ano-\d{4}\.csv/.test(dl.suggestedFilename())) erro('nome da planilha: ' + dl.suggestedFilename());
        if (!/MÊS A MÊS/.test(txt) || !/Receita líquida;/.test(txt) || !/RECEITA LÍQUIDA POR HOSPITAL/.test(txt) || !/CONTAS FIXAS/.test(txt)) erro('planilha do ano incompleta');
        if (/;'-?\d/.test(txt)) erro('planilha com número escrito como texto (apóstrofo)');
        const linha = txt.split(/\r?\n/).find((l) => /^Receita líquida;/.test(l)).split(';');
        if (Math.abs(num(linha[linha.length - 1]) - ano12) > 12) erro(`total da planilha (${linha[linha.length - 1]}) diferente da soma dos 12 meses da tela (${ano12})`);
      }
      // com os valores ocultos não baixa
      await p.click('.tb-olho'); await p.waitForTimeout(300);
      const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 1500 }).catch(() => null), p.click('#an-baixar')]);
      if (dl2) erro('baixou a planilha com os valores ocultos');
      if (!(await p.evaluate(() => /Mostre os valores/.test(document.body.innerText)))) erro('sem o aviso "Mostre os valores" ao baixar com valores ocultos');
      if (await p.evaluate(() => /\d{2}\.\d{3}/.test(document.querySelector('#an-meses .an-tb tbody').innerText.replace(/\d+h/g, '')))) erro('visão do ano mostra valores com "Ocultar valores" ligado');
      await p.click('.tb-olho'); await p.waitForTimeout(300);
      // trocar de ano e abrir um mês
      await p.click('#ano-troca button[aria-label="Ano anterior"]'); await p.waitForTimeout(500);
      if ((await p.evaluate(() => document.querySelector('#ano-troca .mp-open').innerText.trim())) !== String(ANO - 1)) erro('a seta não trocou o ano');
      await p.click('#ano-troca button[aria-label="Próximo ano"]'); await p.waitForTimeout(500);
      await p.evaluate((n) => { [...document.querySelectorAll('#an-meses thead th button')][n].click(); }, mesAnt); await p.waitForTimeout(900);
      const onde = await p.evaluate(() => ({ mes: (document.querySelector('.month-pill .mp-l') || {}).innerText || '', aba: (document.querySelector('.dsb-i.on') || {}).innerText || '' }));
      if (!onde.mes.includes(MES[mesAnt]) || !/Hoje/.test(onde.aba)) erro('clicar no mês não abriu o mês: ' + JSON.stringify(onde));
      await p.evaluate((n) => { const b = [...document.querySelectorAll('.month-pill button')].find((x) => x.getAttribute('aria-label') === 'Próximo mês'); if (b && n !== 11) b.click(); }, mesAnt); await p.waitForTimeout(500);
      if (mesAnt === 11) { await p.evaluate(() => [...document.querySelectorAll('.month-pill button')].find((x) => x.getAttribute('aria-label') === 'Próximo mês').click()); await p.waitForTimeout(500); }
    }

    // busca geral
    await p.keyboard.press('Control+k'); await p.waitForTimeout(500);
    if (!(await p.$('#busca-geral'))) erro('Ctrl+K não abriu a busca');
    else {
      if ((await p.evaluate(() => document.activeElement && document.activeElement.tagName)) !== 'INPUT') erro('a busca abriu sem o cursor no campo');
      await p.keyboard.type('hosp'); await p.waitForTimeout(400);
      const it = await p.evaluate(() => [...document.querySelectorAll('.bg-it')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
      if (!it.some((x) => /Hospital Central/.test(x))) erro('a busca não achou o Hospital Central: ' + it.join(' | '));
      await foto('03-busca');
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      if (await p.$('#busca-geral')) erro('Esc não fechou a busca');
      await p.click('#tb-busca'); await p.waitForTimeout(400); await p.keyboard.type('contas'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      if (!(await p.evaluate(() => /Contas/.test((document.querySelector('.dsb-i.on') || {}).innerText || '')))) erro('buscar "contas" + Enter não abriu Contas');
      await p.keyboard.press('/'); await p.waitForTimeout(400);
      if (!(await p.$('#busca-geral'))) erro('a tecla / não abriu a busca');
      await p.keyboard.type(MES[mesAnt].toLowerCase()); await p.waitForTimeout(300);
      if (!(await p.evaluate((m) => new RegExp('^' + m + ' de \\d{4}').test((document.querySelector('.bg-it b') || {}).innerText || ''), MES[mesAnt]))) erro('a busca não ofereceu o mês');
      await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      if (!(await p.evaluate((m) => ((document.querySelector('.month-pill .mp-l') || {}).innerText || '').includes(m), MES[mesAnt]))) erro('escolher o mês na busca não trocou o mês');
      await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.type(MES[hoje.getMonth()].toLowerCase() + ' ' + ANO); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.type('petr4'); await p.waitForTimeout(300);
      if (!(await p.evaluate(() => [...document.querySelectorAll('.bg-it')].some((x) => /PETR4/.test(x.innerText) && /análise completa/.test(x.innerText))))) erro('a busca não ofereceu a análise do papel');
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.type('cobro'); await p.waitForTimeout(300);
      if (!(await p.evaluate(() => [...document.querySelectorAll('.bg-it')].some((x) => /cobro um hospital/i.test(x.innerText))))) erro('a busca não achou a pergunta da Ajuda');
      else { await p.keyboard.press('Enter'); await p.waitForTimeout(900); if (!(await p.evaluate(() => /Como cobro um hospital/.test(document.body.innerText) && !!document.querySelector('[role="dialog"]')))) erro('a pergunta da Ajuda não abriu'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /Fechar/.test(x.getAttribute('aria-label') || x.innerText)); if (b) b.click(); }); await p.waitForTimeout(500); }
      // digitando num campo, "/" não abre a busca
    }

    // Recebimentos em tabela
    await irPara(p, 'faturamento'); await p.waitForTimeout(900);
    if (!(await p.$('#fat-tabela .rc-tb'))) erro('Recebimentos sem a tabela do computador');
    else {
      const info = () => p.evaluate(() => ({ n: document.querySelectorAll('#fat-tabela .rc-l').length, liq: [...document.querySelectorAll('#fat-tabela .rc-l td:nth-child(6)')].map((x) => x.innerText), atr: [...document.querySelectorAll('#fat-tabela .rc-l.atr')].map((x) => x.innerText.replace(/\s+/g, ' ')), cab: [...document.querySelectorAll('#fat-tabela thead th')].map((x) => x.innerText.trim()) }));
      const a0 = await info();
      if (a0.cab.filter(Boolean).map((x) => x.toUpperCase()).join('|') !== 'DATA|ORIGEM|HORAS|VALOR|CAI EM|SITUAÇÃO|EDITAR') erro('Recebimentos devia abrir só com as colunas principais: ' + a0.cab.join(' | '));
      await p.click('#rc-colunas'); await p.waitForTimeout(300); // "Mais colunas"
      const a = await info();
      for (const c of ['DATA', 'ORIGEM', 'HORAS', 'BRUTO', 'IMPOSTO', 'LÍQUIDO', 'R$/HORA', 'CAI EM', 'SITUAÇÃO']) if (!a.cab.some((x) => x.toUpperCase() === c)) erro('falta a coluna ' + c + ' em Recebimentos: ' + a.cab.join(' | ')); // "R$/hora" desde 27/12/2026: o nome do hospital precisa do espaço
      if (!a.atr.length || !/20 dias/.test(a.atr.join(' ')) || !/Cobrar/.test(a.atr.join(' '))) erro('o plantão atrasado não aparece com os dias e o Cobrar: ' + a.atr.join(' || '));
      await foto('04-recebimentos');
      await p.click('#fat-tabela [data-rc-ord="liq"]'); await p.waitForTimeout(300);
      const b = (await info()).liq.map(num);
      if (b.some((v, i) => i > 0 && v > b[i - 1] + 0.001)) erro('ordenar por Líquido não pôs o maior primeiro: ' + b.slice(0, 5).join(', '));
      await p.click('#fat-tabela [data-rc-ord="liq"]'); await p.waitForTimeout(300);
      const c = (await info()).liq.map(num);
      if (c.some((v, i) => i > 0 && v < c[i - 1] - 0.001)) erro('segundo clique em Líquido não inverteu a ordem');
      await p.click('#fat-tabela [data-rc-ord="liq"]'); await p.waitForTimeout(300); // terceiro clique: volta à ordem normal
      await p.click('#fat-tabela [data-rc-sit="areceber"]'); await p.waitForTimeout(300);
      if (await p.evaluate(() => [...document.querySelectorAll('#fat-tabela .rc-l')].some((x) => x.querySelector('.pl-ok')))) erro('o filtro "A receber" mostra linha já recebida');
      const pe = await p.evaluate(() => document.querySelector('#fat-tabela tfoot').innerText.replace(/\s+/g, ' '));
      if (!/Total · \d+ de \d+/.test(pe)) erro('rodapé da tabela não diz quantas linhas estão no filtro: ' + pe);
      await p.click('#fat-tabela [data-rc-sit="atrasados"]'); await p.waitForTimeout(300);
      if ((await info()).n !== 1) erro('o filtro "Atrasados" devia mostrar 1 linha');
      // marcar como recebido pela tabela e desfazer
      await p.click('#fat-tabela .rc-l .pl-rb'); await p.waitForTimeout(800);
      if (!((await dados()).shifts.find((x) => x.id === 'atraso-teste') || {}).recebido) erro('"Recebi" na tabela não marcou o plantão');
      const desfez = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); return !!b; }); await p.waitForTimeout(700);
      if (!desfez) erro('sem Desfazer depois do "Recebi" da tabela');
      else if (((await dados()).shifts.find((x) => x.id === 'atraso-teste') || {}).recebido) erro('Desfazer não desmarcou o plantão');
      await p.click('#fat-tabela [data-rc-sit="todos"]'); await p.waitForTimeout(300);
      // filtro por hospital e editar na linha
      await p.selectOption('#rc-hosp', await p.evaluate(() => [...document.querySelectorAll('#rc-hosp option')].find((x) => /UPA Norte/.test(x.textContent)).value)); await p.waitForTimeout(300);
      if (await p.evaluate(() => [...document.querySelectorAll('#fat-tabela .rc-l')].some((x) => x.dataset.grupo !== 'UPA Norte'))) erro('o filtro por hospital deixou passar outro hospital');
      await p.selectOption('#rc-hosp', ''); await p.waitForTimeout(300); // 26/12/2026: pagamento com vários plantões não tem lápis; cargo e plantão sozinho têm
      await p.click('#fat-tabela .rc-l .fz-pen'); await p.waitForTimeout(500);
      if (!(await p.$('#fat-tabela tr.rc-ed .fz-ed'))) erro('o lápis não abriu a edição do plantão na tabela');
      await p.click('#fat-tabela .rc-l .fz-pen'); await p.waitForTimeout(300);
      await p.selectOption('#rc-hosp', ''); await p.waitForTimeout(300);
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#rc-baixar')]);
      if (!dl) erro('a planilha de Recebimentos não baixou'); else { const txt = fs.readFileSync(await dl.path(), 'utf8'); if (!/Dias de atraso/.test(txt) || !/atrasado;20/.test(txt) || !/^Total;/m.test(txt)) erro('planilha de Recebimentos incompleta'); }
      // quem me deve
      const qd = await p.evaluate(() => { const q = document.querySelector('#quem-deve'); return q ? { cab: [...q.querySelectorAll('thead th')].map((x) => x.innerText.trim().toUpperCase()), txt: q.innerText.replace(/\s+/g, ' '), cobrar: !!q.querySelector('.pl-cob'), a1: [...q.querySelectorAll('td.qd-a1')].map((x) => x.innerText) } : null; });
      if (!qd) erro('sem o quadro "Quem me deve"');
      else { for (const c2 of ['NO PRAZO', '1 A 30 DIAS', 'TOTAL']) if (!qd.cab.includes(c2)) erro('"Quem me deve" sem a coluna ' + c2); if (qd.cab.includes('MAIS DE 60')) erro('"Quem me deve" mostra a faixa "Mais de 60" sem ninguém nela'); if (!qd.cobrar) erro('"Quem me deve" sem o botão Cobrar no hospital atrasado'); if (!qd.a1.length) erro('"Quem me deve" não pôs o atraso de 20 dias na coluna de 1 a 30 dias'); if (!/em atraso/.test(qd.txt)) erro('"Quem me deve" sem o resumo do atraso: ' + qd.txt.slice(0, 120)); }
      if (await sobra(p)) erro('Recebimentos sai da tela em 1440');
      await p.evaluate(() => document.querySelector('#quem-deve').scrollIntoView({ block: 'center' })); await foto('05-quem-me-deve');
    }

    // plantões por hospital, abaixo do calendário
    await irPara(p, 'calendario'); await p.waitForTimeout(900);
    const pr = await p.evaluate(() => { const q = document.querySelector('#plantoes-resumo'); return q ? { cab: [...q.querySelectorAll('thead th')].map((x) => x.innerText.trim().toUpperCase()), linhas: q.querySelectorAll('tbody tr').length, tot: (q.querySelector('tfoot') || {}).innerText || '' } : null; });
    if (!pr) erro('sem o quadro de plantões por hospital abaixo do calendário');
    else { for (const c of ['PLANTÕES', 'HORAS', 'À NOITE', 'FIM DE SEMANA', 'LÍQUIDO', 'R$ POR HORA', 'JÁ RECEBIDO']) if (!pr.cab.includes(c)) erro('plantões por hospital sem a coluna ' + c); if (pr.linhas < 2) erro('plantões por hospital com menos de 2 hospitais'); }
    if (!(await p.$('.cal-grid, .cal, [class*="cal-"]'))) erro('o calendário sumiu');
    await p.evaluate(() => { const q = document.querySelector('#plantoes-resumo'); if (q) q.scrollIntoView({ block: 'center' }); }); await foto('06-plantoes-por-hospital');

    // Contas: ordenar pelo cabeçalho e baixar
    await irPara(p, 'despesas'); await p.waitForTimeout(900);
    if (!(await p.$('#xl-baixar'))) erro('Contas sem "Baixar planilha"');
    else {
      await p.click('#exp-list [data-sort="valor"]'); await p.waitForTimeout(300);
      const v = await p.evaluate(() => [...document.querySelectorAll('#exp-list .xl-secbox')].map((sx) => [...sx.querySelectorAll('.xl-row:not(.xl-head) .xl-amt')].map((x) => x.innerText)));
      for (const g of v) { const n = g.map(num); if (n.some((x, i) => i > 0 && x > n[i - 1] + 0.001)) erro('Contas: ordenar por Valor não pôs o maior primeiro: ' + g.join(', ')); }
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#xl-baixar')]);
      if (!dl) erro('a planilha de Contas não baixou'); else { const txt = fs.readFileSync(await dl.path(), 'utf8'); if (!/Vencimento;Descrição;Categoria/.test(txt) || !/^Total;/m.test(txt)) erro('planilha de Contas incompleta'); }
      const cx = await p.evaluate(() => { const r = [...document.querySelectorAll('#cx-caixinhas > *')].map((x) => Math.round(x.getBoundingClientRect().top)); return r; });
      if (cx.length >= 3 && new Set(cx.slice(0, 3)).size !== 1) erro('as três caixinhas de Contas não estão na mesma linha: ' + cx.join(','));
      await foto('07-contas');
    }
    // Início: comparação com o mês anterior
    await irPara(p, 'inicio'); await p.waitForTimeout(800);
    if (!(await p.evaluate(() => /[▲▼] \d+,\d% vs /.test((document.querySelector('#fluxo-sobra') || {}).innerText || '')))) erro('Início sem a comparação com o mês anterior');

    // nada sai da tela nas larguras do computador
    for (const [w, h] of [[1100, 700], [1280, 720], [1440, 900], [1920, 1080]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
      for (const aba of ['inicio', 'ano', 'faturamento', 'calendario', 'despesas', 'investimentos']) {
        await irPara(p, aba); await p.waitForTimeout(500);
        const sb = await sobra(p); if (sb) erro(`${aba} sai ${sb}px da tela em ${w}`);
        const corte = await p.evaluate(() => { const d = document.querySelector('.dsb'), pe = document.querySelector('.dsb-pe'), nv = document.querySelector('.dsb-nav'); if (!d || !pe) return 'sem barra lateral'; const r = d.getBoundingClientRect(), q = pe.getBoundingClientRect(); return q.bottom > r.bottom + 1 || r.bottom > innerHeight + 1 ? 'rodapé da barra lateral cortado' : ''; });
        if (corte && aba === 'inicio') erro(`${corte} em ${w}x${h}`);
      }
      if (FOTOS && w === 1280) { await irPara(p, 'ano'); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, '08-visao-ano-1280.png') }); }
    }
    if (erros.length) erro('erros de JavaScript: ' + erros.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ---------- 2) computador, tema escuro e modo Simples ----------
  {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 1366, altura: 768, tema: 'escuro', cenario: 'simples', escala: 1 });
    console.log('Computador (1366), Simples, tema escuro');
    await irPara(p, 'ano'); await p.waitForTimeout(900);
    const r = await p.evaluate(() => [...document.querySelectorAll('#an-meses tbody th')].map((x) => x.innerText.trim()));
    if (!r.includes('Entra') || !r.includes('Sai') || r.includes('Impostos') || r.includes('Investido')) erro('visão do ano no modo Simples com as linhas erradas: ' + r.join(', '));
    if (await sobra(p)) erro('visão do ano sai da tela em 1366 (Simples)');
    await irPara(p, 'faturamento'); await p.waitForTimeout(800);
    if (await p.$('#fat-tabela')) erro('o modo Simples ganhou a tabela completa de Recebimentos');
    if (!(await p.$('#fat-plantoes'))) erro('Recebimentos do modo Simples sem a lista');
    await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.type('invest'); await p.waitForTimeout(300);
    if (await p.evaluate(() => [...document.querySelectorAll('.bg-it')].some((x) => /^Investimentos/.test(x.innerText.trim())))) erro('a busca do modo Simples oferece Investimentos');
    if (FOTOS) await p.screenshot({ path: path.join(OUT, '09-busca-escuro.png') });
    await p.keyboard.press('Escape');
    if (erros.length) erro('erros de JavaScript (Simples): ' + erros.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ---------- 3) celular e tablet: nada disso aparece ----------
  for (const largura of [412, 900]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura: 900, escala: 1 });
    console.log(largura === 412 ? 'Celular (412)' : 'Tablet (900)');
    if (await p.evaluate(() => [...document.querySelectorAll('#tb-busca')].some((x) => x.offsetParent))) erro(`botão Buscar aparece em ${largura}`);
    if (await p.evaluate(() => [...document.querySelectorAll('[data-tab="ano"]')].some((x) => x.offsetParent))) erro(`"Visão do ano" aparece em ${largura}`);
    await p.keyboard.press('Control+k'); await p.waitForTimeout(400);
    if (await p.$('#busca-geral')) erro(`Ctrl+K abriu a busca em ${largura}`);
    await p.evaluate(() => { const b = document.querySelector('.dk-btn[data-tab="calendario"], .ns-tab[data-tab="faturamento"]'); if (b) b.click(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos'); if (b) b.click(); }); await p.waitForTimeout(700);
    if (await p.$('#fat-tabela')) erro(`a tabela do computador aparece em ${largura}`);
    if (!(await p.$('#fat-plantoes'))) erro(`Recebimentos sem a lista em ${largura}`);
    if (await p.$('#plantoes-resumo')) erro(`plantões por hospital aparece em ${largura}`);
    if (await sobra(p)) erro(`Recebimentos sai da tela em ${largura}`);
    if (erros.length) erro(`erros de JavaScript (${largura}): ` + erros.slice(0, 3).join(' | '));
    await ctx.close();
  }

  await nav.close(); s.fechar();
  console.log(falhas.length ? `\n${falhas.length} falha(s).` : '\nTudo certo: o computador ganhou as telas novas e o celular ficou como era.');
  process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
