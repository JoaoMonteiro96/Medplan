// Cadastro de plantão no calendário: o gesto "voltar" do celular fecha o cadastro (não sai do app)
// e salvar um plantão fecha a tela e volta ao calendário.
const { chromium } = require('playwright');
const { servidor, dadosDeTeste, irPara } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ctx = await nav.newContext({ viewport: { width: 412, height: 900 }, isMobile: true, hasTouch: true, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript(([d]) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dadosDeTeste('completo')]);
  const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2500); await p.addStyleTag({ content: '#splash{display:none!important} .aviso{display:none!important}' });
  await irPara(p, 'calendario');
  const abrirDia = async () => { await p.evaluate(() => { const c = [...document.querySelectorAll('.cal-cell')].find((x) => x.offsetParent && /^12(\D|$)/.test(x.textContent.trim())); c && c.click(); }); await p.waitForTimeout(500); };
  const folha = () => p.evaluate(() => !!document.querySelector('.sheet-backdrop .sheet.tall'));
  const cadastro = () => p.evaluate(() => !!document.querySelector('.sheet-backdrop #lz-ir') && !document.querySelector('#saidas #lz-ir'));
  // 1) voltar com o cadastro aberto: fecha o cadastro, depois a folha do dia, e o app continua aberto
  await abrirDia();
  if (!(await folha())) falhas.push('não abriu o dia');
  await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250);
  await p.click('#day-add-abrir'); await p.waitForTimeout(300);
  if (!(await cadastro())) falhas.push('não abriu o cadastro');
  await p.goBack(); await p.waitForTimeout(400);
  if (await cadastro()) falhas.push('voltar não fechou o cadastro');
  if (!(await folha())) falhas.push('voltar fechou demais (a folha do dia sumiu junto)');
  await p.goBack(); await p.waitForTimeout(400);
  if (await folha()) falhas.push('segundo voltar não fechou a folha do dia');
  if (!/localhost|127\.0\.0\.1/.test(p.url())) falhas.push('saiu do app: ' + p.url());
  // 2) salvar fecha tudo e volta ao calendário
  await abrirDia(); await p.evaluate(() => { const b = document.querySelector('#dia-lancar-mais'); if (b) b.click(); }); await p.waitForTimeout(250); await p.click('#day-add-abrir'); await p.waitForTimeout(300);
  // formulário enxuto: escolhe o hospital no botão (valor e imposto já vêm), o turno e salva
  await p.click('[data-local="Hospital Central"]'); await p.click('[data-turno="SD"]');
  await p.waitForTimeout(200);
  const antes = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length);
  await p.click('#lz-ir'); await p.waitForTimeout(700);
  const depois = await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-data-v2')).shifts.length);
  const erroTela = await p.evaluate(() => { const e = document.querySelector('.sheet .note-bad, .sheet .form-err, .sheet [role="alert"]'); return e ? e.textContent : ''; });
  if (depois <= antes) falhas.push('plantão não foi salvo ' + erroTela);
  else if (await folha()) falhas.push('depois de salvar, a tela continuou aberta');
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' ; ') : 'Tudo certo');
  await nav.close(); s.fechar(); process.exit(falhas.length ? 1 : 0);
})();
