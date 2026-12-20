// Sallos Voice gravando pelo botão do app (19/12/2026): no iPhone com o Sallos aberto pelo ícone a escuta do navegador não
// funciona; o botão grava o áudio, para sozinho quando a pessoa termina de falar e manda para o servidor virar texto.
// Simulação: microfone de mentira do Chromium tocando um arquivo (silêncio, 1,5 s de som, silêncio) e servidor de mentira
// (window.__sallosVozAudio). Não é um iPhone: falta conferir no aparelho. `fotos` salva em ferramentas/saida.
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const { servidor, dadosDeTeste } = require('../comum.cjs');
const OUT = path.join(__dirname, '..', 'saida'), FOTOS = process.argv.includes('fotos');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
// arquivo de som: 0,6 s de silêncio, 1,5 s de tom, 8 s de silêncio (ou só silêncio)
function wav(arq, comSom) {
  const taxa = 16000, n = taxa * 10, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / taxa; b.writeInt16LE(comSom && t > 0.6 && t < 2.1 ? Math.round(Math.sin(2 * Math.PI * 300 * t) * 12000) : 0, 44 + i * 2); }
  fs.writeFileSync(arq, b);
}
async function abrir(nav, url, { hook = true, instalado = true } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Bahia', serviceWorkers: 'block', permissions: ['microphone'] });
  await ctx.addInitScript(([d, inst, hook]) => {
    Object.defineProperty(navigator, 'standalone', { get: () => inst, configurable: true });
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__escuta = (window.__escuta || 0) + 1; } stop() { this.onend && this.onend(); } abort() {} };
    if (hook) window.__sallosVozAudio = async (blob) => { window.__audio = { tam: blob.size, tipo: blob.type, n: ((window.__audio || {}).n || 0) + 1 }; return window.__respAudio === undefined ? { texto: 'Peguei um plantão SN na UPA Norte amanhã' } : window.__respAudio; };
    if (sessionStorage.getItem('teste')) return; sessionStorage.setItem('teste', '1'); localStorage.clear();
    localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-instalado', '1');
    localStorage.setItem('mediplan-data-v2', JSON.stringify(d));
  }, [dadosDeTeste('completo'), instalado, hook]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.route(/^https?:\/\/(?!localhost|127)/, (r) => r.abort());
  await p.goto(url); await p.waitForTimeout(2400); await p.addStyleTag({ content: '#splash{display:none!important}' });
  return { ctx, p, erros };
}
const abrirVoz = async (p) => { await p.click('button[aria-label="Novo lançamento"]'); await p.waitForSelector('#add-falar', { timeout: 8000 }); await p.click('#add-falar'); await p.waitForSelector('#voz-sheet', { timeout: 10000 }); await p.waitForTimeout(500); };
const estado = (p) => p.evaluate(() => ({ ouvindo: !!document.querySelector('#voz-ouvindo'), ditar: !!document.querySelector('#voz-ditar'), foco: (document.activeElement || {}).id || '', txt: (document.querySelector('#voz-txt') || {}).value || '', erro: (document.querySelector('#voz-erro') || {}).textContent || '', confirma: [...document.querySelectorAll('#voz-sheet button')].some((b) => /^Confirmar/.test(b.textContent.trim())), audio: window.__audio || null, escuta: window.__escuta || 0 }));

