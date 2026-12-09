// Avisos da carteira (08/12/2026): dividendo que cai hoje, dividendo novo anunciado e notícias (fato relevante,
// comunicado...) dos papéis que a pessoa tem; cada tipo liga e desliga em Lembretes no celular; tocar no aviso
// de dividendo abre Investimentos › Dividendos. As buscas na internet são simuladas (dados fictícios).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { dadosDeTeste } = require('../comum.cjs');
const RAIZ = path.resolve(__dirname, '../..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(RAIZ, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); });
});
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`;
  const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, locale: 'pt-BR', serviceWorkers: 'allow' });
  await ctx.grantPermissions(['notifications'], { origin: url.replace(/\/$/, '') });
  const hoje = new Date(), hj = iso(hoje), mes = hj.slice(0, 7);
  const ha40 = iso(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 40));
  // HGLG11 paga hoje um rendimento anunciado há 40 dias; o app tem que mandar esse dia na lista do celular
  await ctx.route(/functions\/v1\/proventos/, (r) => {
    const t = new URL(r.request().url()).searchParams.get('t');
    const l = t === 'HGLG11' ? [{ data_com: ha40, pagamento: hj, valor: 1.1, tipo: 'RENDIMENTO', ref: '' }] : [];
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ proventos: l }) });
  });
  const d = dadosDeTeste('completo');
  d.contab = { ...(d.contab || {}), modoApp: 'completo' };
  await ctx.addInitScript(([d, ini]) => { try { Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' }); } catch (e) {} if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-notif', '1'); localStorage.setItem('mediplan-resumo-visto', ini); localStorage.setItem('mediplan-retro-visto', ini.slice(0, 4)); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d, mes]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
  await p.reload(); await p.waitForTimeout(3500);
  const sw = ctx.serviceWorkers()[0];
  ok(!!sw, 'service worker ligado');
  const lista = await sw.evaluate(async () => remRead('./__lembretes.json', null));
  ok(lista && Array.isArray(lista.carteira) && lista.carteira.includes('HGLG11') && lista.carteira.includes('ITSA4'), 'o app manda os códigos da carteira: ' + (lista && lista.carteira || []).join(','));
  ok(lista && lista.items.some((i) => i.tipo === 'provento' && i.nome === 'HGLG11' && i.date === hj), 'o dividendo que cai hoje está na lista do celular');
  ok(lista && lista.tipos && lista.tipos.resumo !== false && lista.tipos.div !== false && lista.tipos.not !== false, 'os três avisos começam ligados');

  // no service worker: busca simulada; 1ª vez só guarda o que já existe; 2ª vez avisa o que é novo
  const r = await sw.evaluate(async ([hj, ha40]) => {
    const fase = { n: 0 };
    const ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const fetchOrig = self.fetch;
    self.fetch = async (u) => {
      u = String(u);
      const j = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
      if (/proventos\?t=ITSA4/.test(u)) return j({ proventos: fase.n ? [{ data_com: hj, pagamento: '9999-12-31', valor: 0.0255, tipo: 'JRS CAP PROPRIO' }, { data_com: ha40, pagamento: hj, valor: 0.02, tipo: 'DIVIDENDO' }] : [{ data_com: ha40, pagamento: hj, valor: 0.02, tipo: 'DIVIDENDO' }] });
      if (/proventos\?t=HGLG11/.test(u)) return j({ proventos: [{ data_com: ha40, pagamento: hj, valor: 1.1, tipo: 'RENDIMENTO' }].concat(fase.n ? [{ data_com: hj, pagamento: hj.slice(0, 8) + '28', valor: 1.17, tipo: 'RENDIMENTO' }] : []) });
      if (/proventos/.test(u)) return j({ proventos: [] });
      if (/noticias\?t=/.test(u)) return j({ itens: { BBAS3: [{ id: '1', em: ontem + 'T10:00:00-03:00', tipo: 'Comunicado ao mercado', titulo: 'Outros Comunicados ao Mercado', url: 'https://www.rad.cvm.gov.br/ENETWEB/x?ID=1' }].concat(fase.n ? [{ id: '2', em: hj + 'T08:00:00-03:00', tipo: 'Fato relevante', titulo: 'Fato Relevante', url: 'https://www.rad.cvm.gov.br/ENETWEB/x?ID=2' }] : []), HGLG11: fase.n ? [{ id: '3', em: hj + 'T09:00:00-03:00', tipo: 'Aviso aos investidores', titulo: 'Aviso aos Cotistas', url: 'https://fnet.bmfbovespa.com.br/fnet/publico/x?id=3' }] : [] } });
      return new Response('{}');
    };
    await remWrite('./__carteira-vistos.json', null); await caches.open(REM_CACHE).then((c) => c.delete('./__carteira-vistos.json'));
    await remWrite('./__lembretes-enviados.json', {});
    const agora = new Date(hj + 'T08:00:00');
    const ck = async () => { const l = await checarCarteira(agora); if (l.gravar) await l.gravar(); return l; };
    const a = await ck();
    fase.n = 1;
    const b = await ck();
    const c = await ck();
    // desligar dividendos e notícias
    const data = await remRead('./__lembretes.json', null);
    await remWrite('./__lembretes.json', { ...data, tipos: { resumo: true, div: false, not: false } });
    await remWrite('./__lembretes-enviados.json', {}); await caches.open(REM_CACHE).then((c) => c.delete('./__carteira-vistos.json'));
    const dz = await ck();
    await remWrite('./__lembretes.json', data);
    self.fetch = fetchOrig;
    return { a, b, c, dz };
  }, [hj, ha40]);
  const tit = (l) => l.map((n) => '[' + n.titulo + '] ' + n.corpo).join('\n     ');
  console.log('     1ª vez:\n     ' + tit(r.a) + '\n     2ª vez:\n     ' + tit(r.b));
  ok(r.a.length === 1 && /cai hoje/.test(r.a[0].titulo), '1ª vez: só o dividendo de hoje (o que já existia não vira aviso)');
  ok(r.a[0] && /HGLG11|ITSA4/.test(r.a[0].titulo + r.a[0].corpo) && !/R\$/.test(r.a[0].titulo + r.a[0].corpo), 'dividendo de hoje: diz o papel, sem o valor (tela bloqueada)');
  ok(r.b.some((n) => n.titulo === 'HGLG11 anunciou rendimento' && /R\$ 1,17 por cota · paga em 28\//.test(n.corpo)), 'anúncio novo de FII: valor por cota e data de pagamento');
  ok(r.b.some((n) => n.titulo === 'ITSA4 anunciou JCP' && /R\$ 0,0255 por ação/.test(n.corpo) && /ainda não marcada/.test(n.corpo)), 'anúncio de JCP sem data de pagamento');
  ok(r.b.some((n) => n.titulo === 'Fato relevante · BBAS3' && /rad\.cvm\.gov\.br/.test(n.url)), 'notícia nova: fato relevante, que abre o documento oficial');
  ok(!r.b.some((n) => /Comunicado/.test(n.titulo)), 'notícia que já existia na 1ª vez não vira aviso');
  ok(!r.b.some((n) => /Aviso aos investidores · HGLG11/.test(n.titulo)), 'o "aviso aos cotistas" do mesmo fundo que anunciou dividendo não repete');
  ok(!r.b.some((n) => /cai hoje/.test(n.titulo)), 'o dividendo de hoje avisa uma vez só');
  ok(r.c.length === 0, 'conferindo de novo: nada repetido');
  ok(r.dz.length === 0, 'com Dividendos e Notícias desligados: nenhum aviso');

  // tela: as três chaves e desligar uma
  await p.goto(url); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#splash{display:none!important}' });
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Configura/.test(x.getAttribute('aria-label') || x.title || '')); if (b) b.click(); }); await p.waitForTimeout(800);
  await p.click('.cfg-row[data-cfg="lembretes"]'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => ['resumo', 'div', 'not'].every((k) => document.querySelector('#lb-tipo-' + k))), 'Lembretes no celular: chaves de Resumo, Dividendos e Notícias');
  await p.evaluate(() => document.querySelector('#lb-tipos') && document.querySelector('#lb-tipos').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  fs.mkdirSync(path.join(RAIZ, 'ferramentas', 'saida'), { recursive: true });
  await p.screenshot({ path: path.join(RAIZ, 'ferramentas', 'saida', 'avisos-carteira.png') });
  await p.click('#lb-tipo-not'); await p.waitForTimeout(1500);
  const depois = await sw.evaluate(async () => remRead('./__lembretes.json', null));
  ok(depois.tipos && depois.tipos.not === false && depois.tipos.div !== false, 'desligar Notícias chega ao celular (Dividendos continua ligado)');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mediplan-notif-tipos') || '{}').not === false), 'a escolha fica guardada no aparelho');
  await p.click('#lb-tipo-not'); await p.waitForTimeout(800);

  // tocar no aviso de dividendo: abre Investimentos › Dividendos
  await p.goto(url + '?atalho=dividendos'); await p.waitForTimeout(3500);
  if (process.env.DEPURAR) console.log(p.url(), await p.evaluate(() => [document.title, document.querySelector('.subtab.active') && document.querySelector('.subtab.active').textContent, document.body.innerText.slice(0, 200)]));
  ok(await p.evaluate(() => { const b = document.querySelector('.subtab[data-aba="dividendos"]'); return !!(b && b.classList.contains('active')); }), 'aviso de dividendo abre Investimentos › Dividendos');
  ok(!/atalho=/.test(p.url()), 'o endereço fica limpo depois de abrir');
  ok(!erros.length, 'sem erros ' + erros.join(' | '));
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); srv.close(); process.exit(falhas ? 1 : 0);
})();
