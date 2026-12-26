// Rascunho editável da /conheca (ferramentas/paginas/rascunho.py), aberto direto do arquivo, como a pessoa vai abrir.
// Uso: node ferramentas/testes/rascunho.cjs [pasta para as fotos]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const RAIZ = path.join(__dirname, '../..'), PY = path.join(RAIZ, 'ferramentas/paginas/rascunho.py');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'rascunho-')), fotos = process.argv[2];
let falhas = 0; const ok = (c, m) => { if (!c) { falhas++; console.log('FALHOU', m); } };
(async () => {
  const arq = path.join(T, 'pagina-sallos.html'); execFileSync('python3', [PY, 'fazer', arq]);
  const b = await chromium.launch();
  const abre = async (f, vp = { width: 1440, height: 900 }) => {
    const c = await b.newContext({ viewport: vp, acceptDownloads: true, reducedMotion: 'reduce', deviceScaleFactor: fotos ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(5000);
    p.erros = []; p.fora = []; p.on('pageerror', (e) => p.erros.push(e.message)); p.on('request', (r) => { if (/^https?:/.test(r.url())) p.fora.push(r.url()); });
    p.on('dialog', (d) => d.accept()); await p.goto('file://' + f); await p.waitForTimeout(500); return p;
  };
  const bt = (p, a) => p.locator(`#ed [data-a=${a}]`).click();
  const p = await abre(arq);
  ok(await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 20px Gabarito') && [...document.images].every((i) => i.src.startsWith('data:')); }), 'letras e imagens dentro do arquivo');
  // texto: abertura (com negrito ao lado), aba e pergunta
  await p.locator('h1').click(); await p.locator('#ed #texto').fill('Seu plantão vira dinheiro na data certa.');
  ok((await p.locator('h1').innerText()) === 'Seu plantão vira dinheiro na data certa.', 'título trocado na hora');
  if (fotos) await p.screenshot({ path: path.join(fotos, 'ras-texto.png') });
  await p.locator('.h .s b').click(); await p.locator('#ed #texto').fill('Cada hospital, uma data <teste>');
  ok((await p.locator('.h .s').innerText()).includes('O Sallos mostra sua escala'), 'o resto da frase ficou');
  await p.locator('#agenda h3').click(); await p.locator('#ed #texto').fill('Sua escala num lugar só.'); ok((await p.locator('#agenda h3').innerText()) === 'Sua escala num lugar só.', 'título de uma das três telas');
  await p.locator('.faq summary').first().click(); await p.locator('#ed #texto').fill('Quanto custa?');
  ok(await p.locator('.faq details').first().evaluate((d) => d.open), 'respostas abertas para editar');
  await p.locator('#fim').click(); await p.locator('#ed #texto').fill('Veja quem te deve.'); await p.keyboard.press('Escape');
  ok((await p.locator('#fim').innerText()) === 'Veja quem te deve.', 'convite final trocado');
  // partes, cor, imagem, recado
  await bt(p, 'partes'); await p.locator('#ed [aria-label^="Subir: E ele ainda"]').click(); await p.locator('#ed [aria-label^="Subir: E ele ainda"]').click(); await p.locator('#ed li', { hasText: 'A gente criou' }).getByText('Esconder').click();
  const ordem = () => p.$$eval('main > section', (l) => l.filter((s) => s.offsetHeight).map((s) => s.querySelector('h2').textContent.slice(0, 12)));
  const o1 = await ordem(); ok(o1.findIndex((x) => x.startsWith('E ele ainda ')) < o1.findIndex((x) => x.startsWith('Com o Sallos')) && !o1.some((x) => x.startsWith('A gente crio')), 'ordem e parte escondida: ' + o1);
  if (fotos) await p.screenshot({ path: path.join(fotos, 'ras-partes.png') });
  await bt(p, 'cores'); await p.locator('#ed #cor-verde').fill('#77cc88'); ok(await p.locator('#ed .av').isVisible(), 'avisa letra difícil de ler');
  await p.locator('#ed #cor-verde').fill('#0b5c8a'); ok(!(await p.locator('#ed .av').isVisible()), 'cor boa sem aviso');
  ok((await p.locator('.bag .gr svg').first().evaluate((x) => getComputedStyle(x).backgroundColor)) === 'rgb(11, 92, 138)', 'cor nova na página');
  await p.keyboard.press('Escape'); await p.evaluate(() => scrollTo(0, 0)); await p.locator('#trio .cel img[data-f=p-agenda]').click(); await p.locator('#ed #arquivo').setInputFiles(path.join(RAIZ, 'conheca/img/compartilhar.jpg')); await p.waitForTimeout(500);
  ok((await p.evaluate(() => Object.keys(window.__rascunho.estado().g))).join() === 'p-agenda', 'imagem trocada');
  await bt(p, 'recado'); await p.locator('#ed #recado').fill('Teste de recado</script>');
  // desfazer: o recado e depois a imagem
  await bt(p, 'desf'); await bt(p, 'desf'); ok(await p.evaluate(() => !window.__rascunho.estado().r && !window.__rascunho.estado().g['p-agenda']), 'desfazer');
  await bt(p, 'recado'); await p.locator('#ed #recado').fill('Teste de recado</script>');
  // celular e pronto
  await bt(p, 'cel'); const f = p.frameLocator('#ed iframe'); ok((await f.locator('h1').innerText()) === 'Seu plantão vira dinheiro na data certa.' && (await f.locator('#ed').count()) === 0, 'prévia no celular');
  if (fotos) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(fotos, 'ras-celular.png') }); }
  await bt(p, 'ver'); ok(!(await p.locator('.faq details').first().evaluate((d) => d.open)), 'pronto: perguntas fechadas'); await p.locator('.faq summary').nth(1).click(); ok(await p.locator('.faq details').nth(1).evaluate((d) => d.open), 'pronto: pergunta abre'); await bt(p, 'ver');
  await bt(p, 'lista'); ok((await p.locator('#ed .j li').count()) === 9, 'lista de mudanças: ' + (await p.locator('#ed .j li').count()));
  const [dl] = await Promise.all([p.waitForEvent('download'), bt(p, 'salvar')]); const novo = path.join(T, dl.suggestedFilename()); await dl.saveAs(novo);
  ok(!p.erros.length, 'sem erro: ' + p.erros); ok(!p.fora.length, 'nada pedido à internet: ' + p.fora);
  // reabrir o arquivo salvo em outro computador e salvar de novo
  const r = await abre(novo, { width: 390, height: 844 });
  ok((await r.locator('h1').innerText()) === 'Seu plantão vira dinheiro na data certa.' && (await r.locator('.h .s b').innerText()) === 'Cada hospital, uma data <teste>', 'arquivo salvo reabre com as mudanças');
  ok((await r.evaluate(() => document.querySelectorAll('#ed').length)) === 1 && !r.erros.length, 'um só modo de edição ' + r.erros);
  ok((await r.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'celular sem sair da tela');
  const l = execFileSync('python3', ['-I', PY, 'ler', novo]).toString();
  ok(['para: Quanto custa?', 'cor verde -> #0B5C8A', 'Teste de recado</script>'].every((x) => l.includes(x)) && !l.includes('ATENÇÃO'), 'leitura da volta:\n' + l);
  // sem mudar nada, é igual à página do site
  const z = await abre(arq); await bt(z, 'ver'); const txt = () => document.querySelector('main').innerText;
  const s = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage(); await s.goto('file://' + path.join(RAIZ, 'conheca/index.html')); await s.waitForTimeout(400); await s.evaluate(() => document.querySelectorAll('.eco').forEach((x) => x.remove())); // vizinhos repetidos só do site
  ok((await z.evaluate(txt)) === (await s.evaluate(txt)), 'mesmos textos do site');
  if (fotos) await z.screenshot({ path: path.join(fotos, 'ras-pronto.png') });
  await b.close(); fs.rmSync(T, { recursive: true }); console.log(falhas ? falhas + ' falhas' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})();
