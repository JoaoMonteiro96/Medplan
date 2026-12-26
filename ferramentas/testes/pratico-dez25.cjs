// App mais prático e mais fluido (25/12/2026, pedido do João: "o mais prático e objetivo"):
//  1. tela que já baixou abre na hora (sem a rodinha e sem a espera de 0,3 s do React); a marca que some não segura o toque
//  2. Hoje: o saldo não recomeça de R$ 0 a cada volta e os anéis não se desenham de novo
//  3. Impostos: os campos de porcentagem do hospital e do dia de lembrar deixam apagar e digitar (antes "6" virava 100%)
//  4. aviso comprido aparece inteiro no celular
//  5. Nova despesa: cursor no nome, Enter anda e salva, campo que falta avisa, salvar confirma com Desfazer
//  6. "Outro valor?" abre com o cursor no valor; Evento abre com o cursor no nome; "Entender" com o texto no meio
//  7. computador: a busca abre Recebimentos já no hospital
//  8. Novo investimento: campo que falta avisa, código exato é reconhecido, salvar confirma com Desfazer
//  9. médico novo (simulação de quem vem de app de escala): data de nascimento digitada, cursor no valor do plantão,
//     Voice responde as horas do mês perguntado e separa duas escalas ditas numa frase, mesmo sem conhecer os hospitais
// Uso: node ferramentas/testes/pratico-dez25.cjs [fotos]   (fotos salva em ferramentas/saida/pratico25)
process.env.TZ = 'America/Bahia';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), DIR = path.join(__dirname, '../saida/pratico25');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHA ') + t); if (!c) falhas++; };
const foto = async (p, nome, op = {}) => { if (!FOTOS) return; fs.mkdirSync(DIR, { recursive: true }); await p.screenshot({ path: path.join(DIR, nome + '.png'), ...op }); };
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
const aviso = (p) => p.evaluate(() => { const a = document.querySelector('.aviso'); return a ? a.innerText.replace(/\s+/g, ' ').trim() : ''; });
const foco = (p) => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.tagName) : ''; });
const mais = async (p, aba) => { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(500); await p.click(`.dk-sheet [data-tab="${aba}"]`); await p.waitForTimeout(1000); };

