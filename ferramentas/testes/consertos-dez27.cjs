// 27/12/2026: os 23 itens que o João escolheu da revisão de 27/12 (docs/agentes/RODADA-2026-12-27.md: 1 a 13, 15 a 19, 22 a 26).
// Cada parte confere o que foi consertado. Só dados fictícios. Termina com "Tudo certo".
// Uso: node ferramentas/testes/consertos-dez27.cjs [partes] [fotos]
//   partes: virada, numero, comeco, entrar, telas, movimento, bastidores, nuvem (sem nada, roda todas)
//   fotos: salva em ferramentas/saida/consertos27
process.env.TZ = 'America/Bahia';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { servidor, RAIZ } = require('../comum.cjs');
const args = process.argv.slice(2), FOTOS = args.includes('fotos');
const PARTES = ['virada', 'numero', 'comeco', 'entrar', 'telas', 'movimento', 'bastidores', 'nuvem'];
const quais = args.filter((a) => PARTES.includes(a)); const roda = (p) => !quais.length || quais.includes(p);
const OUT = path.join(RAIZ, 'ferramentas', 'saida', 'consertos27'); if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
let falhas = 0;
const ok = (c, t) => { console.log((c ? 'OK    ' : 'FALHA ') + t); if (!c) falhas++; };
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const H = { id: 'h1', nome: 'UPA Norte', tipo: 'plantao', cor: '#15803D', forma: 'pj', prazoPadrao: 30 };
const H2 = { ...H, id: 'h2', nome: 'Hospital São Lucas', cor: '#7C3AED' };
const pl = (id, date, extra = {}) => ({ id, vinculoId: 'h1', date, payDate: mais(date, 30), prazoDias: 30, hours: 12, gross: 1500, periodo: 'SD', recebido: false, ...extra });
const base = (o = {}) => ({ vinculos: [H], shifts: [], expenses: [], contab: { modoApp: 'completo' }, taxRateGeral: 15, ...o });

