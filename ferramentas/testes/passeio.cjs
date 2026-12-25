// Passeio de uso real (412 px e 1440 px) com dados fictícios: não "passa/falha", anota problemas.
// Uso: node ferramentas/testes/passeio.cjs   (fotos em ferramentas/saida/passeio-*.png)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'); const NOTA = path.join(__dirname, '..', 'dados', 'nota-exterior-teste.pdf');
const achados = [];
(async () => {
  const s = await servidor(); const nav = await chromium.launch();
  for (const [nome, largura, altura] of [['cel', 412, 915], ['pc', 1440, 900]]) {
    const cel = largura < 721;
    const ctx = await nav.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1, isMobile: cel, hasTouch: cel, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, dadosDeTeste('completo'));
    const p = await ctx.newPage(); let etapa = 'abrir';
    const nota = (m) => { achados.push(`[${nome}] (${etapa}) ${m}`); console.log('ACHADO', `[${nome}] (${etapa}) ${m}`); };
    p.on('pageerror', (e) => nota('erro na página: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) nota('console.error: ' + m.text().slice(0, 200)); });
    p.on('response', (r) => { if (r.url().startsWith(s.url) && r.status() >= 400) nota('arquivo local ' + r.status() + ' ' + r.url()); });
    await p.route(/^https?:\/\/(?!localhost|127)/, (r) => { if (/functions\/v1\/proventos/.test(r.request().url())) { const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ proventos: [{ data_com: d(-20), pagamento: d(3), valor: 0.9, tipo: 'RENDIMENTO' }, { data_com: d(-50), pagamento: d(-25), valor: 0.8, tipo: 'RENDIMENTO' }] }) }); } return r.abort(); });
    await p.goto(s.url); await p.waitForTimeout(2800);
    await p.addStyleTag({ content: '#splash{display:none!important}' });
    const dados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    const foto = (n) => p.screenshot({ path: path.join(OUT, `passeio-${nome}-${n}.png`) });
    const tocar = async (re, sel = 'button, a, .add-op, .subtab, .chip, .dk-item, .dsb-i, [role=button]') => { const ok = await p.evaluate(([r, s2]) => { const b = [...document.querySelectorAll(s2)].find((x) => x.offsetParent && new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, [re, sel]); if (!ok) nota('não achei para tocar: /' + re + '/'); await p.waitForTimeout(700); return ok; };
    const texto = async (re) => { const ok = await p.evaluate((r) => { const els = [...document.querySelectorAll('body *')].filter((x) => x.offsetParent && x.children.length <= 3 && new RegExp(r).test(x.textContent.trim()) && x.textContent.trim().length < 60); const e = els[els.length ? els.findIndex(() => true) : 0]; if (!e) return false; e.click(); return true; }, re); if (!ok) nota('não achei texto /' + re + '/'); await p.waitForTimeout(700); return ok; };
    const aba = async (a) => { const ok = await p.evaluate((a) => { const b = [...document.querySelectorAll('.dock .dk-btn, .dsb-i, .dk-item')].find((x) => x.offsetParent && new RegExp('^' + a).test(x.textContent.trim())); if (b) b.click(); return !!b; }, a); if (!ok) nota('menu sem: ' + a); await p.waitForTimeout(900); };
    const maisAba = async (a) => { if (cel) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); } await aba(a); };
    // confere sobra para o lado e texto cortado
    const confere = async () => {
      const r = await p.evaluate(() => {
        const sob = document.documentElement.scrollWidth - innerWidth;
        const cort = [...document.querySelectorAll('button, h1, h2, h3, .card *, .sheet *')].filter((x) => x.offsetParent && x.children.length === 0 && x.textContent.trim().length > 1 && x.scrollWidth > x.clientWidth + 2 && /hidden|clip/.test(getComputedStyle(x).overflowX) && getComputedStyle(x).textOverflow !== 'ellipsis').map((x) => x.textContent.trim().slice(0, 40));
        return { sob, cort: [...new Set(cort)].slice(0, 6) };
      });
      if (r.sob > 0) nota(`passa ${r.sob}px da tela`);
      if (r.cort.length) nota('texto possivelmente cortado: ' + r.cort.join(' | '));
    };
    const fechaFolhas = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(400); const x = await p.$('.sheet [aria-label*="echar"]:visible, [aria-label="Fechar"]:visible'); if (x) { nota('Esc não fechou a janela (no celular não há Esc; fechei pelo X)'); await x.click(); await p.waitForTimeout(400); } };
    try {
      etapa = 'Hoje'; await confere(); await foto('01-hoje');
      // 1. lançar plantão
      etapa = 'lançar plantão'; const n0 = (await dados()).shifts.length;
      await p.click(cel ? '.dk-novo' : '.dsb-new'); await p.waitForTimeout(600);
      await tocar('^Plantão', '.add-op'); await confere(); await foto('02-plantao-form');
      await tocar('Hospital São Lucas', '.plf-h'); await tocar('^SN', '.plf-t');
      await tocar('Salvar plantão'); await p.waitForTimeout(800);
      const n1 = (await dados()).shifts.length; if (n1 !== n0 + 1) nota(`plantão não foi salvo (${n0} -> ${n1})`);
      await foto('03-plantao-salvo');
      // 2. recebimentos: marcar recebido
      etapa = 'marcar recebido'; await aba(cel ? 'Plantões' : 'Calend');
      if (cel) await tocar('Recebimentos', '.subtab, button'); else await aba('Faturamento');
      await confere(); await foto('04-recebimentos');
      const rec0 = JSON.stringify((await dados()).shifts.map((x) => x.received || x.recebido || x.paid || 0));
      const marcou = await tocar('^Recebi$', 'button'); await p.waitForTimeout(600);
      const rec1 = JSON.stringify((await dados()).shifts.map((x) => x.received || x.recebido || x.paid || 0));
      if (marcou && rec0 === rec1) nota('toquei em Recebi mas os dados não mudaram (campo pode ter outro nome; ver foto 05)');
      await foto('05-recebi'); const temDesf = await tocar('^Desfazer$', 'button'); if (!temDesf) nota('sem Desfazer após marcar recebido (ou o aviso sumiu antes)');
      // 3. pagar conta com Desfazer
      etapa = 'pagar conta'; await aba(cel ? 'Contas' : 'Despesas'); await confere(); await foto('06-contas');
      const pg0 = JSON.stringify((await dados()).expenses.map((x) => x.paidMonths || x.paid || null));
      const pagou = await tocar('^Paguei$', 'button'); await p.waitForTimeout(600);
      const pg1 = JSON.stringify((await dados()).expenses.map((x) => x.paidMonths || x.paid || null));
      if (pagou && pg0 === pg1) nota('toquei em Paguei mas os dados não mudaram');
      await foto('07-paguei'); const d2 = await tocar('^Desfazer$', 'button'); if (!d2) nota('sem Desfazer após Paguei');
      const pg2 = JSON.stringify((await dados()).expenses.map((x) => x.paidMonths || x.paid || null));
      if (pagou && d2 && pg2 !== pg0) nota('Desfazer não devolveu o estado da conta');
      // 4. investimento
      etapa = 'investimento'; await maisAba('Investimentos'); await confere(); await foto('08-invest');
      const i0 = (await dados()).investments.length;
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.classList.contains('dsb-new') && /^Novo (lançamento|investimento)$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(500);
      await p.evaluate(() => { const a = document.querySelector('#inv-cat'); if (a) a.click(); }); await p.waitForTimeout(250); await p.evaluate(() => { const b = document.querySelector('[data-inv-cat="Ações"]'); if (b) b.click(); });
      await p.evaluate(() => { const i = [...document.querySelectorAll('.form-grid input')].find((x) => x.offsetParent && x.type !== 'number' && x.type !== 'date' && !x.closest('#inv-pm')); if (i) i.focus(); });
      await p.keyboard.type('WEGE3'); await p.keyboard.press('Escape');
      if (await p.$('#inv-qtd')) { await p.fill('#inv-qtd', '10'); await p.fill('#inv-pm input', '3845'); } else nota('sem campo de quantidade no novo lançamento');
      await foto('09-invest-form'); await tocar('Salvar', '#inv-salvar, button'); await p.waitForTimeout(700);
      const i1 = (await dados()).investments.length; if (i1 !== i0 + 1) nota(`investimento não salvo (${i0} -> ${i1})`);
      // 5. dividendos
      etapa = 'dividendos'; await tocar('^Dividendos$', '.subtab'); await p.waitForTimeout(1500); await confere(); await foto('10-dividendos');
      const alvo = p.locator('.dv-it').filter({ hasText: /HGLG11|ITSA4|CXSE3/ }).first(); const dv = (await alvo.count()) > 0; if (dv) { await alvo.scrollIntoViewIfNeeded(); if (cel) await alvo.tap(); else await alvo.click(); }
      await p.waitForTimeout(700); if (!dv) nota('sem dividendo para tocar (sem internet: a função de proventos não responde, esperado)'); else { await confere(); await foto('11-dividendo-detalhe'); const det = await p.evaluate(() => /Data com|Rendimento por ano|por cota/i.test(document.body.innerText)); if (!det) nota('tocar no dividendo não abriu o detalhe (data com / rendimento por ano)'); }
      await fechaFolhas();
      // 6. importar nota
      etapa = 'importar nota'; await maisAba('Importar'); await confere(); await foto('12-importar');
      if (fs.existsSync(NOTA)) {
        await tocar('Nota de negoci|Nota', 'button'); await p.waitForTimeout(400);
        const inp = (await p.$$('input[type=file]'))[0];
        if (inp) { await inp.setInputFiles(NOTA); await p.waitForTimeout(4000); await foto('13-importar-nota'); const lin = await p.evaluate(() => document.querySelectorAll('.imp-row').length); console.log('linhas lidas da nota:', lin); if (!lin) nota('a nota fictícia não gerou linhas (sem internet o leitor de PDF vem do próprio app: conferir foto 13)'); await confere(); } else nota('sem campo de arquivo no Importar');
      }
      // 7. Simples / Completo
      etapa = 'modo'; await p.evaluate(() => { const b = [...document.querySelectorAll('#dsb-config, .tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(800); await foto('14-config'); await texto('^Modo do app'); await foto('14b-modo');
      await p.evaluate(() => { const b = [...document.querySelectorAll('[role=radiogroup] *')].find((x) => x.offsetParent && /Simples/.test(x.textContent.trim()) && x.textContent.trim().length < 80); if (b) b.click(); }); await p.waitForTimeout(700); await p.waitForTimeout(700); await confere();
      const m1 = (await dados()).contab.modoApp; if (m1 !== 'simples') nota('modo não trocou para Simples: ' + m1);
      await p.evaluate(() => { const b = [...document.querySelectorAll('[role=radiogroup] *')].find((x) => x.offsetParent && /Completo/.test(x.textContent.trim()) && x.textContent.trim().length < 80); if (b) b.click(); }); await p.waitForTimeout(700); await p.waitForTimeout(700);
      const m2 = (await dados()).contab.modoApp; if (m2 !== 'completo') nota('modo não voltou ao Completo: ' + m2);
      await fechaFolhas(); await aba(cel ? 'Hoje' : 'Início'); await foto('15-hoje-completo');
      // 8. Ajuda
      etapa = 'Ajuda'; await tocar('^Ajuda$', '.tb-ajuda, button'); await p.waitForTimeout(700); await confere(); await foto('16-ajuda');
      const bus = await p.$('.sheet input[type=search], .sheet input[type=text], .sheet input:not([type])'); if (bus) { await bus.fill('plantão'); await p.waitForTimeout(500); await foto('17-ajuda-busca'); } else nota('sem busca na Ajuda');
      await fechaFolhas();
      // 9. ocultar valores
      etapa = 'ocultar valores'; await aba(cel ? 'Hoje' : 'Início');
      const antes = await p.evaluate(() => document.body.innerText.match(/R\$\s?[\d.]+/g) || []);
      if (cel) await tocar('Ocultar valores', 'button'); else await p.evaluate(() => { const b = document.querySelector('.tb-olho'); if (b) b.click(); }); await p.waitForTimeout(600);
      const depois = await p.evaluate(() => document.body.innerText.match(/R\$\s?[\d.]+/g) || []);
      console.log('valores visíveis antes/depois:', antes.length, depois.length); if (depois.length >= antes.length && antes.length) nota(`ocultar valores não escondeu tudo (${antes.length} -> ${depois.length}: ${depois.slice(0, 4).join(', ')})`);
      await foto('18-oculto'); await confere();
    } catch (e) { nota('o passeio parou: ' + e.message.split('\n')[0]); }
    await ctx.close();
  }
  await nav.close(); s.fechar();
  console.log(achados.length ? `\n${achados.length} achado(s)` : '\nSem achados');
})();
