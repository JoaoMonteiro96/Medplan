// Relatório do mês em PDF (botão da Hoje): baixa, lê o texto de volta e confere com a tela.
// Uso: node ferramentas/testes/relatorio-mes.cjs [comum|cheio|offline] [fotos]  (fotos salva em ferramentas/saida/relatorio-mes). Precisa do pdftotext (poppler).
const DIA = '2026-12-22T10:20:00-03:00', AGORA = new Date(DIA).getTime(), D0 = Date;
global.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(AGORA); } static now() { return AGORA; } };
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { servidor, dadosDeTeste, RAIZ } = require('../comum.cjs');
const PARTE = process.argv.find((x) => /^(comum|cheio|offline)$/.test(x)) || ''; const FOTOS = process.argv.includes('fotos'), SAIDA = path.join(RAIZ, 'ferramentas/saida/relatorio-mes'); fs.mkdirSync(SAIDA, { recursive: true });
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
// dados pesados: nomes compridos, atraso, meses anteriores, "Outro valor", carteira assinada com 13º, fatura do cartão
const cheio = (d) => {
  const v = (id, nome, cor) => ({ id, nome, cor, tipo: 'plantao', startMonth: '2026-01' }), s = (id, vid, date, gross, o = {}) => ({ id, vinculoId: vid, date, gross, hours: 12, periodo: 'SN', prazoDias: 0, recebido: false, ...o });
  d.vinculos.push(v('x1', 'Hospital e Maternidade Nossa Senhora da Conceição do Alto da Serra', '#DB2777'), v('x2', 'Pronto Atendimento Municipal Zona Oeste', '#0F766E'), v('x3', 'UPA Girassol', '#C2410C'), v('x4', 'Clínica São José', '#7C3AED'));
  for (let i = 1; i <= 14; i++) d.shifts.push(s('a' + i, 'x1', `2026-12-${String(i * 2).padStart(2, '0')}`, 1750.55, { recebido: i < 4, ...(i === 1 ? { recebidoValor: 1400 } : {}) }));
  d.shifts.push(s('b1', 'x2', '2026-12-06', 1500), s('b2', 'x2', '2026-12-06', 1500, { periodo: 'SD' }), s('b4', 'x3', '2026-10-10', 2200), s('b6', 'x4', '2026-12-30', 123456.78));
  d.vinculos.push({ id: 'c1', nome: 'Coordenação da residência de clínica médica', cor: '#16A34A', tipo: 'mensal', valorMensal: 8500, diaRecebimento: 10, prazoMeses: 1, startMonth: '2026-10', forma: 'clt', clt13: true });
  d.expenses.push({ id: 'f1', description: 'Fatura do cartão', amount: 5234.9, dueDate: '2026-12-15', category: 'cartao', paid: false, itens: [{ d: 'Mercado Bom', v: 1200, dt: '2026-12-01' }, { d: 'Posto Shell', v: 1034.9, dt: '2026-12-02' }, { d: 'Restaurante Sabor', v: 3000, dt: '2026-12-03' }] });
  return d;
};
(async () => {
  const srv = await servidor(), nav = await chromium.launch();
  const abre = async (larg, dados, sw) => {
    const cel = larg < 721, ctx = await nav.newContext({ viewport: { width: larg, height: 900 }, isMobile: cel, hasTouch: cel, acceptDownloads: true, serviceWorkers: sw ? 'allow' : 'block', locale: 'pt-BR', timezoneId: 'America/Bahia' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', (e) => erros.push(e.message)); if (!sw) await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.addInitScript(([d, agora]) => { const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(agora); } static now() { return agora; } };
      if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [dados, AGORA]);
    await p.goto(srv.url); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' }); return { ctx, p, erros };
  };
  const clica = async (p) => { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Baixar relatório \(PDF\)/.test(x.textContent) && x.offsetParent).click()); await p.waitForSelector('#relatorio-sheet'); await p.evaluate(() => document.querySelector('[data-relatorio="mes"]').click()); };
  const baixa = async (p, nome) => { const q = p.waitForEvent('download', { timeout: 20000 }); await clica(p); const d = await q, arq = path.join(SAIDA, nome + '.pdf'); await d.saveAs(arq);
    const txt = execFileSync('pdftotext', ['-layout', arq, '-'], { encoding: 'utf8' }); if (FOTOS) execFileSync('pdftoppm', ['-r', '110', '-png', arq, path.join(SAIDA, nome)]);
    return { nome: d.suggestedFilename(), txt, pags: txt.split('\f').length - 1, kb: Math.round(fs.statSync(arq).size / 1024), fontes: execFileSync('pdffonts', [arq], { encoding: 'utf8' }) }; };
  const din = (t) => (t.match(/R\$\s?[\d.]+(?:,\d\d)?/g) || []).map((x) => x.replace(/\s/g, ''));

  if (!PARTE || PARTE === 'comum') { const { p, ctx, erros } = await abre(412, dadosDeTeste());
    const tela = din(await p.evaluate(() => document.querySelector('.hj-aneis-c, .hj-aneis').innerText.replace(/\u00a0/g, ' ')));
    const r = await baixa(p, 'completo'), topo = din(r.txt.slice(0, r.txt.indexOf('De onde veio')));
    ok(r.nome === 'sallos-dezembro-2026.pdf', 'nome do arquivo: ' + r.nome); ok(r.pags <= 4 && r.kb < 150, `${r.pags} páginas, ${r.kb} KB`);
    ok(topo.length > 2 && topo.slice(0, 3).every((x) => tela.includes(x)), 'Recebido, Contas pagas e Investido iguais aos da Hoje: ' + topo.slice(0, 3).join(' · '));
    ok(/Titulo +CID/.test(r.fontes) && /Texto +CID/.test(r.fontes), 'letras do app'); ok(!/sobra do m|lançamento\(s\)|Mediplan/i.test(r.txt), 'sem "sobra" e sem nomes antigos');
    ok(/8 plantões/.test(r.txt) && (r.txt.match(/Hospital Central/g) || []).length <= 3, 'um valor só por hospital'); ok(!/undefined|NaN|Infinity|null/.test(r.txt), 'sem texto quebrado');
    // mês passado: recebido de novo confere com a tela
    await p.evaluate(() => [...document.querySelectorAll('button[aria-label="Mês anterior"]')].find((x) => x.offsetParent)?.click()); await p.waitForTimeout(900);
    const r2 = await baixa(p, 'passado').catch(() => null); if (r2) ok(/novembro/.test(r2.nome) && /Novembro de 2026/.test(r2.txt) && /não caiu|Tudo recebido/.test(r2.txt), 'mês passado: ' + r2.nome);
    ok(!erros.length, 'sem erros ' + erros.join(' | ')); await ctx.close(); }

  if (!PARTE || PARTE === 'cheio') { const { p, ctx, erros } = await abre(1440, cheio(dadosDeTeste())); const r = await baixa(p, 'cheio'), pl = r.txt.replace(/\s+/g, ' ');
    const rec = r.txt.slice(r.txt.indexOf('Recebimentos', r.txt.indexOf('Últimos meses')), r.txt.indexOf('Trabalho'));
    ok(rec.includes('R$ 123.456,78'.replace(' ', '\u00a0')) || /R\$\s123\.456,78/.test(rec), 'valor grande inteiro'); ok(!/,\d?\u2026|\d\u2026/.test(r.txt), 'nenhum valor cortado');
    ok(/Nossa/.test(rec) && /Conceição/.test(rec) && /Serra/.test(rec), 'nome comprido inteiro em Recebimentos'); ok(/De meses anteriores, ainda não caiu/.test(pl) && /UPA Girassol/.test(pl), 'atrasados de meses anteriores');
    ok(/atrasado desde 08\/12/.test(pl), 'atraso com a data'); ok(/13º salário/.test(pl), '13º dito pelo nome'); ok(/dia 6 \(2\) de dezembro/.test(pl), 'dois plantões no mesmo dia'); ok(/Fatura do cartão/.test(pl) && /Total da fatura/.test(pl), 'fatura por categoria');
    const num = (x) => Number(x.replace(/[^\d,-]/g, '').replace(',', '.')), l = din((rec.split('\n').find((x) => /Total de dezembro/.test(x)) || '')).map(num);
    ok(l.length === 5 && Math.abs(l[2] - l[3] - l[4]) < 0.02, 'total: para você = já caiu + falta (' + l.join(' · ') + ')'); ok(!erros.length, 'sem erros ' + erros.join(' | ')); await ctx.close(); }

  if (!PARTE || PARTE === 'offline') { const { p, ctx } = await abre(412, dadosDeTeste(), true); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(4000); await p.reload(); await p.waitForTimeout(2500);
    await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(3000); const r = await baixa(p, 'sem-internet'); ok(/Titulo +CID/.test(r.fontes) && r.pags >= 2, 'sem internet também sai, com as letras do app'); await ctx.close(); }

  await nav.close(); srv.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo.'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
