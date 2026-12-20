// Monta o app: compila app.jsx em app.js e troca a versão no index.html e no service-worker.js
// (a versão nova faz o celular baixar o app atualizado). Uso: npm install (uma vez) e depois npm run build
import { build, transform } from "esbuild";
import { readFileSync, writeFileSync, rmSync } from "node:fs";

const agora = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bahia", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date());
const versao = process.argv[2] || agora.replace(/\D/g, "").slice(0, 12);

// O visual do app (CSS) fica escrito dentro do app.jsx, em <style>{`...`}</style>. Aqui ele é compactado
// (tira espaços, quebras e comentários), o que deixa o app.js uns 30% menor. O ${CONSTANTE} do meio é guardado e devolvido.
const cssCompacto = {
  name: "css-compacto",
  setup(b) {
    b.onLoad({ filter: /app\.jsx$/ }, async (args) => {
      let src = readFileSync(args.path, "utf8"), n = 0;
      const blocos = [...src.matchAll(/<style>\{`([\s\S]*?)`\}<\/style>/g)];
      for (const m of blocos) {
        const vars = [];
        const css = m[1].replace(/\$\{(\w+)\}/g, (_, v) => { vars.push(v); return `__SALLOSV${vars.length - 1}__`; });
        if (css.includes("${") || css.includes("`") || css.includes("\\")) continue; // nada que o compactador possa estragar
        let min = (await transform(css, { loader: "css", minify: true, charset: "utf8", logLevel: "error" })).code.trim();
        min = min.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
        min = min.replace(/__SALLOSV(\d+)__/g, (_, i) => "${" + vars[+i] + "}");
        src = src.replace(m[0], () => "<style>{`" + min + "`}</style>"); n++;
      }
      if (!n) throw new Error("não achei o CSS do app para compactar");
      return { contents: src, loader: "jsx" };
    });
  },
};

// As telas da pasta telas/ (Importar, Impostos, Análise, Retrospectiva, abertura) saem em arquivos próprios em js/,
// baixados só quando a pessoa abre a tela. O nome de cada arquivo muda quando o conteúdo muda.
rmSync("js", { recursive: true, force: true });
const r = await build({
  entryPoints: ["app.jsx"], bundle: true, minify: true, target: "es2020", charset: "ascii", legalComments: "none",
  format: "esm", splitting: true, outdir: ".", entryNames: "app", chunkNames: "js/[name]-[hash]", metafile: true,
  define: { "process.env.NODE_ENV": '"production"' }, loader: { ".jsx": "jsx" }, logLevel: "warning",
  plugins: [cssCompacto],
});
const saidas = Object.keys(r.metafile.outputs).filter((f) => f.endsWith(".js"));
const pedacos = saidas.filter((f) => f.startsWith("js/"));
const jaNaAbertura = r.metafile.outputs["app.js"].imports.filter((i) => i.kind === "import-statement").map((i) => i.path);
// index.html: lista dos pedaços (o service worker guarda todos para abrir sem internet) e os que a abertura já precisa
{
  let h = readFileSync("index.html", "utf8");
  h = h.replace(/<meta name="sallos-pedacos"[^>]*>\n?/g, "").replace(/<link rel="modulepreload"[^>]*>\n?/g, "");
  const linhas = `<meta name="sallos-pedacos" content="${pedacos.join(" ")}" />\n` + jaNaAbertura.map((p) => `<link rel="modulepreload" href="${p}" />\n`).join("");
  if (!/<script type="module" src="app\.js\?v=/.test(h)) throw new Error("index.html precisa de <script type=\"module\" src=\"app.js?v=...\">");
  h = h.replace(/<script type="module" src="app\.js\?v=/, linhas + '<script type="module" src="app.js?v=');
  writeFileSync("index.html", h);
}
const kb = (f) => Math.round(r.metafile.outputs[f].bytes / 1024);
console.log(`app.js + abertura: ${["app.js", ...jaNaAbertura].map(kb).reduce((a, b) => a + b, 0)} KB · só quando abre: ${pedacos.filter((p) => !jaNaAbertura.includes(p)).map(kb).reduce((a, b) => a + b, 0)} KB`);

const troca = (arq, re, novo) => { const s = readFileSync(arq, "utf8"); if (!re.test(s)) throw new Error("não achei a versão em " + arq); writeFileSync(arq, s.replace(re, novo)); };
troca("index.html", /app\.js\?v=\d+/, "app.js?v=" + versao);
troca("service-worker.js", /mediplan-\d+/, "mediplan-" + versao);
// proteção da página (CSP): só roda script do próprio app; os 2 scripts de dentro do index.html entram pela impressão digital deles
{
  const { createHash } = await import("node:crypto");
  let h = readFileSync("index.html", "utf8");
  const digitais = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => "'sha256-" + createHash("sha256").update(m[1]).digest("base64") + "'");
  const csp = ["default-src 'self'", "script-src 'self' 'wasm-unsafe-eval' " + digitais.join(" "), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://*.supabase.co", "font-src 'self' data:",
    "connect-src 'self' data: blob: https://*.supabase.co wss://*.supabase.co https://*.supabase.in wss://*.supabase.in https://brapi.dev https://economia.awesomeapi.com.br https://olinda.bcb.gov.br https://api.coingecko.com",
    "worker-src 'self' blob:", "frame-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "manifest-src 'self'"].join("; ");
  h = h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/g, "");
  if (!/<meta charset="[^"]*"\s*\/?>\n?/i.test(h)) throw new Error("index.html precisa de <meta charset>");
  h = h.replace(/(<meta charset="[^"]*"\s*\/?>\n?)/i, `$1<meta http-equiv="Content-Security-Policy" content="${csp}" />\n`);
  writeFileSync("index.html", h);
}
console.log("Pronto. Versão " + versao);
