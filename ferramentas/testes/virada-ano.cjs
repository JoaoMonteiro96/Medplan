// Virada do ano 2026 -> 2027 (27/12/2026), com o relógio do navegador fixado no Brasil e só dados fictícios.
// Confere em 02/01/2027: Hoje com o resumo de dezembro, faixa "Seu 2026", Agenda de janeiro e fevereiro com as
// repetições (inclusive a antiga, que acabava em 31/12/2026), Recebimentos com o plantão de 22/12, IR do ano em 2026,
// Contas de janeiro, nenhum "Invalid Date/NaN/undefined/null" na tela e nenhum erro. Em 31/12 23h50 e 01/01 00h10: Hoje e Agenda.
// Uso: node ferramentas/testes/virada-ano.cjs [fotos]   (fotos salva em ferramentas/saida/virada)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servidor } = require('../comum.cjs');
const base = require(path.join(__dirname, '..', 'dados', 'teste.json'));
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '..', 'saida', 'virada');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

const semanais = (ini, fim) => { const l = []; for (let d = ini; d <= fim; d = mais(d, 7)) l.push(d); return l; };
function dados() {
  const d = JSON.parse(JSON.stringify(base));
  const meses = {}; for (let m = 1; m <= 11; m++) meses['2026-' + String(m).padStart(2, '0')] = true;
  const cargo = { ...d.vinculos[0], startMonth: '2026-01', recebidoMonths: meses };
  const fx = (id, dia, inicio, ate) => ({ id, dias: [dia], cada: 1, inicio, ordem: 1, gross: 1500, hours: 12, prazo: 30, periodo: 'SD', ate });
  // Hospital Central: repetição antiga (quarta), que acabava em 31/12/2026. UPA Norte: repetição nova (terça), já até 31/12/2027
  const hc = { id: 'v3', nome: 'Hospital Central', tipo: 'plantao', cor: '#F59E0B', forma: 'pj', taxOverride: 15, prazoPadrao: 30, fixos: [fx('fq', 3, '2026-11-04', '2026-12-31')] };
  const upa = { id: 'v5', nome: 'UPA Norte', tipo: 'plantao', cor: '#0EA5E9', forma: 'pj', taxOverride: 15, prazoPadrao: 30, fixos: [fx('ft', 2, '2026-12-01', '2027-12-31')] };
  const pl = (id, v, date, extra) => ({ id, vinculoId: v, date, payDate: mais(date, 30), prazoDias: 30, hours: 12, gross: 1500, periodo: 'SD', recebido: false, ...extra });
  // um plantão só (22/12), que cai em janeiro: é nele que se confere o dia da semana
  const sl = { id: 'v4', nome: 'Hospital São Lucas', tipo: 'plantao', cor: '#7C3AED', forma: 'pj', taxOverride: 15, prazoPadrao: 30 };
  d.vinculos = [cargo, hc, upa, sl];
  d.shifts = [
    ...semanais('2026-11-04', '2026-12-30').map((x) => pl('fq-' + x, 'v3', x, { serie: 'fq', recebido: x < '2026-11-25' })),
    ...semanais('2026-12-01', '2027-12-28').map((x) => pl('ft-' + x, 'v5', x, { serie: 'ft' })), // inclui 22/12, que cai em 21/01
  ];
  d.shifts.push(pl('so', 'v4', '2026-12-22', { periodo: 'SN' }));
  d.presencas = []; d.expenses = d.expenses.filter((e) => e.paid); d.oneOffIncomes = [];
  d.recurringExpenses = [{ id: 'r1', description: 'Aluguel', amount: 4800, category: 'moradia', diaVencimento: 10, startMonth: '2026-01', paidMonths: meses }];
  d.investments = []; d.cotacoes = {}; d.goals = []; d.limits = {};
  d.contab = { modoApp: 'completo', dedAvulsas: [{ id: 'da1', descricao: 'Consulta particular', valor: 500, data: '2026-08-15', categoria: 'saude', anexos: [] }] };
  return d;
}

