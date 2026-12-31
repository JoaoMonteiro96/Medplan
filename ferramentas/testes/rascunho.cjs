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
  // texto: abertura (cada linha do título é um texto, porque a quebra é desenhada), a folha da parte 4 e pergunta
  const L1 = 'h1 .f1 .l >> nth=0';
  await p.locator(L1).click(); await p.locator('#ed #texto').fill('Cada plantão');
  ok((await p.locator(L1).innerText()) === 'Cada plantão' && (await p.locator('h1').innerText()).replace(/\s+/g, ' ') === 'Cada plantão paga num dia. O boleto não espera.', 'título trocado na hora');
  if (fotos) await p.screenshot({ path: path.join(fotos, 'ras-texto.png') });
  await p.locator('.ab .s').click(); await p.locator('#ed #texto').fill('Cada hospital, uma data <teste>');
  const H3 = '#telas .cfo h3'; // a pergunta do celular com a tela do calendário (as da folha levam o total ao lado)
  await p.locator(H3).click(); await p.locator('#ed #texto').fill('Sua escala num lugar só.'); ok((await p.locator(H3).innerText()) === 'Sua escala num lugar só.', 'título de uma das três perguntas (a do calendário)');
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
  // o verde do app só aparece nos botões de dentro do teste: o teste anda dentro do rascunho (três toques) e o botão do fim já vem na cor nova
  await p.keyboard.press('Escape'); await p.locator('#gt').scrollIntoViewIfNeeded();
  for (let i = 0; i < 3; i++) { await p.waitForTimeout(450); await p.locator('#ga').click(); } await p.locator('#gb button').first().waitFor();
  ok((await p.locator('#gb button').first().evaluate((x) => getComputedStyle(x).backgroundColor)) === 'rgb(11, 92, 138)', 'cor nova na página (botão do teste)');
  // as telas do teste ficam presas aos lugares de toque: tocar nelas não abre a troca de imagem. A outra foto da página, a tela do calendário
  // de "Com o Sallos", tem nome próprio (agenda): trocar ela não mexe nas telas do teste
  const gt = await p.locator('#gt').boundingBox(); await p.mouse.click(gt.x + 12, gt.y + 12); await p.waitForTimeout(200);
  ok((await p.locator('#ed #arquivo').count()) === 0 && (await p.evaluate(() => Object.keys(window.__rascunho.estado().g).length === 0 && document.querySelectorAll('img[data-f]').length === [...document.querySelectorAll('#gt img[data-f]')].length + 1 && document.querySelector('.cft img').dataset.f === 'agenda' && !document.querySelector('#gt img[data-f=agenda]') && document.querySelector('.cft img').naturalWidth > 0)), 'telas do teste fora da troca de imagem; a do calendário com nome próprio');
  const DAD = '#duvidas .pqh', dad = await p.locator(DAD).innerText(); // um texto solto qualquer (a frase dos dados virou pergunta em 31/12/2026)
  await p.locator(DAD).click(); await p.locator('#ed #texto').fill('Seus dados são seus.'); await p.keyboard.press('Escape');
  await bt(p, 'recado'); await p.locator('#ed #recado').fill('Teste de recado</script>');
  // desfazer: o recado e depois o texto
  await bt(p, 'desf'); await bt(p, 'desf'); ok((await p.evaluate(() => !window.__rascunho.estado().r)) && (await p.locator(DAD).innerText()) === dad, 'desfazer');
  await bt(p, 'recado'); await p.locator('#ed #recado').fill('Teste de recado</script>');
  // celular e pronto
  await bt(p, 'cel'); const f = p.frameLocator('#ed iframe'); ok((await f.locator(L1).innerText()) === 'Cada plantão' && (await f.locator('#ed').count()) === 0, 'prévia no celular');
  if (fotos) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(fotos, 'ras-celular.png') }); }
  await bt(p, 'ver'); ok(!(await p.locator('.faq details').first().evaluate((d) => d.open)), 'pronto: perguntas fechadas'); await p.locator('.faq summary').nth(1).click(); ok(await p.locator('.faq details').nth(1).evaluate((d) => d.open), 'pronto: pergunta abre'); await bt(p, 'ver');
  await bt(p, 'lista'); ok((await p.locator('#ed .j li').count()) === 9, 'lista de mudanças: ' + (await p.locator('#ed .j li').count()));
  const [dl] = await Promise.all([p.waitForEvent('download'), bt(p, 'salvar')]); const novo = path.join(T, dl.suggestedFilename()); await dl.saveAs(novo);
  ok(!p.erros.length, 'sem erro: ' + p.erros); ok(!p.fora.length, 'nada pedido à internet: ' + p.fora);
  // reabrir o arquivo salvo em outro computador e salvar de novo
  const r = await abre(novo, { width: 390, height: 844 });
  ok((await r.locator(L1).innerText()) === 'Cada plantão' && (await r.locator('.ab .s').innerText()) === 'Cada hospital, uma data <teste>', 'arquivo salvo reabre com as mudanças');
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
