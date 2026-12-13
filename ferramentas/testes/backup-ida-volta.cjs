// Backup de ida e volta (13/12/2026): baixa o backup de um app cheio (dados fictícios), confere que o arquivo leva tudo
// (e não leva o token da brapi), e restaura num app vazio: plantões, contas, investimentos, configurações e férias voltam iguais.
// Uso: node ferramentas/testes/backup-ida-volta.cjs
const fs = require('fs'); const path = require('path'); const os = require('os');
const { chromium } = require('playwright');
const { servidor, abrirApp } = require('../comum.cjs');
const LISTAS = ['vinculos', 'shifts', 'presencas', 'extraRecurringIncomes', 'expenses', 'recurringExpenses', 'investments', 'goals', 'oneOffIncomes'];
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas.push(m); };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bkv-'));
  const abrirConfig = async (p) => {
    await p.evaluate(() => { const b = [...document.querySelectorAll('.tb-gear')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { const b = document.querySelector('[data-cfg="backup"]'); if (b) b.click(); }); await p.waitForTimeout(600);
  };
  let original;
  // 1) ida: app cheio, com férias, token e um dado com acento e centavos
  {
    const mexer = (d) => { d.contab = { ...(d.contab || {}), ferias: [{ id: 'f1', ini: '2026-12-20', fim: '2027-01-03' }], eventos: [{ id: 'e1', data: '2026-12-24', titulo: 'Ceia da família', hora: '20:00', nota: '' }] }; d.brapiToken = 'TOKEN-DE-TESTE'; d.shifts.push({ id: 'cent-1', vinculoId: d.vinculos[0].id, date: '2026-12-31', hours: 12, gross: 1234.57, recebido: false, prazoDias: -15, periodo: 'SN' }); };
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 900, escala: 1, mexer });
    original = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    await abrirConfig(p);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Baixar backup/.test(x.textContent)); if (b) b.click(); })]);
    ok(!!dl, 'o backup baixou');
    if (dl) {
      ok(/^mediplan-backup-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), 'nome do arquivo: ' + dl.suggestedFilename());
      const arq = path.join(tmp, 'backup.json'); await dl.saveAs(arq);
      const b = JSON.parse(fs.readFileSync(arq, 'utf8'));
      for (const k of LISTAS) ok(Array.isArray(b[k]) && b[k].length === (original[k] || []).length, `backup leva a lista ${k} inteira (${(b[k] || []).length} de ${(original[k] || []).length})`);
      ok(b.brapiToken === '', 'o token da brapi não vai no arquivo');
      ok(!/TOKEN-DE-TESTE/.test(fs.readFileSync(arq, 'utf8')), 'o texto do token não aparece em lugar nenhum do arquivo');
      ok(JSON.stringify(b.contab.ferias) === JSON.stringify(original.contab.ferias) && (b.contab.eventos || []).length === 1, 'férias e eventos estão no arquivo');
      ok((b.shifts.find((x) => x.id === 'cent-1') || {}).gross === 1234.57, 'centavos preservados (1234,57)');
      ok(/Ceia da família/.test(fs.readFileSync(arq, 'utf8')), 'acentos preservados (UTF-8)');
    }
    ok(!erros.length, 'sem erro de JavaScript na ida' + (erros.length ? ': ' + erros[0] : ''));
    await ctx.close();
  }
  // 2) volta: app vazio (guia de pessoa nova pulado) restaura o arquivo
  {
    const mexer = (d) => { LISTAS.forEach((k) => { d[k] = []; }); d.contab = { modoApp: 'completo' }; };
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura: 412, altura: 900, escala: 1, mexer });
    const lerDados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')));
    ok((await lerDados()).shifts.length === 0, 'app de destino começa vazio');
    await abrirConfig(p);
    await p.locator('input[type=file][accept="application/json"]').setInputFiles(path.join(tmp, 'backup.json')); await p.waitForTimeout(700);
    ok(!!(await p.$('#backup-ok')), 'pergunta antes de restaurar');
    await p.click('#backup-ok'); await p.waitForTimeout(1500);
    const d = await lerDados();
    for (const k of LISTAS) ok((d[k] || []).length === (original[k] || []).length, `restaurou ${k}: ${(d[k] || []).length} de ${(original[k] || []).length}`);
    ok(JSON.stringify(d.contab.ferias) === JSON.stringify(original.contab.ferias), 'férias voltaram iguais');
    ok(JSON.stringify((d.shifts.find((x) => x.id === 'cent-1') || {})) === JSON.stringify(original.shifts.find((x) => x.id === 'cent-1')), 'o plantão com centavos e dia fixo voltou idêntico');
    ok(JSON.stringify(d.vinculos.map((v) => v.id + v.nome).sort()) === JSON.stringify(original.vinculos.map((v) => v.id + v.nome).sort()), 'hospitais voltaram iguais');
    ok(Number(d.taxRateGeral) === Number(original.taxRateGeral ?? 27.5), 'taxa geral de imposto voltou');
    // recarregar: continua lá
    await p.reload(); await p.waitForTimeout(2200);
    ok((await lerDados()).shifts.length === original.shifts.length, 'depois de recarregar a página os plantões continuam');
    ok(!erros.length, 'sem erro de JavaScript na volta' + (erros.length ? ': ' + erros[0] : ''));
    await ctx.close();
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(falhas.length ? '\nFALHOU: ' + falhas.length + ' verificação(ões)' : '\nTudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
