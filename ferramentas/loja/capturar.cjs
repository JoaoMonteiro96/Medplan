// As telas que entram nas imagens da loja do Google (ferramentas/loja/montar.cjs). O mesmo médico inventado da /conheca (guia-dados.cjs).
// Salva ferramentas/saida/loja/*.png. Uso: node ferramentas/loja/capturar.cjs [só estas telas, separadas por vírgula]
process.env.TZ = 'America/Bahia';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const { servidor, irPara } = require('../comum.cjs');
const { HOJE, D, D2 } = require('../paginas/guia-dados.cjs');
const OUT = path.join(__dirname, '..', 'saida', 'loja'), SO = (process.argv[2] || '').split(',').filter(Boolean); fs.mkdirSync(OUT, { recursive: true });
const FIXO = { 'mediplan-cloud-skip': '1', 'mediplan-uso-off': '1', 'mediplan-guia': 'antigo', 'mediplan-tema': 'claro', 'mediplan-instalado': '1', 'mediplan-convite-lembrete': '1', 'mediplan-convite-colega': '1', 'mediplan-convite-trava': '1', 'mediplan-lembrete-carteira': '2026-12', 'mediplan-resumo-visto': '2026-11', 'mediplan-retro-visto': '2026', 'mediplan-dica-pagar': '1', 'mediplan-voz-segurou': '1' };
(async () => {
  const s = await servidor(), nav = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
  const abre = async (dados) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block' });
    await ctx.addInitScript((m) => { if (sessionStorage.getItem('t')) return; sessionStorage.setItem('t', '1'); localStorage.clear(); Object.entries(m).forEach(([k, v]) => localStorage.setItem(k, v)); }, { ...FIXO, 'mediplan-data-v2': JSON.stringify(dados) });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERRO na página', e.message)); await p.clock.setFixedTime(new Date(HOJE + 'T09:12:00-03:00')); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(s.url); await p.waitForTimeout(3000);
    await p.addStyleTag({ content: '#splash,.aviso{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}*{scrollbar-width:none!important}' }); return p; };
  const aba = async (p, t) => { if (!await p.$(`.dock .dk-btn[data-tab="${t}"]`)) { await p.click('button[aria-label="Mais seções"]'); await p.waitForTimeout(500); await p.click(`.dk-sheet [data-tab="${t}"]`); await p.waitForTimeout(1500); } else await irPara(p, t); await p.evaluate(() => scrollTo(0, 0)); };
  const T = {
    agenda: async () => { const p = await abre(D); await aba(p, 'calendario'); return p; },
    lancar: async () => { const p = await abre(D2); await p.click('.dk-novo'); await p.waitForTimeout(500); await p.click('[data-add="plantao"]'); await p.waitForSelector('#lancar-sheet'); await p.waitForTimeout(500); await p.click('#lancar-sheet [data-local="UPA Norte"]'); await p.click('[data-turno="SN"]');
      const d = await p.evaluate(() => [...document.querySelectorAll('.lz-dias [data-dia]')].map((x) => x.dataset.dia).find((x) => x.endsWith('-21') || x.endsWith('-23'))); await p.click(`[data-dia="${d}"]`); await p.waitForTimeout(300); const r = await p.$('[data-grupo="rep"] [data-v="1"]'); if (r) await r.click(); return p; },
    deve: async () => { const p = await abre(D); await aba(p, 'deve'); return p; },
    cobrar: async () => { const p = await abre(D); await aba(p, 'deve'); await p.evaluate(() => { const l = [...document.querySelectorAll('#qdt-lista button')].find((x) => /Girassol/.test(x.textContent)); if (l) l.click(); }); await p.waitForTimeout(500); await p.evaluate(() => [...document.querySelectorAll('.qdt-cobrar')].find((x) => x.offsetParent).click()); await p.waitForTimeout(700); return p; },
    hoje: async () => abre(D2),
    contas: async () => { const p = await abre(D2); await aba(p, 'despesas'); return p; },
    voz: async () => { const p = await abre(D2); await p.waitForFunction(() => window.__voz, null, { timeout: 8000 }).catch(() => {}); await p.click('.dk-novo'); await p.waitForTimeout(500); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet'); await p.waitForTimeout(400); await p.fill('#voz-txt', 'faço SD toda segunda na UPA Norte e SN quinzenal na sexta no Hospital Central'); await p.click('#voz-entender'); await p.waitForTimeout(1200); return p; },
    invest: async () => { const p = await abre(D2); await aba(p, 'investimentos'); return p; },
  };
  const q = Object.keys(T).filter((k) => !SO.length || SO.includes(k));
  const um = async (k) => { try { const p = await T[k](); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, k + '.png') }); console.log('ok', k); } catch (e) { console.log('ERRO', k, e.message.split('\n')[0]); } };
  for (let i = 0; i < q.length; i += 4) await Promise.all(q.slice(i, i + 4).map(um)); // quatro por vez
  await nav.close(); process.exit(0);
})();