(async () => {
  const s = await servidor(); const falhas = []; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-'));
  const somArq = path.join(tmp, 'fala.wav'), mudoArq = path.join(tmp, 'mudo.wav'); wav(somArq, true); wav(mudoArq, false);
  const nav = (arq) => chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${arq}%noloop`, '--autoplay-policy=no-user-gesture-required'] });

  // 1) iPhone pelo ícone: um toque, fala, para sozinho e vai para a confirmação. Nada de teclado.
  let n = await nav(somArq); let { ctx, p, erros } = await abrir(n, s.url);
  await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(700);
  let e = await estado(p);
  if (!e.ouvindo) falhas.push('1: depois do toque devia mostrar "Ouvindo…"');
  if (e.ditar || e.foco === 'voz-txt') falhas.push('1: não pode pedir o microfone do teclado nem abrir o teclado: ' + JSON.stringify({ ditar: e.ditar, foco: e.foco }));
  if (e.escuta) falhas.push('1: usou a escuta do navegador no app do ícone');
  if (FOTOS) await p.screenshot({ path: path.join(OUT, 'voz-audio-ouvindo.png') });
  await p.waitForFunction(() => !document.querySelector('#voz-ouvindo'), null, { timeout: 9000 }).catch(() => falhas.push('1: não parou sozinho depois do silêncio'));
  await p.waitForTimeout(900); e = await estado(p);
  if (!e.audio || e.audio.tam < 600 || !/^audio\//.test(e.audio.tipo)) falhas.push('1: áudio não foi mandado: ' + JSON.stringify(e.audio));
  if (!/UPA Norte/.test(e.txt)) falhas.push('1: o texto ouvido não foi para o campo: ' + e.txt);
  if (!e.confirma) falhas.push('1: não chegou na confirmação');
  if (e.erro) falhas.push('1: erro na tela: ' + e.erro);
  if (FOTOS) await p.screenshot({ path: path.join(OUT, 'voz-audio-confirma.png') });
  if (erros.length) falhas.push('1: ' + erros.join(' | '));
  await ctx.close();

  // 2) tocar de novo para na hora (sem esperar o silêncio) e manda
  ({ ctx, p, erros } = await abrir(n, s.url));
  await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(1500); await p.click('#voz-mic'); await p.waitForTimeout(1200);
  e = await estado(p);
  if (e.ouvindo || !e.audio || !e.confirma) falhas.push('2: tocar de novo devia parar e mandar: ' + JSON.stringify(e));
  // áudio que o servidor não entendeu: avisa, sem travar
  await p.evaluate(() => { window.__respAudio = { texto: '' }; const b = document.querySelector('#voz-outra'); if (b) b.click(); }); await p.waitForTimeout(300);
  await p.click('#voz-mic'); await p.waitForTimeout(1300); await p.click('#voz-mic'); await p.waitForTimeout(1200);
  e = await estado(p); if (!/Não entendi o áudio/.test(e.erro)) falhas.push('2: áudio não entendido devia avisar: ' + JSON.stringify(e.erro));
  // fechar a janela gravando solta o microfone (não manda nada)
  await p.evaluate(() => { window.__respAudio = undefined; window.__audio = null; }); await p.click('#voz-mic'); await p.waitForTimeout(600);
  await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  e = await p.evaluate(() => ({ aberta: !!document.querySelector('#voz-sheet'), audio: window.__audio }));
  if (e.aberta || e.audio) falhas.push('2: fechar gravando: ' + JSON.stringify(e));
  if (erros.length) falhas.push('2: ' + erros.join(' | '));
  await ctx.close(); await n.close();

  // 3) ninguém falou: desiste em 7 s com "Não ouvi" e não manda nada
  n = await nav(mudoArq); ({ ctx, p, erros } = await abrir(n, s.url));
  await abrirVoz(p); await p.click('#voz-mic');
  await p.waitForFunction(() => !!document.querySelector('#voz-erro'), null, { timeout: 11000 }).catch(() => falhas.push('3: sem fala devia desistir sozinho'));
  e = await estado(p); if (!/Não ouvi/.test(e.erro) || e.audio) falhas.push('3: ' + JSON.stringify({ erro: e.erro, audio: e.audio }));
  if (erros.length) falhas.push('3: ' + erros.join(' | '));
  await ctx.close();
  // 4) sem a conta aberta (e sem servidor de mentira): continua o microfone do teclado, como antes
  ({ ctx, p, erros } = await abrir(n, s.url, { hook: false }));
  await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(400);
  e = await estado(p); if (!e.ditar || e.ouvindo) falhas.push('4: sem conta devia cair no microfone do teclado: ' + JSON.stringify(e));
  await ctx.close();
  // 5) Safari do iPhone (fora do ícone): a escuta do navegador continua sendo usada
  ({ ctx, p, erros } = await abrir(n, s.url, { instalado: false }));
  await abrirVoz(p); await p.click('#voz-mic'); await p.waitForTimeout(400);
  e = await estado(p); if (!e.escuta || e.audio) falhas.push('5: no Safari devia usar a escuta do navegador: ' + JSON.stringify(e));
  await ctx.close(); await n.close();
  s.fechar(); fs.rmSync(tmp, { recursive: true, force: true });
  if (falhas.length) { console.log('FALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('Tudo certo');
})();
