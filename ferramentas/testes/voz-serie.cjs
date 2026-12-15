// Sallos Voice: série de plantões ("de 15 em 15 dias a partir do dia 3", "toda semana até março"), 15/12/2026.
// Regras do aparelho, ficha da IA (de mentira), a confirmação com a lista de datas, "Até", pular o que já está na agenda,
// lançar todos de uma vez com um Desfazer só, e "não entendi" quando a IA não acha nada (sem virar despesa).
// "fotos" salva as telas em ferramentas/saida.
const path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra, isoDaqui } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos');
let falhou = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) falhou++; };
const mexer = (d) => {
  d.shifts = [{ id: 'a', vinculoId: 'v3', date: isoDaqui(3), gross: 1600, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: isoDaqui(33) }];
};
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  for (const [larg, tema] of [[412, 'claro'], [344, 'escuro'], [1440, 'claro']]) {
    const { p, erros } = await abrirApp(nav, s.url, { largura: larg, mexer, tema });
    await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    await p.waitForFunction(() => window.__voz, null, { timeout: 15000 });
    const w = larg + ' ' + tema;
    if (larg === 412) {
      // regras do aparelho
      const r = await p.evaluate(() => {
        const ctx = { hoje: '2026-12-13', hospitais: [{ id: 'v3', nome: 'Hospital Central' }, { id: 'v5', nome: 'UPA Norte' }], shifts: [], cargos: [] };
        const f = (t) => { const x = window.__voz.interpretarFala(t, ctx); return [x.acao, x.cada || 0, x.vid || x.nomeNovo || '', x.valor || 0]; };
        return { a: f('plantão de 15 em 15 dias na UPA Norte a partir do dia 20 por 1850'), b: f('plantão toda semana no Hospital Central sábado'), c: f('plantão quinzenal na UPA Norte dia 18'), d: f('plantão de 2 em 2 semanas no Hospital Central dia 19'), e: f('plantão na UPA Norte dia 20'),
          s: window.__voz.datasSerie ? null : 'x' };
      });
      ok(r.a[0] === 'novo' && r.a[1] === 15 && r.a[2] === 'v5' && r.a[3] === 1850, 'regras: "de 15 em 15 dias" ' + JSON.stringify(r.a));
      ok(r.b[1] === 7 && r.b[2] === 'v3', 'regras: "toda semana" ' + JSON.stringify(r.b));
      ok(r.c[1] === 15, 'regras: "quinzenal" ' + JSON.stringify(r.c));
      ok(r.d[1] === 14, 'regras: "de 2 em 2 semanas" ' + JSON.stringify(r.d));
      ok(r.e[1] === 0, 'regras: plantão sem repetição continua um só ' + JSON.stringify(r.e));
    }
    const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    const abrir = async () => { await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(300); };
    const dizer = async (t) => { await p.fill('#voz-txt', t); await p.click('#voz-entender'); await p.waitForTimeout(600); };
    const ini = isoDaqui(-12), ate = isoDaqui(40);
    // ficha da IA: série num hospital novo, começando no passado, com "até"
    await p.evaluate(([ini, ate]) => { window.__sallosVozIA = async () => ({ v: 2, fichas: [{ acao: 'novo', dia: ini, hospital: 'Hospital Aliança', turno: '', horas: 0, valor: 1850, descricao: '', pago: false, novoDia: '', novoTurno: '', novoValor: 0, pergunta: '', periodo: '', cada: 15, ate }] }); }, [ini, ate]);
    await abrir(); await dizer('quero lançar uma série de plantões de 15 em 15 dias a partir do dia 3 no Hospital Aliança pagando 1850');
    const c = await p.evaluate(() => ({ acao: (document.querySelector('#voz-conf') || {}).dataset?.acao, serie: (document.querySelector('#voz-serie') || {}).innerText || '', datas: document.querySelectorAll('#voz-serie i').length, cada: (document.querySelector('#voz-repete .on') || {}).dataset?.cada, ate: (document.querySelector('#voz-ate') || {}).value, prazo: !!document.querySelector('#voz-prazo'), falta: (document.querySelector('#voz-falta') || {}).textContent || '', rot: [...document.querySelectorAll('#voz-conf .fala-l > span')].map((e) => e.textContent) }));
    const esperadas = Math.floor((40 + 12) / 15) + 1;
    ok(c.acao === 'novo' && c.cada === '15' && c.ate === ate && c.datas === esperadas && new RegExp('^' + esperadas + ' plantões').test(c.serie), w + ': confirmação da série: a cada 15 dias, até, ' + esperadas + ' datas ' + JSON.stringify(c));
    ok(c.rot.includes('Primeiro plantão') && c.prazo && /costuma pagar/.test(c.falta), w + ': hospital novo pede o prazo; "Primeiro plantão" no lugar de "Dia"');
    ok(await sobra(p) <= 1, w + ': a janela não sai da tela');
    if (FOTOS) { await p.click('#voz-prazo button'); await p.waitForTimeout(200); await (await p.$('#voz-sheet .sheet, #voz-sheet')).screenshot({ path: path.join(OUT, `voz-serie-${larg}-${tema}.png`) }); }
    // muda o "Até": a lista encolhe
    await p.fill('#voz-ate', isoDaqui(10)); await p.waitForTimeout(300);
    const n2 = await p.$$eval('#voz-serie i', (l) => l.length);
    ok(n2 === Math.floor(22 / 15) + 1, w + ': mudar o "Até" muda a lista (' + n2 + ')');
    await p.fill('#voz-ate', ate); await p.waitForTimeout(200);
    // responde o prazo e confirma
    if (!(await p.$('#voz-prazo .on, #voz-prazo [aria-pressed="true"]'))) await p.click('#voz-prazo button');
    await p.waitForTimeout(200);
    const antes = (await dados()).shifts.length;
    ok(!(await p.$eval('#voz-ok', (b) => b.disabled)), w + ': dá para confirmar');
    await p.click('#voz-ok'); await p.waitForTimeout(1200);
    let d = await dados(); const vA = d.vinculos.filter((v) => /Aliança/.test(v.nome));
    const novos = d.shifts.filter((x) => vA.length && x.vinculoId === vA[0].id);
    ok(vA.length === 1 && novos.length === esperadas && novos.every((x) => x.gross === 1850) && d.shifts.length === antes + esperadas, w + ': lançou ' + novos.length + ' plantões num hospital só, R$ 1.850 cada');
    const datas = novos.map((x) => x.date).sort();
    ok(datas[0] === ini && datas.every((x, i) => !i || Math.round((new Date(x) - new Date(datas[i - 1])) / 864e5) === 15), w + ': datas de 15 em 15 dias desde o primeiro');
    // um Desfazer só tira tudo
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(900);
    d = await dados(); ok(d.shifts.length === antes && !d.shifts.some((x) => vA.length && x.vinculoId === vA[0].id), w + ': Desfazer tira todos os plantões da série');
    await p.waitForTimeout(5500);
    // série num hospital que já tem um plantão numa das datas: ele é pulado
    await p.evaluate((dia) => { window.__sallosVozIA = async () => ({ v: 2, fichas: [{ acao: 'novo', dia, hospital: 'Hospital Central', turno: 'SD', horas: 12, valor: 1600, descricao: '', pago: false, novoDia: '', novoTurno: '', novoValor: 0, pergunta: '', periodo: '', cada: 7, ate: '' }] }); }, isoDaqui(-4));
    await abrir(); await dizer('plantão toda semana no Hospital Central desde quinta');
    const c2 = await p.evaluate(() => ({ serie: (document.querySelector('#voz-serie') || {}).innerText || '', ja: document.querySelectorAll('#voz-serie i.ja').length, ate: (document.querySelector('#voz-ate') || {}).value }));
    ok(c2.ja === 1 && /1 já estava na agenda/.test(c2.serie) && !!c2.ate, w + ': plantão que já existe é riscado e pulado; "Até" vem preenchido ' + JSON.stringify(c2));
    // trocar para "Não" volta a ser um plantão só
    await p.click('#voz-repete [data-cada="0"]'); await p.waitForTimeout(200);
    ok(!(await p.$('#voz-serie')) && !(await p.$('#voz-ate')), w + ': "Repete: Não" volta a ser um plantão só');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    // a IA não achou nada: "Não entendi" (não vira despesa com a frase inteira)
    await p.evaluate(() => { window.__sallosVozIA = async () => ({ v: 2, fichas: [] }); });
    await abrir(); await dizer('eu quero publicar uma coisa que eu vou fazer feira pagando 1850');
    const c3 = await p.evaluate(() => ({ conf: !!document.querySelector('#voz-conf'), erro: (document.querySelector('#voz-erro') || document.querySelector('.fala-erro') || {}).textContent || document.querySelector('#voz-sheet').innerText }));
    ok(!c3.conf && /Não entendi/.test(c3.erro), w + ': IA sem ficha mostra "Não entendi" em vez de despesa');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    ok(!erros.length, w + ': sem erros ' + erros.join(' | '));
    await p.context().close();
  }
  console.log(falhou ? `Falhou ${falhou}` : 'Tudo certo'); await nav.close(); process.exit(falhou ? 1 : 0);
})();
