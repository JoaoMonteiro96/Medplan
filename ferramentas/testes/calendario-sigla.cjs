// Calendário do celular com a sigla do hospital escrita em cada plantão (19/12/2026):
// etiqueta com a sigla, lua no plantão da noite, "24" no de 24 horas, o de dia primeiro e o da noite depois,
// siglas que não se repetem, sigla trocada pela pessoa, "+N" depois de 3 etiquetas, nada cortado (412, 344, escuro, Fold aberto)
// e o computador como era (nomes por extenso). Com "fotos", salva em ferramentas/saida/calendario.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra, irPara } = require('../comum.cjs');
const FOTOS = process.argv.includes('fotos'), OUT = path.join(__dirname, '..', 'saida', 'calendario');
if (FOTOS) fs.mkdirSync(OUT, { recursive: true });
let ok = true; const falha = (m) => { ok = false; console.log('FALHOU:', m); };
const pad = (n) => String(n).padStart(2, '0');
const hoje = new Date(), Y = hoje.getFullYear(), M = hoje.getMonth(), MK = `${Y}-${pad(M + 1)}`;
const primeiro = (sem) => { for (let d = 1; d <= 7; d++) if (new Date(Y, M, d).getDay() === sem) return d; };
const DOM = primeiro(0), SAB = primeiro(6), QUA = primeiro(3);
const iso = (d) => `${MK}-${pad(d)}`;
// dados fictícios: turnos variados no mês, dois hospitais de nome parecido e três dias montados para o teste
const mexer = (d) => {
  const modelo = d.vinculos.find((v) => v.id === 'v5');
  d.vinculos.push({ ...modelo, id: 'v6', nome: 'UPA Sul', cor: '#DB2777' }, { ...modelo, id: 'v7', nome: 'Hospital Coração', cor: '#111827' });
  d.vinculos.find((v) => v.id === 'v1').escala = [{ id: 'e1', dias: [1, 2, 3, 4], turno: 'manha', horas: 4 }]; // como no uso real: dois cargos por dia
  d.vinculos.find((v) => v.id === 'v2').escala = [{ id: 'e2', dias: [1, 2, 3, 4, 5], turno: 'tarde', horas: 4 }];
  d.shifts = d.shifts.filter((s) => ![iso(DOM), iso(SAB), iso(QUA)].includes(s.date));
  let i = 0; d.shifts.forEach((s) => { if (!s.date.startsWith(MK)) return; const k = i++ % 3; if (k === 0) s.periodo = 'SN'; else if (k === 1) s.periodo = 'SD'; else { s.hours = 24; delete s.periodo; } });
  const novo = (id, v, dia, mais) => d.shifts.push({ id, vinculoId: v, date: iso(dia), gross: 1500, hours: 12, ...mais });
  novo('t-n', 'v4', DOM, { periodo: 'SN' }); novo('t-d', 'v5', DOM, { periodo: 'SD' }); novo('t-x', 'v4', 28, { periodo: 'SN' }); // sigla de 4 letras com a lua, no teste das telas estreitas // a noite foi lançada antes: tem que aparecer depois
  novo('t-6', 'v6', SAB, { periodo: 'SD' }); novo('t-7', 'v7', SAB, { hours: 24 });
  novo('t-a', 'v3', QUA, { periodo: 'SD' }); novo('t-b', 'v4', QUA, { periodo: 'SN' });
};
const dia = (p, n) => p.evaluate((n) => { const c = [...document.querySelectorAll('.calendar-grid .cal-cell')].find((x) => x.querySelector('.cal-day-num') && x.querySelector('.cal-day-num').textContent.trim() === String(n));
  if (!c) return null; return { tags: [...c.querySelectorAll('.cal-tag')].map((t) => ({ s: t.querySelector('b').textContent, lua: !!t.querySelector('svg'), v24: !!t.querySelector('em') && t.querySelector('em').textContent === '24' })), mais: (c.querySelector('.cal-tag-mais') || {}).textContent || '', bolinhas: c.querySelectorAll('.cal-dot').length }; }, n);
