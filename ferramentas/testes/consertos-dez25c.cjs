// Seis consertos de 25/12/2026 (grupo A da análise):
//  1. "IR do ano" abre no ano que vai ser declarado (janeiro a maio), com a troca de ano; sem a frase errada do pró-labore
//  2. dia da semana certo em Recebimentos quando o plantão é de um ano e o pagamento do outro
//  3. o mesmo plantão (hospital, dia e turno) não entra duas vezes (tela Lançar e atalho do dia)
//  4. repetição: o número do botão é o que entra, diz até quando vai, e o Desfazer tira tudo
//  5. prazo do hospital mudado vale em todo lugar (Mudar › Pronto, Mudar + lançar, ficha do hospital)
//  6. miudezas: nome inteiro em "Já caiu na conta?", frase do guia à vista, título do cargo fixo,
//     Desfazer do Recebi devolve o valor, "Valor guardado" com Desfazer, Recebi do dia aberto com aviso
// Uso: node ferramentas/testes/consertos-dez25c.cjs [fotos]   (fotos salva em ferramentas/saida/consertos25c)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/consertos25c');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };

const H1 = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoPadrao: 30 };
const H2 = { id: 'h2', nome: 'Hospital São Lucas', tipo: 'plantao', cor: '#1D4ED8', forma: 'pj', prazoPadrao: 30 };
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const pl = (id, date, extra = {}) => ({ id, vinculoId: 'h1', date, payDate: mais(date, 30), hours: 12, gross: 1500, prazoDias: 30, periodo: 'SD', recebido: false, ...extra });
const fixo = (id, inicio) => ({ id, dias: [2], cada: 1, inicio, ordem: 1, gross: 1500, hours: 12, prazo: 30, ate: '2027-12-28', periodo: 'SD' });
const vazio = () => ({ vinculos: [], shifts: [], expenses: [], contab: { modoApp: 'simples' }, taxRateGeral: 15 });
// UPA Norte com repetição às terças, um plantão recebido e três a receber
const comPrazo = () => ({ vinculos: [{ ...H1, fixos: [fixo('f1', '2027-01-05')] }], shifts: [pl('a', '2026-11-10', { recebido: true, recebidoEm: '2026-12-10' }), pl('b', '2026-12-08'), pl('c', '2026-12-29'), pl('s1', '2027-01-05', { serie: 'f1' })], expenses: [], contab: { modoApp: 'simples' }, taxRateGeral: 15 });
// recebido com "Outro valor", um atrasado, o de terça 22/12 e um hospital que só tem plantão em fevereiro (fica em "Outros hospitais")
const comRecebi = (extra = {}) => ({ vinculos: [H1, { ...H2, fixos: [fixo('f2', '2027-02-02')] }], shifts: [pl('a', '2026-11-10', { recebido: true, recebidoEm: '2026-12-12', recebidoValor: 1000 }), pl('b', '2026-11-24'), pl('t', '2026-12-22'),
  pl('z1', '2027-02-02', { vinculoId: 'h2', serie: 'f2' }), pl('z2', '2027-02-09', { vinculoId: 'h2', serie: 'f2' }), pl('z0', '2027-02-01', { vinculoId: 'h2', recebido: true })], expenses: [], contab: { modoApp: 'simples', ...extra }, taxRateGeral: 15 });
const irDados = { vinculos: [H1], shifts: [pl('i1', '2026-03-10', { recebido: true }), pl('i2', '2026-11-10', { recebido: true }), pl('i3', '2027-01-04')],
  expenses: [{ id: 'e1', description: 'Consulta dermatologista', amount: 600, category: 'saude', dueDate: '2026-08-10', paid: true, paidDate: '2026-08-10' }, { id: 'e2', description: 'Dentista', amount: 300, category: 'saude', dueDate: '2027-01-02', paid: true, paidDate: '2027-01-02' }],
  contab: { modoApp: 'completo' }, taxRateGeral: 15 };

