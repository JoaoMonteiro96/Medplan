// Nota fiscal de conta apagada (13/12/2026): apagar a conta tira também a nota guardada, mas só depois que o "Desfazer" passou;
// se a pessoa desfaz, a nota fica.
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
(async () => {
  const srv = await servidor(); const nav = await chromium.launch(); let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };
  const hoje = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  const mexer = (d) => {
    const nota = (id) => [{ id, nome: 'nota.pdf', tipo: 'application/pdf', tamanho: 4, data: hoje }];
    d.expenses.push({ id: 'nx1', description: 'Consulta apagada', amount: 300, dueDate: hoje, category: 'saude', paid: false, anexos: nota('an1') });
    d.expenses.push({ id: 'nx2', description: 'Consulta desfeita', amount: 200, dueDate: hoje, category: 'saude', paid: false, anexos: nota('an2') });
  };
  const { ctx, p, erros } = await abrirApp(nav, srv.url, { mexer });
  await p.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('mediplan-anexos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => { const t = r.result.transaction('f', 'readwrite'); t.objectStore('f').put(new Blob(['%PDF']), 'an1'); t.objectStore('f').put(new Blob(['%PDF']), 'an2'); t.oncomplete = () => { r.result.close(); res(); }; };
  }));
  const notas = () => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('mediplan-anexos', 1); r.onsuccess = () => { const q = r.result.transaction('f').objectStore('f').getAllKeys(); q.onsuccess = () => { r.result.close(); res(q.result.sort().join(',')); }; }; }));
  await irPara(p, 'despesas'); await p.waitForTimeout(600);
  ok(await notas() === 'an1,an2', 'as duas notas estão guardadas no aparelho');
  const apagar = (nome) => p.evaluate((n) => { const b = document.querySelector(`#exp-list .xl-arr[data-arr="${n}"] .xl-arr-del`); if (b) b.click(); return !!b; }, nome);
  ok(await apagar('Consulta apagada'), 'apagou a primeira conta'); await p.waitForTimeout(7000); // espera o aviso com Desfazer sumir
  ok(await apagar('Consulta desfeita'), 'apagou a segunda conta'); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.aviso button')].find((x) => /Desfazer/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('#exp-list .xl-arr[data-arr="Consulta desfeita"]') && !document.querySelector('#exp-list .xl-arr[data-arr="Consulta apagada"]')), 'a conta desfeita voltou e a outra saiu');
  ok(await notas() === 'an1,an2', 'logo depois de apagar, a nota ainda está lá (dá tempo de desfazer)');
  await p.waitForTimeout(22000);
  ok(await notas() === 'an2', 'depois do prazo, a nota da conta apagada saiu e a da conta desfeita ficou: ' + await notas());
  ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo'); await nav.close(); srv.fechar(); process.exit(falhas ? 1 : 0);
})();
