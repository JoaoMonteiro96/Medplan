process.env.TZ = "America/Bahia";
// Fold aberto e tablet pequeno (30/12/2026, print do João no Fold aberto): entre 600 e 1099 px
// o mês aparecia duas vezes no topo ("Dezembro 2026 Dezembro"), dois cartões de Contas e as
// Configurações ficavam mais estreitos que o resto e os anéis da Hoje deixavam metade do cartão vazia.
// Confere, em cada tela: nada sai para o lado, o mês aparece uma vez só e os cartões têm a mesma largura.
// Confere também a classe "so-leitor" (texto só para leitor de tela): uma chave sobrando no CSS
// desligou essa regra e o botão "Novo" de Investimentos saiu escrito "Novo investimento".
// Aceita "fotos" (salva em ferramentas/saida/fold-aberto).
const fs = require('fs');
const { chromium } = require('playwright');
const { servidor, abrirApp, sobra } = require('../comum.cjs');
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  const ok = (c, m) => { if (!c) falhas.push(m); };
  const fotos = process.argv.includes('fotos');
  if (fotos) fs.mkdirSync('ferramentas/saida/fold-aberto', { recursive: true });
  const telas = ['inicio', 'calendario', 'despesas', 'investimentos', 'metas', 'deve', 'contabilidade', 'importar'];

  for (const largura of [600, 690, 716, 768, 1024]) {
    const { ctx, p, erros } = await abrirApp(nav, s.url, { largura, altura: 900 });
    const ir = async (a) => {
      const achou = await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .ns-tab[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) b.click(); return !!b; }, a);
      if (!achou) {
        const mais = await p.evaluate(() => { const b = document.querySelector('button[aria-label="Mais seções"]'); return !!(b && b.offsetParent); });
        if (!mais) return false; // no tablet (721 a 1099) a faixa de cima não tem todas as telas
        await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-sheet [data-tab="${a}"]`); if (b) b.click(); }, a);
      }
      await p.waitForTimeout(900); return true;
    };
    for (const a of telas) {
      if (!(await ir(a))) continue;
      const r = await p.evaluate(() => {
        const W = innerWidth;
        const meses = [...document.querySelectorAll('.month-pill .mp-open span')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.textContent.trim());
        const cartoes = [...document.querySelectorAll('.page .card, .page .hj-resto')].filter((c) => c.offsetParent && !c.parentElement.closest('.card, .hj-resto') && !c.closest('.bp-linha') && c.getBoundingClientRect().width > W * 0.6).map((c) => Math.round(c.getBoundingClientRect().right));
        return { meses, bordas: [...new Set(cartoes)] };
      });
      ok(await sobra(p) <= 1, `${largura} ${a}: a tela sai para o lado`);
      ok(r.meses.length === 1, `${largura} ${a}: o mês devia aparecer uma vez só no topo: ${r.meses.join(' | ')}`);
      ok(r.bordas.length <= 1, `${largura} ${a}: cartões com larguras diferentes (bordas da direita em ${r.bordas.join(', ')})`);
      if (a === 'inicio') {
        const an = await p.evaluate(() => { const c = document.querySelector('#hoje-novo .hj-aneis-c'), pai = c && c.parentElement; if (!c) return null; const st = getComputedStyle(pai); return { c: c.getBoundingClientRect().width, pai: pai.getBoundingClientRect().width - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) }; });
        ok(an && an.c >= an.pai - 2, `${largura}: os anéis da Hoje deviam usar a largura do cartão (${an && Math.round(an.c)} de ${an && Math.round(an.pai)})`);
      }
      if (a === 'despesas' && largura > 720) { // no tablet a tabela de Contas escondia o nome da conta (coluna com largura zero)
        const nome = await p.evaluate(() => { const t = [...document.querySelectorAll('.xl-row:not(.xl-head) .xl-title')].find((x) => x.offsetParent); return t ? t.getBoundingClientRect().width : -1; });
        ok(nome === -1 || nome >= 60, `${largura}: o nome da conta ficou sem espaço na tabela de Contas (${Math.round(nome)} px)`);
      }
      if (a === 'investimentos' && largura <= 720) {
        const v = await p.evaluate(() => { const i = document.querySelector('.inv-novo-cel .so-leitor'); return i ? i.getBoundingClientRect().width : -1; });
        ok(v >= 0 && v <= 1, `${largura}: o botão de Investimentos devia mostrar só "Novo" (a regra so-leitor não está valendo: ${v})`);
      }
      if (fotos) await p.screenshot({ path: `ferramentas/saida/fold-aberto/${largura}-${a}.png` });
    }
    // Configurações: a lista ocupa a tela (até 720) ou fica no meio (tablet)
    await p.evaluate(() => { const b = document.querySelector('.topwrap button[aria-label*="onfig"]'); if (b) b.click(); }); await p.waitForTimeout(900);
    const cf = await p.evaluate(() => { const c = document.querySelector('.cfg'); if (!c) return null; const b = c.getBoundingClientRect(); return { e: Math.round(b.left), d: Math.round(innerWidth - b.right) }; });
    ok(cf && Math.abs(cf.e - cf.d) <= 2, `${largura}: Configurações devia ficar com a mesma margem dos dois lados (${cf && cf.e} e ${cf && cf.d})`);
    ok(await sobra(p) <= 1, `${largura} configurações: a tela sai para o lado`);
    if (fotos) await p.screenshot({ path: `ferramentas/saida/fold-aberto/${largura}-config.png` });
    ok(!erros.length, `${largura}: erro na tela: ${erros.join(' | ')}`);
    await ctx.close();
  }
  await nav.close(); s.fechar();
  if (falhas.length) { console.log('FALHAS:\n' + falhas.join('\n')); process.exit(1); }
  console.log('Tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });
