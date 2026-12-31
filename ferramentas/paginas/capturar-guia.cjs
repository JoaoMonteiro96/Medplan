// Telas do "Teste agora" da /conheca, no app de verdade, com dados fictícios. Quatro etapas, nesta ordem:
// marcar (receber, receber, pagar, tudo na Hoje; no guia.json o grupo se chama "abertura"), lançar, cobrar e investir.
// A primeira etapa começa com R$ 10.810 em caixa (D em guia-dados.cjs) e termina em R$ 13.350; as outras continuam daí (D2).
// (médico que recebe uns R$ 32 mil no mês; "hoje" é sempre 16/12/2026, para as fotos saírem iguais).
// Salva ferramentas/saida/guia-site/g-NN.png e guia.json (telas, onde tocar em 390 x 844 e o saldo da Hoje em cada tela).
// Depois: python3 ferramentas/paginas/guia-webp.py e gerar a página com conheca.py.
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'guia-site'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { HOJE, D, D2 } = require('./guia-dados.cjs');
const LIMPA = '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}';
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  let p; const abre = async (dados) => { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript((d) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
    Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-convite-trava': '1', 'mediplan-instalado': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-dica-pagar': '1', 'mediplan-voz-segurou': '1', 'mediplan-data-v2': JSON.stringify(d) }).forEach(([k, v]) => localStorage.setItem(k, v)); }, dados);
  p = await ctx.newPage(); await p.clock.setFixedTime(new Date(HOJE + 'T10:00:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await p.goto(s.url); await p.waitForTimeout(3500);
  await p.addStyleTag({ content: LIMPA }); };
  await abre(D);
  const telas = [], grupos = []; let g;
  // o número do caixa (Hoje e Contas) e do patrimônio de cada tela: a página faz ele contar por cima da foto
  const foto = async () => { await p.waitForTimeout(900); const i = telas.length; await p.screenshot({ path: path.join(OUT, `g-${String(i).padStart(2, '0')}.png`) });
    telas.push(await p.evaluate(() => { for (const [k, q] of [['hoje', '#hoje-saldo b'], ['contas', '[data-cx="livre"] .mono, [data-cx="livre"] b'], ['invest', '.pat-v'], ['invest', '.cl-tot > b']]) { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && /R\$/.test(x.innerText)); if (!e || document.querySelector('.dk-sheet, .sheet-backdrop')) continue;
      const g = document.createRange(); g.selectNodeContents(e); const rs = e.querySelector('.rs'); // o "R$" pequeno fica na foto: o número que conta começa depois dele
        if (rs) { const t = rs.nextSibling; if (t && t.nodeType === 3) g.setStart(t, /^\s/.test(t.data) ? 1 : 0); else g.setStartAfter(rs); } const r = g.getBoundingClientRect(), c = getComputedStyle(e); if (r.top < 60 || r.bottom > 760) continue;
      return { k, r: [r.x, r.y, r.width, r.height].map((x) => Math.round(x * 10) / 10), v: Number(e.innerText.replace(/,\d\d/, '').replace(/[^0-9−-]/g, '').replace('−', '-')), txt: e.innerText, m: rs ? 1 : 0, s: parseFloat(c.fontSize), p: c.fontWeight, c: c.color, l: c.letterSpacing, f: c.fontFamily.slice(0, 20) }; } return null; })); return i; };
  let mesma = false; // a etapa começa na mesma tela em que a outra terminou
  const grupo = async (nome, igual) => { mesma = !!igual; g = { nome, telas: [], pts: [] }; grupos.push(g); };
  const passo = async (sel, antes) => { if (mesma) { g.telas.push(telas.length - 1); mesma = false; } else g.telas.push(await foto()); if (!sel) return;
    const b = await p.evaluate((q) => { const vis = (x) => x.getClientRects().length && !x.closest('#saidas'), e = [...document.querySelectorAll(q)].find(vis); if (!e) return null; const r = e.getBoundingClientRect(); return e.dataset.dia && e.closest('.lz-dias') ? [r.x + (r.width - r.height) / 2, r.y, r.height, r.height] : [Math.max(6, r.x), r.y, Math.min(r.right, 384) - Math.max(6, r.x), r.height]; }, sel);
    if (!b) throw new Error('não achei ' + sel); g.pts.push(b.map(Math.round));
    if (antes) await antes(); else await p.evaluate((q) => [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.closest('#saidas')).click(), sel); };
  try {
    await grupo('abertura'); await irPara(p, 'inicio');
    // a Hoje um pouco rolada (30/12/2026): no visual novo o botão "Caiu na conta" fica mais embaixo, e com a tela no começo o lugar do toque
    // ficava fora da primeira tela da página no iPhone (390 x 664). Rolada, o saldo fica logo abaixo da barra e o botão no meio do celular.
    const sobe = async () => { await p.evaluate(() => scrollTo(0, 104)); await p.waitForTimeout(350); };
    for (let i = 0; i < 3; i++) { await sobe(); await passo('.hj-perg .hj-bt.v'); } await sobe(); await passo(null);
    await abre(D2); await grupo('lancar'); await irPara(p, 'calendario'); await p.waitForTimeout(700);
    await passo('.dk-novo'); await passo('[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await passo('#lancar-sheet [data-local="UPA Norte"]'); await passo('[data-turno="SN"]');
    await passo('.lz-dias [data-dia="2026-12-26"]'); await passo('.lz-dias [data-dia="2026-12-27"]'); await passo('#lz-ir'); await passo(null);
    await abre(D2); await grupo('cobrar'); await irPara(p, 'calendario'); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === 'Recebimentos').click()); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0));
    await passo('.pl-cob', async () => { await p.evaluate(() => [...document.querySelectorAll('.pl-cob')].find((x) => x.getClientRects().length).click()); await p.waitForTimeout(700); await p.evaluate(() => document.activeElement && document.activeElement.blur()); });
    await passo('#cob-enviar', async () => {}); { const [x, y, w, h] = g.pts[1], t = await p.evaluate(() => Math.round(document.querySelector('#cob-txt').getBoundingClientRect().y)); g.pts[1] = [x, t, w, y + h - t]; } // a mensagem fica acesa junto com o botão
    g.telas.push(g.telas[1]); // o WhatsApp abre fora do app: o fim da etapa fica na mensagem pronta
    await p.reload(); await p.waitForTimeout(3300); await p.addStyleTag({ content: LIMPA });
    await grupo('investir'); await irPara(p, 'inicio'); await p.evaluate(() => scrollTo(0, 0)); await passo('.dk-btn:not([data-tab])'); await passo('.dk-sheet [data-tab="investimentos"]'); await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0));
    await passo('#inv-novo'); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelector('#inv-cat').click()); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-inv-cat="Renda Fixa"]').click()); await p.waitForTimeout(500);
    // renda fixa e o nome já preenchidos; tocar no valor "digita" R$ 4.000
    await p.getByPlaceholder('Escolha ou digite o título').fill('CDB do banco'); await p.keyboard.press('Tab'); await p.waitForTimeout(400); await p.evaluate(() => document.activeElement.blur());
    await passo('.app input[placeholder="0,00"]', async () => { await p.getByPlaceholder('0,00').locator('visible=true').first().fill('400000'); await p.evaluate(() => document.activeElement.blur()); });
    await passo('#inv-salvar'); await p.waitForTimeout(700); await p.evaluate(() => scrollTo(0, 0)); await passo('.dk-btn[data-tab="inicio"]'); await p.evaluate(() => scrollTo(0, 0)); await passo(null);
  } catch (e) { console.log('ERRO', e.message); await p.screenshot({ path: OUT + '/erro.png' }); }
  fs.writeFileSync(path.join(OUT, 'guia.json'), JSON.stringify({ telas, grupos })); console.log(JSON.stringify({ telas, grupos })); await nav.close(); process.exit(0);
})();