(async () => {
  const s = await servidor(), nav = await chromium.launch();

  // ---------- 1. fluidez
  { const { ctx, p, erros } = await abrirApp(nav, s.url, {}); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__rod = 0; new MutationObserver(() => { if (document.querySelector('.tela-carregando')) window.__rod++; }).observe(document.body, { childList: true, subtree: true }); });
    await p.click('.dock .dk-novo'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); document.querySelector('.add-op[data-add="plantao"]').click(); const f = () => { if (document.querySelector('#lancar-sheet [data-local]')) ok(performance.now() - t0); else if (performance.now() - t0 > 3000) ok(9999); else requestAnimationFrame(f); }; f(); }));
    ok(t < 200, `Lançar abre na hora na primeira vez (${Math.round(t)} ms; antes passava de 300)`);
    await p.click('#lancar-sheet [aria-label="Fechar"]').catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await mais(p, 'deve'); await mais(p, 'investimentos'); await mais(p, 'metas');
    ok((await p.evaluate(() => window.__rod)) === 0, 'nenhuma tela passou pela rodinha depois de baixada (Lançar, Quem me deve, Investimentos, Metas)');
    ok(!erros.length, 'sem erro de página nas telas que abrem direto' + (erros.length ? ': ' + erros[0] : ''));
    await ctx.close(); }
  { const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify({ vinculos: [], shifts: [], expenses: [], contab: { modoApp: 'simples' } })); });
    const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await p.goto(s.url);
    const r = await p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); const f = () => { const e = document.getElementById('splash'); if (!e) return ok('sumiu'); if (e.classList.contains('sair')) return ok(getComputedStyle(e).pointerEvents); if (performance.now() - t0 > 4000) return ok('demorou'); requestAnimationFrame(f); }; f(); }));
    ok(r === 'none', 'a marca que está sumindo não segura o toque (' + r + ')');
    await ctx.close(); }

  // ---------- 2. Hoje não recomeça do zero
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await p.waitForTimeout(1200);
    const certo = await p.evaluate(() => document.querySelector('#hoje-saldo b').innerText.replace(/\s/g, ''));
    ok(!(await p.evaluate(() => document.querySelector('#hoje-aneis').classList.contains('visto'))), 'na primeira vez os anéis se desenham');
    await irPara(p, 'despesas'); await p.waitForTimeout(700);
    const logo = await p.evaluate(() => new Promise((ok) => { document.querySelector('.dock .dk-btn[data-tab="inicio"]').click(); const t0 = performance.now(); const f = () => { const b = document.querySelector('#hoje-saldo b'); if (b) return ok({ t: b.innerText.replace(/\s/g, ''), visto: document.querySelector('#hoje-aneis').classList.contains('visto') }); if (performance.now() - t0 > 3000) return ok({ t: 'nada' }); requestAnimationFrame(f); }; f(); }));
    ok(logo.t === certo, `ao voltar para a Hoje o saldo já aparece certo (${logo.t}; antes recomeçava de R$ 0)`);
    ok(logo.visto === true, 'ao voltar, os anéis já vêm prontos');
    await ctx.close(); }

  // ---------- 3. Impostos: campos que deixam digitar
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await mais(p, 'contabilidade');
    await p.locator('[data-dgv="ct-calc"] .dgv-h').click(); await p.waitForTimeout(600);
    const campo = p.locator('[data-imp-hosp="UPA Norte"] input'); const antes = await campo.inputValue();
    await campo.click(); await p.waitForTimeout(150); await p.keyboard.type('6'); await p.waitForTimeout(300);
    ok((await campo.inputValue()) === '6', `tocar no campo "${antes}" e digitar 6 fica 6 (antes virava 100)`);
    await p.locator('#imp-ajuste .card-title').first().click(); await p.waitForTimeout(700);
    const tx = (await dados(p)).vinculos.find((v) => v.nome === 'UPA Norte').taxOverride;
    ok(tx === 6, 'guardou 6% na UPA Norte (' + tx + ')');
    ok(/Imposto de UPA Norte: 6%/.test(await aviso(p)) && /Desfazer/.test(await aviso(p)), 'aviso com Desfazer: ' + await aviso(p));
    await foto(p, 'imposto-412');
    await p.locator('.aviso button', { hasText: 'Desfazer' }).click(); await p.waitForTimeout(700);
    ok(String((await dados(p)).vinculos.find((v) => v.nome === 'UPA Norte').taxOverride) === antes, 'Desfazer devolve ' + antes + '%');
    await campo.click(); await p.waitForTimeout(150); for (let i = 0; i < 4; i++) await p.keyboard.press('Backspace');
    ok((await campo.inputValue()) === '', 'dá para apagar o número (antes o antigo voltava sozinho)');
    await p.keyboard.type('250'); await p.waitForTimeout(900);
    ok(await campo.evaluate((e) => e.classList.contains('erro')), '250 fica marcado como fora do limite e não é gravado');
    ok(String((await dados(p)).vinculos.find((v) => v.nome === 'UPA Norte').taxOverride) === antes, 'o número guardado continua ' + antes);
    await p.locator('#imp-ajuste .card-title').first().click(); await p.waitForTimeout(400);
    ok((await campo.inputValue()) === antes, 'saindo do campo, volta o número guardado');
    const dia = p.locator('#ct-guia-dia'); await dia.click(); await p.waitForTimeout(150); for (let i = 0; i < 3; i++) await p.keyboard.press('Backspace'); await p.keyboard.type('5'); await p.waitForTimeout(600);
    ok((await dia.inputValue()) === '5' && String((await dados(p)).contab.guiaDia) === '5', 'dia de lembrar: apagar e digitar 5 fica 5 (antes virava 205)');
    await ctx.close(); }

  // ---------- 4. aviso comprido inteiro (412 e 344)
  for (const larg of [412, 344]) { const { ctx, p } = await abrirApp(nav, s.url, { largura: larg, altura: larg === 344 ? 780 : 915 }); await irPara(p, 'calendario'); await p.waitForTimeout(500);
    await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell.fut')].find((x) => !x.querySelector('.cal-tag')); if (c) c.click(); }); await p.waitForTimeout(700);
    const b = p.locator('#dia-rapido button', { hasText: 'Diarismo Hospital Norte' }).first();
    if (await b.count()) { await b.click(); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const t = document.querySelector('.aviso-t'), a = document.querySelector('.aviso'); if (!t) return null; const b = a.getBoundingClientRect(); return { corta: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1, txt: t.innerText, dentro: b.left >= 0 && b.right <= innerWidth + 0.5, linhas: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)) }; });
      ok(r && !r.corta && r.dentro, `${larg}: aviso comprido inteiro, em ${r && r.linhas} linha(s): "${r && r.txt}"`);
      await foto(p, 'aviso-' + larg, { clip: { x: 0, y: (larg === 344 ? 780 : 915) - 330, width: larg, height: 330 } }); }
    else ok(false, larg + ': não achei o atalho do Diarismo Hospital Norte no dia');
    await ctx.close(); }

  // ---------- 5. Nova despesa
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await p.click('.dock .dk-novo'); await p.waitForTimeout(450); await p.click('.add-op[data-add="despesa"]'); await p.waitForTimeout(1300);
    ok((await foco(p)) === 'desp-nome', 'Nova despesa abre com o cursor no nome (' + await foco(p) + ')');
    await p.click('#desp-salvar'); await p.waitForTimeout(250);
    ok(/nome/.test(await p.locator('#desp-erro').innerText().catch(() => '')) && (await foco(p)) === 'desp-nome', 'Salvar sem nada diz "Escreva o nome da despesa." e fica no nome');
    await p.keyboard.type('Academia'); await p.click('#desp-salvar'); await p.waitForTimeout(250);
    ok(/valor/.test(await p.locator('#desp-erro').innerText().catch(() => '')) && (await foco(p)) === 'desp-valor', 'só com o nome, diz "Diga o valor." e o cursor vai para o valor');
    await foto(p, 'despesa-falta-412');
    await p.click('#desp-nome'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    ok((await foco(p)) === 'desp-valor', 'Enter no nome leva ao valor');
    const n0 = (await dados(p)).recurringExpenses.length;
    await p.keyboard.type('15000'); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
    const d1 = await dados(p), nova = d1.recurringExpenses.find((r) => r.description === 'Academia');
    ok(d1.recurringExpenses.length === n0 + 1 && nova && nova.amount === 150, 'Enter no valor salva a conta (Academia, R$ 150)');
    ok(/Conta salva: Academia · R\$\s?150,00 todo mês/.test(await aviso(p)) && /Desfazer/.test(await aviso(p)), 'aviso: ' + await aviso(p));
    await foto(p, 'despesa-salva-412');
    await p.locator('.aviso button', { hasText: 'Desfazer' }).click(); await p.waitForTimeout(800);
    ok((await dados(p)).recurringExpenses.length === n0, 'Desfazer tira a conta');
    // só este mês
    await p.click('.dock .dk-novo'); await p.waitForTimeout(450); await p.click('.add-op[data-add="despesa"]'); await p.waitForTimeout(1200);
    await p.locator('#desp-form .seg-btn', { hasText: 'Só este mês' }).click(); await p.fill('#desp-nome', 'Presente'); await p.click('#desp-valor'); await p.keyboard.type('8990'); await p.click('#desp-salvar'); await p.waitForTimeout(800);
    ok(/Despesa salva: Presente · R\$\s?89,90/.test(await aviso(p)), 'gasto só deste mês: ' + await aviso(p));
    ok((await dados(p)).expenses.some((e) => e.description === 'Presente' && e.amount === 89.9), 'gravou o gasto');
    await ctx.close(); }

  // ---------- 6. Outro valor?, Evento, Entender
  { const { ctx, p } = await abrirApp(nav, s.url, {});
    await p.evaluate(() => { const b = [...document.querySelectorAll('.hj-perg button, .hj-conf button')].find((x) => x.offsetParent && x.textContent.trim() === 'Sim'); if (b) b.click(); }); await p.waitForTimeout(600);
    await p.click('#aviso-outro'); await p.waitForTimeout(900);
    ok((await foco(p)) === 'valor-caiu-v', '"Outro valor?" abre com o cursor no valor (' + await foco(p) + ')');
    await p.keyboard.type('100000'); await p.waitForTimeout(200);
    ok(/1\.000,00/.test(await p.inputValue('#valor-caiu-v')), 'digitar troca o número que estava (ficou ' + await p.inputValue('#valor-caiu-v') + ')');
    await foto(p, 'outro-valor-412');
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    ok((await dados(p)).shifts.some((x) => x.recebidoValor === 1000), 'Enter guarda o valor que caiu');
    await ctx.close(); }
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await irPara(p, 'calendario'); await p.waitForTimeout(500);
    await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell.fut')].find((x) => !x.querySelector('.cal-tag')); if (c) c.click(); }); await p.waitForTimeout(700);
    await p.click('#day-evento'); await p.waitForTimeout(400);
    ok((await foco(p)) === 'ev-tit', 'Evento abre com o cursor no nome (' + await foco(p) + ')');
    await p.keyboard.type('Dentista'); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    ok(((await dados(p)).contab.eventos || []).some((e) => e.titulo === 'Dentista'), 'Enter salva o evento');
    await ctx.close(); }
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await p.click('.dock .dk-novo'); await p.waitForTimeout(450); await p.click('#add-falar'); await p.waitForTimeout(1300);
    const j = await p.evaluate(() => { const b = document.querySelector('#voz-entender'); const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.abs((t.left + t.right) / 2 - (q.left + q.right) / 2); });
    ok(j < 3, '"Entender" com o texto no meio do botão (desvio de ' + Math.round(j) + ' px)');
    await foto(p, 'voice-412', { clip: { x: 0, y: 915 - 300, width: 412, height: 300 } });
    await ctx.close(); }

  // ---------- 7. computador: busca abre o hospital
  { const { ctx, p } = await abrirApp(nav, s.url, { largura: 1440, altura: 900 }); await p.waitForTimeout(800);
    await p.click('#tb-busca'); await p.waitForTimeout(700); await p.keyboard.type('UPA Norte'); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const sel = document.querySelector('#rc-hosp'); return sel ? { v: sel.value, t: sel.options[sel.selectedIndex].text, nomes: [...new Set([...document.querySelectorAll('#fat-tabela tbody tr:not(.rc-g) td:nth-child(2)')].map((x) => x.innerText.split('\n')[0].trim()))] } : null; });
    ok(r && /^v-/.test(r.v) && /UPA Norte/.test(r.t), 'a busca abre Recebimentos já filtrado em UPA Norte (' + (r ? r.t : 'sem filtro') + ')');
    await foto(p, 'busca-1440');
    await ctx.close(); }

  // ---------- 8. Novo investimento
  { const { ctx, p } = await abrirApp(nav, s.url, {}); await mais(p, 'investimentos'); await p.click('#inv-novo'); await p.waitForTimeout(900);
    await p.click('#inv-salvar'); await p.waitForTimeout(250);
    ok(/papel|nome/i.test(await p.locator('#inv-erro').innerText().catch(() => '')), 'Salvar sem nada diz o que falta: ' + await p.locator('#inv-erro').innerText().catch(() => '(nada)'));
    await p.locator('.inv-form .asset-wrap input').first().fill('petr4'); await p.waitForTimeout(300);
    ok(/Petrobras/i.test(await p.locator('#inv-achou').innerText().catch(() => '')), 'código digitado inteiro é reconhecido sem tocar na lista: ' + await p.locator('#inv-achou').innerText().catch(() => '(nada)'));
    await p.click('#inv-salvar'); await p.waitForTimeout(250);
    ok(/quantidade/i.test(await p.locator('#inv-erro').innerText().catch(() => '')), 'sem quantidade: ' + await p.locator('#inv-erro').innerText().catch(() => '(nada)'));
    await foto(p, 'investimento-falta-412');
    const n0 = (await dados(p)).investments.length;
    await p.fill('#inv-qtd', '10'); await p.click('#inv-pm'); await p.keyboard.type('3500'); await p.click('#inv-salvar'); await p.waitForTimeout(900);
    ok((await dados(p)).investments.length === n0 + 1, 'salvou a compra');
    ok(/Compra salva: PETR4 · R\$\s?350,00/.test(await aviso(p)) && /Desfazer/.test(await aviso(p)), 'aviso: ' + await aviso(p));
    await foto(p, 'investimento-salvo-412');
    await p.locator('.aviso button', { hasText: 'Desfazer' }).click(); await p.waitForTimeout(800);
    ok((await dados(p)).investments.length === n0, 'Desfazer tira a compra');
    await ctx.close(); }

  // ---------- 9. médico novo
  { // 9a. criar conta: a data de nascimento é digitada (8 números), sem o calendário do celular
    const MOCK = `(() => { window.__chamadas = []; window.supabase = { createClient: () => ({
      auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}),
        signUp: async (a) => { window.__chamadas.push(['criar', a.email, (a.options || {}).data || null]); return { data: { session: null, user: { id: 'u1', identities: [{}] } }, error: null }; },
        signInWithPassword: async () => ({ data: {}, error: { message: 'Invalid login credentials' } }), resend: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }) },
      from: () => ({ select: () => ({ then: (ok) => ok({ data: [], error: null }) }) }), rpc: async () => ({ data: null, error: null }) }) }; })();`;
    const ctx = await nav.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.route('**/libs/supabase-2.45.4.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await ctx.addInitScript(() => { if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear(); localStorage.setItem('mediplan-uso-off', '1'); });
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(s.url); await p.waitForSelector('.auth-card', { timeout: 15000 }); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await p.evaluate(() => [...document.querySelectorAll('.auth-tabs button')].find((b) => /Criar conta/.test(b.innerText)).click()); await p.waitForTimeout(300);
    const campo = await p.evaluate(() => { const e = document.querySelector('#auth-nasc'); return { tipo: e.type, teclado: e.inputMode, dica: e.placeholder, letra: parseFloat(getComputedStyle(e).fontSize) }; });
    ok(campo.tipo === 'text' && campo.teclado === 'numeric' && campo.dica === 'dd/mm/aaaa', 'nascimento: campo de digitar, com teclado de números: ' + JSON.stringify(campo));
    ok(campo.letra >= 16, 'nascimento: letra de 16 px ou mais (sem zoom no iPhone): ' + campo.letra);
    await p.click('#auth-nasc'); await p.keyboard.type('20051990'); await p.waitForTimeout(150);
    ok((await p.inputValue('#auth-nasc')) === '20/05/1990', 'digitando 20051990 aparece 20/05/1990: ' + await p.inputValue('#auth-nasc'));
    await foto(p, 'nascimento-390');
    for (let i = 0; i < 4; i++) await p.keyboard.press('Backspace');
    ok((await p.inputValue('#auth-nasc')) === '20/05', 'apagar o ano leva a barra junto: ' + await p.inputValue('#auth-nasc'));
    await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace');
    ok((await p.inputValue('#auth-nasc')) === '2', 'e continua apagando pela outra barra: ' + await p.inputValue('#auth-nasc'));
    await p.fill('#auth-nasc', ''); await p.click('#auth-nasc'); await p.keyboard.type('31/02/1990');
    await p.fill('#auth-nome', 'Ana Souza'); await p.fill('#auth-email', 'medica@exemplo.com'); await p.selectOption('#auth-espec', { index: 1 });
    await p.fill('#auth-senha', 'segredo124'); await p.fill('#auth-senha2', 'segredo124'); await p.check('#auth-aceite'); await p.click('.auth-btn'); await p.waitForTimeout(400);
    ok(/data de nascimento/i.test(await p.evaluate(() => document.querySelector('.auth-card').innerText)) && (await p.evaluate(() => window.__chamadas.length)) === 0, 'dia que não existe (31/02) não passa');
    await p.fill('#auth-nasc', ''); await p.click('#auth-nasc'); await p.keyboard.type('20051990'); await p.click('.auth-btn'); await p.waitForTimeout(700);
    const ch = await p.evaluate(() => window.__chamadas[0] || null);
    ok(!!ch && ch[2] && ch[2].nascimento === '1990-05-20', 'a conta guarda a data como antes (1990-05-20): ' + JSON.stringify(ch && ch[2] && ch[2].nascimento));
    await p.evaluate(() => { const e = document.querySelector('#auth-nasc'); if (e) e.blur(); });
    ok(erros.length === 0, 'criar conta sem erros: ' + erros.join(' | ')); await ctx.close(); }
  { // 9b. hospital novo: no passo do dinheiro o cursor já está no valor
    const { ctx, p, erros } = await abrirApp(nav, s.url, {}); await p.waitForTimeout(900);
    await p.click('.dock .dk-novo'); await p.waitForTimeout(500); await p.click('.add-op[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500);
    await p.click('#lz-novo'); await p.fill('#lz-nome', 'Hospital Girassol'); await p.click('#lancar-sheet [data-dia]:not([disabled])'); await p.click('#lz-ir'); await p.waitForTimeout(500);
    ok((await foco(p)) === 'lz-valor', 'hospital novo: no passo do dinheiro o cursor está no valor (' + await foco(p) + ')');
    await foto(p, 'lancar-valor-412');
    await p.keyboard.type('150000'); await p.waitForTimeout(200);
    ok(/1\.500,00/.test(await p.inputValue('#lz-valor')), 'e já dá para digitar o valor: ' + await p.inputValue('#lz-valor'));
    ok(erros.length === 0, 'lançar sem erros: ' + erros.join(' | ')); await ctx.close(); }
  { // 9c. Voice: as horas do mês perguntado; duas escalas numa frase sem conhecer os hospitais
    const { ctx, p, erros } = await abrirApp(nav, s.url, {}); await p.waitForTimeout(900);
    await p.waitForFunction(() => window.__voz, null, { timeout: 15000 });
    const r = await p.evaluate(() => { const vazio = { hoje: '2026-12-25', hospitais: [], shifts: [] }, com = { hoje: '2026-12-25', hospitais: [{ id: 'a', nome: 'UPA Norte' }], shifts: [] };
      const f = (t) => window.__voz.interpretarFala(t, com), v = (t) => window.__voz.lerVarias(t, vazio).map((x) => [x.acao, x.nomeNovo, x.data, x.periodo || x.horas, x.valor, x.cada].join('|'));
      return { jan: f('quantas horas eu faço em janeiro?').mesD, vem: f('quantos plantões tenho no mês que vem?'), pas: f('quantas horas fiz no mês passado?').mesD, nov: f('quanto gastei com mercado em novembro?'), prox: f('quando é meu próximo plantão?').perg, este: f('quantas horas trabalhei este mês?').mesD,
        e1: v('faço SN toda terça na UPA Norte por 1500 e 24 horas quinzenal na quinta no Hospital Central por 3000'), e2: v('faço SN toda terça na UPA Norte por 1500, e faço 24 horas quinzenal na quinta no Hospital Central por 3000') }; });
    ok(r.jan === 1 && r.pas === -1 && r.este === 0, 'pergunta: "em janeiro" é o mês que vem, "mês passado" o anterior, "este mês" o atual: ' + [r.jan, r.pas, r.este].join(' '));
    ok(r.vem.perg === 'horas' && r.vem.mesD === 1 && r.prox === 'proximo', '"quantos plantões tenho no mês que vem?" conta o mês que vem; "próximo plantão" continua sendo o próximo');
    ok(r.nov.perg === 'gasto' && r.nov.mesD === -1 && r.nov.cat === 'mercado', '"quanto gastei com mercado em novembro?": novembro, categoria mercado: ' + JSON.stringify([r.nov.mesD, r.nov.cat]));
    const esp = ['novo|UPA Norte|2026-12-29|SN|1500|7', 'novo|Hospital Central|2026-12-31|24|3000|14'];
    ok(JSON.stringify(r.e1) === JSON.stringify(esp), 'duas escalas numa frase, hospitais novos: ' + JSON.stringify(r.e1));
    ok(JSON.stringify(r.e2) === JSON.stringify(esp), 'idem com vírgula e o verbo repetido: ' + JSON.stringify(r.e2));
    await p.click('.dock .dk-novo'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet'); await p.waitForTimeout(600);
    const dizer = async (t) => { await p.fill('#voz-txt', t); await p.click('#voz-entender'); await p.waitForTimeout(900); return p.evaluate(() => (document.querySelector('#voz-resposta') || {}).innerText || ''); };
    const jan = await dizer('quantas horas eu faço em janeiro?');
    ok(/em janeiro/.test(jan) && !/neste mês/.test(jan) && !/trabalhadas/.test(jan), 'na tela: horas de janeiro, sem "trabalhadas" para o que ainda não aconteceu: ' + jan.replace(/\s+/g, ' '));
    await foto(p, 'voz-horas-janeiro-412');
    await p.click('#voz-outra'); const este = await dizer('quantas horas eu fiz este mês?');
    ok(/neste mês/.test(este), 'na tela: horas deste mês: ' + este.replace(/\s+/g, ' '));
    ok(erros.length === 0, 'Voice sem erros: ' + erros.join(' | ')); await ctx.close(); }

  await nav.close(); s.fechar();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo: o app abre as telas na hora, não trava em campo e confirma o que salvou.');
  process.exit(falhas ? 1 : 0);
})();