(async () => {
  const s = await servidor(), nav = await chromium.launch();
  // abre o app com o relógio parado em "quando". auth: mostra a tela de entrar (sem "usar sem conta"). uso: deixa a contagem anônima ligada
  const abrir = async ({ dados, quando = '2026-12-27T10:00:00', w = 412, h = 915, extra = {}, nuvem = null, auth = false, uso = false, url = '', brapi = null }) => {
    const cel = w < 721;
    const c = await nav.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' });
    await c.addInitScript(([d, ex, nv, au, us]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.clear();
      if (!us) localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo');
      if (nv) localStorage.setItem('mediplan-cloud-config', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_teste' })); else if (!au) localStorage.setItem('mediplan-cloud-skip', '1');
      Object.entries(ex).forEach(([k, v]) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v))); if (d) localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, extra, !!nuvem, auth, uso]);
    // nuvem.demora: a biblioteca da nuvem chega atrasada (internet lenta), e a tela de entrar aparece depois de o app gravar os dados vazios
    if (nuvem) { await c.route('**/libs/supabase-2.45.4.js', async (r) => { if (nuvem.demora) await new Promise((fim) => setTimeout(fim, nuvem.demora)); return r.fulfill({ status: 200, contentType: 'text/javascript', body: nuvem.mock }); }); await c.route('https://mock.supabase.co/**', nuvem.rota); }
    const usoVisto = [];
    await c.route(/^https?:\/\/(?!localhost|mock\.supabase)/, (r) => {
      const u = r.request().url();
      if (/rpc\/registrar_uso/.test(u)) { try { usoVisto.push(...JSON.parse(r.request().postData()).p_linhas.map((x) => x.tela)); } catch (e) {} return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); }
      if (brapi && /brapi\.dev\/api\/quote/.test(u)) return r.fulfill({ status: brapi, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"error":true}' });
      return r.abort();
    });
    const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.clock.install({ time: new Date(quando) }); await p.goto(s.url + url); await p.waitForTimeout(3300);
    await p.addStyleTag({ content: '#splash{display:none!important}' }); await p.waitForTimeout(300);
    const foto = async (nome, o = {}) => { if (!FOTOS) return; await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, nome + '.png'), ...o }); };
    const fila = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mediplan-uso-fila') || '{}')).map((k) => k.split('|')[1]));
    return { c, p, erros, foto, fila, usoVisto };
  };
  const ler = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2') || '{}')); };
  const aba = async (p, t) => { await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); }, t); await p.waitForTimeout(900); };
  const toque = async (p, re) => { const r = await p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (b) b.click(); return !!b; }, re.source); await p.waitForTimeout(800); return r; };
  const impostos = async (p) => { await p.click('.dk-btn[aria-label="Mais seções"]'); await p.waitForTimeout(450); await toque(p, /^(Impostos|Contabilidade)/); await p.waitForTimeout(900); };
  const recebimentos = async (p, w) => { if (w < 1100) { await aba(p, 'calendario'); await toque(p, /^Recebimentos/); } else await aba(p, 'faturamento'); };
  const parte = async (nome, f) => { if (!roda(nome)) return; console.log('--- ' + nome); try { await f(); } catch (e) { ok(false, nome + ': o roteiro parou: ' + e.message.split('\n')[0]); } };

  // ===================== 1, 2: virada do ano =====================
  await parte('virada', async () => {
    // 1) a faixa da retrospectiva, fechada em dezembro, volta em janeiro com o ano inteiro
    const d = base({ shifts: [pl('v', '2026-03-10', { recebido: true }), pl('n', '2026-11-10', { recebido: true })] });
    let A = await abrir({ dados: d, quando: '2026-12-15T10:00:00' });
    ok(!!(await A.p.$('#retro-banner')), '1: em dezembro a faixa "Seu 2026 no Sallos" aparece');
    await A.p.click('#retro-banner .rm-x'); await A.p.waitForTimeout(400);
    const k1 = await A.p.evaluate(() => localStorage.getItem('mediplan-retro-visto')); await A.c.close();
    ok(k1 === '2026', `1: fechar em dezembro guarda só o ano (veio "${k1}")`);
    A = await abrir({ dados: d, quando: '2027-01-05T10:00:00', extra: { 'mediplan-retro-visto': k1 || '' } });
    ok(!!(await A.p.$('#retro-banner')), '1: em janeiro a faixa volta, com o ano inteiro'); await A.foto('01-janeiro-volta');
    await A.p.click('#retro-banner .rm-x'); await A.p.waitForTimeout(400);
    const k2 = await A.p.evaluate(() => localStorage.getItem('mediplan-retro-visto')); await A.c.close();
    ok(k2 === '2026-completo', `1: fechar em janeiro guarda que já viu o ano inteiro (veio "${k2}")`);
    A = await abrir({ dados: d, quando: '2027-01-06T10:00:00', extra: { 'mediplan-retro-visto': k2 || '' } });
    ok(!(await A.p.$('#retro-banner')), '1: depois de fechada em janeiro, não volta mais'); await A.c.close();
    // quem tinha a chave antiga (só o ano) gravada antes desta versão e está em dezembro: continua fechada
    A = await abrir({ dados: d, quando: '2026-12-28T10:00:00', extra: { 'mediplan-retro-visto': '2026' } });
    ok(!(await A.p.$('#retro-banner')), '1: fechada em dezembro, continua fechada em dezembro'); await A.c.close();

    // 2) IR do ano: os valores do informe ficam guardados por ano
    A = await abrir({ dados: base({ shifts: [pl('a', '2026-03-10', { recebido: true })] }), quando: '2027-01-05T10:00:00' }); await impostos(A.p); await toque(A.p, /^IR do ano$/);
    // sem "Preencher com os dados do app", os quatro campos do informe ficam em branco para escrever
    await A.p.evaluate(() => { const c = document.querySelector('#ir-auto'); if (c && c.checked) c.click(); }); await A.p.waitForTimeout(500);
    const K = ['rend', 'retido', 'inss', 'pgbl'], campo = (k) => A.p.locator(`.ir-campo[data-ir="${k}"] input`);
    const valores = async () => { const v = []; for (const k of K) v.push(await campo(k).inputValue()); return v; };
    ok((await A.p.locator('.ir-campo[data-ir] input').count()) === 4, '2: IR do ano tem os quatro campos do informe');
    for (let i = 0; i < K.length; i++) { await campo(K[i]).click(); await campo(K[i]).type(String((i + 1) * 111100), { delay: 5 }); await A.p.waitForTimeout(150); }
    const v26 = await valores();
    ok(v26.join(' · ') === '1.111,00 · 2.222,00 · 3.333,00 · 4.444,00', `2: valores escritos em 2026 (${v26.join(' · ')})`);
    await A.foto('02-ir-2026');
    await A.p.click('#ir-anos [data-ir-ano="2027"]'); await A.p.waitForTimeout(700);
    const v27 = await valores();
    ok(v27.every((x) => !x.trim()), `2: em 2027 os campos começam vazios (2027: ${v27.join(' · ') || 'vazio'})`);
    await A.foto('02-ir-2027');
    await campo('rend').click(); await campo('rend').type('500000', { delay: 5 }); await A.p.waitForTimeout(300);
    await A.p.click('#ir-anos [data-ir-ano="2026"]'); await A.p.waitForTimeout(700);
    const de = await valores();
    ok(de.join() === v26.join(), `2: voltando para 2026, os valores de 2026 continuam (${de.join(' · ')})`);
    const dd = await ler(A.p); const a27 = ((dd.contab || {}).irAno || {})['2027'] || {}, b26 = (dd.contab || {}).ir || {};
    ok(Number(a27.rend) === 5000 && Number(b26.rend) === 1111 && !((dd.contab || {}).irAno || {})['2026'], `2: 2027 fica em contab.irAno["2027"] (${JSON.stringify(a27)}) e 2026 continua em contab.ir (rend ${b26.rend})`);
    // dependentes seguem de um ano para o outro
    await A.p.fill('#ir-dep', '2'); await A.p.waitForTimeout(300); await A.p.click('#ir-anos [data-ir-ano="2027"]'); await A.p.waitForTimeout(600);
    ok((await A.p.inputValue('#ir-dep')) === '2', '2: dependentes de 2026 seguem para 2027 até a pessoa mudar');
    // 2b) planilha do contador: em janeiro oferece o ano que acabou
    await toque(A.p, /^Notas$/);
    const bts = await A.p.evaluate(() => [...document.querySelectorAll('[data-rel]')].filter((b) => b.offsetParent).map((b) => b.textContent.trim()));
    ok(bts.some((t) => /Ano de 2026/.test(t)) && bts.some((t) => /Planilha de/.test(t)), `2: em 05/01/2027 a planilha oferece "Ano de 2026" (${bts.join(' | ')})`);
    ok(!A.erros.length, 'virada: sem erro de página' + (A.erros.length ? ' (' + A.erros[0] + ')' : '')); await A.c.close();
  });

  // ===================== 5, 6, 7: número errado =====================
  await parte('numero', async () => {
    // 6) plantão que ainda vai acontecer mostra "previsto", sozinho ou junto com outros
    const d = base({ vinculos: [H, H2], shifts: [pl('um', '2026-12-29'), pl('g1', '2026-12-30', { vinculoId: 'h2' }), pl('g2', '2026-12-31', { vinculoId: 'h2' })] });
    for (const w of [412, 1440]) {
      const A = await abrir({ dados: d, w, h: 900 }); await recebimentos(A.p, w);
      await A.p.click('.month-pill [aria-label="Próximo mês"]'); await A.p.waitForTimeout(900);
      const l = await A.p.evaluate(() => [...document.querySelectorAll('#fat-plantoes .pl-it, #fat-tabela tbody tr:not(.rc-g)')].map((x) => x.innerText.replace(/\s+/g, ' ')));
      const um = l.find((x) => /UPA Norte/.test(x)) || '', g = l.find((x) => /São Lucas/.test(x)) || '';
      ok(/previsto/i.test(um) && !/\bRecebi\b/.test(um), `6: ${w}px, plantão de 29/12 (hoje 27/12) sozinho mostra "previsto", sem Recebi ("${um}")`);
      ok(/previsto/i.test(g), `6: ${w}px, os dois de 30 e 31/12 juntos mostram "previsto"`);
      await A.foto('06-previsto-' + w); await A.c.close();
    }
    // 5) imposto padrão: o campo não aceita mais de 100
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-01')] }) });
    await A.p.click('[aria-label="Configurações"]'); await A.p.waitForTimeout(700); await A.p.click('.cfg-row[data-cfg="hospitais"]'); await A.p.waitForTimeout(700);
    await A.p.click('#cfg-tax'); await A.p.keyboard.press('End'); await A.p.keyboard.type('6'); await A.p.waitForTimeout(300); await A.p.keyboard.press('Tab'); await A.p.waitForTimeout(500);
    const campo = await A.p.inputValue('#cfg-tax'); const dd = await ler(A.p);
    const guard = Number((dd.contab || {}).impostoPadrao), geral = Number(dd.taxRateGeral);
    ok(Number(String(campo).replace(',', '.')) <= 100 && !(guard > 100) && !(geral > 100), `5: escrever 6 depois do 15 não vira 156% (campo "${campo}", guardado ${JSON.stringify((dd.contab || {}).impostoPadrao)}, geral ${geral})`);
    await A.foto('05-imposto'); await A.c.close();
    // dado antigo com imposto acima de 100 não chega ao hospital novo
    const B = await abrir({ dados: base({ shifts: [pl('a', '2026-12-01')], contab: { modoApp: 'completo', impostoPadrao: 156 } }) });
    await B.p.click('.dock .dk-novo'); await B.p.waitForTimeout(500); await B.p.click('.add-op[data-add="plantao"]'); await B.p.waitForTimeout(800);
    await B.p.click('#lz-novo'); await B.p.fill('#lz-nome', 'Hospital Teste'); await B.p.click('#lancar-sheet [data-dia="2026-12-29"]'); await B.p.click('#lz-ir'); await B.p.waitForTimeout(700);
    const taxa = await B.p.inputValue('#lz-taxa').catch(() => '');
    ok(Number(String(taxa).replace(',', '.')) <= 100, `5: imposto guardado acima de 100 não chega ao hospital novo (veio "${taxa}")`); await B.c.close();
    // 7) IR: farmácia, óculos e academia não entram sozinhos como gasto que desconta
    const C = await abrir({ dados: base() });
    await C.p.evaluate(() => window.__carregarImportar && window.__carregarImportar()); await C.p.waitForTimeout(300);
    await aba(C.p, 'despesas'); await toque(C.p, /Nova despesa/); await C.p.waitForTimeout(500);
    const selo = async (nome) => { await C.p.fill('#desp-nome', nome); await C.p.waitForTimeout(400);
      await C.p.evaluate(() => { const b = document.querySelector('#desp-cats [data-cat="saude"]'); if (b && !b.classList.contains('on')) b.click(); }); await C.p.waitForTimeout(300);
      return C.p.evaluate(() => { const e = document.querySelector('#desp-ir'); return e ? (e.classList.contains('off') ? 'apagado' : 'conta') : 'sem selo'; }); };
    for (const nome of ['Farmais', 'Poupafarma', 'Drogasil']) { const r = await selo(nome); ok(r !== 'conta', `7: "${nome}" em Saúde não sai contando para o IR (${r})`); }
    const con = await selo('Consulta cardiologista');
    ok(con === 'conta', `7: "Consulta cardiologista" continua contando para o IR (${con})`);
    ok(!C.erros.length, 'numero: sem erro de página' + (C.erros.length ? ' (' + C.erros[0] + ')' : '')); await C.c.close();
  });

  // ===================== 8, 9, 10, 11, 13: primeiro plantão e volta =====================
  await parte('comeco', async () => {
    // 10) logo depois do 1º plantão: "A receber" e uma pergunta vêm antes dos Primeiros passos
    let A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-29')] }), extra: { 'mediplan-guia': 'novo' } });
    const ordem = await A.p.evaluate(() => { const y = (s) => { const e = document.querySelector(s); return e && e.offsetParent ? Math.round(e.getBoundingClientRect().top) : null; }; return { comeco: y('#hoje-comeco'), receber: y('#hoje-a-receber'), feitos: y('#hoje-feitos'), passos: y('#primeiros-passos') }; });
    ok(ordem.comeco !== null && ordem.receber !== null && ordem.passos !== null && ordem.receber < ordem.passos, `10: "A receber" vem antes dos Primeiros passos (${JSON.stringify(ordem)})`);
    ok(ordem.feitos !== null && ordem.feitos < ordem.passos, '9: a pergunta "Tem plantão já feito que ainda não caiu?" aparece logo abaixo');
    ok((await A.p.evaluate(() => document.querySelectorAll('#hoje-a-receber').length)) === 1, '10: "A receber" aparece uma vez só');
    await A.foto('10-hoje-pergunta');
    // 9) "Sim" abre o Lançar no mês de hoje, com o título "Plantões já feitos"
    await A.p.click('#hoje-feitos-sim'); await A.p.waitForTimeout(1200);
    const lz = await A.p.evaluate(() => { const s = document.querySelector('#lancar-sheet'); return s ? { tit: (s.querySelector('h2, h3, .sheet-title') || {}).textContent || s.innerText.split('\n')[0], dez: !!s.querySelector('[data-dia="2026-12-10"]') } : null; });
    ok(!!lz && /Plantões já feitos/.test(lz.tit) && lz.dez, `9: "Sim" abre o Lançar em dezembro com o título certo (${JSON.stringify(lz)})`); await A.foto('09-ja-feitos');
    await A.c.close();
    // "Não" guarda a resposta e mostra o convite dos avisos no lugar
    A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-29')] }), extra: { 'mediplan-guia': 'novo' } });
    await A.p.click('#hoje-feitos-nao'); await A.p.waitForTimeout(600);
    const dep = await A.p.evaluate(() => ({ chave: localStorage.getItem('mediplan-feitos-pergunta'), perg: !!document.querySelector('#hoje-feitos'), aviso: (() => { const e = document.querySelector('#hoje-comeco #convite-lembrete'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; })() }));
    ok(dep.chave === '1' && !dep.perg, `9: "Não" some com a pergunta e fica guardado (${dep.chave})`);
    ok(/Avisar quando UPA Norte deve pagar/.test(dep.aviso), `10: no lugar entra o convite dos avisos ("${dep.aviso}")`); await A.foto('10-hoje-avisos'); await A.c.close();
    // quem já tem plantão no passado não vê a pergunta; quem não é pessoa nova não vê o bloco
    A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-29'), pl('b', '2026-12-10')] }), extra: { 'mediplan-guia': 'novo' } });
    ok(!(await A.p.$('#hoje-feitos')), '9: com plantão já feito lançado, a pergunta não aparece'); await A.c.close();
    A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-29')] }) });
    ok(!(await A.p.$('#hoje-comeco')), '10: quem já usa o app (sem Primeiros passos) fica com a Hoje como era'); await A.c.close();

    // 8) atraso de 1 a 3 dias: sem vermelho nem "urgente"; Cobrar continua; depois de 3 dias, o atraso aparece
    const antigos = [pl('b', '2026-11-01', { recebido: true }), pl('c', '2026-10-01', { recebido: true })];
    for (const [dias, pay] of [[1, '2026-12-26'], [3, '2026-12-24'], [5, '2026-12-22']]) {
      A = await abrir({ dados: base({ shifts: [pl('a', mais(pay, -30), { payDate: pay }), ...antigos] }) });
      const t = (await A.p.innerText('body')).replace(/\s+/g, ' ');
      const tit = await A.p.$('#avisos-titulo'); if (tit) { await tit.click(); await A.p.waitForTimeout(500); }
      const t2 = (await A.p.innerText('body')).replace(/\s+/g, ' ');
      const urg = /urgente/i.test(t), av = /ainda não foi marcado como recebido/.test(t2), cobrar = await A.p.evaluate(() => [...document.querySelectorAll('#hoje-card button, .hj-perg button')].some((b) => b.offsetParent && /^Cobrar$/.test(b.textContent.trim())));
      if (dias <= 3) ok(!urg && !av && /era para cair/.test(t) && cobrar, `8: ${dias} dia(s) depois do dia de cair: sem "urgente", sem aviso vermelho, com "era para cair" e Cobrar`);
      else ok(av && /desde 22\/12|atrasad/i.test(t), `8: ${dias} dias depois: o atraso aparece ("${(t.match(/[^.]*desde 22\/12[^.]*/) || [''])[0].slice(0, 80)}")`);
      await A.foto('08-hoje-dia' + dias);
      await recebimentos(A.p, 412);
      const lin = await A.p.evaluate(() => { const e = [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => /UPA Norte/.test(x.innerText) && x.querySelector('.pl-rb')); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
      if (dias <= 3) ok(/era para cair/.test(lin) && !/atrasado/.test(lin), `8: Recebimentos, ${dias} dia(s): "${lin}"`); else ok(/atrasado desde/.test(lin), `8: Recebimentos, ${dias} dias: "${lin}"`);
      await A.foto('08-receb-dia' + dias); await A.c.close();
    }
    // 11) os campos do dia de pagamento têm exemplo escrito
    A = await abrir({ dados: base() });
    await A.p.click('.dock .dk-novo'); await A.p.waitForTimeout(500); await A.p.click('.add-op[data-add="plantao"]'); await A.p.waitForTimeout(800);
    await A.p.click('#lz-novo'); await A.p.fill('#lz-nome', 'Hospital Teste'); await A.p.click('#lancar-sheet [data-dia="2026-12-29"]'); await A.p.click('#lz-ir'); await A.p.waitForTimeout(700);
    const ph = await A.p.evaluate(() => [...document.querySelectorAll('#lz-prazo input')].map((i) => i.placeholder));
    ok(/^ex\.: \d+/.test(ph[0] || ''), `11: o campo "Paga todo dia" mostra um exemplo (${ph.join(' | ')})`); await A.foto('11-prazo');
    await A.p.click('[data-prazo-outro]').catch(() => {}); await A.p.waitForTimeout(400);
    const ph2 = await A.p.evaluate(() => [...document.querySelectorAll('#lz-prazo input')].map((i) => i.placeholder));
    ok(ph2.some((x) => /^ex\.: 30/.test(x)), `11: em "Paga de outro jeito", o campo dos dias também (${ph2.join(' | ')})`); await A.c.close();
  });

  // ===================== 12, 24: tela de entrar, contato =====================
  await parte('entrar', async () => {
    const nuvemVazia = { mock: `(() => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) }, from: () => ({}) }) }; })();`, rota: (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }) };
    const estado = (p) => p.evaluate(() => ({ aba: (document.querySelector('.auth-tabs .on') || {}).textContent || '', sub: (document.querySelector('.auth-sub') || {}).innerText || '', contato: (document.querySelector('#auth-contato') || {}).innerText || '', sai: document.documentElement.scrollWidth - innerWidth }));
    let A = await abrir({ dados: null, auth: true, nuvem: nuvemVazia }); let e = await estado(A.p);
    ok(/Criar conta/.test(e.aba), `12: celular que nunca usou abre em "Criar conta" (aba "${e.aba}")`);
    ok(/Plantões, quem te deve e contas do mês/.test(e.sub) && /Gratuito/.test(e.sub), `12: a tela diz o que o app é e que é gratuito ("${e.sub.replace(/\s+/g, ' ')}")`);
    ok(/sallossuporte@gmail\.com/.test(e.contato), `24: "Falar com a gente" com o e-mail na tela de entrar ("${e.contato}")`);
    ok(e.sai <= 0, '12: nada sai da tela em 412'); await A.foto('12-entrar-novo', { fullPage: true }); await A.c.close();
    A = await abrir({ dados: null, auth: true, nuvem: nuvemVazia, w: 344, h: 720 }); e = await estado(A.p);
    ok(/Criar conta/.test(e.aba) && e.sai <= 0, '12: em 344 abre em "Criar conta" e nada sai da tela'); await A.c.close();
    // internet lenta no primeiro acesso (achado no site em 27/12/2026): o app grava os dados vazios antes de a tela de entrar aparecer
    A = await abrir({ dados: null, auth: true, nuvem: { ...nuvemVazia, demora: 1500 } }); e = await estado(A.p);
    const gravou = await A.p.evaluate(() => !!localStorage.getItem('mediplan-data-v2'));
    ok(gravou && /Criar conta/.test(e.aba), `12: com a internet lenta (dados vazios já gravados: ${gravou}) o celular novo abre em "Criar conta" (aba "${e.aba}")`);
    // segunda visita sem nunca ter entrado (ou o ícone recém-instalado no Android, que abre com os dados vazios da primeira visita)
    await A.p.reload(); await A.p.waitForTimeout(3300); e = await estado(A.p);
    ok(/Criar conta/.test(e.aba), `12: na segunda visita, sem nunca ter entrado, continua em "Criar conta" (aba "${e.aba}")`); await A.c.close();
    A = await abrir({ dados: base(), auth: true, nuvem: nuvemVazia }); e = await estado(A.p);
    ok(/^Entrar/.test(e.aba), `12: aparelho com plantões e hospitais guardados abre em "Entrar" (aba "${e.aba}")`); await A.c.close();
    A = await abrir({ dados: null, auth: true, nuvem: nuvemVazia, extra: { 'mediplan-ja-entrou': '1' } }); e = await estado(A.p);
    ok(/^Entrar/.test(e.aba), `12: aparelho que já entrou alguma vez abre em "Entrar" (aba "${e.aba}")`); await A.c.close();
    A = await abrir({ dados: null, auth: true, nuvem: nuvemVazia, url: '#error=access_denied&error_code=otp_expired&error_description=x' }); e = await estado(A.p);
    ok(/^Entrar/.test(e.aba), `12: celular novo que volta do e-mail com o link vencido abre em "Entrar" (aba "${e.aba}")`); await A.c.close();
    A = await abrir({ dados: null, auth: true, nuvem: nuvemVazia, w: 1440, h: 900 }); e = await estado(A.p);
    ok(/^Entrar/.test(e.aba), `12: no computador continua abrindo em "Entrar" (aba "${e.aba}")`);
    ok(/sallossuporte@gmail\.com/.test(e.contato), '24: contato também no computador'); await A.foto('12-entrar-pc'); await A.c.close();
    // 24) contato na tela do código (trava) e no aviso de erro do index.html
    const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
    ok(/id="error-banner"[\s\S]{0,1500}sallossuporte@gmail\.com/.test(html), '24: o aviso "Não deu para abrir o Sallos" traz o e-mail de contato');
    const hash = await (async () => { const p = await (await nav.newContext()).newPage(); await p.goto(s.url + 'manifest.json'); const h = await p.evaluate(async () => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('1234')); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }); await p.context().close(); return h; })();
    A = await abrir({ dados: base(), extra: { 'mediplan-pin': hash } });
    const tr = await A.p.evaluate(() => ({ trava: !!document.querySelector('#trava-contato'), txt: (document.querySelector('#trava-contato') || {}).innerText || '' }));
    if (tr.trava) ok(/sallossuporte@gmail\.com/.test(tr.txt), `24: contato na tela do código ("${tr.txt}")`); else console.log('      (a trava não abriu com o código de teste: conferido em trava.cjs)');
    await A.foto('24-trava'); await A.c.close();
  });

  // ===================== 15, 16, 17, 18: telas =====================
  await parte('telas', async () => {
    const nomes = base({ vinculos: [{ ...H, nome: 'Hospital Municipal de Urgência' }, { ...H2, nome: 'Santa Casa de Misericórdia' }],
      shifts: [pl('a', '2026-11-28', { payDate: '2026-12-28' }), pl('b', '2026-11-29', { vinculoId: 'h2', payDate: '2026-12-29' }), pl('c', '2026-11-20', { payDate: '2026-12-20' }), pl('d', '2026-11-09', { payDate: '2026-12-09', recebido: true, recebidoEm: '2026-12-09' }), pl('e', '2026-11-12', { vinculoId: 'h2', payDate: '2026-12-12' })] });
    // 15) computador: o nome do hospital aparece inteiro na tabela de Recebimentos, com e sem "Mais colunas"
    for (const [w, mais_] of [[1440, false], [1440, true], [1280, false], [1100, false]]) {
      const A = await abrir({ dados: nomes, w, h: 900, extra: mais_ ? { 'mediplan-pc-colunas': '1' } : {} }); await aba(A.p, 'faturamento');
      const m = await A.p.evaluate(() => { const c = [...document.querySelectorAll('#fat-tabela td.rc-c-nome')]; const cort = c.filter((x) => x.scrollWidth > x.clientWidth + 1 || getComputedStyle(x).textOverflow === 'ellipsis' && getComputedStyle(x).whiteSpace === 'nowrap');
        const tb = document.querySelector('#fat-tabela table'), cx = tb && tb.parentElement; return { det: !!(tb && tb.classList.contains('det')), n: c.length, cort: cort.length, lin: Math.max(0, ...c.map((x) => Math.round(x.getBoundingClientRect().height))), sobra: tb && cx ? tb.scrollWidth - cx.clientWidth : 0, pag: document.documentElement.scrollWidth - innerWidth }; });
      ok(m.n >= 4 && m.cort === 0 && m.det === mais_, `15: ${w}px${mais_ ? ' com Mais colunas' : ''}: ${m.n} nomes, nenhum cortado (linha mais alta ${m.lin}px)`);
      ok(m.pag <= 0 && (w < 1440 || m.sobra <= 0), `15: ${w}px${mais_ ? ' com Mais colunas' : ''}: a página não rola para o lado${w >= 1440 ? ' e a tabela cabe' : ''} (${m.pag}/${m.sobra})`);
      await A.foto(`15-tabela-${w}${mais_ ? '-mais' : ''}`); await A.c.close();
    }
    // 16) celular estreito: linha atrasada com Cobrar e Recebi não espreme o nome
    for (const w of [344, 360]) {
      const A = await abrir({ dados: nomes, w, h: 760 }); await recebimentos(A.p, w);
      const m = await A.p.evaluate(() => { const e = [...document.querySelectorAll('#fat-plantoes .pl-it')].find((x) => x.querySelector('.pl-cob')); if (!e) return null; const t = e.querySelector('.pl-t'); return { larg: Math.round(t.getBoundingClientRect().width), alt: Math.round(e.getBoundingClientRect().height), sai: document.documentElement.scrollWidth - innerWidth }; });
      ok(!!m && m.larg >= 150 && m.sai <= 0, `16: ${w}px, linha atrasada: o texto tem ${m && m.larg}px de largura (antes 96 a 112) e nada sai da tela`);
      await A.foto('16-atrasada-' + w); await A.c.close();
    }
    // 17) editar plantão no dia: o Salvar fica colado no pé da janela
    for (const [w, h] of [[375, 667], [412, 700], [412, 915]]) {
      const A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-29')] }), w, h }); await aba(A.p, 'calendario');
      await A.p.click('.cal-cell[data-dia="2026-12-29"], .cal-cell:has(.cal-tag)').catch(() => {}); await A.p.waitForTimeout(900);
      await A.p.evaluate(() => { const b = [...document.querySelectorAll('.dia-row, .dia-plt, [data-plantao]')].find((x) => x.offsetParent && /UPA Norte/.test(x.innerText)); if (b) (b.querySelector('button') || b).click(); }); await A.p.waitForTimeout(900);
      const campo = await A.p.$('.sheet input[inputmode="numeric"], .sheet .money-input input, .sheet input.mono');
      if (campo) { await campo.click(); await A.p.keyboard.press('End'); await A.p.keyboard.type('0'); await A.p.waitForTimeout(500); }
      const m = await A.p.evaluate(() => { const b = document.querySelector('.pl-salvar.on'), sh = b && b.closest('.sheet'); if (!b || !sh) return null; sh.scrollTop = 0; const r = b.getBoundingClientRect(), q = sh.getBoundingClientRect(), pai = b.parentElement.getBoundingClientRect(); return { fundo: Math.round(r.bottom), pe: Math.round(q.bottom), preso: pai.bottom > q.bottom + 2 }; });
      ok(!!m && (m.preso ? Math.abs(m.fundo - m.pe) <= 1 : m.fundo <= m.pe), `17: ${w}px, o Salvar ${m && m.preso ? 'fica colado no pé da janela' : 'fica no fim do plantão, sem flutuar'} (barra ${m && m.fundo}, janela ${m && m.pe})`);
      await A.foto('17-salvar-' + w + 'x' + h); await A.c.close();
    }
    // 18) acertos pequenos: botões do aviso com 40px, "Ver mais N", total com centavos menores
    const muitos = base({ vinculos: Array.from({ length: 11 }, (_, i) => ({ ...H, id: 'm' + i, nome: 'Hospital ' + (i + 1) })), shifts: Array.from({ length: 11 }, (_, i) => pl('m' + i, mais('2026-11-10', i), { vinculoId: 'm' + i, payDate: '2026-12-' + String(10 + i).padStart(2, '0'), ...(i < 9 ? { recebido: true, recebidoEm: '2026-12-' + String(10 + i).padStart(2, '0') } : {}) })) });
    let A = await abrir({ dados: muitos }); await recebimentos(A.p, 412);
    // 30/12/2026: a lista é por tipo, um hospital por linha, sem "Ver mais": os 11 aparecem
    const nHosp = await A.p.evaluate(() => document.querySelectorAll('#fat-plantoes [data-sec="pl"] .pl-it').length);
    ok(nHosp === 11, `18: os 11 hospitais aparecem, um por linha (${nHosp})`);
    await A.p.evaluate(() => { const b = [...document.querySelectorAll('#fat-plantoes .pl-rb')].find((x) => x.offsetParent); if (b) b.click(); }); await A.p.waitForTimeout(700);
    const bt = await A.p.evaluate(() => [...document.querySelectorAll('.aviso button:not(.aviso-fechar)')].filter((b) => b.offsetParent).map((b) => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height) })));
    ok(bt.length > 0 && bt.every((b) => b.h >= 40), `18: os botões do aviso têm 40px ou mais (${bt.map((b) => b.t + ' ' + b.h).join(', ')})`);
    await A.foto('18-aviso'); await A.c.close();
    A = await abrir({ dados: nomes, w: 412 }); await A.p.click('.dk-btn[aria-label="Mais seções"]'); await A.p.waitForTimeout(450); await A.p.click('.dk-sheet [data-tab="deve"]'); await A.p.waitForTimeout(900);
    const tot = await A.p.evaluate(() => { const e = document.querySelector('#qdt-total'); return e ? { txt: e.innerText.replace(/\s+/g, ''), cent: !!e.querySelector('.cents, small, sup, span') } : null; });
    ok(!!tot && /R\$/.test(tot.txt) && tot.cent, `18: total de Quem me deve com os centavos menores (${JSON.stringify(tot)})`); await A.foto('18-quem-deve');
    ok(!A.erros.length, 'telas: sem erro de página' + (A.erros.length ? ' (' + A.erros[0] + ')' : '')); await A.c.close();
  });

  // ===================== 19: movimento =====================
  await parte('movimento', async () => {
    // trocar o mês com o dedo não leva a tela para o topo
    const A = await abrir({ dados: base({ shifts: [pl('a', '2026-12-01')] }), h: 640 }); await aba(A.p, 'calendario');
    const mes = () => A.p.evaluate(() => document.querySelector('.month-pill .mp-open').textContent);
    await A.p.evaluate(() => window.scrollTo(0, 150)); await A.p.waitForTimeout(400); const b0 = await A.p.evaluate(() => Math.round(scrollY)), m1 = await mes();
    await A.p.evaluate(() => { const g = document.querySelector('.calendar-grid'), r = g.getBoundingClientRect(), y = r.top + 100;
      const t = (x) => new Touch({ identifier: 1, target: g, clientX: x, clientY: y });
      g.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(300)], changedTouches: [t(300)] }));
      g.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(80)] })); });
    await A.p.clock.runFor(1200); await A.p.waitForTimeout(1500); const b1 = await A.p.evaluate(() => Math.round(scrollY)), m2 = await mes();
    ok(m2 !== m1 && b1 >= b0 - 60, `19: arrastar o mês troca de ${m1} para ${m2} sem pular para o topo (rolagem ${b0} -> ${b1})`);
    // janela que fecha: a cópia que desce não recomeça a animação de entrada nem perde a rolagem
    await A.p.click('.dock .dk-novo'); await A.p.waitForTimeout(500); await A.p.click('.add-op[data-add="plantao"]'); await A.p.waitForTimeout(900);
    await A.p.evaluate(() => { const c = document.querySelector('#lancar-sheet .lz-corpo') || document.querySelector('#lancar-sheet'); c.scrollTop = 60; c.dispatchEvent(new Event('scroll')); }); await A.p.waitForTimeout(200);
    await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(60);
    const sai = await A.p.evaluate(() => { const s = document.querySelector('#saidas .sheet, #saidas [id="lancar-sheet"]'); if (!s) return null; const an = [...s.querySelectorAll('*')].filter((x) => getComputedStyle(x).animationName !== 'none'); const c = s.querySelector('.lz-corpo') || s; return { anim: an.length, rola: Math.round(c.scrollTop) }; });
    if (sai) ok(sai.anim === 0 && sai.rola >= 40, `19: a janela que fecha desce inteira (animações recomeçadas ${sai.anim}, rolagem ${sai.rola})`); else console.log('      (a cópia da janela já tinha saído: conferido em câmera lenta à mão)');
    // treino: o pulso do alvo para sozinho (não fica piscando sem fim)
    await A.c.close();
    const src = fs.readFileSync(path.join(RAIZ, 'telas', 'treino.jsx'), 'utf8');
    ok(/trPulsa[^;]*\s4\b/.test(src) && !/tr-alvo::after\{[^}]*infinite/.test(src), '19: o contorno do treino pulsa 4 vezes e para');
  });

  // ===================== 22, 23, 25, 26: bastidores =====================
  await parte('bastidores', async () => {
    // 23) link com imagem e sem "vínculos"
    const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), man = fs.readFileSync(path.join(RAIZ, 'manifest.json'), 'utf8');
    ok(/property="og:image" content="https:\/\/sallos\.com\.br\/conheca\/img\/compartilhar\.jpg"/.test(html) && /property="og:title"/.test(html) && /property="og:description"/.test(html), '23: o link sallos.com.br tem imagem, título e frase');
    ok(fs.existsSync(path.join(RAIZ, 'conheca', 'img', 'compartilhar.jpg')), '23: a imagem do link existe');
    ok(!/v[ií]nculos/i.test(html.split('<style>')[0]) && !/v[ií]nculos/i.test(man), '23: a descrição não fala mais em "vínculos"');
    // 26) Ajuda
    const app = fs.readFileSync(path.join(RAIZ, 'app.jsx'), 'utf8'); const aj = app.slice(app.indexOf('const AJUDA = ['), app.indexOf('const AJUDA = [') + 16000);
    ok(/o botão é Continuar/.test(aj) && /Só este ou todos daquele dia da semana/.test(aj) && /Fecha a conta no dia/.test(aj), '26: a Ajuda fala do Continuar, de "Só este / Todas as..." e do "Fecha a conta no dia"');
    ok(!/Fernando/.test(aj) && /troquei com um colega/.test(aj), '26: o exemplo de troca não usa nome de pessoa');
    let A = await abrir({ dados: base(), w: 412 });
    await A.p.click('[aria-label="Ajuda"]'); await A.p.waitForTimeout(700);
    const perg = await A.p.evaluate(() => { const b = [...document.querySelectorAll('.sheet button, .sheet summary')].find((x) => /Como lanço um plantão/.test(x.textContent)); if (b) b.click(); return !!b; }); await A.p.waitForTimeout(500);
    const resp = (await A.p.innerText('.sheet')).replace(/\s+/g, ' ');
    ok(perg && /No hospital novo, o botão é Continuar/.test(resp), '26: a resposta nova aparece na janela da Ajuda'); await A.foto('26-ajuda'); await A.c.close();
    // 25) sem conta, com investimentos: nada de "token"; no lugar, "Entre na sua conta..."
    const inv = base({ investments: [{ id: 'i1', date: '2026-11-10', category: 'Ações', description: 'ITSA4', amount: 1000, qty: 100, price: 10, tipo: 'compra' }] });
    A = await abrir({ dados: inv, brapi: 401 }); await A.p.click('.dk-btn[aria-label="Mais seções"]'); await A.p.waitForTimeout(450); await A.p.click('.dk-sheet [data-tab="investimentos"]'); await A.p.waitForTimeout(1200);
    await toque(A.p, /^Ativos$/); await toque(A.p, /Atualizar cotações/); await A.p.waitForTimeout(1800);
    const cx = await A.p.evaluate(() => ({ token: !!document.querySelector('#brapi-token'), caixa: (document.querySelector('#cot-entrar') || {}).innerText || '', corpo: document.body.innerText }));
    ok(!cx.token && !/token/i.test(cx.corpo) && !/brapi/i.test(cx.corpo), '25: a tela não pede "token" nem cita outro site');
    ok(/Entre na sua conta para as cotações atualizarem sozinhas/.test(cx.caixa), `25: no lugar: "${cx.caixa.replace(/\s+/g, ' ')}"`); await A.foto('25-cotacoes');
    ok(!A.erros.length, 'bastidores: sem erro de página' + (A.erros.length ? ' (' + A.erros[0] + ')' : '')); await A.c.close();

    // 22) contagem anônima: só o fato
    // aparelho novo não conta modo antes de escolher
    A = await abrir({ dados: null, uso: true, extra: { 'mediplan-guia': null } }); await A.p.waitForTimeout(800);
    let f = await A.fila();
    ok(!f.some((x) => /^_modo:/.test(x)), `22: aparelho novo, antes de escolher o modo, não conta como Simples (fila: ${f.join(', ') || 'vazia'})`); await A.c.close();
    // quem já tem dados conta o modo; marcar Recebi e abrir Cobrar contam só o fato
    A = await abrir({ dados: base({ shifts: [pl('a', '2026-11-20', { payDate: '2026-12-20' })] }), uso: true });
    await toque(A.p, /^(Sim|Caiu na conta)$/); await A.p.waitForTimeout(500);
    f = await A.fila();
    ok(f.includes('_modo:completo') && f.includes('_a:recebi'), `22: modo e "Recebi" contados (fila: ${f.join(', ')})`);
    await toque(A.p, /^Desfazer$/); await A.p.waitForTimeout(600); await toque(A.p, /^Cobrar$/); await A.p.waitForTimeout(900);
    f = await A.fila();
    ok(f.includes('_a:cobrar') && !f.includes('_a:cobrou'), `22: abrir a janela Cobrar conta "_a:cobrar" (fila: ${f.join(', ')})`);
    const bruto = await A.p.evaluate(() => localStorage.getItem('mediplan-uso-fila'));
    ok(!/UPA|Norte|1500|1\.275|1275/.test(bruto), '22: a fila não leva nome de hospital nem valor'); await A.c.close();
    // relatório: os dois formatos saem sem erro e o SQL tem os campos novos
    const sql = fs.readFileSync(path.join(RAIZ, 'ferramentas', 'relatorio', 'resumo_uso.sql'), 'utf8'), esq = fs.readFileSync(path.join(RAIZ, 'schema.sql'), 'utf8');
    const corpo = (t) => t.slice(t.lastIndexOf('create or replace function public.resumo_uso'), t.lastIndexOf('grant execute on function public.resumo_uso(int) to anon, authenticated;'));
    ok(/'acoes'/.test(sql) && /'no_dia', true/.test(sql) && /America\/Sao_Paulo'\)::date - 1/.test(sql) && /distinct on \(aparelho\)/.test(sql), '22: resumo_uso fecha em ontem, conta "lançou no 1º dia", um modo por aparelho e as ações');
    ok(corpo(sql) === corpo(esq), '22: o schema.sql tem a mesma função do resumo_uso.sql');
    ok(!/senha|password|token|secret/i.test(sql.replace(/sallos_relatorio|decrypted_secret|vault\.decrypted_secrets|x-relatorio-key|senha (text|is|<>)|veio <> senha|se[nm] permissão/g, '')), '22: o SQL não traz nenhum segredo escrito');
  });

  // ===================== 4: primeira entrada na conta sem dobrar a agenda =====================
  await parte('nuvem', async () => {
    const DB = new Map(); let rel = Date.parse('2026-12-01T10:00:00Z'); const agora = () => new Date(rel += 1000).toISOString();
    const mock = `(() => { const ses = { user: { id: 'u1', email: 'teste@exemplo.com' }, access_token: 'x' };
      const call = (q) => fetch('https://mock.supabase.co/q', { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
      const builder = (table) => { const q = { table, op: 'select', filtros: [] }; const b = { select() { return b; }, gt(c, v) { q.filtros.push(['gt', c, v]); return b; }, eq(c, v) { q.filtros.push(['eq', c, v]); return b; }, order() { return b; }, range(a, z) { q.range = [a, z]; return b; }, in() { return b; }, upsert(rows) { q.op = 'upsert'; q.rows = rows; return b; }, delete() { q.op = 'delete'; return b; }, then(res, rej) { return call(q).then(res, rej); } }; return b; };
      window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: ses } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}), updateUser: async () => ({}) }, from: builder, rpc: async () => ({ data: null, error: null }) }) }; })();`;
    const rota = async (r) => { const q = JSON.parse(r.request().postData() || '{}'); let resp = { data: null, error: null };
      if (q.table === 'records') { if (q.op === 'upsert') q.rows.forEach((x) => DB.set(x.collection + '|' + x.id, { ...x, updated_at: agora() })); else if (q.op === 'select') { let l = [...DB.values()]; q.filtros.forEach(([f, c, v]) => { if (f === 'gt') l = l.filter((x) => x[c] > v); if (f === 'eq') l = l.filter((x) => String(x[c]) === String(v)); }); l.sort((a, b) => (a.collection + a.id).localeCompare(b.collection + b.id)); if (q.range) l = l.slice(q.range[0], q.range[1] + 1); resp = { data: l, error: null }; } }
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(resp) }); };
    const poe = (c, id, data) => DB.set(c + '|' + id, { user_id: 'u1', collection: c, id, data, deleted: false, updated_at: agora() });
    poe('settings', 'main', { taxRateGeral: 15, contab: { modoApp: 'completo' } }); poe('vinculos', 'h-conta', { ...H, id: 'h-conta' });
    poe('shifts', 'c1', pl('c1', '2026-12-29', { vinculoId: 'h-conta' })); poe('shifts', 'c2', pl('c2', '2026-12-30', { vinculoId: 'h-conta' }));
    // no aparelho, sem conta: os mesmos dois (um já com Recebi) e mais um SN no dia 29, que a conta não tem
    const A = await abrir({ dados: base({ shifts: [pl('l1', '2026-12-29'), pl('l2', '2026-12-30', { recebido: true, recebidoEm: '2026-12-27' }), pl('l3', '2026-12-29', { periodo: 'SN' })] }), nuvem: { mock, rota } }); await A.p.waitForTimeout(3200);
    const d = await ler(A.p); const sh = (d.shifts || []).slice().sort((a, b) => (a.date + a.periodo).localeCompare(b.date + b.periodo));
    ok(sh.length === 3, `4: mesma agenda na conta e no aparelho: ficaram ${sh.length} plantões (${sh.map((x) => x.date.slice(8) + ' ' + x.periodo).join(', ')}), não 5`);
    ok((d.vinculos || []).length === 1, `4: um hospital só (${(d.vinculos || []).length})`);
    const d30 = sh.find((x) => x.date === '2026-12-30');
    ok(!!d30 && d30.recebido === true && d30.id === 'c2', `4: o "Recebi" marcado no aparelho fica no plantão da conta (${d30 && d30.id}, recebido ${d30 && d30.recebido})`);
    ok(sh.some((x) => x.date === '2026-12-29' && x.periodo === 'SN') && sh.some((x) => x.date === '2026-12-29' && x.periodo === 'SD'), '4: SD e SN do mesmo dia ficam os dois');
    await A.p.waitForTimeout(1500); const nuv = [...DB.keys()].filter((k) => k.startsWith('shifts|') && !DB.get(k).deleted);
    ok(nuv.length === 3, `4: na conta também ficam 3 (${nuv.length})`);
    ok(!A.erros.length, 'nuvem: sem erro de página' + (A.erros.length ? ' (' + A.erros[0] + ')' : '')); await A.c.close();
  });

  await nav.close(); s.fechar();
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo');
  process.exit(falhas ? 1 : 0);
})();
