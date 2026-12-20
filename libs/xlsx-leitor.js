// Lê a planilha num espaço separado da página (Web Worker): um arquivo malfeito não alcança os dados do app.
importScripts("xlsx-0.18.5.full.min.js");
self.onmessage = function (e) {
  try {
    var wb = XLSX.read(new Uint8Array(e.data), { type: "array" });
    var abas = wb.SheetNames.map(function (n) { return { name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" }) }; });
    self.postMessage({ ok: true, abas: abas });
  } catch (err) { self.postMessage({ ok: false }); }
};
