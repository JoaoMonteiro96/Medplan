// 26/12/2026 (pedido do João): editar um plantão e escolher "Todas as quartas" muda só as quartas lançadas junto com ele;
// a sexta do mesmo hospital é outra coisa. E o rodapé da tela Lançar mostra o total de um mês, não o dos 6 meses da repetição.
// node ferramentas/testes/todos-do-dia.cjs [fotos]
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { servidor, abrirApp, irPara, sobra, RAIZ } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(RAIZ, 'ferramentas', 'saida', 'todos-do-dia'); fs.mkdirSync(DIR, { recursive: true });
let ruins = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'ERRO ') + t); if (!c) ruins++; };
const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const h = new Date(); const proxMes = new Date(h.getFullYear(), h.getMonth() + 1, 1, 12), acha = (wd, n = 1) => { const d = new Date(proxMes); while (d.getDay() !== wd) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 7 * (n - 1)); return iso(d); };
const mais = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return iso(x); };
const QUA = acha(3), SEX = acha(5), pay = (d) => { const x = new Date(d + 'T12:00'); return iso(new Date(x.getFullYear(), x.getMonth() + 1, 10, 12)); };
const PL = (id, date, o = {}) => ({ id, vinculoId: 'v5', date, gross: 1500, hours: 12, periodo: 'SD', recebido: false, prazoDias: -10, payDate: pay(date), ...o });
const V = (fixos) => ({ id: 'v5', nome: 'Hospital Central', cor: '#0EA5E9', tipo: 'plantao', taxOverride: 0, prazoPadrao: -10, fixos });
const limpa = (d) => { d.vinculos = [V([])]; d.shifts = []; d.presencas = []; d.expenses = []; d.recurringExpenses = []; d.extraRecurringIncomes = []; d.oneOffIncomes = []; d.investments = []; };
const G = (p) => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); return { s: d.shifts, f: (d.vinculos.find((v) => v.id === 'v5') || {}).fixos || [] }; });
const conta = (l, wd, f) => { const q = l.filter((x) => new Date(x.date + 'T12:00').getDay() === wd); return [q.filter(f).length, q.length]; };
const abre = async (p, d) => { await p.evaluate((x) => [...document.querySelectorAll('.cal-cell:not(.empty)')].find((c) => c.firstElementChild && c.firstElementChild.textContent.trim() === String(x)).click(), Number(d.slice(8))); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.dia-row').click()); await p.waitForTimeout(400); };
const vinte4 = async (p) => { await p.evaluate(() => [...document.querySelectorAll('.pl-ed .preset-btn')].find((x) => x.textContent === '24h').click()); await p.waitForTimeout(400); };
(async () => {
  const s = await servidor(), nav = await chromium.launch(), E = FOTOS ? 2 : 1;
  await Promise.all([[412, 915, 'claro'], [344, 882, 'escuro'], [1440, 900, 'claro']].map(async ([w, alt, tema]) => {
    const F = (id, dias, ini) => ({ id, dias, cada: 2, inicio: ini, gross: 1500, hours: 12, prazo: -10, periodo: 'SD', ate: mais(ini, 900) });
    const serie = (id, ini) => Array.from({ length: 6 }, (_, n) => PL(id + n, mais(ini, 14 * n), { serie: id }));
    const abrir = async (mexer) => { const X = await abrirApp(nav, s.url, { largura: w, altura: alt, tema, escala: E, mexer: (d) => { limpa(d); mexer(d); } }); await irPara(X.p, 'calendario'); await X.p.click('button[aria-label="Próximo mês"]'); await X.p.waitForTimeout(500); return X; };
    // 1) duas repetições separadas (quarta e sexta)
    let X = await abrir((d) => { d.vinculos = [V([F('sq', [3], QUA), F('sx', [5], SEX)])]; d.shifts = [...serie('sq', QUA), ...serie('sx', SEX)]; }), p = X.p;
    await abre(p, QUA); await vinte4(p); const bt = await p.innerText('[data-todos]'); ok(/Todas as quartas \(6\)/.test(bt), w + ': o botão diz de qual dia (' + bt + ')');
    if (FOTOS) { await p.evaluate(() => document.querySelector('[data-aplicar-todos]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await p.screenshot({ path: path.join(DIR, w + '-1-todas-as-quartas.png') }); } ok(await sobra(p) === 0, w + ': nada sai da tela');
    await p.click('[data-todos]'); await p.waitForTimeout(900); let g = await G(p); ok(conta(g.s, 3, (x) => x.hours === 24 && !x.periodo).join() === '6,6' && conta(g.s, 5, (x) => x.hours === 12 && x.periodo === 'SD').join() === '6,6', w + ': quartas viram 24h e as sextas continuam SD');
    ok(g.f.find((f) => f.id === 'sq').hours === 24 && g.f.find((f) => f.id === 'sx').hours === 12, w + ': a repetição da sexta também não muda');
    await p.evaluate(() => [...document.querySelectorAll('.aviso button')].find((b) => /Desfazer/.test(b.textContent)).click()); await p.waitForTimeout(800); g = await G(p); ok(conta(g.s, 3, (x) => x.hours === 12 && x.periodo === 'SD')[0] === 5 && g.f.every((f) => f.hours === 12), w + ': Desfazer devolve as outras quartas');
    await X.ctx.close();
    if (w !== 412) return;
    // 2) quarta e sexta marcadas juntas, no mesmo lançamento: também são separadas
    X = await abrir((d) => { d.vinculos = [V([F('sj', [3, 5], QUA)])]; d.shifts = [...Array.from({ length: 6 }, (_, n) => PL('sj-q' + n, mais(QUA, 14 * n), { serie: 'sj' })), ...Array.from({ length: 6 }, (_, n) => PL('sj-s' + n, mais(SEX, 14 * n), { serie: 'sj' }))]; }); p = X.p;
    await abre(p, SEX); await vinte4(p); await p.click('[data-todos]'); await p.waitForTimeout(900); g = await G(p); const fq = g.f.find((f) => f.dias.includes(3)), fs5 = g.f.find((f) => f.dias.includes(5));
    ok(conta(g.s, 5, (x) => x.hours === 24).join() === '6,6' && conta(g.s, 3, (x) => x.hours === 12).join() === '6,6', 'lançadas juntas: só as sextas mudam'); ok(g.f.length === 2 && fq.hours === 12 && fs5.hours === 24 && fq.dias.length === 1 && g.s.filter((x) => x.serie === fs5.id).length === 6, 'a repetição vira duas: quarta em SD e sexta em 24h');
    await p.evaluate(() => [...document.querySelectorAll('.aviso button')].find((b) => /Desfazer/.test(b.textContent)).click()); await p.waitForTimeout(800); g = await G(p); ok(g.f.length === 1 && g.f[0].dias.length === 2 && g.s.every((x) => x.serie === 'sj'), 'e o Desfazer junta de novo'); await X.ctx.close();
    // 3) plantões avulsos: os do mesmo dia da semana e turno; "Só este" não mexe em nada; recebido fica
    X = await abrir((d) => { d.shifts = [PL('a', QUA), PL('b', mais(QUA, 7)), PL('c', mais(QUA, 14), { periodo: 'SN' }), PL('e', SEX), PL('r', mais(QUA, 21), { recebido: true })]; }); p = X.p;
    await abre(p, QUA); await vinte4(p); await p.click('[data-todos]'); await p.waitForTimeout(900); g = await G(p); ok(g.s.filter((x) => x.hours === 24).map((x) => x.id).sort().join() === 'a,b', 'avulsos: só a quarta SD ainda não recebida (' + g.s.filter((x) => x.hours === 24).map((x) => x.id) + ')'); await X.ctx.close();
    // 4) rodapé da tela Lançar: o total é de um mês
    X = await abrir((d) => { d.shifts = [PL('a', mais(QUA, -7))]; }); p = X.p; await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.evaluate(() => [...document.querySelectorAll('.add-op')].find((x) => /Plantão/.test(x.textContent)).click()); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(400);
    if (!(await p.locator(`[data-dia="${QUA}"]`).count())) { await p.evaluate(() => [...document.querySelectorAll('#lancar-sheet button')].find((x) => /róximo/.test(x.getAttribute('aria-label') || '')).click()); await p.waitForTimeout(300); }
    await p.click(`[data-dia="${QUA}"]`); await p.evaluate(() => [...document.querySelectorAll('[data-grupo="rep"] button')].find((x) => /Semanal/.test(x.textContent)).click()); await p.waitForTimeout(500); const pe = await p.evaluate(() => document.querySelector('.lz-pe').innerText.replace(/\s+/g, ' ')), n = (() => { let k = 0, d = QUA; while (d.slice(0, 7) === QUA.slice(0, 7)) { k++; d = mais(d, 7); } return k; })();
    ok(new RegExp(`R\\$ ${(1500 * n).toLocaleString('pt-BR').replace('.', '\\.')} em `).test(pe) && new RegExp(`^.*${n} plantões no mês · repete até`).test(pe), 'rodapé: total do mês (' + pe + ')'); const fim = h.getMonth() + 1 >= 11 ? h.getFullYear() + 1 : h.getFullYear(), ult = (() => { let d = QUA; const lim = Math.max(fim, Number(QUA.slice(0, 4)) + (Number(QUA.slice(5, 7)) >= 11 ? 1 : 0)) + '-12-31'; while (mais(d, 7) <= lim) d = mais(d, 7); return d; })();
    ok(pe.includes('repete até ' + ult.slice(8) + '/' + ult.slice(5, 7)), 'repete até o fim do ano (' + ult + ')'); if (FOTOS) await p.screenshot({ path: path.join(DIR, '412-2-total-do-mes.png') }); await p.click('#lz-ir'); await p.waitForTimeout(1200); g = await G(p); const nn = g.s.filter((x) => x.serie); ok(nn[nn.length - 1].date === ult && g.f[0].ate.slice(5) >= '12-2', 'e a agenda fica preenchida até lá (' + nn.length + ' plantões, último ' + nn[nn.length - 1].date + ')');
    await p.reload(); await p.waitForTimeout(3000); ok((await G(p)).s.length === g.s.length, 'abrir de novo não cria nada a mais'); await X.ctx.close();
    // 5) repetição antiga, que ia só 6 meses à frente, completa sozinha até o fim do ano; a encerrada não
    X = await abrir((d) => { d.vinculos = [V([{ ...F('sq', [3], QUA), ate: mais(QUA, 70) }, { ...F('fx', [5], SEX), fim: mais(SEX, 14) }])]; d.shifts = serie('sq', QUA); }); g = await G(X.p); const f5 = (h.getMonth() + 1 >= 11 ? h.getFullYear() + 1 : h.getFullYear()) + '-12-31', q5 = g.s.filter((x) => x.serie === 'sq').map((x) => x.date).sort(); ok(mais(q5[q5.length - 1], 14) > f5 && g.f.find((x) => x.id === 'sq').ate === f5 && !g.s.some((x) => x.serie === 'fx'), 'repetição que já existia vai até o fim do ano (' + q5.length + ', último ' + q5[q5.length - 1] + ')'); await X.ctx.close();
  }));
  // 6) vale para os sete dias da semana: um plantão semanal em cada dia, no mesmo hospital; muda um dia, os outros seis ficam
  const NOMES = ['Todos os domingos', 'Todas as segundas', 'Todas as terças', 'Todas as quartas', 'Todas as quintas', 'Todas as sextas', 'Todos os sábados'];
  const umDia = async (wd) => {
    const X = await abrirApp(nav, s.url, { largura: 412, altura: 915, tema: 'claro', escala: 1, mexer: (d) => { limpa(d); d.vinculos = [V([0, 1, 2, 3, 4, 5, 6].map((k) => ({ id: 'd' + k, dias: [k], cada: 1, inicio: acha(k), gross: 1500, hours: 12, prazo: -10, periodo: 'SD', ate: mais(acha(k), 900) })))]; d.shifts = [0, 1, 2, 3, 4, 5, 6].flatMap((k) => [0, 1, 2, 3].map((n) => PL('d' + k + 'n' + n, mais(acha(k), 7 * n), { serie: 'd' + k }))); } }), p = X.p;
    await irPara(p, 'calendario'); await p.click('button[aria-label="Próximo mês"]'); await p.waitForTimeout(500); await abre(p, acha(wd)); await vinte4(p); const bt = await p.innerText('[data-todos]'); await p.click('[data-todos]'); await p.waitForTimeout(900); const g = await G(p);
    ok(bt.startsWith(NOMES[wd]) && [0, 1, 2, 3, 4, 5, 6].every((k) => conta(g.s, k, (x) => x.hours === (k === wd ? 24 : 12)).join() === '4,4' && g.f.find((f) => f.id === 'd' + k).hours === (k === wd ? 24 : 12)), bt + ': muda só esse dia, os outros seis ficam'); await X.ctx.close();
  };
  for (const l of [[0, 1, 2, 3], [4, 5, 6]]) await Promise.all(l.map(umDia));
  await nav.close(); s.fechar(); console.log(ruins ? ruins + ' erro(s)' : 'Tudo certo'); process.exit(ruins ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
