// Fundos de investimento e a tela de um título só, lidos do print da corretora (formato da XP; nomes e valores inventados):
// (1) lista de fundos colada: nome, saldo, rendimento, classe "Fundos"; importar de novo não duplica;
// (2) tela de um título só ("Saldo a mercado", "Valor aplicado", "Vencimento"), com resto de ícone antes dos rótulos;
// (3) foto em que a leitura pula o nome grande: o app lê de novo de outro jeito; se nem assim, a pessoa escreve o nome;
// (4) classe "Fundos de investimento" em Investimentos (saldo e rendimento, sem vencimento) e lançamento à mão;
// (5) nada sai da tela em 344, 412 e 1440. Com "fotos", salva imagens em ferramentas/saida.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida');
const FOTOS = process.argv.includes('fotos');

const FUNDOS = ['19:58 9 en. E al', '«<« —Fundos de lnvestimento o', 'Total investido', 'Atualizado em 10/12/2026', 'R$ 47.300,00 * R$3.100,00', 'Considera os ativos atuais da sua carteira desde o início O', 'Meus Ativos', '4 ativo(s) encontrado(s)',
  'Sallos Crédito Exemplo FIC FIF RF CP LP RL ” Õ', 'Fundo - Pós-Fixado', '4a Risco Médio 11 O Aposentadoria', 'Saldo R$ 23.800,00', 'Saldo líquido R$ 23.400,00', 'Rendimento a R$ 2.300,00', 'Rentabilidade (12M) 4 12,50%', 'Cotização de resgate D+30 (Dias Corridos)', 'Liquidação de resgate D+1 (Dias Úteis)', 'Resgatar',
  'Horizonte Exemplo Multimercado FIC FIM', 'Fundo - Multimercado', 'Risco Alto 25', 'Saldo R$ 11.200,00', 'Saldo líquido R$ 11.050,00', 'Rendimento ▼ R$ -200,00', 'Rentabilidade (12M) ▼ -1,75%', 'Cotização de resgate D+1 (Dias Úteis)', 'Liquidação de resgate D+2 (Dias Úteis)', 'Resgatar',
  'Atlântico Exemplo Debêntures Incentivadas', 'FIC FIM CP LP', 'Fundo - Inflação', 'Risco Médio 14', 'Saldo R$ 8.000,00', 'Saldo líquido R$ 7.900,00', 'Rendimento ▲ R$ 800,00', 'Liquidação de resgate D+31 (Dias Corridos)',
  'emo BOB o 0 ((/E 0 (o eespçsza', 'Vértice Exemplo FIA', 'Fundo - Ações', 'Risco Alto 30', 'Saldo R$ 4.300,00', 'Rendimento ▲ R$ 200,00'].join('\n');
const NOMES = ['Sallos Crédito Exemplo FIC FIF RF CP LP RL', 'Horizonte Exemplo Multimercado FIC FIM', 'Atlântico Exemplo Debêntures Incentivadas FIC FIM CP LP', 'Vértice Exemplo FIA'];
// [saldo, investido = saldo − rendimento]
const VALORES = { [NOMES[0]]: [23800, 21500], [NOMES[1]]: [11200, 11400], [NOMES[2]]: [8000, 7200], [NOMES[3]]: [4300, 4100] };

