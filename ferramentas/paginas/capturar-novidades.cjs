process.env.TZ = "America/Bahia"; // mesmo relógio do navegador (depois das 21h de Brasília a máquina já está no dia seguinte)
// Fotos das novidades para a página /conheca (15/12/2026), com dados fictícios:
//   conheca/img/n-voz.jpg     Sallos Voice: a escala inteira numa frase, pronta para confirmar
//   conheca/img/n-semana.jpg  Sua semana: o resumo da IA (texto de exemplo, sem chamar a IA)
//   conheca/img/pc-ano.jpg    Visão do ano no computador
// Uso: node ferramentas/paginas/capturar-novidades.cjs
const path = require('path');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const DEST = path.join(__dirname, '..', '..', 'conheca', 'img');
const CSS = '#splash{display:none!important} .aviso{display:none!important} *{scrollbar-width:none!important} *,*::before,*::after{animation:none!important;transition:none!important}';
const prep = (d) => ([d]) => {
  if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear();
  const mk = new Date().toISOString().slice(0, 7);
  Object.entries({ 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-lembrete-carteira': mk, 'mediplan-resumo-visto': (() => { const a = new Date(); a.setDate(1); a.setMonth(a.getMonth() - 1); return a.toISOString().slice(0, 7); })(), 'mediplan-retro-visto': String(new Date().getFullYear()), 'mediplan-instalado': '1' }).forEach(([k, v]) => localStorage.setItem(k, v));
  localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
};
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const d = dadosDeTeste('completo');
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await ctx.addInitScript(prep(d), [d]);
  const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(s.url); await p.waitForTimeout(2800); await p.addStyleTag({ content: CSS });
  const foto = async (nome) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(DEST, nome + '.jpg'), type: 'jpeg', quality: 88 }); console.log('ok', nome); };
  // Voice: a escala inteira numa frase (lida pelas regras do aparelho, sem IA)
  await p.waitForFunction(() => window.__voz, null, { timeout: 15000 }).catch(() => {});
  await p.locator('button[aria-label="Novo lançamento"]:visible').first().click(); await p.waitForTimeout(500);
  await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 8000 }); await p.waitForTimeout(400);
  await p.fill('#voz-txt', 'faço SD quinzenal na UPA Norte a partir de segunda e SN toda sexta no Hospital Central');
  await p.click('#voz-entender'); await p.waitForTimeout(1200);
  await foto('n-voz');
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.querySelector('.sheet-backdrop'); if (b) b.click(); }); await p.waitForTimeout(500);
  // Sua semana: o parágrafo da IA é um texto de exemplo
  await p.evaluate(() => { localStorage.removeItem('mediplan-semana-ia'); window.__sallosSemanaIA = async () => 'O mês fecha com folga: o que ainda vai cair cobre as contas que faltam. O ponto de atenção são os R$ 2.720 que já passaram do dia: vale cobrar esta semana. A próxima semana vem mais puxada, com 5 turnos.'; });
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.click('#hoje-semana').catch(() => console.log('faltou #hoje-semana')); await p.waitForTimeout(1800);
  await foto('n-semana');
  // Computador: Visão do ano
  const pc = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
  await pc.addInitScript(prep(d), [d]);
  const q = await pc.newPage(); await q.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await q.goto(s.url); await q.waitForTimeout(2800); await q.addStyleTag({ content: CSS });
  await q.evaluate(() => { const b = document.querySelector('.dsb-i[data-tab="ano"]'); if (b) b.click(); }); await q.waitForTimeout(1500);
  await q.screenshot({ path: path.join(DEST, 'pc-ano.jpg'), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1440, height: 640 } }); console.log('ok pc-ano');
  await nav.close(); s.fechar();
})();
