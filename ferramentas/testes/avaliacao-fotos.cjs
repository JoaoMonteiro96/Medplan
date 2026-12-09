// Fotos do acabamento da avaliação (09/12/2026): convites da Hoje em linha fina, telas vazias de Investimentos,
// selo das guias em Impostos e a tela Importar. Uso: node ferramentas/testes/avaliacao-fotos.cjs [pasta]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { servidor, abrirApp } = require('../comum.cjs');
const irPara = async (p, a) => {
  const ok = await p.evaluate((a) => { const b = [...document.querySelectorAll(`.dock .dk-btn[data-tab="${a}"], .dsb-i[data-tab="${a}"]`)].find((x) => x.offsetParent); if (b) { b.click(); return true; } return false; }, a);
  if (!ok) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(400); await p.evaluate((a) => { const b = document.querySelector(`.dk-item[data-tab="${a}"]`); if (b) b.click(); }, a); }
  await p.waitForTimeout(1200);
};
const SAIDA = path.join(__dirname, '..', 'saida', 'avaliacao2', process.argv[2] || 'depois'); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const srv = await servidor(); const nav = await chromium.launch(); const erros = [];
  const sub = async (p, txt) => { await p.evaluate((t) => { const b = [...document.querySelectorAll('.subtab, .seg-btn, [role="tab"]')].find((x) => x.offsetParent && x.textContent.trim() === t); if (b) b.click(); }, txt); await p.waitForTimeout(700); };
  for (const [largura, altura] of [[412, 915], [1440, 900]]) {
    const cel = largura < 721;
    const { ctx, p, erros: e1 } = await abrirApp(nav, srv.url, { largura, altura, escala: cel ? 2 : 1 });
    const foto = async (n, cheia) => p.screenshot({ path: path.join(SAIDA, `${n}-${largura}.png`), fullPage: !!cheia });
    await p.waitForTimeout(600);
    await p.evaluate(() => { const e = document.querySelector('#lembrete-carteira, #convite-lembrete'); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300);
    await foto('hoje-convite');
    await irPara(p, 'contabilidade'); await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 0)); await foto('impostos');
    await irPara(p, 'importar'); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await foto('importar', true);
    // carteira vazia
    const base = p.url().split('?')[0];
    await p.goto(base + 'manifest.json'); await p.waitForTimeout(300); // fecha o app antes (ele grava os dados ao sair)
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mediplan-data-v2')); d.investments = []; localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); });
    await p.goto(base); await p.waitForTimeout(3500); await p.addStyleTag({ content: '#splash{display:none!important}' });
    await irPara(p, 'investimentos'); await p.waitForTimeout(1000);
    for (const [aba, n] of [['Ativos', 'vazio-ativos'], ['Vendas', 'vazio-vendas'], ['Dividendos', 'vazio-dividendos']]) {
      await sub(p, aba); await p.evaluate(() => { const e = document.querySelector('.vz'); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await foto(n);
    }
    erros.push(...e1); await ctx.close();
  }
  await nav.close(); srv.fechar(); console.log('Fotos em', SAIDA, erros.length ? erros : 'sem erros');
})().catch((e) => { console.error(e); process.exit(1); });