(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch();
  const abrir = async ({ dados = null, quando = '2026-12-25T20:00:00', w = 412, h = 915, guia = 'antigo' } = {}) => {
    const cel = w < 721;
    const c = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: cel, hasTouch: cel, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await c.addInitScript(([d, g]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); if (g) localStorage.setItem('mediplan-guia', g); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, guia]);
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route('**/*supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url); await p.waitForTimeout(3200);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(400);
    return { c, p, erros };
  };
  const foto = async (p, nome, sel) => { if (!FOTOS) return; const alvo = sel ? await p.$(sel) : null; await (alvo || p).screenshot({ path: path.join(DIR, nome + '.png') }); };
  const guardado = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}')); };
  const aba = async (p, t) => { await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, t); await p.waitForTimeout(700); };
  const toque = async (p, re) => { await p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); }, re.source); await p.waitForTimeout(500); };
  const pe = (p) => p.evaluate(() => { const e = document.querySelector('#lancar-sheet .lz-pe'), b = document.querySelector('#lz-ir'); return e ? { t: e.querySelector('b').innerText, s: e.querySelector('small').innerText, b: b.innerText, off: b.disabled, tit: document.querySelector('#lancar-sheet h2').innerText } : {}; });
  const aviso = (p) => p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  const desfazer = async (p) => { const fez = await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); if (b) { b.click(); return true; } return false; }); await p.waitForTimeout(300); return fez; };
  const lancar = async (p) => { await p.click('.dock .dk-novo'); await p.waitForTimeout(500); await p.click('.add-op[data-add="plantao"]'); await p.waitForTimeout(700); };
  // 26/12/2026: o prazo agora é por perguntas: 30 = todo dia 10 do mês seguinte; 60 = todo dia 10, dois meses depois
  const prazo = async (p, n, em = '#lz-prazo') => { await p.fill(`${em} [data-prazo-dia]`, '10'); await p.selectOption(`${em} [data-prazo-mes]`, n === 60 ? '1' : '0'); await p.waitForTimeout(250); };
  const outubro = async (p) => { await p.click('#lancar-sheet [aria-label="Mês anterior"]'); await p.click('#lancar-sheet [aria-label="Mês anterior"]'); await p.waitForTimeout(200); };
  const dia = async (p, n) => { await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); if (c) c.click(); }, n); await p.waitForTimeout(700); };
  const impostos = async (p, w) => { if (w < 1000) { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); } await toque(p, /^(Impostos|Contabilidade)/); await p.waitForTimeout(1300); await toque(p, /^IR do ano$/); await p.waitForTimeout(700); };
  const fim = async (A, t) => { ok(!A.erros.length, t + ': sem erro na página ' + A.erros.join(' | ')); await A.c.close(); };

  // ---------- 1. IR do ano ----------
  for (const [w, h] of [[412, 915], [344, 800], [1440, 900]]) {
    const A = await abrir({ dados: irDados, quando: '2027-01-02T10:00:00', w, h }); await impostos(A.p, w);
    const anos = () => A.p.evaluate(() => [...document.querySelectorAll('#ir-anos [data-ir-ano]')].map((b) => b.dataset.irAno + (b.classList.contains('active') ? '*' : '')).join(' '));
    const txt = () => A.p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    let t = await txt();
    ok(await anos() === '2026* 2027', w + ': em 02/01/2027 o IR do ano abre em 2026 (' + await anos() + ')');
    ok(/Imposto de renda de 2026/.test(t) && /Declaração de 2027/.test(t) && /Consulta dermatologista/.test(t) && !/Dentista/.test(t), w + ': título, declaração e gastos são de 2026');
    ok(!/Conta feita com as tabelas/.test(t), w + ': sem o aviso das tabelas no ano que tem tabela');
    ok(!/O mesmo de Impostos/.test(t), w + ': sem a frase "O mesmo de Impostos › Ajustar o imposto"');
    ok(await A.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ': nada sai da tela');
    await foto(A.p, 'ir-2026-' + w);
    await A.p.click('#ir-anos [data-ir-ano="2027"]'); await A.p.waitForTimeout(600); t = await txt();
    ok(await anos() === '2026 2027*' && /Imposto de renda de 2027/.test(t) && /Declaração de 2028/.test(t) && /Dentista/.test(t) && !/Consulta dermatologista/.test(t), w + ': o botão 2027 troca tudo para 2027');
    await fim(A, 'IR ' + w);
  }
  for (const [quando, esperado] of [['2026-12-25T10:00:00', '2025 2026*'], ['2027-05-31T10:00:00', '2026* 2027'], ['2027-06-01T10:00:00', '2026 2027*']]) {
    const A = await abrir({ dados: irDados, quando }); await impostos(A.p, 412);
    const anos = await A.p.evaluate(() => [...document.querySelectorAll('#ir-anos [data-ir-ano]')].map((b) => b.dataset.irAno + (b.classList.contains('active') ? '*' : '')).join(' '));
    ok(anos === esperado, 'IR do ano em ' + quando.slice(0, 10) + ': ' + anos); await A.c.close();
  }

  // ---------- 2. dia da semana em Recebimentos (plantão de terça 22/12, pago em janeiro) ----------
  {
    const A = await abrir({ dados: comRecebi(), quando: '2027-01-05T10:00:00' }); await aba(A.p, 'calendario'); await toque(A.p, /^Recebimentos/); await A.p.waitForTimeout(600);
    // 30/12/2026: o hospital é uma linha com o total; o dia de cada plantão aparece ao abrir a linha
    await A.p.evaluate(() => document.querySelectorAll('#fat-plantoes [data-abre-pl]').forEach((b) => b.click())); await A.p.waitForTimeout(400);
    const linhas = await A.p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it .pl-t, #fat-plantoes .pl-parte .pl-pt')].map((l) => l.innerText.replace(/\s+/g, ' ')));
    ok(linhas.some((l) => /22\/12 (· )?ter/.test(l)) && !linhas.some((l) => /22\/12 (· )?qua/.test(l)), 'Recebimentos de janeiro: o plantão de terça aparece "22/12 · ter" (' + linhas.join(' | ') + ')');
    await foto(A.p, 'semana-412', '#fat-plantoes');
    if (FOTOS) { const r = await A.p.evaluate(() => { const l = [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => /22\/12/.test(x.innerText)); if (!l) return null; l.scrollIntoView({ block: 'center' }); const b = l.getBoundingClientRect(); return { y: b.top, h: b.height }; });
      if (r) await A.p.screenshot({ path: path.join(DIR, 'semana-linha-412.png'), clip: { x: 0, y: Math.max(0, r.y - 12), width: 412, height: r.h + 24 } }); }
    await fim(A, 'dia da semana');
  }

  // ---------- 3. o mesmo plantão não entra duas vezes ----------
  {
    const A = await abrir({ dados: comPrazo() }); await lancar(A.p);
    await A.p.click('#lancar-sheet [data-dia="2026-12-29"]'); await A.p.waitForTimeout(250); let r = await pe(A.p);
    ok(r.off && /Já está na agenda/.test(r.t), 'Lançar: 29/12 SD na UPA Norte já existe: "' + r.t + ' · ' + r.s + '", botão apagado'); await foto(A.p, 'igual-ja-esta');
    await A.p.click('#lancar-sheet [data-turno="SN"]'); await A.p.waitForTimeout(250); r = await pe(A.p);
    ok(!r.off && /^1 plantão/.test(r.s), 'Lançar: outro turno no mesmo dia pode (' + r.s + ')');
    await A.p.click('#lancar-sheet [data-turno="SD"]'); await A.p.click('#lancar-sheet [data-dia="2026-12-30"]'); await A.p.waitForTimeout(250); r = await pe(A.p);
    ok(!r.off && /^1 plantão/.test(r.s) && !/estava/.test(r.s) && r.b === 'Lançar', 'Lançar: dois dias, um repetido: "' + r.s + '"'); await foto(A.p, 'igual-um-de-dois');
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(700);
    let d = await guardado(A.p);
    ok(d.shifts.length === 5 && d.shifts.filter((x) => x.date === '2026-12-29').length === 1 && d.shifts.filter((x) => x.date === '2026-12-30').length === 1, 'Lançar: entrou só o dia 30 (' + d.shifts.length + ' plantões)');
    await A.p.waitForTimeout(4500); await aba(A.p, 'calendario'); await dia(A.p, 29);
    await A.p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await A.p.waitForTimeout(300);
    await A.p.click('#dia-rapido .dia-rap-b[data-rapido="UPA Norte"]'); await A.p.waitForTimeout(600);
    const av = await aviso(A.p); await foto(A.p, 'igual-atalho'); d = await guardado(A.p);
    ok(/UPA Norte SD já está neste dia/.test(av) && d.shifts.filter((x) => x.date === '2026-12-29').length === 1, 'Atalho do dia: não repete e avisa ("' + av + '")');
    await fim(A, 'plantão igual');
  }

  // ---------- 4. repetição começando no passado (terça, toda semana, desde 06/10/2026) ----------
  {
    const A = await abrir({ dados: vazio() }); await lancar(A.p);
    await A.p.fill('#lz-nome', 'Hospital Central'); await outubro(A.p); await A.p.click('#lancar-sheet [data-dia="2026-10-06"]'); await A.p.click('#lancar-sheet [data-grupo="rep"] [data-v="1"]'); await A.p.waitForTimeout(300);
    let r = await pe(A.p); ok(/Falta só o pagamento/.test(r.s), 'Repetição: o passo 1 diz quantos e até quando ("' + r.s + '")'); await foto(A.p, 'rep-passo1');
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(500); await A.p.click('#lz-valor'); await A.p.keyboard.type('150000'); await prazo(A.p, 30);
    r = await pe(A.p); ok(r.b === 'Lançar', 'Repetição: o botão diz "' + r.b + '"'); await foto(A.p, 'rep-passo2');
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(900);
    const av = await aviso(A.p); let d = await guardado(A.p);
    ok(d.shifts.length === 65 && d.vinculos.length === 1 && /^Plantões lançados/.test(av), 'Repetição: entraram ' + d.shifts.length + ' plantões e o aviso diz "' + av + '"');
    ok(d.shifts.map((x) => x.date).sort().pop() === '2027-12-28', 'Repetição: o último é 28/12/2027 (fim do ano)');
    ok(await desfazer(A.p), 'Repetição: tem Desfazer'); d = await guardado(A.p);
    ok(d.shifts.length === 0 && d.vinculos.length === 0, 'Repetição: o Desfazer tira tudo (' + d.shifts.length + ' plantões, ' + d.vinculos.length + ' hospitais)'); await A.p.waitForTimeout(600); await foto(A.p, 'rep-desfeito');
    await fim(A, 'repetição');
  }
  {
    // lançada e mantida: depois de fechar e abrir, continua com 38 (a repetição não cria por cima) e a 2ª vez é barrada
    const A = await abrir({ dados: vazio() }); await lancar(A.p);
    await A.p.fill('#lz-nome', 'Hospital Central'); await outubro(A.p); await A.p.click('#lancar-sheet [data-dia="2026-10-06"]'); await A.p.click('#lancar-sheet [data-grupo="rep"] [data-v="1"]'); await A.p.click('#lz-ir'); await A.p.waitForTimeout(500);
    await A.p.click('#lz-valor'); await A.p.keyboard.type('150000'); await prazo(A.p, 30); await A.p.click('#lz-ir'); await A.p.waitForTimeout(6800);
    await lancar(A.p); await outubro(A.p); await A.p.click('#lancar-sheet [data-dia="2026-10-06"]'); await A.p.click('#lancar-sheet [data-grupo="rep"] [data-v="1"]'); await A.p.waitForTimeout(300);
    const r = await pe(A.p); ok(r.off && /Já está na agenda/.test(r.t), 'Repetição lançada de novo: "' + r.t + ' · ' + r.s + '"'); await foto(A.p, 'rep-de-novo');
    await A.p.goto(s.url + 'manifest.json'); await A.p.waitForTimeout(300); await A.p.goto(s.url); await A.p.waitForTimeout(3200);
    const d = await guardado(A.p); const chaves = d.shifts.map((x) => x.date + '|' + (x.periodo || x.hours));
    ok(d.shifts.length === 65 && new Set(chaves).size === 65, 'Repetição: abrindo o app de novo continuam 65, sem dia repetido (' + d.shifts.length + ')');
    await fim(A, 'repetição de novo');
  }

  // ---------- 5. prazo do hospital mudado ----------
  const olha = (d, id) => { const x = d.shifts.find((z) => z.id === id); return x ? x.prazoDias + ' ' + x.payDate : 'sumiu'; };
  {
    const A = await abrir({ dados: comPrazo() }); await lancar(A.p); await A.p.click('#lz-pag'); await A.p.waitForTimeout(400); await prazo(A.p, 60);
    const dica = await A.p.evaluate(() => (document.querySelector('#lz-prazo-todos') || {}).innerText || '');
    ok(/os plantões que ainda não caíram/.test(dica), 'Mudar: a tela diz que o prazo novo vale para os outros ("' + dica + '")'); await foto(A.p, 'prazo-passo2');
    const r = await pe(A.p); ok(r.b === 'Pronto', 'Mudar sem marcar dia: o botão é "' + r.b + '"');
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(600); const av = await aviso(A.p); await foto(A.p, 'prazo-pronto');
    let d = await guardado(A.p); const v = d.vinculos[0];
    ok(/Prazo novo em 3 plantões/.test(av) && v.prazoPadrao === -1000010 && v.fixos[0].prazo === -1000010, 'Mudar › Pronto: salvou o prazo no hospital e na repetição ("' + av + '")');
    ok(olha(d, 'a') === '30 2026-12-10' && olha(d, 'b') === '-1000010 2027-02-10' && olha(d, 'c') === '-1000010 2027-02-10' && olha(d, 's1') === '-1000010 2027-03-10', 'Mudar › Pronto: os 3 a receber foram para 60 dias; o já recebido não mudou');
    ok(/cai todo dia 10, 2 meses depois/.test(await A.p.evaluate(() => (document.querySelector('#lz-pag') || {}).innerText || '')), 'Mudar › Pronto: a linha do hospital já mostra "cai todo dia 10, 2 meses depois"');
    ok(await desfazer(A.p), 'Mudar › Pronto: tem Desfazer'); d = await guardado(A.p);
    ok(d.vinculos[0].prazoPadrao === 30 && d.vinculos[0].fixos[0].prazo === 30 && olha(d, 'b') === '30 2027-01-07' && olha(d, 's1') === '30 2027-02-04', 'Mudar › Pronto: o Desfazer devolve os 30 dias');
    await fim(A, 'prazo, Pronto');
  }
  // com um dia que já está na agenda marcado: "Mudar" continua podendo salvar como o hospital paga (o botão é Pronto, não fica travado)
  {
    const A = await abrir({ dados: comPrazo() }); await lancar(A.p); await A.p.click('#lancar-sheet [data-dia="2026-12-29"]'); await A.p.waitForTimeout(250);
    await A.p.click('#lz-pag'); await A.p.waitForTimeout(400); await prazo(A.p, 60);
    let r = await pe(A.p); ok(r.b === 'Pronto' && !r.off, 'Dia repetido marcado + Mudar: o botão é "' + r.b + '" e está aceso');
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(600); const av = await aviso(A.p); const d = await guardado(A.p);
    ok(/Prazo novo em 3 plantões/.test(av) && d.vinculos[0].prazoPadrao === -1000010 && d.shifts.length === 4, 'Dia repetido marcado + Mudar › Pronto: salvou o prazo e não lançou plantão em dobro ("' + av + '", ' + d.shifts.length + ' plantões)');
    r = await pe(A.p); ok(/Já está na agenda/.test(r.t) && r.off, 'Dia repetido marcado: de volta ao começo, o rodapé diz "' + r.t + '"');
    await fim(A, 'prazo, dia repetido');
  }
  {
    const A = await abrir({ dados: comPrazo() }); await lancar(A.p); await A.p.click('#lancar-sheet [data-dia="2026-12-30"]'); await A.p.click('#lz-pag'); await A.p.waitForTimeout(400); await prazo(A.p, 60);
    await A.p.click('#lz-ir'); await A.p.waitForTimeout(600); let d = await guardado(A.p); const novo = d.shifts.find((x) => x.date === '2026-12-30');
    ok(d.shifts.length === 5 && novo && novo.prazoDias === -1000010 && olha(d, 'b') === '-1000010 2027-02-10' && olha(d, 'a') === '30 2026-12-10' && d.vinculos[0].prazoPadrao === -1000010 && d.vinculos[0].fixos[0].prazo === -1000010, 'Mudar + lançar: o plantão novo, os a receber e a repetição ficam com 60 dias');
    ok(await desfazer(A.p), 'Mudar + lançar: tem Desfazer'); d = await guardado(A.p);
    ok(d.shifts.length === 4 && olha(d, 'b') === '30 2027-01-07' && d.vinculos[0].prazoPadrao === 30 && d.vinculos[0].fixos[0].prazo === 30, 'Mudar + lançar: o Desfazer tira o plantão e devolve os 30 dias');
    await fim(A, 'prazo, lançar');
  }
  {
    // sem mudar o prazo, lançar não mexe nos plantões antigos (um deles tem prazo próprio de 45 dias)
    const dd = comPrazo(); dd.shifts[1] = { ...dd.shifts[1], prazoDias: 45, payDate: mais('2026-12-08', 45) };
    const A = await abrir({ dados: dd }); await lancar(A.p); await A.p.click('#lancar-sheet [data-dia="2026-12-30"]'); await A.p.click('#lz-ir'); await A.p.waitForTimeout(600);
    const d = await guardado(A.p); ok(d.shifts.length === 5 && olha(d, 'b') === '45 2027-01-22', 'Lançar sem mudar o prazo: o plantão antigo com prazo próprio fica como estava (' + olha(d, 'b') + ')');
    await fim(A, 'prazo, sem mudar');
  }
  {
    const A = await abrir({ dados: comRecebi() }); await aba(A.p, 'calendario'); await toque(A.p, /^Recebimentos/); await A.p.waitForTimeout(600);
    const abreFicha = async (pg, nome) => { const cl = (s) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); return true; } return false; }, s);
  // 30/12/2026: a ficha do hospital abre tocando nele (o botão "Hospitais e cargos" saiu)
  if (await cl(`[data-sem="${nome}"] .pl-t`)) return true; if (!(await cl(`[data-abre-pl="${nome}"]`)) && !(await cl(`[data-abre-pl-ant="${nome}"]`)) && !(await cl(`.pl-it[data-grupo="${nome}"] .pl-t, .pl-it[data-ant="${nome}"] .pl-t`))) return false;
  await pg.waitForTimeout(400); return cl(`[data-ed-hosp="${nome}"]`); }, gav = await abreFicha(A.p, 'Hospital São Lucas'); await A.p.waitForTimeout(500);
    if (!gav) ok(false, 'Ficha do hospital: não achei "Hospitais e cargos"');
    else {
      await A.p.click('#hosp-form [data-ve="cai"]'); await A.p.waitForTimeout(300); await prazo(A.p, 60, '.fz-ed'); await A.p.waitForTimeout(300);
      await A.p.evaluate(() => { const b = [...document.querySelectorAll('.fz-ed button')].find((x) => /Salvar alterações/.test(x.textContent)); if (b) b.click(); }); await A.p.waitForTimeout(600);
      const d = await guardado(A.p), h2 = d.vinculos.find((v) => v.id === 'h2');
      ok(h2.prazoPadrao === -1000010 && h2.fixos[0].prazo === -1000010 && olha(d, 'z1') === '-1000010 2027-04-10' && olha(d, 'z0') === '30 2027-03-03', 'Ficha do hospital: o prazo novo vai para a repetição e para os a receber (repetição: ' + h2.fixos[0].prazo + ')');
    }
    await fim(A, 'prazo, ficha');
  }

  // ---------- 6. miudezas ----------
  {
    // (d) Desfazer do Recebi devolve o dia e o "Outro valor"; "Valor guardado" tem Desfazer
    const A = await abrir({ dados: comRecebi() }); await aba(A.p, 'calendario'); await toque(A.p, /^Recebimentos/); await A.p.waitForTimeout(600);
    const um = (d, id) => { const x = d.shifts.find((z) => z.id === id); return [!!x.recebido, x.recebidoEm || '', x.recebidoValor || 0].join(' '); };
    // 30/12/2026: o hospital é uma linha com o total; para mexer num plantão só, abre a linha
    await A.p.evaluate(() => document.querySelectorAll('#fat-plantoes [data-abre-pl]').forEach((b) => { if (b.getAttribute('aria-expanded') !== 'true') b.click(); })); await A.p.waitForTimeout(400);
    await A.p.evaluate(() => { const b = document.querySelector('#fat-plantoes .pl-parte .pl-ok'); if (b) b.click(); }); await A.p.waitForTimeout(500);
    let d = await guardado(A.p); ok(um(d, 'a') === 'false  0', 'Recebido desmarcado (' + um(d, 'a') + ')');
    ok(await desfazer(A.p), 'Desmarcar recebido: tem Desfazer'); d = await guardado(A.p);
    ok(um(d, 'a') === 'true 2026-12-12 1000', 'Desfazer devolve o dia em que caiu e o "Outro valor" (' + um(d, 'a') + ')');
    await A.p.evaluate(() => { const b = document.querySelector('#fat-plantoes .pl-parte .pl-rb'); if (b) b.click(); }); await A.p.waitForTimeout(500);
    await A.p.click('#aviso-outro'); await A.p.waitForTimeout(500); await A.p.click('#valor-caiu-v'); await A.p.keyboard.press('Control+A'); await A.p.keyboard.press('Delete'); await A.p.keyboard.type('90000'); await A.p.click('#valor-caiu-ok'); await A.p.waitForTimeout(500);
    const av = await aviso(A.p); d = await guardado(A.p); await foto(A.p, 'valor-guardado');
    ok(/Valor guardado: R\$\s?900,00/.test(av) && /Desfazer/.test(av) && um(d, 'b') === 'true 2026-12-25 900', '"Outro valor": guardou R$ 900 e o aviso tem Desfazer ("' + av + '")');
    await desfazer(A.p); d = await guardado(A.p); ok(um(d, 'b') === 'true 2026-12-25 0', '"Valor guardado" desfeito: continua recebido, sem o outro valor (' + um(d, 'b') + ')');
    await fim(A, 'Recebi');
  }
  {
    // (e) "Recebi" no dia aberto da Agenda mostra o aviso com Desfazer
    const A = await abrir({ dados: comRecebi() }); await aba(A.p, 'calendario'); await dia(A.p, 22);
    await A.p.click('.dia-chk'); await A.p.waitForTimeout(500); const av = await aviso(A.p); let d = await guardado(A.p); await foto(A.p, 'dia-recebi');
    ok(/Recebido/.test(av) && /Outro valor\?/.test(av) && /Desfazer/.test(av) && d.shifts.find((x) => x.id === 't').recebido === true, 'Recebi no dia da Agenda: aviso com Outro valor? e Desfazer ("' + av + '")');
    await desfazer(A.p); d = await guardado(A.p); ok(!d.shifts.find((x) => x.id === 't').recebido, 'Recebi no dia da Agenda: o Desfazer desmarca');
    await fim(A, 'Recebi no dia');
  }
  // (a) "Já caiu na conta?": o nome do hospital inteiro, em qualquer largura
  for (const [w, h] of [[344, 740], [360, 640], [390, 664], [412, 915], [430, 932]]) {
    const dd = { vinculos: [H1, H2], shifts: [pl('a', '2026-11-02', { vinculoId: 'h2', gross: 3200 }), pl('b', '2026-12-29')], expenses: [], contab: { modoApp: 'simples' }, taxRateGeral: 15 };
    const A = await abrir({ dados: dd, w, h });
    const m = await A.p.evaluate(() => { const e = document.querySelector('.hj-perg .sd-a b'), sub = document.querySelector('.hj-perg .sd-s'), k = document.querySelector('.hj-perg'); if (!e || !sub || !k) return null; const r = k.getBoundingClientRect(); return { t: e.innerText, sub: sub.innerText, corta: e.scrollWidth > e.clientWidth + 1, larg: Math.round(e.getBoundingClientRect().width), fora: [...k.querySelectorAll('button')].some((b) => { const x = b.getBoundingClientRect(); return x.right > r.right + 0.5 || x.left < r.left - 0.5; }), alt: Math.min(...[...k.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height))) }; });
    ok(m && /Hospital São Lucas pagou\?/.test(m.t) && /desde\s02\/12/.test(m.sub) && !m.corta && m.larg >= 120 && !m.fora && m.alt >= 40, w + ': "Seu dia" mostra o nome do hospital inteiro (' + JSON.stringify(m) + ')');
    ok(await A.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ': nada sai da tela na Hoje');
    await foto(A.p, 'caiu-' + w, '.hj-perg');
    // o aviso com dois botões (Outro valor? e Desfazer): o nome do hospital inteiro, os dois botões na mesma linha, nada fora da tela
    await A.p.click('.hj-perg .hj-bt.v'); await A.p.waitForTimeout(700);
    const av = await A.p.evaluate(() => { const a = document.querySelector('.aviso'); if (!a) return null; const r = a.getBoundingClientRect(), t = a.querySelector('.aviso-t'), b = [...a.querySelectorAll('button')].map((x) => x.getBoundingClientRect());
      return { t: t.innerText, corta: t.scrollWidth > t.clientWidth + 1, botoes: b.length, juntos: b.length === 2 && Math.abs(b[0].top - b[1].top) < 1, fora: r.left < 0 || r.right > innerWidth || b.some((x) => x.right > r.right + 0.5 || x.left < r.left - 0.5), alt: Math.round(Math.min(...b.map((x) => x.height))) }; });
    ok(av && av.t === 'Recebido: Hospital São Lucas' && !av.corta && av.botoes === 2 && av.juntos && !av.fora, w + ': o aviso mostra "Recebido: Hospital São Lucas" inteiro, com os dois botões juntos (' + JSON.stringify(av) + ')');
    await foto(A.p, 'aviso-' + w, '.aviso'); await fim(A, 'Já caiu ' + w);
  }
  // (b) última tela do guia: a frase fica à vista, acima dos botões; (c) título do cargo fixo
  // o guia mede o que cabe: tela alta mostra tudo; mais baixa aperta os espaços, depois tira "Bom para quem..."; só então os cartões rolam
  for (const [w, h] of [[412, 915], [412, 840], [412, 803], [412, 780], [412, 757], [393, 769], [390, 664], [360, 672], [360, 640], [344, 640], [375, 553]]) {
    const A = await abrir({ w, h, guia: null }); await toque(A.p, /Usar só neste aparelho/); await A.p.waitForTimeout(700);
    let n = 0; while (n++ < 8 && !(await A.p.$('.gb-modo'))) { const b = await A.p.$('.bv-seguir'); if (!b) break; await b.click(); await A.p.waitForTimeout(450); }
    await A.p.waitForTimeout(400);
    const m = await A.p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); }, nota = r('.gb-nota'), bt = r('.gb-comecar'); return nota && bt ? { topo: Math.round(nota.top), pe: Math.round(nota.bottom), botao: Math.round(bt.top), fundo: Math.round(r('.bv-seguir').bottom), tela: innerHeight } : null; });
    ok(m && m.topo > 0 && m.pe <= m.botao && m.fundo <= m.tela, w + '×' + h + ': a frase do guia aparece inteira, acima do botão (' + JSON.stringify(m) + ')');
    const g = await A.p.evaluate(() => { const e = document.querySelector('.gb-modo'), q = [...document.querySelectorAll('.gb-modo .modo-quem')]; const c = (n) => e.classList.contains(n);
      return { justo: c('justo'), mini: c('mini'), aperto: c('aperto'), rola: c('rola'), sobra: e.scrollHeight - e.clientHeight, quem: q.length > 0 && q.every((x) => x.offsetParent), folga: Math.round(e.getBoundingClientRect().bottom - e.querySelector('.modo-esc').getBoundingClientRect().bottom) }; });
    const como = g.rola ? 'os cartões rolam' : (g.aperto ? 'sem "Bom para quem..."' : g.justo ? 'espaços apertados' : 'tudo à vista') + (g.mini ? ', bem justo' : '');
    ok(g.rola ? g.sobra > 1 : g.sobra <= 1, w + '×' + h + ': os cartões só rolam quando não cabem mesmo (' + como + ', sobra ' + g.sobra + ' px, folga ' + g.folga + ' px)');
    ok(g.quem === !g.aperto, w + '×' + h + ': "Bom para quem..." aparece sempre que cabe (' + (g.quem ? 'aparece' : 'não aparece') + ')');
    if (h >= 840) ok(!g.justo && !g.aperto && !g.rola, w + '×' + h + ': em tela alta nada é apertado');
    await foto(A.p, 'guia-' + w + 'x' + h);
    if (w === 412 && h === 780) {
      await A.p.click('.gb-comecar'); await A.p.waitForTimeout(250); await A.p.click('#gbp-outro'); await A.p.waitForTimeout(900);
      const tit = () => A.p.evaluate(() => (document.querySelector('#lancar-sheet h2') || {}).innerText || '');
      const t1 = await tit(); await A.p.click('#lancar-sheet [data-tipo="cargo"]'); await A.p.waitForTimeout(300); const t2 = await tit();
      ok(t1 === 'Lance seu 1º plantão' && t2 === 'Lance seu cargo fixo', 'Começo: o título acompanha a escolha ("' + t1 + '" / "' + t2 + '")'); await foto(A.p, 'cargo-titulo');
    }
    await fim(A, 'guia ' + w);
  }

  await nav.close(); s.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})();
