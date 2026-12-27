// Resumo da manhã (06/12/2026): o service worker monta um aviso por dia com o plantão, as contas e o que caiu ou não caiu;
// "Já paguei" no aviso fica guardado e o app marca a conta ao abrir, com Desfazer. Também: app aberto não recebe o resumo.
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
  // dados fictícios + uma conta que vence hoje, outra que venceu há 3 dias e um plantão SN hoje
  const d = dadosDeTeste('completo'), hoje = new Date(), hj = iso(hoje);
  const ha3 = iso(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 3)), amanha = iso(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1));
  d.expenses = (d.expenses || []).concat([
    { id: 'tx-luz', description: 'Conta de luz', amount: 320, date: hj, dueDate: hj, category: 'moradia', paid: false },
    { id: 'tx-int', description: 'Internet', amount: 110, date: ha3, dueDate: ha3, category: 'moradia', paid: false },
    { id: 'tx-iptu', description: 'IPTU', amount: 400, date: amanha, dueDate: amanha, category: 'moradia', paid: false },
  ]);
  const vp = (d.vinculos || []).find((v) => v.tipo === 'plantao');
  d.shifts = (d.shifts || []).concat([{ id: 'tx-pl', vinculoId: vp.id, date: hj, hours: 12, gross: 1500, periodo: 'SN', recebido: false }]);
  await ctx.addInitScript(([d]) => { if (localStorage.getItem('mediplan-data-v2')) return; localStorage.setItem('mediplan-cloud-skip', '1'); localStorage.setItem('mediplan-uso-off', '1'); localStorage.setItem('mediplan-guia', 'antigo'); localStorage.setItem('mediplan-notif', '1'); localStorage.setItem('mediplan-data-v2', JSON.stringify(d)); }, [d]);
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
  await p.reload(); await p.waitForTimeout(3000);
  const sw = ctx.serviceWorkers()[0];
  ok(!!sw, 'service worker ligado');
  // monta o resumo com a lista que o app gravou
  const r = await sw.evaluate(async (hj) => { const data = await remRead('./__lembretes.json', null); const r = montarResumo(data.items, hj); return { semTitulo: data.items.filter((i) => typeof i.t0 !== 'string' || typeof i.t1 !== 'string' || /undefined/.test(i.t0 + i.t1)).map((i) => i.key), n: data && data.items.length, r: r && { ...r, bruto: r.corpo, corpo: r.corpo.normalize('NFKC') } }; }, hj);
  console.log('     lista com', r.n, 'itens\n     ' + (r.r ? '[' + r.r.titulo + ']\n     ' + r.r.corpo.replace(/\n/g, '\n     ') : '(vazio)'));
  ok(r.r && /Plantão|plantões hoje/.test(r.r.titulo) && /SN às 19h|19h/.test(r.r.titulo + r.r.corpo), 'resumo traz o plantão de hoje com o horário');
  ok(r.r && /Pagar hoje: Conta de luz/.test(r.r.corpo), 'resumo traz a conta que vence hoje');
  ok(r.r && /Atrasada: [^\n]*Internet/.test(r.r.corpo), 'resumo traz a conta atrasada'); // desde 16/12/2026 a guia "Imposto da empresa" pode vir antes na mesma linha
  ok(r.r && /Amanhã: .*IPTU/.test(r.r.corpo), 'resumo traz a conta de amanhã');
  ok(r.semTitulo && !r.semTitulo.length, 'todo item da lista tem título (versão antiga não mostra "undefined") ' + (r.semTitulo || []).join(','));
  ok(r.r && /\u{1D5E3}/u.test(r.r.bruto), 'rótulos em negrito ("Pagar hoje")');
  ok(r.r && !/R\$/.test(r.r.corpo + r.r.titulo), 'sem valores no aviso (tela bloqueada)');
  fs.writeFileSync(path.join(RAIZ, 'ferramentas', 'saida', 'resumo-texto.json'), JSON.stringify(r.r));
  // manda de verdade às 8h (com o app "fechado"), uma vez só por dia; com o app aberto, não manda
  const env = await sw.evaluate(async (hj) => {
    try { Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' }); } catch (e) {} // o Chrome de teste nega avisos no service worker
    const vistos = []; const orig = self.registration.showNotification.bind(self.registration);
    self.registration.showNotification = async (t, o) => { vistos.push({ t, o: { body: o.body, actions: o.actions, acao: o.data && o.data.acao } }); };
    await remWrite('./__lembretes-enviados.json', {});
    const as8 = new Date(hj + 'T08:00:00'), as5 = new Date(hj + 'T05:00:00');
    const a = await checkReminders(as5, false); const b = await checkReminders(as8, false); const c = await checkReminders(as8, false);
    await remWrite('./__lembretes-enviados.json', {}); const dd = await checkReminders(as8, true); const e = await checkReminders(as8, false);
    self.registration.showNotification = orig; await remWrite('./__lembretes-enviados.json', {});
    return { a, b, c, dd, e, vistos, perm: typeof Notification === 'undefined' ? 'sem' : Notification.permission };
  }, hj);
  console.log('     permissão no SW:', env.perm);
  ok(env.a === 0, 'antes das 6h não manda');
  ok(env.b === 1 && env.c === 0, 'às 8h manda um resumo, e só um por dia');
  ok(env.dd === 0 && env.e === 0, 'app aberto depois das 6h: o resumo do dia não chega');
  const vr = env.vistos.find((v) => v.o && v.o.acao) || env.vistos[0]; // o aviso de dividendo do dia pode vir antes do resumo
  const acao = vr && vr.o.acao;
  ok(acao && /^Paguei: Conta de luz/.test(vr.o.actions[0].title), 'aviso tem o botão "Já paguei" (' + (acao && acao.nome) + ')');
  // toca "Já paguei": o pedido fica guardado e o app marca ao voltar
  await sw.evaluate(async (acao) => { await remWrite('./__acoes.json', [{ ...acao, em: Date.now() }]); }, acao);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(1500);
  const pago = await p.evaluate((id) => { const x = JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.find((e) => e.id === id); return !!(x && x.paid); }, acao.key.replace(/^.*?(tx-\w+).*$/, '$1'));
  const aviso = await p.evaluate(() => document.body.innerText);
  ok(pago, 'a conta ficou paga no app');
  ok(/: paga/.test(aviso) && /Desfazer/.test(aviso), 'aparece o aviso com Desfazer');
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Desfazer$/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(600);
  const despago = await p.evaluate((id) => { const x = JSON.parse(localStorage.getItem('mediplan-data-v2')).expenses.find((e) => e.id === id); return !!(x && x.paid); }, acao.key.replace(/^.*?(tx-\w+).*$/, '$1'));
  ok(!despago, 'Desfazer volta a conta para não paga');
  // iPhone: o "toque" das 7h (push, sem dado nenhum) faz o próprio celular montar o resumo; sem nada no dia, mostra "Dia livre"
  const ps = await sw.evaluate(async () => {
    const vistos = []; const orig = self.registration.showNotification.bind(self.registration);
    self.registration.showNotification = async (t, o) => { vistos.push({ t, body: o.body, tag: o.tag }); };
    await remWrite('./__lembretes-enviados.json', {}); await resumoPush();
    const guard = await remRead('./__lembretes.json', null);
    // "at" = quando o app gravou a lista (sem ele o aviso pede para abrir o app: lista com mais de 35 dias)
    await remWrite('./__lembretes.json', { on: true, at: Date.now(), items: [] }); await remWrite('./__lembretes-enviados.json', {}); await resumoPush();
    // 27/12/2026: sem nada hoje e com algo à frente, o aviso diz o próximo acontecimento, sem valor
    const depois = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return remIso(d); };
    for (const it of [{ tipo: 'receita', nome: 'UPA Norte', date: depois(9), key: 'r1', valor: 1275 }, { tipo: 'despesa', nome: 'Aluguel', date: depois(4), key: 'd1', valor: 900 }, { tipo: 'plantao', nome: 'Hospital Central', date: depois(2), key: 'p1', periodo: 'SD' }]) {
      await remWrite('./__lembretes.json', { on: true, at: Date.now(), items: [it, { tipo: 'receita', nome: 'Hospital São Lucas', date: depois(20), key: 'r2' }] }); await remWrite('./__lembretes-enviados.json', {}); await resumoPush();
    }
    await remWrite('./__lembretes.json', guard); await remWrite('./__lembretes-enviados.json', {});
    self.registration.showNotification = orig; return vistos;
  });
  // os avisos de dividendo que caem hoje (dados fictícios) podem vir junto: conta só os resumos
  const psR = ps.filter((x) => !/^(Cai|Caem) hoje|Dividendo/.test(x.t));
  ok(psR.length === 5 && /Plantão|plantões|contas/.test(psR[0].t) && psR[0].tag === 'sallos-resumo', 'toque das 7h (iPhone) mostra o resumo do dia [' + ps.map((x) => x.t).join(' | ') + ']');
  ok(psR[1] && /Dia livre/.test(psR[1].t), 'toque sem nada no dia nem à frente mostra "Dia livre" (o iPhone exige um aviso)');
  ok(psR[2] && /^Próximo: UPA Norte deve pagar dia \d\d\/\d\d$/.test(psR[2].t) && !/R\$|1\.275/.test(psR[2].t + psR[2].body), 'dia vazio diz o próximo pagamento, sem valor [' + (psR[2] || {}).t + ']');
  ok(psR[3] && /^Próximo: Aluguel vence dia \d\d\/\d\d$/.test(psR[3].t), 'dia vazio diz a próxima conta [' + (psR[3] || {}).t + ']');
  ok(psR[4] && /^Próximo: plantão dia \d\d\/\d\d · Hospital Central$/.test(psR[4].t), 'dia vazio diz o próximo plantão [' + (psR[4] || {}).t + ']');
  ok(await sw.evaluate(() => typeof self.registration.pushManager !== 'undefined'), 'service worker aceita aviso pelo servidor');
  ok(!erros.length, 'sem erros ' + erros.join(' | '));
  console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); await nav.close(); srv.close(); process.exit(falhas ? 1 : 0);
})();