const TITULO = (nome) => ['19:49 al — EX', '€ RendaFixa Õ', ...(nome ? [nome] : []), 'Inflação', '1 Risco Médio 17', 'x Saldo a mercado R$ 5.200,00', 'Atualizado em 10/12/2026', 'S&S  Valoraplicado R$ 5.000,00', '(CS Vencimento 15/05/2035', 'Rentabilidade + De 01/12/2025 Até 08/12/2026', 'R$600,00 à 11,00%', '12M v Comparar v', 'Resgatar Investir'].join('\n');
// tela de um fundo só (sem vencimento), como a leitura da foto devolve; nome e valores inventados
const FUNDO_SO = (nome, topo = '€ Fundos deinvestimento [E A') => ['21:381 sE)', ...(topo ? [topo] : []), ...nome, 'Renda Fixa', '. RiscoBaixo 4 ESG', 'em Saldo : : R$ 12.300,00', 'Atualizado em 24/12/2026', 'SE Valor aplicado R$ 11.000,00', 'Rentabilidade +« Dados atualizados em 22 de dez. de 2026', 'R$1.250,00 A 11,36%', 'Rentabilidade v 12 meses v Comparar v', 'nn Rentabilidade por aporte >', 'Resgatar Investir'].join('\n');
// imagem de 1 ponto: o texto "lido" vem do leitor de mentira (window.__mediplanOCR)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const erra = (c, m) => { if (!c) falhas.push(m); };
  const mexer = (d) => { d.investments.push({ id: 'ntnb35', description: 'Tesouro IPCA+ com Juros Semestrais 2035', category: 'Renda Fixa', tipo: 'compra', qty: 0, price: 0, amount: 4800, date: '2026-05-01', posicaoInicial: true }); };
  for (const largura of [412, 344, 1440]) {
    const cel = largura < 721, tag = `[${largura}] `;
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura: cel ? 900 : 950, mexer });
    await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    const dados = async () => JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-data-v2')));
    const ir = async (aba) => { if (cel) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(300); await p.evaluate((t) => document.querySelector(`.dk-item[data-tab="${t}"]`).click(), aba); await p.waitForTimeout(900); } else await irPara(p, aba); };
    const clicar = (re) => p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); return !!b; }, re.source);
    const linhas = () => p.$$eval('.ci-row', (r) => r.map((y) => ({ tk: y.getAttribute('data-tk'), sub: y.querySelector('.ci-tk > small').textContent, txt: y.innerText.replace(/\s+/g, ' '), campo: !!y.querySelector('.ci-nome') })));
    const saldoDe = (x, desc) => { const l = x.investments.filter((i) => i.description === desc && i.saldoRF !== undefined).sort((a, b) => (a.date + (a.em || 0)).localeCompare(b.date + (b.em || 0))); const u = l[l.length - 1]; return u ? { v: u.saldoRF, c: u.base, venc: u.venc, cat: u.category } : null; };
    const investido = (x, desc) => Math.round(x.investments.filter((i) => i.description === desc && i.saldoRF === undefined).reduce((a, i) => a + (i.tipo === 'ajuste' ? Number(i.ajuste || 0) : Number(i.amount)), 0) * 100) / 100;
    const colar = async (texto) => { await p.click('[data-fonte="colar"]'); await p.waitForTimeout(200); await p.fill('.cart-colar', texto); await clicar(/^Ler lista$/); await p.waitForTimeout(500); };
    const adicionar = async () => { await clicar(/^Adicionar \d/); await p.waitForTimeout(700); };

    // ---------- (1) lista de fundos ----------
    await ir('importar'); await p.click('#src-carteira'); await p.waitForTimeout(250);
    await colar(FUNDOS);
    let ls = await linhas();
    erra(JSON.stringify(ls.map((l) => l.tk)) === JSON.stringify(NOMES), tag + 'fundos lidos: ' + ls.map((l) => l.tk).join(' | '));
    erra(ls.every((l) => l.sub === 'Fundo de investimento'), tag + 'rótulo dos fundos: ' + ls.map((l) => l.sub).join(' | '));
    erra(/Saldo R\$\s?23\.800,00/.test((ls[0] || {}).txt || '') && /Rendimento \+ R\$\s?2\.300,00/.test((ls[0] || {}).txt || ''), tag + 'saldo e rendimento do 1º fundo: ' + ((ls[0] || {}).txt || ''));
    erra(/Rendimento − R\$\s?200,00/.test((ls[1] || {}).txt || ''), tag + 'rendimento negativo do 2º fundo: ' + ((ls[1] || {}).txt || ''));
    erra((await sobra(p)) <= 1, tag + 'a revisão dos fundos sai da tela: ' + (await sobra(p)));
    if (FOTOS) { await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.screenshot({ path: path.join(OUT, `fundos-revisao-${largura}.png`) }); }
    await adicionar();
    let x = await dados();
    NOMES.forEach((n) => {
      const novo = x.investments.find((i) => i.description === n && i.tipo === 'compra');
      const sd = saldoDe(x, n);
      erra(novo && novo.category === 'Fundos' && Math.abs(novo.amount - VALORES[n][1]) < 0.01 && novo.posicaoInicial === true, tag + 'fundo gravado: ' + n + ' ' + JSON.stringify(novo && { c: novo.category, a: novo.amount, i: novo.posicaoInicial }));
      erra(sd && sd.v === VALORES[n][0] && sd.c === VALORES[n][1] && sd.cat === 'Fundos' && !sd.venc, tag + 'saldo do fundo: ' + n + ' ' + JSON.stringify(sd));
    });
    // importar de novo, com o saldo de outro dia: corrige, não duplica
    await colar(FUNDOS.replace('Saldo R$ 23.800,00', 'Saldo R$ 24.000,00').replace('Rendimento a R$ 2.300,00', 'Rendimento a R$ 2.500,00'));
    ls = await linhas();
    erra(ls.length === 4 && ls.every((l) => l.sub === 'já está na carteira'), tag + 'segunda vez: ' + ls.map((l) => l.sub).join(' | '));
    await adicionar();
    x = await dados();
    erra(x.investments.filter((i) => i.description === NOMES[0] && i.tipo === 'compra').length === 1, tag + 'fundo duplicado na segunda importação');
    erra(investido(x, NOMES[0]) === 21500 && (saldoDe(x, NOMES[0]) || {}).v === 24000, tag + 'segunda importação: investido ' + investido(x, NOMES[0]) + ' saldo ' + JSON.stringify(saldoDe(x, NOMES[0])));

    // ---------- (2) tela de um título só ----------
    await colar(TITULO('NTN-B- MAI/2035'));
    ls = await linhas();
    erra(ls.length === 1 && ls[0].tk === 'NTN-B 2035' && !ls[0].campo, tag + 'título lido: ' + JSON.stringify(ls));
    erra(/Tesouro IPCA\+ com Juros Semestrais 2035/.test((ls[0] || {}).sub || ''), tag + 'NTN-B 2035 não reconheceu o Tesouro IPCA+ com Juros Semestrais 2035: ' + ((ls[0] || {}).sub || ''));
    erra(/Saldo R\$\s?5\.200,00/.test((ls[0] || {}).txt || '') && /Rendimento \+ R\$\s?200,00/.test((ls[0] || {}).txt || '') && /vence 15\/05\/2035/.test((ls[0] || {}).txt || ''), tag + 'valores do título: ' + ((ls[0] || {}).txt || ''));
    if (FOTOS) { await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.screenshot({ path: path.join(OUT, `titulo-revisao-${largura}.png`) }); }
    await adicionar();
    x = await dados();
    const t35 = saldoDe(x, 'Tesouro IPCA+ com Juros Semestrais 2035');
    erra(t35 && t35.v === 5200 && t35.c === 5000 && t35.venc === '2035-05-15' && investido(x, 'Tesouro IPCA+ com Juros Semestrais 2035') === 5000, tag + 'título corrigido: ' + JSON.stringify(t35) + ' investido ' + investido(x, 'Tesouro IPCA+ com Juros Semestrais 2035'));
    erra(!x.investments.some((i) => /^NTN-B/.test(i.description)), tag + 'criou NTN-B duplicado');
    // título de banco: entra novo, como renda fixa
    await colar(TITULO('CDB BANCO EXEMPLO - JAN/2028').replace('15/05/2035', '10/01/2028'));
    ls = await linhas();
    erra(ls.length === 1 && ls[0].tk === 'CDB BANCO EXEMPLO - JAN/2028' && ls[0].sub === 'Renda fixa', tag + 'CDB lido: ' + JSON.stringify(ls.map((l) => [l.tk, l.sub])));
    await adicionar();
    x = await dados();
    const cdb = x.investments.find((i) => i.description === 'CDB BANCO EXEMPLO - JAN/2028' && i.tipo === 'compra');
    erra(cdb && cdb.category === 'Renda Fixa' && cdb.amount === 5000 && (saldoDe(x, cdb.description) || {}).venc === '2028-01-10', tag + 'CDB gravado: ' + JSON.stringify(cdb && { c: cdb.category, a: cdb.amount }) + JSON.stringify(saldoDe(x, 'CDB BANCO EXEMPLO - JAN/2028')));

    // ---------- (2a) tela de um fundo só ----------
    for (const [caso, texto, nome] of [
      ['normal', FUNDO_SO(['Exemplo Rubi FIF RF CP RL']), 'Exemplo Rubi FIF RF CP RL'],
      ['nome em duas linhas', FUNDO_SO(['Atlântico Exemplo Debêntures', 'Incentivadas FIC FIM']), 'Atlântico Exemplo Debêntures Incentivadas FIC FIM'],
      ['nome com Tesouro', FUNDO_SO(['Exemplo Tesouro Selic FIF RF']), 'Exemplo Tesouro Selic FIF RF'],
      ['print cortado, sem o topo', FUNDO_SO(['Exemplo Jade FIF RF CP RL'], ''), 'Exemplo Jade FIF RF CP RL'],
      ['sem o nome', FUNDO_SO([]), ''],
    ]) {
      await colar(texto); ls = await linhas();
      const u = ls[0] || { txt: '' };
      erra(ls.length === 1 && u.sub === 'Fundo de investimento' && u.campo === !nome && (!nome || u.tk === nome), tag + `fundo só (${caso}): ` + JSON.stringify(ls));
      erra(/Saldo R\$\s?12\.300,00/.test(u.txt) && /Rendimento \+ R\$\s?1\.300,00/.test(u.txt) && !/vence/.test(u.txt), tag + `valores do fundo só (${caso}): ` + u.txt);
      if (caso === 'normal') {
        erra((await sobra(p)) <= 1, tag + 'a revisão do fundo só sai da tela');
        if (FOTOS) { await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `fundo-so-${largura}.png`) }); }
        await adicionar(); await colar(texto); ls = await linhas();
        erra(ls.length === 1 && ls[0].sub === 'já está na carteira', tag + 'fundo só, segunda vez: ' + JSON.stringify(ls));
        await adicionar(); x = await dados();
        const f1 = x.investments.filter((i) => i.description === nome && i.tipo === 'compra');
        erra(f1.length === 1 && f1[0].category === 'Fundos' && f1[0].amount === 11000 && (saldoDe(x, nome) || {}).v === 12300, tag + 'fundo só gravado: ' + JSON.stringify(f1));
      } else { await clicar(/^limpar$/); await p.waitForTimeout(200); }
    }

    // ---------- (2b) o que não pode confundir ----------
    if (largura === 412) {
      // carteira de ações com "Saldo" e "Valor aplicado": continua sendo lida pelo código da bolsa (não vira "Renda fixa" sem nome)
      await colar(['PETR4', 'Quantidade 100', 'Preço médio R$ 30,00', 'Saldo bruto R$ 3.500,00', 'Valor aplicado R$ 3.000,00'].join('\n'));
      ls = await linhas();
      erra(ls.length === 1 && ls[0].tk === 'PETR4' && !ls[0].campo, tag + 'ação com Saldo e Valor aplicado: ' + JSON.stringify(ls.map((l) => [l.tk, l.campo])));
      await clicar(/^limpar$/); await p.waitForTimeout(200);
      // fundo imobiliário tem código: não é cartão de fundo de investimento
      await colar(['XPML11', 'Fundo Imobiliário - Híbrido', 'Quantidade 10', 'Preço médio R$ 100,00', 'Saldo R$ 1.050,00'].join('\n'));
      ls = await linhas();
      erra(ls.length === 1 && ls[0].tk === 'XPML11' && ls[0].sub !== 'Fundo de investimento', tag + 'FII lido como fundo de investimento: ' + JSON.stringify(ls.map((l) => [l.tk, l.sub])));
      await clicar(/^limpar$/); await p.waitForTimeout(200);
      // seta para baixo lida como a letra "v": rendimento negativo
      await colar(['Litoral Exemplo Cambial FIC', 'Fundo - Cambial', 'Saldo R$ 900,00', 'Rendimento v R$ 100,00'].join('\n'));
      ls = await linhas();
      erra(ls.length === 1 && /Rendimento − R\$\s?100,00/.test(ls[0].txt) && /R\$\s?1\.000,00/.test(ls[0].txt), tag + 'seta para baixo lida como letra: ' + ((ls[0] || {}).txt || ''));
      await clicar(/^limpar$/); await p.waitForTimeout(200);
    }

    // ---------- (2b) letra lida errada no celular (29/12/2026): "Satdo", rótulo grudado, "R5" e o valor na linha de baixo ----------
    for (const [caso, texto, tk, campo] of [
      ['Satdo', FUNDO_SO(['Aurora Exemplo FIF RF CP RL']).replace('em Saldo : :', 'em Satdo'), 'Aurora Exemplo FIF RF CP RL', false],
      ['valor embaixo', FUNDO_SO(['Aurora Exemplo FIF RF CP RL']).replace(/em Saldo.*\nAtualizado.*\n/, 'bw Saldo\nAtualizado em 24/12/2026\nR$ 12.300,00\n'), 'Aurora Exemplo FIF RF CP RL', false],
      ['R5', FUNDO_SO(['Aurora Exemplo FIF RF CP RL']).replace('R$ 12.300,00', 'R5 12.300,00'), 'Aurora Exemplo FIF RF CP RL', false],
      ['WValoraplicado', FUNDO_SO(['Aurora Exemplo FIF RF CP RL']).replace('SE Valor aplicado', '& WValoraplicado'), 'Aurora Exemplo FIF RF CP RL', false],
      ['sem investido', FUNDO_SO(['Aurora Exemplo FIF RF CP RL']).replace(/SE Valor aplicado.*/, 'SE Valor aplicado'), 'Aurora Exemplo FIF RF CP RL', true],
    ]) {
      await colar(texto); ls = await linhas(); const t = (ls[0] || {}).txt || '';
      erra(ls.length === 1 && ls[0].tk === tk && /Saldo R\$\s?12\.300,00/.test(t), tag + caso + ': ' + JSON.stringify(ls));
      erra(campo ? /Não li o valor investido/.test(t) && !/Rendimento/.test(t) : /Rendimento \+ R\$\s?1\.300,00/.test(t), tag + caso + ', investido: ' + t);
      if (FOTOS && (campo || caso === 'Satdo')) { await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.screenshot({ path: path.join(OUT, `print-${campo ? 'sem-investido' : 'letra-errada'}-${largura}.png`) }); }
      await clicar(/^limpar$/); await p.waitForTimeout(200);
    }

    // ---------- (3) foto: o nome grande some na primeira leitura ----------
    if (largura === 412) {
      await p.click('[data-fonte="print"]'); await p.waitForTimeout(250);
      // primeira leitura sem o nome; a segunda (em coluna) traz
      await p.evaluate(([sem, com]) => { window.__vezes = []; window.__mediplanOCR = (img, f, modo) => { window.__vezes.push(modo || ''); return modo === '4' ? com : sem; }; }, [TITULO(''), TITULO('LFT - MAR/2031').replace('15/05/2035', '01/03/2031')]);
      await p.setInputFiles('.ci input[type="file"]', { name: 'tela.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(900);
      ls = await linhas();
      const vezes = await p.evaluate(() => window.__vezes);
      erra(JSON.stringify(vezes) === JSON.stringify(['', '4']), tag + 'leituras da foto: ' + JSON.stringify(vezes));
      erra(ls.length === 1 && ls[0].tk === 'LFT 2031' && !ls[0].campo && ls[0].sub === 'Renda fixa', tag + 'foto, segunda leitura: ' + JSON.stringify(ls.map((l) => [l.tk, l.sub, l.campo])));
      await clicar(/^limpar$/); await p.waitForTimeout(200);
      // nem a segunda leitura traz o nome: a pessoa escreve
      await p.evaluate((sem) => { window.__vezes = []; window.__mediplanOCR = (img, f, modo) => { window.__vezes.push(modo || ''); return sem; }; }, TITULO('').replace('15/05/2035', '20/08/2030'));
      await p.setInputFiles('.ci input[type="file"]', { name: 'tela.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(900);
      ls = await linhas();
      erra(ls.length === 1 && ls[0].campo && ls[0].tk === 'Renda fixa 2030', tag + 'foto sem nome: ' + JSON.stringify(ls.map((l) => [l.tk, l.campo])));
      await p.fill('.ci-nome input', 'LCA Banco Exemplo 2030'); await p.waitForTimeout(200);
      if (FOTOS) { await p.evaluate(() => document.querySelector('.pr-res').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -90)); await p.screenshot({ path: path.join(OUT, 'titulo-sem-nome-412.png') }); }
      await adicionar();
      x = await dados();
      const lca = x.investments.find((i) => i.description === 'LCA Banco Exemplo 2030' && i.tipo === 'compra');
      erra(lca && lca.category === 'Renda Fixa' && lca.amount === 5000 && (saldoDe(x, 'LCA Banco Exemplo 2030') || {}).v === 5200, tag + 'nome escrito pela pessoa: ' + JSON.stringify(lca && { c: lca.category, a: lca.amount }));
      erra(!x.investments.some((i) => /^Renda fixa 2030/.test(i.description)), tag + 'ficou com o nome provisório');
      // print sem nada de investimento: mensagem clara (lê duas vezes antes de desistir)
      await p.evaluate(() => { window.__vezes = []; window.__mediplanOCR = (img, f, modo) => { window.__vezes.push(modo || ''); return 'Bom dia\nNenhum valor aqui'; }; });
      await p.setInputFiles('.ci input[type="file"]', { name: 'nada.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(700);
      const msg = await p.evaluate(() => { const e = document.querySelector('.ci .note-bad'); return e ? e.textContent : ''; });
      erra(/Não encontrei investimentos em “nada\.png”/.test(msg) && /nome e o valor/.test(msg), tag + 'mensagem do print sem nada: ' + msg);
      await p.evaluate(() => { delete window.__mediplanOCR; });
    }

    // ---------- (4) classe Fundos em Investimentos ----------
    await ir('investimentos');
    await p.evaluate(() => [...document.querySelectorAll('.subtab')].find((b) => /Ativos/.test(b.textContent)).click()); await p.waitForTimeout(500);
    const classe = await p.evaluate(() => { const c = document.querySelector('[data-classe="Fundos"]'); if (!c) return null; const b = c.querySelector('.cl-name b'); const vis = [...b.querySelectorAll('span')].find((s) => getComputedStyle(s).display !== 'none'); return { nome: (vis || b).textContent, txt: c.querySelector('.cl-head').innerText.replace(/\s+/g, ' ') }; });
    erra(classe && /^Fundos/.test(classe.nome) && /59\.800/.test(classe.txt), tag + 'classe Fundos em Ativos: ' + JSON.stringify(classe));
    if (classe) {
      if (!(await p.$('[data-classe="Fundos"].open'))) { await p.evaluate(() => document.querySelector('[data-classe="Fundos"] .cl-head').click()); await p.waitForTimeout(400); }
      erra((await sobra(p)) <= 1, tag + 'Ativos com fundos sai da tela: ' + (await sobra(p)));
      if (FOTOS) { await p.evaluate(() => document.querySelector('[data-classe="Fundos"]').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -100)); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `fundos-ativos-${largura}.png`) }); }
      await p.evaluate((n) => { const a = document.querySelector(`[data-asset="${n}"] .ac-top`); if (a) a.click(); }, NOMES[1]); await p.waitForTimeout(400);
      const aberto = await p.evaluate((n) => { const a = document.querySelector(`[data-asset="${n}"]`); if (!a) return null; return { saldo: !!a.querySelector('[data-rf-saldo]'), rend: !!a.querySelector('[data-rf-rend]'), venc: /Vencimento/.test(a.innerText), txt: a.innerText.replace(/\s+/g, ' ').slice(0, 260) }; }, NOMES[1]);
      erra(aberto && aberto.saldo && aberto.rend && !aberto.venc, tag + 'fundo aberto: ' + JSON.stringify(aberto));
      erra((await sobra(p)) <= 1, tag + 'fundo aberto sai da tela: ' + (await sobra(p)));
      if (FOTOS && largura !== 344) { await p.evaluate((n) => document.querySelector(`[data-asset="${n}"]`).scrollIntoView({ block: 'center' }), NOMES[1]); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `fundos-aberto-${largura}.png`) }); }
    }
    // lançamento à mão
    await p.evaluate(() => { document.querySelector('#inv-novo').scrollIntoView({ block: 'center' }); document.querySelector('#inv-novo').click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => { const a = document.querySelector('#inv-cat'); if (a) a.click(); }); await p.waitForTimeout(250);
    const chip = await p.evaluate(() => { const b = document.querySelector('[data-inv-cat="Fundos"]'); if (b) b.click(); return !!b; }); await p.waitForTimeout(300);
    erra(chip, tag + 'sem a categoria Fundos no novo investimento');
    if (chip) {
      const campo = await p.evaluate(() => { const i = [...document.querySelectorAll('.form-grid input')].find((y) => y.offsetParent && /fundo/i.test(y.placeholder || '')); if (i) i.focus(); return !!i; });
      erra(campo, tag + 'sem o campo do nome do fundo');
      await p.keyboard.type('Fundo Exemplo Manual FIC FIM');
      await p.evaluate(() => { const f = [...document.querySelectorAll('.form-grid .field')].find((y) => y.offsetParent && /Valor investido/.test(y.textContent)); f.querySelector('input').focus(); });
      await p.keyboard.type('150000'); await p.waitForTimeout(200);
      erra((await sobra(p)) <= 1, tag + 'formulário do fundo sai da tela: ' + (await sobra(p)));
      await p.click('#inv-salvar'); await p.waitForTimeout(700);
      x = await dados();
      const man = x.investments.find((i) => i.description === 'Fundo Exemplo Manual FIC FIM');
      erra(man && man.category === 'Fundos' && man.amount === 1500 && !man.qty, tag + 'fundo lançado à mão: ' + JSON.stringify(man && { c: man.category, a: man.amount, q: man.qty }));
    }
    erra(!erros.length, tag + 'erros na página: ' + erros.join(' | '));
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo: fundos de investimento e a tela de um título só são lidos do print, sem duplicar.');
})();
