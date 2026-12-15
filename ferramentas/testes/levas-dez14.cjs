// Novidades de 14/12/2026 (leva 1 e leva 2, com os cortes do João): blocos novos de "Seu mês" (Carteira hoje, Plantões feitos),
// "Outro valor?" depois do Recebi e "Atraso dos hospitais" (combinado, quanto atrasa e quando o próximo deve cair),
// plantões na agenda do celular (.ics), perguntas do Voice, "Sua semana" e o tom da cobrança. Sem "Folga por dia",
// sem "E se o hospital atrasar?" e sem "Ler foto" (recusados).
// Celular 412 claro e 344 escuro. Com "fotos", salva em ferramentas/saida/levas.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'levas'), FOTOS = process.argv.includes('fotos');
if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const d = dadosDeTeste('completo');
  // dois plantões do Hospital Central recebidos 8 e 12 dias depois do combinado (para o "Atraso dos hospitais")
  { const hj = new Date(); const iso = (x) => x.toISOString().slice(0, 10); const ad = (sIso, k) => { const x = new Date(sIso + 'T12:00'); x.setDate(x.getDate() + k); return iso(x); };
    const hc = d.shifts.filter((x) => /Central/.test((d.vinculos.find((v) => v.id === x.vinculoId) || {}).nome || '') && x.date < ad(iso(hj), -40) && x.date > ad(iso(hj), -80)).slice(0, 2);
    hc.forEach((x, i) => { x.recebido = true; x.recebidoEm = ad(x.payDate || x.date, i ? 12 : 8); });
    // para a "Sua semana": um evento amanhã, outro em 3 dias e um plantão em 2 dias
    d.contab = d.contab || {}; d.contab.eventos = [...(d.contab.eventos || []), { id: 'evs1', data: ad(iso(hj), 1), titulo: 'Reunião da escala', hora: '19:30', nota: '' }, { id: 'evs2', data: ad(iso(hj), 3), titulo: 'Congresso de emergência', hora: '', nota: '' }];
    const mod = d.shifts.find((x) => x.vinculoId); if (mod) d.shifts.push({ ...mod, id: 'sems1', date: ad(iso(hj), 2), periodo: 'SN', hours: 12, recebido: false, recebidoEm: undefined, recebidoValor: undefined, payDate: undefined }); }
  const foto = async (p, n) => { if (FOTOS) await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  for (const [w, tema] of [[412, 'claro'], [344, 'escuro']]) {
    const ctx = await nav.newContext({ viewport: { width: w, height: 915 }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block', acceptDownloads: true });
    await ctx.addInitScript(([d, tema]) => {
      window.__sallosVozFoto = async () => [{ acao: 'despesa', descricao: 'Farmácia', valor: 87.5, dia: new Date().toISOString().slice(0, 10), pago: true, hospital: '', turno: '', horas: 0, novoDia: '', novoTurno: '', novoValor: 0, pergunta: '', periodo: '' }];
      window.__sallosSemanaIA = async (n) => (typeof n.recebido === 'number' && typeof n.plantoesProx === 'number' && typeof n.menorSaldo30 === 'number' && typeof n.reservaMeses === 'number' && n.eventosProx >= 2 && !Object.values(n).some((v) => typeof v === 'string' && /Hospital|UPA/.test(v))
        ? { trabalho: `Você trabalhou ${n.plantoes} turnos e ${Math.round(n.horas)} horas; a semana que vem tem ${n.plantoesProx} turnos e ${n.eventosProx} eventos, um pouco mais leve.`,
            dinheiro: `Semana com entradas de R$ ${Math.round(n.recebido).toLocaleString('pt-BR')} e saídas de R$ ${Math.round(n.pago).toLocaleString('pt-BR')}, perto da semana anterior.`,
            caixa: `O caixa cobre as contas dos próximos 30 dias. No dia mais apertado sobram R$ ${Math.round(n.menorSaldo30).toLocaleString('pt-BR')}; R$ ${Math.round(n.atrasaValor).toLocaleString('pt-BR')} devem cair uns ${n.atrasaDias} dias depois do combinado.`,
            opcoes: [{ titulo: 'Manter o investimento do mês', texto: 'Com essa folga, o aporte de sempre cabe sem apertar o caixa.' }, { titulo: 'Esperar o hospital que atrasa', texto: 'O dinheiro deve cair antes das contas maiores, sem mexer na reserva.' }],
            carteira: 'Sua reserva cobre menos de 3 meses de contas.', v: 4 }
        : 'VAZOU NOME');
      if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia-off', '1'); localStorage.setItem('mediplan-tema', tema); localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
    }, [d, tema]);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    const fora = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

    // 1) blocos novos
    const ed = await p.$('#hoje-blocos .hj-sec .link-btn:not(#hoje-semana)');
    ok(!!ed, w + ': "Seu mês" tem Editar'); 
    if (ed) {
      await ed.click(); await p.waitForTimeout(300);
      const chips = await p.$$eval('.hj-bl-ed .chip', (l) => l.map((b) => b.innerText.trim()));
      ok(['Carteira hoje', 'Plantões feitos'].every((n) => chips.includes(n)) && !chips.includes('Folga por dia'), w + ': opções novas: Carteira hoje e Plantões feitos (sem Folga por dia)');
      for (const n of ['Ganho por hora', 'Meta']) { const b = await p.$(`.hj-bl-ed .chip.active:has-text("${n}")`); if (b) await b.click(); }
      for (const n of ['Plantões feitos']) { await p.click(`.hj-bl-ed .chip:has-text("${n}")`); await p.waitForTimeout(150); }
      const feitos = (await p.innerText('[data-bloco="feitos"]').catch(() => '')).replace(/\s+/g, ' ');
      console.log('     ' + feitos);
      ok(/\d+ de \d+|—/.test(feitos), w + ': Plantões feitos mostra "N de M"');
      await p.click('.hj-bl-ed .chip:has-text("Carteira hoje")'); await p.waitForTimeout(150);
      ok(!!(await p.$('[data-bloco="carteiraDia"]')), w + ': Carteira hoje aparece no Completo');
      await p.click('#hoje-blocos .hj-sec .link-btn:not(#hoje-semana)'); await p.waitForTimeout(200);
      await p.$eval('#hoje-blocos', (e) => e.scrollIntoView({ block: 'center' })); await foto(p, `blocos-${w}-${tema}`);
      ok(await p.$$eval('.hj-bl b', (l) => l.every((b) => b.scrollWidth <= b.clientWidth + 1)), w + ': nenhum número cortado nos blocos');
    }

    // 1b) De onde vem o saldo: curto
    await p.$eval('#hoje-saldo', (e) => e.scrollIntoView({ block: 'start' })); await p.click('.hj-saldo-bt'); await p.waitForTimeout(500);
    ok(!!(await p.$('#saldo-conta.simples .hj-cl.in')) && !!(await p.$('#saldo-conta.simples .hj-ctot')) && !(await p.$('#saldo-conta .hj-gb')), w + ': "De onde vem?" em conta simples (+, −, = Saldo hoje)');
    ok(await p.$$eval('#saldo-conta b', (l) => l.every((b) => b.scrollWidth <= b.clientWidth + 1 && !/,\d\d$/.test(b.textContent.trim()))), w + ': valores do saldo sem corte e sem centavos');
    await p.evaluate(() => scrollBy(0, -120)); await foto(p, `saldo-${w}-${tema}`);
    await p.click('.hj-saldo-bt'); await p.waitForTimeout(300);
    // 2) Sua semana
    const sem = await p.$('#hoje-semana');
    ok(!!sem && !!(await sem.$('svg')) && /por IA/.test(await sem.getAttribute('aria-label')) && await sem.$eval('small', (e) => e.scrollWidth <= e.clientWidth + 1), w + ': "Sua semana" em destaque na Hoje, com o símbolo da IA');
    if (sem) await sem.scrollIntoViewIfNeeded();
    if (sem) { await p.evaluate(() => scrollBy(0, 0)); await foto(p, `semana-cartao-${w}-${tema}`); }
    if (sem) {
      await sem.click(); await p.waitForSelector('#semana-sheet', { timeout: 5000 }); await p.waitForTimeout(600);
      const t = await p.innerText('#semana-texto');
      ok(/Semana com entradas/.test(t), w + ': mostra o texto (a IA recebeu só números, sem nomes)');
      ok(!!(await p.$('#semana-ia svg')) && /^IA$/.test((await p.innerText('#semana-ia')).trim()) && !(await p.$('#semana-sem-ia')), w + ': selo "IA" no topo da janela');
      ok(!(await p.$('#semana-lista')), w + ': sem a lista dia a dia');
      ok(!!(await p.$('#semana-trabalho .sm-fr')) && !!(await p.$('#semana-dinheiro .sm-fr')) && !!(await p.$('#semana-caixa .sm-fr')) && (await p.$$('#semana-caixa .sm-ct > div')).length === 4, w + ': três blocos (trabalho, dinheiro, próximos 30 dias), cada um com a sua frase');
      ok((await p.$$('#semana-sug li')).length === 2 && /Manter o investimento/.test(await p.innerText('#semana-sug')) && !!(await p.$('#semana-carteira')) && /não recomendação/.test(await p.innerText('#semana-caixa')), w + ': opções numeradas com título e explicação, a linha da carteira e o aviso');
      ok(await p.$eval('#semana-sheet', (e) => e.scrollWidth <= e.clientWidth + 1), w + ': a janela da semana não vaza para o lado');
      ok(await p.$$eval('#semana-sheet .sm-g b, #semana-sheet .sm-ct b', (l) => l.every((b) => b.scrollWidth <= b.clientWidth + 1)), w + ': números da semana sem corte');
      await foto(p, `semana-${w}-${tema}`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    }

    // 3) E se o hospital atrasar?
    ok(!(await p.$('#hoje-folga')), w + ': sem a linha da folga na Hoje');

    // 4) Recebi + Outro valor? + Como cada hospital paga
    await p.evaluate(() => document.querySelector('.dk-btn[data-tab="calendario"]').click()); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(700);
    if (await p.$('#fat-plantoes .pl-mais')) { await p.click('#fat-plantoes .pl-mais'); await p.waitForTimeout(300); }
    const rb = await p.$('#fat-plantoes .pl-rb');
    ok(!!rb, w + ': Recebimentos tem "Recebi" num plantão');
    if (rb) {
      await rb.click(); await p.waitForTimeout(900);
      const out = await p.$('#aviso-outro');
      ok(!!out, w + ': o aviso tem "Outro valor?"');
      if (out) {
        await foto(p, `outro-valor-aviso-${w}-${tema}`);
        await out.click(); await p.waitForSelector('#valor-caiu'); await p.waitForTimeout(300);
        await p.click('#valor-caiu-v'); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace');
        for (let i = 0; i < 12; i++) await p.keyboard.press('Backspace');
        await p.keyboard.type('100000'); await p.waitForTimeout(200);
        ok(/a menos|a mais/.test(await p.innerText('#valor-caiu-dif').catch(() => '')), w + ': mostra quanto veio diferente');
        await foto(p, `outro-valor-${w}-${tema}`);
        await p.click('#valor-caiu-ok'); await p.waitForTimeout(600);
        const cp = await p.$('#como-paga');
        ok(!!cp, w + ': aparece "Atraso dos hospitais"');
        if (cp) { if (!(await p.$('#como-paga .cp-l'))) { await p.click('#como-paga .cp-h'); await p.waitForTimeout(300); } const t = (await p.innerText('#como-paga')).replace(/\s+/g, ' '); console.log('     ' + t); ok(/Combinado: .* atrasa (até )?\d+( a \d+)? dias/.test(t) && /\+\d+ dias/.test(t), w + ': mostra o combinado, quanto atrasa e o selo de dias'); ok(/devem cair depois do combinado|costuma/.test(t), w + ': topo mostra o impacto no dinheiro'); ok(/Próximo deve cair/.test(t), w + ': diz quando o próximo deve cair de verdade'); await p.$eval('#como-paga', (e) => e.scrollIntoView({ block: 'center' })); await foto(p, `como-paga-${w}-${tema}`); }
      }
    }

    // 5) Voice: Ler foto e perguntas novas
    await p.click('button[aria-label="Novo lançamento"]'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(300);
    ok(!(await p.$('#voz-foto')), w + ': Voice sem "Ler foto"');
    ok(!(await p.$('#voz-sheet .fala-ex')) && !!(await p.$('#voz-exemplos')), w + ': Voice abre limpo, exemplos atrás de "O que posso falar?"');
    await foto(p, `voz-inicio-${w}-${tema}`);
    await p.click('#voz-exemplos'); await p.waitForTimeout(200);
    ok(/Quanto ganho por hora/.test(await p.innerText('#voz-sheet')), w + ': os exemplos abrem ao tocar');
    await p.click('#voz-exemplos'); await p.waitForTimeout(150);
    for (const [fr, re] of [['Quanto ganho por hora?', /por hora/], ['Qual hospital paga melhor?', /por hora|melhor/], ['Gastei mais que no mês passado?', /mês passado/], ['Quanto sobrou este mês?', /(Sobram|Faltam) R\$/], ['Quanto investi este mês?', /investidos/]]) {
      await p.fill('#voz-txt', fr); await p.click('#voz-entender'); await p.waitForTimeout(500);
      const r = (await p.innerText('#voz-resposta').catch(() => '')).replace(/\s+/g, ' ');
      ok(re.test(r), w + ': "' + fr + '" → ' + r.slice(0, 80));
      if (fr.startsWith('Qual')) await foto(p, `voz-hora-${w}-${tema}`);
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);

    // 6) agenda do celular (.ics)
    await p.click('button[aria-label="Configurações"]').catch(() => {}); await p.waitForTimeout(600);
    const cal = await p.$('button:has-text("Calendário")'); if (cal) { await cal.click(); await p.waitForTimeout(500); }
    const bt = await p.$('#cfg-agenda-bt');
    ok(!!bt, w + ': Configurações › Calendário tem "Plantões na agenda do celular"');
    if (bt) {
      await p.$eval('#cfg-agenda', (e) => e.scrollIntoView({ block: 'center' })); await foto(p, `agenda-${w}-${tema}`);
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), bt.click()]);
      ok(!!dl, w + ': baixa o arquivo da agenda');
      if (dl) { const f = await dl.path(); const t = fs.readFileSync(f, 'utf8'); ok(/BEGIN:VCALENDAR/.test(t) && (t.match(/BEGIN:VEVENT/g) || []).length > 0 && /SUMMARY:Plantão/.test(t) && /\r\n/.test(t), w + ': arquivo com ' + (t.match(/BEGIN:VEVENT/g) || []).length + ' plantões'); }
    }
    ok(await fora() <= 0, w + ': nada sai da tela');
    ok(!erros.length, w + ': sem erros ' + erros.join(' | '));
    await ctx.close();
  }
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); s.fechar(); process.exit(falhas ? 1 : 0);
})();
