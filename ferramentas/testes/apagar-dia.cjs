// Agenda (23/12/2026): arrastar o plantão (ou o dia do cargo) para a esquerda pergunta "Só este" ou todos do mesmo dia da semana, deste em diante.
// Sempre pergunta (também pelo botão de dentro do plantão e no computador), sempre com Desfazer. Aceita "fotos".
const { chromium } = require('playwright'); const fs = require('fs');
const { servidor, abrirApp, irPara, sobra } = require('../comum.cjs');
const FOTOS = process.argv[2] === 'fotos', OUT = require('path').join(__dirname, '..', 'saida', 'apagar-dia'); fs.mkdirSync(OUT, { recursive: true });
const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mais = (i, n) => { const d = new Date(i + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const hj = new Date(), D0 = iso(new Date(hj.getFullYear(), hj.getMonth(), 9, 12)), wd = new Date(D0 + 'T12:00:00').getDay(); // dia 9 do mês
const S = (id, date, o = {}) => ({ id, vinculoId: 'v3', date, gross: 1600, hours: 12, periodo: 'SD', recebido: false, prazoDias: 30, payDate: mais(date, 30), ...o });
const mexer = (d) => {
  d.shifts = [S('antes', mais(D0, -7), { serie: 'fx' }), S('a0', D0, { serie: 'fx' }), S('a1', mais(D0, 7), { serie: 'fx' }), S('a2', mais(D0, 14), { serie: 'fx' }), S('a3', mais(D0, 21), { serie: 'fx' }),
    S('caiu', mais(D0, 28), { recebido: true }), S('noite', mais(D0, 7), { periodo: 'SN' }), S('outroDia', mais(D0, 8), { serie: 'fx' }), S('outroHosp', mais(D0, 7), { vinculoId: 'v5' })];
  const v = d.vinculos.find((x) => x.id === 'v3'); v.fixos = [{ id: 'fx', dias: [wd, (wd + 1) % 7], cada: 1, inicio: mais(D0, -7), ate: mais(D0, 400), gross: 1600, hours: 12, prazo: 30, periodo: 'SD' }];
  const c = d.vinculos.find((x) => x.id === 'v1'); delete c.startMonth; delete c.endMonth; c.escala = [{ id: 'e1', dias: [wd, (wd + 2) % 7], turno: 'manha', horas: 6 }]; delete c.escalaOff;
  d.presencas = [0, 7, 14].map((n) => ({ id: 'p' + n, vinculoId: 'v2', date: mais(D0, n), hours: 5 }));
};
(async () => {
  const s = await servidor(), nav = await chromium.launch(), falhas = [];
  const caso = async ({ largura, altura, tema }) => {
    const desk = largura > 1000, T = largura + ': ', ok = (c, m) => { if (!c) falhas.push(T + m); };
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura, tema, mexer }); const cdp = await ctx.newCDPSession(p);
    await irPara(p, 'calendario'); await p.waitForTimeout(500);
    const dados = async () => { await p.waitForTimeout(700); return p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2'))); };
    const ids = async () => (await dados()).shifts.map((x) => x.id).sort().join();
    const abrirDia = async (n) => { await p.evaluate((n) => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.firstElementChild && x.firstElementChild.textContent.trim() === String(n)); c.click(); }, n); await p.waitForTimeout(500); };
    const fecharDia = async () => { await p.evaluate(() => { const b = document.querySelector('.dia-tit .btn-icon'); if (b) b.click(); }); await p.waitForTimeout(500); };
    const linha = (nome) => p.evaluate((n) => { const e = [...document.querySelectorAll('.sheet.tall .dia-it')].find((x) => x.querySelector('.dia-row') && x.querySelector('.dia-n b').textContent === n); if (!e) return null; e.querySelector('.dia-row').scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.querySelector('.dia-row').getBoundingClientRect(); return { x: r.right - 8, y: r.top + r.height / 2 }; }, nome);
    const arrastar = async (nome, dx, dy = 0, foto) => {
      const b = await linha(nome); if (!b) { ok(false, 'sem a linha ' + nome); return; } await p.waitForTimeout(150);
      const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await tp('touchStart', b.x, b.y); for (let i = 1; i <= 10; i++) { await tp('touchMove', b.x - dx * i / 10, b.y - dy * i / 10); await p.waitForTimeout(12); }
      if (foto && FOTOS) await p.screenshot({ path: `${OUT}/${largura}-arrasta.png` });
      await tp('touchEnd'); await p.waitForTimeout(450);
    };
    const perg = () => p.evaluate(() => { const e = document.querySelector('#apagar-dia'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    const pedir = async (nome, foto) => {
      if (!desk) return arrastar(nome, 110, 0, foto);
      await p.evaluate((n) => { const e = [...document.querySelectorAll('.sheet.tall .dia-it')].find((x) => x.querySelector('.dia-n b') && x.querySelector('.dia-n b').textContent === n); if (!e.querySelector('[data-lixo-plantao]')) e.querySelector('.dia-row').click(); }, nome); await p.waitForTimeout(400);
      await p.click('[data-lixo-plantao]'); await p.waitForTimeout(450);
    };
    const escolhe = async (q) => { await p.click(`#apagar-dia [data-apagar="${q}"]`); await p.waitForTimeout(400); };
    const desfazer = async () => { await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.innerText)); if (b) b.click(); }); };
    const tudo = await ids(), v3 = async () => (await dados()).vinculos.find((v) => v.id === 'v3').fixos[0], v1 = async () => (await dados()).vinculos.find((v) => v.id === 'v1');
    await abrirDia(9);
    if (FOTOS) await p.screenshot({ path: `${OUT}/${largura}-dia.png` });
    if (!desk) {
      await arrastar('Hospital Central', 25); ok(!(await perg()), 'arrastar pouco não devia perguntar');
      await arrastar('Hospital Central', 10, 90); ok(!(await perg()), 'rolar a tela não devia perguntar');
      await p.evaluate(() => { const b = [...document.querySelectorAll('.sheet.tall .dia-row')][0]; b.click(); }); await p.waitForTimeout(400);
      ok(await p.$('.dia-det'), 'tocar na linha não abre mais o plantão'); await p.evaluate(() => document.querySelector('.dia-it.aberto .dia-row').click()); await p.waitForTimeout(300);
    }
    // cancelar não apaga; Só este apaga um; Desfazer devolve
    await pedir('Hospital Central', true); const t = await perg();
    ok(/Só este/.test(t) && /deste em diante/.test(t) && /4 plantões/.test(t) && /Os já recebidos ficam/.test(t), 'pergunta errada: ' + t);
    ok(await sobra(p) <= 0, 'tela passa da largura');
    if (FOTOS) await p.screenshot({ path: `${OUT}/${largura}-pergunta.png` });
    await p.click('.apd-nao'); ok(await ids() === tudo, 'Cancelar apagou');
    await pedir('Hospital Central'); await escolhe('um'); ok(await ids() === tudo.replace('a0,', ''), 'Só este: ' + await ids());
    ok((await v3()).dias.length === 2, 'Só este não devia parar a repetição'); await desfazer(); ok(await ids() === tudo, 'Desfazer de um');
    // todos: mesmo hospital, dia e turno, deste em diante; ficam o anterior, o recebido, a noite, o outro dia e o outro hospital
    await pedir('Hospital Central'); await escolhe('todos'); ok(await ids() === ['antes', 'caiu', 'noite', 'outroDia', 'outroHosp'].sort().join(), 'todos: ' + await ids());
    let f = await v3(); ok(!f.fim && f.dias.join() === String((wd + 1) % 7), 'a repetição devia parar só nesse dia: ' + JSON.stringify(f));
    if (FOTOS) await p.screenshot({ path: `${OUT}/${largura}-apagou.png` });
    await desfazer(); f = await v3(); ok(await ids() === tudo && f.dias.length === 2, 'Desfazer de todos');
    if (!desk) {
      // cargo fixo com escala: só este dia; todos, a partir deste (os de antes ficam) e o salário não muda
      const sal = (await v1()).valorMensal, nDias = () => p.evaluate(() => document.querySelectorAll('.cal-tag').length);
      const cheio = await nDias();
      await pedir('Diarismo Hospital Norte'); ok(/O salário não muda/.test(await perg()), 'cargo: pergunta ' + await perg()); await escolhe('um');
      ok((await v1()).escalaOff['e1|' + D0] === 'apagado', 'cargo: Só este'); ok(!(await linha('Diarismo Hospital Norte')), 'cargo: apagado continua no dia'); await desfazer(); ok(!Object.keys((await v1()).escalaOff || {}).length, 'cargo: Desfazer de um');
      await pedir('Diarismo Hospital Norte'); await escolhe('todos'); let c = await v1();
      ok(c.escala[0].fimDias && c.escala[0].fimDias[wd] === D0 && c.valorMensal === sal, 'cargo: todos ' + JSON.stringify(c.escala));
      await fecharDia(); await abrirDia(2); ok(await linha('Diarismo Hospital Norte'), 'cargo: o dia de antes sumiu');
      await fecharDia(); await abrirDia(16); ok(!(await linha('Diarismo Hospital Norte')), 'cargo: o dia seguinte continua'); await fecharDia();
      ok(await nDias() < cheio, 'cargo: calendário não mudou'); await desfazer(); await p.waitForTimeout(400); c = await v1(); ok(!c.escala[0].fimDias, 'cargo: Desfazer de todos');
      // 28/12/2026: arrastar vale com a linha aberta, editando o cargo, em outro dia depois disso e no dia "não trabalhado"
      const pergunta = async (m) => { await arrastar('Diarismo Hospital Norte', 110); ok(/Só este/.test(await perg()), 'arrastar não perguntou: ' + m); if (await p.$('.apd-nao')) { await p.click('.apd-nao'); await p.waitForTimeout(400); } };
      const toca = async (q) => { await p.evaluate((q) => { const e = [...document.querySelectorAll('.sheet.tall [data-escala-dia]')].find((x) => /Norte/.test(x.innerText)); e.querySelector(q).click(); }, q); await p.waitForTimeout(400); };
      await abrirDia(9); await toca('.dia-row'); await pergunta('linha aberta'); if (FOTOS) await p.screenshot({ path: `${OUT}/${largura}-cargo-aberto.png` });
      await toca('[data-apagar-escala]'); ok(/Só este/.test(await perg()), 'botão Apagar este dia'); await p.click('.apd-nao'); await p.waitForTimeout(400);
      await toca('[data-editar-cargo]'); await p.waitForTimeout(900); /* a tela rola até o formulário */ await pergunta('editando o cargo'); await fecharDia(); await abrirDia(16); await pergunta('outro dia, depois de editar o cargo');
      await toca('.dia-row'); await toca('[data-nao-trabalhei]'); await pergunta('dia não trabalhado'); ok(await linha('Diarismo Hospital Norte'), 'não trabalhei devia continuar no dia');
      await toca('.dia-mini'); await fecharDia();
      // dia anotado à mão
      await abrirDia(9); await pedir('Diarismo Clínica Sul'); ok(/3 dias/.test(await perg()), 'presença: ' + await perg()); await escolhe('todos'); ok((await dados()).presencas.length === 0, 'presença: todos'); await desfazer(); ok((await dados()).presencas.length === 3, 'presença: Desfazer');
      // o último não tem mais nada depois: pergunta só com "Só este"
      await fecharDia(); await abrirDia(17); await pedir('Hospital Central'); ok(!!(await p.$('[data-apagar="um"]')) && !(await p.$('[data-apagar="todos"]')), 'sem outros, só "Só este"');
      await p.evaluate(() => history.back()); await p.waitForTimeout(500); ok(!(await perg()) && await p.$('.sheet.tall'), 'o voltar devia fechar só a pergunta');
    }
    ok(!erros.length, erros.join()); await ctx.close();
  };
  await Promise.all([{ largura: 412, altura: 915 }, { largura: 344, altura: 882, tema: 'escuro' }, { largura: 707, altura: 830 }, { largura: 1440, altura: 900 }].map((c) => caso(c).catch((e) => falhas.push(c.largura + ': ' + e.message.slice(0, 300)))));
  console.log(falhas.length ? 'FALHOU:\n' + falhas.join('\n') : 'Tudo certo: arrastar o plantão pergunta antes de apagar.');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
