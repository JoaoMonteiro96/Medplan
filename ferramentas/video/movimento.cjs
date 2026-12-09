// Vídeo curto das animações do pacote de movimento (dez/2026), para o João aprovar.
// Uso: node ferramentas/video/movimento.cjs  → ferramentas/saida/movimento.mp4 (celular 412 px, dados fictícios)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const { execSync } = require('child_process');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const SAIDA = path.join(__dirname, '..', 'saida'); const TMP = path.join(SAIDA, 'video-mov'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
(async () => {
  const srv = await servidor(); const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block', recordVideo: { dir: TMP, size: { width: 412, height: 915 } } });
  const d = dadosDeTeste('completo');
  await ctx.addInitScript((d) => {
    if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear();
    localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-tema', 'claro'); localStorage.setItem('mediplan-guia', 'antigo');
    const m = new Date().toISOString().slice(0, 7); localStorage.setItem('mediplan-resumo-visto', m); localStorage.setItem('mediplan-retro-visto', m.slice(0, 4));
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
  }, d);
  // bolinha que mostra onde o dedo toca
  await ctx.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.id = 'dedo'; b.style.cssText = 'position:fixed;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:rgba(15,23,42,.22);border:2px solid rgba(255,255,255,.85);pointer-events:none;z-index:99999;opacity:0;transition:opacity .15s,transform .15s;transform:scale(.7)'; document.body.appendChild(b);
    const mostra = (x, y) => { b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.opacity = '1'; b.style.transform = 'scale(1)'; };
    addEventListener('pointerdown', (e) => mostra(e.clientX, e.clientY), true); addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') mostra(e.clientX, e.clientY); }, true);
    addEventListener('pointerup', () => { b.style.opacity = '0'; b.style.transform = 'scale(.7)'; }, true); }); });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(srv.url); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
  const toque = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(90); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const arrasta = async (x, y1, y2, passos = 14, ms = 22) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y1 }] }); for (let i = 1; i <= passos; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y1 + ((y2 - y1) * i) / passos }] }); await p.waitForTimeout(ms); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const centro = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const tocaEm = async (sel) => { const c = await centro(sel); if (c) await toque(c.x, c.y); return !!c; };
  await p.waitForTimeout(1200);
  // 1) Ajuda: abre e fecha arrastando a alça para baixo
  await tocaEm('.tb-ajuda'); await p.waitForTimeout(1300);
  let h = await centro('.sheet.aj .sheet-handle'); if (h) await arrasta(h.x, h.y, h.y + 420, 16, 24); await p.waitForTimeout(1200);
  // 2) abre de novo e fecha tocando fora: desce em vez de sumir
  await tocaEm('.tb-ajuda'); await p.waitForTimeout(1300); await toque(206, 60); await p.waitForTimeout(1200);
  // 3) arrastar só um pouco: a janela volta para o lugar
  await tocaEm('.tb-ajuda'); await p.waitForTimeout(1100); h = await centro('.sheet.aj .sheet-handle'); if (h) await arrasta(h.x, h.y, h.y + 90, 8, 30); await p.waitForTimeout(900);
  await toque(206, 60); await p.waitForTimeout(1000);
  // 4) Contas: Paguei → aviso com a barrinha do tempo → Desfazer → o aviso sai descendo
  await p.evaluate(() => { const b = [...document.querySelectorAll('.dock .dk-btn[data-tab="despesas"]')].find((x) => x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(1400);
  const pg = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Paguei$/.test(x.textContent.trim())); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (pg) { await p.waitForTimeout(500); await toque(pg.x, pg.y); } await p.waitForTimeout(2600);
  const dz = await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (dz) await toque(dz.x, dz.y); await p.waitForTimeout(1500);
  // 5) Impostos: gaveta que abre e fecha deslizando
  await tocaEm('button[aria-label="Mais seções"]'); await p.waitForTimeout(900); await tocaEm('.dk-item[data-tab="contabilidade"]'); await p.waitForTimeout(1800);
  const gv = await p.evaluate(() => { const b = document.querySelector('[data-dgv="ct-formas"] .dgv-h'); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (gv) { await p.waitForTimeout(700); await toque(gv.x, gv.y); await p.waitForTimeout(1600); const g2 = await centro('[data-dgv="ct-formas"] .dgv-h'); await toque(g2.x, g2.y); await p.waitForTimeout(1300); }
  await p.waitForTimeout(400);
  const vid = await p.video().path(); await ctx.close(); await nav.close(); srv.fechar();
  const out = path.join(SAIDA, 'movimento.mp4');
  execSync(`ffmpeg -y -loglevel error -i "${vid}" -vf "fps=30,scale=412:-2" -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart "${out}"`);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('Vídeo:', out, { ajuda: !!h, paguei: !!pg, desfazer: !!dz, gaveta: !!gv });
})().catch((e) => { console.error(e); process.exit(1); });