(async () => {
  if (FOTOS) fs.mkdirSync(DIR, { recursive: true });
  const s = await servidor(), nav = await chromium.launch();
  const abrir = async (quando, w) => {
    const cel = w < 721;
    const c = await nav.newContext({ viewport: { width: w, height: cel ? 915 : 900 }, deviceScaleFactor: FOTOS && cel ? 2 : 1, isMobile: cel, hasTouch: cel, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await c.addInitScript((d) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, dados());
    const p = await c.newPage(), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) erros.push('console: ' + m.text().slice(0, 200)); });
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url); await p.waitForTimeout(3200);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(400);
    return { c, p, erros };
  };
  const texto = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const limpo = async (p, onde) => {
    const t = await texto(p), m = t.match(/Invalid Date|\bNaN\b|\bundefined\b|\bnull\b/);
    ok(!m, onde + ': sem "Invalid Date/NaN/undefined/null"' + (m ? ' -> "' + t.slice(Math.max(0, m.index - 60), m.index + 30) + '"' : ''));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), onde + ': nada sai para o lado');
  };
  const foto = async (p, n) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(DIR, n + '.png') }); } };
  const aba = async (p, t) => { await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, t); await p.waitForTimeout(900); };
  const toque = async (p, re) => { await p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); }, re.source); await p.waitForTimeout(900); };
  const gravado = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
  const datas = (d, serie, mes) => d.shifts.filter((x) => x.serie === serie && x.date.startsWith(mes)).map((x) => x.date.slice(8)).sort().join(',');
  const agenda = async (A, w, onde, meses) => {
    await aba(A.p, 'calendario');
    for (const [i, [nome, mm, q, t]] of meses.entries()) {
      if (i > 0) { await A.p.click('.month-pill [aria-label="Próximo mês"]'); await A.p.waitForTimeout(900); }
      const n = await A.p.evaluate((desk) => document.querySelectorAll(desk ? '.cl-plt' : '.cal-tag').length, w >= 1100);
      const tt = await A.p.evaluate(() => (document.querySelector('.month-pill .mp-open') || {}).textContent || '');
      ok(new RegExp(nome.slice(0, 3), 'i').test(tt) && n >= q.split(',').length + t.split(',').length, `${onde}: Agenda de ${nome} ${mm.slice(0, 4)} mostra as repetições (${n} etiquetas de plantão/cargo)`);
      const d = await gravado(A.p);
      ok(datas(d, 'fq', mm) === q && datas(d, 'ft', mm) === t, `${onde}: plantões gravados em ${mm}: quarta ${datas(d, 'fq', mm)} · terça ${datas(d, 'ft', mm)}`);
      await limpo(A.p, onde + ' Agenda ' + nome); await foto(A.p, `${onde.replace(/ /g, '-')}-agenda-${mm}`);
    }
  };

  for (const w of [412, 1440]) {
    const A = await abrir('2027-01-02T08:00:00', w), p = A.p, q = 'jan02 ' + w;
    const resumo = await p.evaluate(() => (document.querySelector('#resumo-mes') || {}).innerText || '');
    ok(/Dezembro/i.test(resumo), q + ': Hoje mostra o resumo de dezembro (' + resumo.replace(/\s+/g, ' ').slice(0, 130) + ')');
    const faixa = await p.evaluate(() => (document.querySelector('#retro-banner') || {}).innerText || '');
    ok(/Seu 2026 no Sallos/.test(faixa), q + ': faixa "Seu 2026" em janeiro (' + faixa.replace(/\s+/g, ' ') + ')');
    await limpo(p, q + ' Hoje'); await foto(p, w + '-1-hoje');
    if (faixa) {
      await p.click('.rt-ban-b'); await p.waitForTimeout(700); let k = 0;
      for (; k < 10; k++) { await p.waitForTimeout(500); await limpo(p, q + ' retrospectiva tela ' + (k + 1)); if (!(await p.$('#retro-prox'))) break; await p.click('#retro-prox'); }
      await foto(p, w + '-2-retro-fim'); await p.click('.rt-x'); await p.waitForTimeout(500);
    }
    await agenda(A, w, q, [['janeiro', '2027-01', '06,13,20,27', '05,12,19,26'], ['fevereiro', '2027-02', '03,10,17,24', '02,09,16,23']]);
    await p.click('.month-pill [aria-label="Mês anterior"]'); await p.waitForTimeout(700);
    if (w < 1100) await toque(p, /^Recebimentos/); else await aba(p, 'faturamento');
    const linha = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it, #fat-tabela tbody tr')].map((x) => x.innerText.replace(/\s+/g, ' ')));
    const so = linha.find((x) => /São Lucas/.test(x)) || '', grupo = linha.find((x) => /UPA Norte/.test(x) && /4 plantões/.test(x)) || '';
    ok(/22\/12 ?(· )?ter/.test(so) && !/22\/12 ?(· )?qua/.test(so), q + ': Recebimentos de janeiro mostra o plantão de 22/12 como terça (' + so + ')');
    if (w >= 1100) ok(/R\$\s5\.100,00/.test(grupo), q + ': os 4 plantões de dezembro da UPA Norte (inclui 22/12) num pagamento só (' + grupo + ')');
    else { // 30/12/2026: no celular o hospital é uma linha só, com o total do mês; os plantões aparecem ao abrir
      await p.click('#fat-plantoes [data-abre-pl="UPA Norte"]'); await p.waitForTimeout(300);
      const partes = await p.evaluate(() => [...document.querySelectorAll('#fat-plantoes [data-partes="UPA Norte"] .pl-parte')].map((x) => x.innerText.replace(/\s+/g, ' ')));
      ok(partes.filter((x) => /^\d\d\/12/.test(x)).length >= 4 && partes.some((x) => /^22\/12 · ter/.test(x)), q + ': UPA Norte abre e mostra os plantões de dezembro, com 22/12 na terça (' + partes.join(' | ') + ')');
    }
    console.log('     linhas: ' + linha.join(' | '));
    await limpo(p, q + ' Recebimentos'); await foto(p, w + '-3-recebimentos');
    await aba(p, 'despesas');
    const contas = await texto(p);
    ok(/Aluguel/.test(contas), q + ': Contas de janeiro mostra o aluguel'); await limpo(p, q + ' Contas'); await foto(p, w + '-4-contas');
    if (w < 1100) { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(500); }
    await toque(p, /^(Impostos|Contabilidade)/); await p.waitForTimeout(800); await limpo(p, q + ' Impostos'); await toque(p, /^IR do ano$/);
    const anos = await p.evaluate(() => [...document.querySelectorAll('#ir-anos [data-ir-ano]')].map((b) => b.dataset.irAno + (b.classList.contains('active') ? '*' : '')).join(' '));
    ok(anos === '2026* 2027', q + ': IR do ano abre em 2026 com os dois botões (' + anos + ')');
    ok(/Imposto de renda de 2026/.test(await texto(p)), q + ': título do IR é de 2026'); await limpo(p, q + ' IR do ano'); await foto(p, w + '-5-ir');
    ok(!A.erros.length, q + ': sem erro no console ' + A.erros.join(' | ')); await A.c.close();
  }

  for (const [quando, nome, meses] of [
    ['2026-12-31T23:50:00', 'dez31', [['dezembro', '2026-12', '02,09,16,23,30', '01,08,15,22,29'], ['janeiro', '2027-01', '06,13,20,27', '05,12,19,26']]],
    ['2027-01-01T00:10:00', 'jan01', [['janeiro', '2027-01', '06,13,20,27', '05,12,19,26'], ['fevereiro', '2027-02', '03,10,17,24', '02,09,16,23']]],
  ]) for (const w of [412, 1440]) {
    const A = await abrir(quando, w), p = A.p, q = nome + ' ' + w, t = await texto(p);
    ok(/Seu 2026 no Sallos/.test(t), q + ': faixa "Seu 2026"');
    ok(nome === 'jan01' ? /Como foi ?Dezembro/i.test(t) : !/Como foi ?Dezembro/i.test(t), q + ': resumo de dezembro ' + (nome === 'jan01' ? 'aparece' : 'ainda não aparece'));
    await limpo(p, q + ' Hoje'); await foto(p, `${w}-${nome}-hoje`);
    await agenda(A, w, q, meses);
    ok(!A.erros.length, q + ': sem erro no console ' + A.erros.join(' | ')); await A.c.close();
  }
  // 31/12/2026 (print do João): em 31/12, olhando janeiro, o que não caiu em dezembro continua no topo da Hoje
  for (const w of [412, 1440]) {
    const A = await abrir('2026-12-31T11:30:00', w), p = A.p, q = 'dez31 olhando janeiro ' + w;
    await p.click('.month-pill [aria-label="Próximo mês"]'); await p.waitForTimeout(1200);
    const t = await p.evaluate((desk) => desk ? [...document.querySelectorAll('.hj-fal-t, [data-falta]')].map((x) => x.innerText).join(' ').replace(/\s+/g, ' ') : (document.querySelector('#hoje-ant') || {}).innerText || '', w >= 1100);
    ok(w >= 1100 ? /atrasado/.test(t) : /de meses anteriores/.test(t), q + ': atrasado de dezembro no topo (' + t.slice(0, 120) + ')');
    const qd = await p.evaluate(() => !!document.querySelector('.qd-rolo, .qd-c, .qd-lista, [class*="qd-"]'));
    ok(qd, q + ': "Quem te deve" aparece');
    await limpo(p, q); await foto(p, w + '-9-dez31-janeiro');
    ok(!A.erros.length, q + ': sem erro no console ' + A.erros.join(' | ')); await A.c.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