const medidas = (p) => p.evaluate(() => { const g = document.querySelector('.calendar-grid'); const cortadas = [], fora = [];
  g.querySelectorAll('.cal-cell').forEach((c) => { const rc = c.getBoundingClientRect(); c.querySelectorAll('.cal-tag').forEach((t) => { const b = t.querySelector('b'), rt = t.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 0.5) cortadas.push(b.textContent); if (rt.left < rc.left - 0.5 || rt.right > rc.right + 0.5 || rt.bottom > rc.bottom - 8) fora.push(b.textContent); }); });
  return { tags: g.querySelectorAll('.cal-tag').length, bolinhas: g.querySelectorAll('.cal-dot').length, horas: g.querySelectorAll('.cal-hours').length, cortadas, fora, leg: [...document.querySelectorAll('.cal-nomes span')].map((x) => x.textContent) }; });

(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  // 1) celular de 412: etiquetas, sinais, ordem e siglas
  {
    const { p, ctx, erros } = await abrirApp(nav, srv.url, { largura: 412, mexer });
    await irPara(p, 'calendario'); await p.waitForTimeout(600);
    const m = await medidas(p);
    if (!m.tags) falha('412: nenhuma etiqueta no calendário');
    if (m.bolinhas || m.horas) falha(`412: ainda tem bolinhas (${m.bolinhas}) ou horas (${m.horas}) no dia`);
    if (m.cortadas.length) falha('412: sigla cortada: ' + m.cortadas.join(', '));
    if (m.fora.length) falha('412: etiqueta saindo do dia: ' + m.fora.join(', '));
    if (await sobra(p) > 0) falha('412: tela saindo para o lado');
    const dm = await dia(p, DOM);
    if (!dm || dm.tags.length !== 2 || dm.tags[0].s !== 'UPA' || dm.tags[1].s !== 'HSL') falha('domingo: esperava UPA (dia) antes de HSL (noite): ' + JSON.stringify(dm));
    else { if (dm.tags[0].lua || dm.tags[0].v24) falha('plantão de dia com sinal'); if (!dm.tags[1].lua) falha('plantão da noite sem a lua'); }
    const sb = await dia(p, SAB);
    if (!sb || sb.tags.map((t) => t.s).join() !== 'UPAS,HCO') falha('sábado: esperava UPAS e HCO (siglas sem repetir): ' + JSON.stringify(sb));
    else if (!sb.tags[1].v24 || sb.tags[1].lua) falha('plantão de 24 horas sem o "24"');
    const qa = await dia(p, QUA);
    if (!qa || qa.tags.length !== 3 || qa.mais !== '+1') falha('quarta com 4 trabalhos: esperava 3 etiquetas e "+1": ' + JSON.stringify(qa));
    else if (qa.tags.map((t) => t.s).join() !== 'HN,HC,CS') falha('quarta: esperava HN, HC e CS (a noite fica no +1): ' + JSON.stringify(qa));
    for (const [s, n] of [['HN', 'Diarismo Hospital Norte'], ['CS', 'Diarismo Clínica Sul'], ['HC', 'Hospital Central'], ['HSL', 'Hospital São Lucas'], ['UPA', 'UPA Norte'], ['UPAS', 'UPA Sul'], ['HCO', 'Hospital Coração']]) if (!m.leg.includes(s + n)) falha(`legenda sem "${s} ${n}": ${m.leg.join(' | ')}`);
    if (FOTOS) { await p.evaluate(() => { const g = document.querySelector('.calendar-grid'); window.scrollTo(0, g.getBoundingClientRect().top + scrollY - 190); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'cel-412.png') }); await p.evaluate(() => window.scrollTo(0, 0)); }
    // a janela do dia também mostra o de dia primeiro
    await p.evaluate((n) => { [...document.querySelectorAll('.calendar-grid .cal-cell')].find((x) => x.querySelector('.cal-day-num') && x.querySelector('.cal-day-num').textContent.trim() === String(n)).click(); }, DOM); await p.waitForTimeout(600);
    const nomes = await p.evaluate(() => [...document.querySelectorAll('.dia-it.pl .dia-n b')].map((x) => x.textContent));
    if (nomes.join() !== 'UPA Norte,Hospital São Lucas') falha('janela do dia: esperava UPA Norte antes de Hospital São Lucas: ' + nomes.join());
    // trocar a sigla, junto da cor
    await p.click('.dia-it.pl .dia-row'); await p.waitForTimeout(500);
    const campo = p.locator('[data-sigla="v5"]');
    if (!(await campo.count())) falha('sem o campo da sigla na edição do plantão');
    else {
      if ((await campo.getAttribute('placeholder')) !== 'UPA') falha('campo da sigla sem a sugestão do app');
      await campo.fill('un1x'); await p.click('[data-salvar]'); await p.waitForTimeout(500);
      const d1 = await dia(p, DOM), g1 = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).vinculos.find((v) => v.id === 'v5').sigla);
      if (!d1 || d1.tags[0].s !== 'UN1X' || g1 !== 'UN1X') falha(`sigla trocada: esperava UN1X no dia e guardada: ${JSON.stringify(d1)} / ${g1}`);
      if (FOTOS) await p.screenshot({ path: path.join(OUT, 'cel-sigla.png') });
      await p.click('.dia-it.pl .dia-row'); await p.waitForTimeout(500); await campo.fill(''); await p.click('[data-salvar]'); await p.waitForTimeout(500);
      const d2 = await dia(p, DOM); if (!d2 || d2.tags[0].s !== 'UPA') falha('sigla apagada: esperava voltar para UPA: ' + JSON.stringify(d2));
    }
    if (erros.length) falha('erro na página (412): ' + erros.join(' | '));
    await ctx.close();
  }
  // 2) Fold fechado (344) com sigla de 4 letras, tema escuro e Fold aberto (690): nada cortado
  for (const [largura, tema, nome] of [[344, 'claro', 'cel-344'], [344, 'escuro', 'cel-344-escuro'], [412, 'escuro', 'cel-412-escuro'], [690, 'claro', 'fold-690']]) {
    const { p, ctx, erros } = await abrirApp(nav, srv.url, { largura, tema, mexer: (d) => { mexer(d); d.vinculos.find((v) => v.id === 'v4').sigla = 'HMSL'; } });
    await irPara(p, 'calendario'); await p.waitForTimeout(600);
    const m = await medidas(p);
    if (!m.tags || m.bolinhas) falha(`${nome}: etiquetas ${m.tags}, bolinhas ${m.bolinhas}`);
    if (m.cortadas.length) falha(`${nome}: sigla cortada: ` + [...new Set(m.cortadas)].join(', '));
    if (m.fora.length) falha(`${nome}: etiqueta saindo do dia: ` + [...new Set(m.fora)].join(', '));
    if (await sobra(p) > 0) falha(`${nome}: tela saindo para o lado`);
    if (erros.length) falha(`erro na página (${nome}): ` + erros.join(' | '));
    if (FOTOS) { await p.evaluate(() => { const g = document.querySelector('.calendar-grid'); window.scrollTo(0, g.getBoundingClientRect().top + scrollY - 190); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, nome + '.png') }); }
    await ctx.close();
  }
  // 3) computador: continua com os nomes por extenso, o de dia primeiro
  {
    const { p, ctx, erros } = await abrirApp(nav, srv.url, { largura: 1440, altura: 900, mexer });
    await irPara(p, 'calendario'); await p.waitForTimeout(700);
    const r = await p.evaluate((n) => { const c = [...document.querySelectorAll('.calendar-grid .cal-cell')].find((x) => x.querySelector('.cal-day-num') && x.querySelector('.cal-day-num').textContent.trim() === String(n));
      return { tags: document.querySelectorAll('.cal-tag').length, linhas: [...c.querySelectorAll('.cl-plt')].map((x) => x.textContent), leg: [...document.querySelectorAll('.cal-nomes span')].map((x) => x.textContent) }; }, DOM);
    if (r.tags) falha('computador: apareceram as etiquetas do celular');
    if (r.linhas.length !== 2 || !/UPA Norte/.test(r.linhas[0]) || !/São Lucas/.test(r.linhas[1])) falha('computador: esperava UPA Norte (SD) antes de São Lucas (SN): ' + r.linhas.join(' | '));
    if (!r.leg.includes('UPA Norte')) falha('computador: legenda mudou: ' + r.leg.join(' | '));
    if (await sobra(p) > 0) falha('computador: tela saindo para o lado');
    if (erros.length) falha('erro na página (computador): ' + erros.join(' | '));
    if (FOTOS) await p.screenshot({ path: path.join(OUT, 'pc-1440.png') });
    await ctx.close();
  }
  await nav.close(); srv.fechar();
  console.log(ok ? 'Tudo certo' : 'Há falhas'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
