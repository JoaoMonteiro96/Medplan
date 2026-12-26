/* Modo de edição do rascunho da /conheca (vai dentro do pagina-sallos.html, gerado por rascunho.py; nunca entra no site).
   Tudo o que a pessoa muda fica num só lugar, o #estado: { t: textos {i: {de, para}}, c: cores, o: ordem, h: escondidas, g: imagens, r: recado }.
   Salvar baixa este mesmo arquivo com o #estado preenchido; ler a volta: python3 -I ferramentas/paginas/rascunho.py ler arquivo.html */
(() => {
const D = document, IMG = JSON.parse(D.getElementById('imagens').textContent), CORES = JSON.parse(D.getElementById('cores').textContent);
const FORA = 'script,style,svg,output,.tg-t,#gsb,#tot,#np,#rs,.v,.dep i,#ed';
const vazio = () => ({ t: {}, c: {}, o: null, h: [], g: {}, r: '' });
const BASE = D.documentElement.cloneNode(true);

function textos(raiz) {
  const w = D.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), l = [];
  while (w.nextNode()) { const n = w.currentNode; if (n.data.trim() && !n.parentElement.closest(FORA)) l.push(n); }
  return l;
}
function pecas(doc) {
  const b = doc.querySelector('body'), m = b.querySelector('main');
  return { t: textos(b).map((n) => ({ n, p: n.parentElement, de: n.data.trim(), a: n.data.match(/^\s*/)[0], z: n.data.match(/\s*$/)[0] })), s: [...m.children].filter((x) => x.tagName === 'SECTION'), g: [...b.querySelectorAll('img[data-f]')], m, raiz: doc };
}
/* põe um estado numa cópia da página (a que está na tela ou uma limpa) */
function aplicar(P, e) {
  P.t.forEach((x, i) => {
    if (!x.p.contains(x.n)) x.p.replaceChildren(x.n);
    let v = e.t[i]; if (v && v.de !== x.de) v = null;
    if (!v) v = Object.values(e.t).find((k) => k.de === x.de && (!P.t[k.i] || P.t[k.i].de !== k.de));
    x.n.data = x.a + (v ? v.para : x.de) + x.z;
  });
  const o = e.o || P.s.map((_, i) => i);
  o.forEach((i) => P.s[i] && P.m.append(P.s[i]));
  P.s.forEach((s, i) => { s.style.display = e.h.includes(i) ? 'none' : ''; });
  P.m.classList.toggle('mexida', !!e.o || e.h.length > 0);
  P.g.forEach((g) => { const v = e.g[g.dataset.f] || IMG[g.dataset.f]; if (g.getAttribute('src') !== v) g.setAttribute('src', v); });
  const raiz = P.raiz.style; CORES.forEach(([k]) => (e.c[k] ? raiz.setProperty('--' + k, e.c[k]) : raiz.removeProperty('--' + k)));
}

const VIVA = pecas(D.documentElement);
let E = Object.assign(vazio(), JSON.parse(D.getElementById('estado').textContent || '{}')), volta = [], sujo = false, sel = null, editando = true;
const GUARDA = 'sallos-rascunho-' + D.documentElement.dataset.feito;
try { const s = JSON.parse(localStorage.getItem(GUARDA) || 'null'); if (s && s.t) E = Object.assign(vazio(), s, { g: Object.assign({}, E.g) }); } catch (x) { /* sem espaço ou bloqueado */ }

const casa = D.createElement('div'); casa.id = 'ed'; D.body.append(casa);
const S = casa.attachShadow({ mode: 'open' });
S.innerHTML = `<style>
*{box-sizing:border-box}:host{all:initial}button,textarea,input{font:inherit;color:inherit}
.b,.j{font:500 15px/1.4 system-ui,sans-serif;color:#0F172A}
.b{position:fixed;inset:0 0 auto;z-index:90;height:60px;display:flex;align-items:center;gap:6px;padding:0 16px;background:#fff;border-bottom:1px solid #CBD5E1;overflow-x:auto;scrollbar-width:none}
.b strong{margin-right:auto;padding-right:16px;white-space:nowrap}button{flex:none;min-height:42px;padding:0 14px;border:0;border-radius:10px;background:none;cursor:pointer;font-weight:600;white-space:nowrap}button:hover{background:#EEF2F6}button.on{background:#E2E8F0}button:disabled{opacity:.4;cursor:default}button.p{background:#0F172A;color:#fff}button.c{border:1px solid #CBD5E1}
button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid #2563EB;outline-offset:1px}
.m{position:fixed;z-index:80;pointer-events:none;border:2px solid #2563EB;border-radius:6px}.m.f{border-style:dashed;opacity:.7}
.j{position:fixed;z-index:95;left:50%;transform:translateX(-50%);width:min(560px,100vw - 24px);max-height:calc(100dvh - 90px);overflow:auto;background:#fff;border:1px solid #CBD5E1;border-radius:16px;padding:18px;box-shadow:0 18px 50px -14px rgba(15,23,42,.4)}
.j h4{margin:0 0 10px;font-size:17px}.j p{margin:0 0 12px;color:#475569}.j textarea{display:block;width:100%;min-height:92px;padding:12px;border:1px solid #94A3B8;border-radius:10px;font-size:17px;line-height:1.4;resize:vertical;background:#fff}
.a{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.a .p{margin-left:auto}
ul{list-style:none;margin:0;padding:0}li{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #E2E8F0}li:first-child{border:0}li span{flex:1;min-width:0}li.x span{color:#64748B;text-decoration:line-through}li button{padding:0 11px;border:1px solid #CBD5E1}li s{display:block;color:#64748B}
input[type=color]{width:56px;height:42px;padding:3px;border:1px solid #94A3B8;border-radius:10px;background:#fff;cursor:pointer}.av{color:#9A3412;margin:10px 0 0}
.t{position:fixed;inset:60px 0 0;z-index:85;background:#E2E8F0;display:grid;place-items:center;padding:16px}.t iframe{width:390px;max-width:100%;height:min(844px,100%);border:0;border-radius:28px;background:#fff;box-shadow:0 0 0 7px #0B0D0C}
[hidden]{display:none!important}</style>
<div class="b" role="toolbar" aria-label="Editar a página"><strong>Rascunho da página</strong><button data-a="ver">Ver pronto</button><button data-a="cel">No celular</button><button data-a="partes">Partes</button><button data-a="cores">Cores</button><button data-a="recado">Recado</button><button data-a="lista">Mudanças</button><button data-a="desf">Desfazer</button><button class="p" data-a="salvar">Salvar arquivo</button></div>
<div class="m f" hidden></div><div class="m s" hidden></div><div class="t" hidden></div><div class="j" role="dialog" hidden></div>`;
const q = (s) => S.querySelector(s), J = q('.j'), B = (a) => q(`[data-a=${a}]`);
const el = (tag, txt, cls) => { const x = D.createElement(tag); if (txt != null) x.textContent = txt; if (cls) x.className = cls; return x; };

const est = D.createElement('style'); est.id = 'ed-css';
est.textContent = 'body{padding-top:60px}html.ed-sim main *{cursor:text}html.ed-sim img[data-f]{cursor:pointer}'; D.head.append(est);

const conta = () => Object.keys(E.t).length + Object.keys(E.c).length + Object.keys(E.g).length + E.h.length + (E.o ? 1 : 0) + (E.r ? 1 : 0);
function guardar() { try { localStorage.setItem(GUARDA, JSON.stringify({ ...E, g: {} })); } catch (x) { /* segue sem guardar */ } }
function pinta() { aplicar(VIVA, E); const n = conta(); B('lista').textContent = 'Mudanças' + (n ? ' (' + n + ')' : ''); B('desf').disabled = !volta.length; marca(); }
/* cada mudança passa por aqui: "junto" agrupa as letras digitadas numa volta só */
let ultimo = null;
function muda(fn, junto) { if (!junto || junto !== ultimo) volta.push(JSON.stringify(E)); ultimo = junto || null; fn(E); sujo = true; guardar(); pinta(); }

/* ---- seleção na página ---- */
function caixas(x) { const r = D.createRange(); r.selectNodeContents(x.n); return [...r.getClientRects()]; }
function achar(ev) {
  if (ev.target.closest && ev.target.closest('input[type=range],.tg-t')) return null;
  const im = ev.target.closest && ev.target.closest('img[data-f]'); if (im) return { g: im.dataset.f, no: im };
  const { clientX: X, clientY: Y } = ev; let melhor = null, d0 = 14;
  VIVA.t.forEach((x, i) => { if (!x.p.offsetParent && x.p !== D.body) return; if (!ev.target.contains(x.n)) return;
    caixas(x).forEach((c) => { const d = Math.max(c.left - X, X - c.right, c.top - Y, Y - c.bottom, 0); if (d < d0) { d0 = d; melhor = { i }; } }); });
  if (melhor) return melhor;
  /* tocou ao lado das letras, mas numa linha que só tem um texto (pergunta, botão) */
  const so = VIVA.t.map((x, i) => i).filter((i) => ev.target.contains(VIVA.t[i].n)); return so.length === 1 ? { i: so[0] } : null;
}
function moldura(k, alvo) {
  const m = q(k); if (!alvo || !editando) { m.hidden = true; return; }
  const l = alvo.no ? [alvo.no.getBoundingClientRect()] : caixas(VIVA.t[alvo.i]); if (!l.length) { m.hidden = true; return; }
  const e = Math.min(...l.map((c) => c.left)) - 5, t = Math.min(...l.map((c) => c.top)) - 4, d = Math.max(...l.map((c) => c.right)) + 5, b = Math.max(...l.map((c) => c.bottom)) + 4;
  m.hidden = false; m.style.cssText = `left:${e}px;top:${t}px;width:${d - e}px;height:${b - t}px`;
}
const marca = () => moldura('.m.s', sel);
addEventListener('scroll', () => { marca(); q('.m.f').hidden = true; }, { passive: true }); addEventListener('resize', marca);
D.addEventListener('mousemove', (ev) => { if (editando && !casa.contains(ev.target)) moldura('.m.f', achar(ev)); });
D.addEventListener('click', (ev) => {
  if (casa.contains(ev.target) || !editando) return;
  if (ev.target.closest('a,summary')) ev.preventDefault();
  const a = achar(ev); if (!a) { if (!ev.target.closest('button,input')) fechar(); return; }
  sel = a; marca(); q('.m.f').hidden = true; a.g ? janelaImagem(a) : janelaTexto(a.i);
}, true);

/* ---- janelas ---- */
function abrir(titulo, alto) { q('.t').hidden = true; B('cel').classList.remove('on'); J.replaceChildren(el('h4', titulo)); J.setAttribute('aria-label', titulo); J.hidden = false; J.scrollTop = 0; J.style.top = alto ? 'auto' : '76px'; J.style.bottom = alto ? '16px' : 'auto'; }
function fechar() { J.hidden = true; sel = null; marca(); }
function pe(...bs) { const a = el('div', null, 'a'); bs.forEach(([t, f, c]) => { const b = el('button', t, c); b.onclick = f; a.append(b); }); J.append(a); }
/* a janela abre do lado contrário ao que foi tocado, para não tampar */
const embaixo = (r) => (r.top + r.bottom) / 2 < innerHeight / 2 + 30;
function janelaTexto(i) {
  const x = VIVA.t[i], r = caixas(x)[0]; abrir('Trocar o texto', !r || embaixo(r));
  const c = el('textarea'); c.id = 'texto'; c.setAttribute('aria-label', 'Texto novo'); c.value = (E.t[i] || { para: x.de }).para;
  c.oninput = () => muda((e) => { const v = c.value.replace(/\s*\n\s*/g, ' ').trim(); if (!v || v === x.de) delete e.t[i]; else e.t[i] = { i, de: x.de, para: v }; }, 't' + i);
  const h = el('p', 'Hoje: ' + x.de); h.style.margin = '10px 0 0';
  J.append(c, h); pe(['Voltar ao de hoje', () => { muda((e) => { delete e.t[i]; }); c.value = x.de; }, 'c'], ['Pronto', fechar, 'p']); c.focus({ preventScroll: true }); c.select();
}
function janelaImagem(a) {
  abrir('Trocar a imagem', embaixo(a.no.getBoundingClientRect())); J.append(el('p', 'Use uma tela de exemplo, sem dado de ninguém. No celular da página, a imagem ideal é em pé (780 × 1688).'));
  const f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'arquivo'; f.setAttribute('aria-label', 'Escolher imagem');
  const av = el('p', '', 'av'); av.setAttribute('role', 'status');
  f.onchange = async () => { const k = f.files[0]; if (!k) return; av.textContent = ''; try { const v = await encolher(k); muda((e) => { e.g[a.g] = v; }); } catch (x) { av.textContent = 'Não deu para abrir essa imagem. Tente em JPG ou PNG.'; } };
  J.append(f, av); pe(['Voltar à de hoje', () => muda((e) => { delete e.g[a.g]; }), 'c'], ['Pronto', fechar, 'p']);
}
async function encolher(k) { const u = URL.createObjectURL(k); try { const i = new Image(); i.src = u; await i.decode(); const z = Math.min(1, 2160 / Math.max(i.naturalWidth, i.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(i.naturalWidth * z); c.height = Math.round(i.naturalHeight * z); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .86); } finally { URL.revokeObjectURL(u); } }
const nome = (i) => { const h = VIVA.s[i].querySelector('h2'); return h ? h.textContent.trim() : 'Parte ' + (i + 1); };
function janelaPartes() {
  abrir('Partes da página'); J.append(el('p', 'A abertura e o rodapé ficam no lugar.')); const u = el('ul'), o = E.o || VIVA.s.map((_, i) => i);
  o.forEach((i, k) => { const l = el('li', null, E.h.includes(i) ? 'x' : ''), n = nome(i);
    const mv = (d) => { muda((e) => { const c = [...o]; c.splice(k, 1); c.splice(k + d, 0, i); e.o = c.every((v, j) => v === j) ? null : c; }); janelaPartes(); VIVA.s[i].scrollIntoView({ block: 'center' }); };
    const a = el('button', '↑'), b = el('button', '↓'), h = el('button', E.h.includes(i) ? 'Mostrar' : 'Esconder'); a.disabled = !k; b.disabled = k === o.length - 1;
    a.setAttribute('aria-label', 'Subir: ' + n); b.setAttribute('aria-label', 'Descer: ' + n); a.onclick = () => mv(-1); b.onclick = () => mv(1);
    h.onclick = () => { muda((e) => { e.h = e.h.includes(i) ? e.h.filter((v) => v !== i) : [...e.h, i]; }); janelaPartes(); };
    l.append(el('span', n), a, b, h); u.append(l); });
  J.append(u); pe(['Pronto', fechar, 'p']);
}
const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
function janelaCores() {
  abrir('Cores'); const u = el('ul'), av = el('p', '', 'av'); av.setAttribute('role', 'status'); const cor = (k) => E.c[k] || CORES.find((c) => c[0] === k)[2];
  const ver = () => { const r = []; if (contraste(cor('verde'), '#FFFFFF') < 4.5) r.push('A letra branca fica difícil de ler nesse verde.'); if (contraste(cor('limao'), cor('texto')) < 4.5) r.push('A letra do botão fica difícil de ler nessa cor.'); if (contraste(cor('fundo'), cor('texto')) < 4.5) r.push('O texto fica difícil de ler no fundo claro.'); if (contraste(cor('escuro'), '#FFFFFF') < 4.5) r.push('A letra branca fica difícil de ler nesse fundo escuro.'); av.textContent = r.join(' '); av.hidden = !r.length; };
  CORES.forEach(([k, n, p]) => { const l = el('li'), i = el('input'), z = el('button', 'Voltar'); i.type = 'color'; i.id = 'cor-' + k; i.value = cor(k); i.setAttribute('aria-label', n);
    i.oninput = () => { muda((e) => { if (i.value.toUpperCase() === p) delete e.c[k]; else e.c[k] = i.value.toUpperCase(); }, 'c' + k); ver(); }; z.setAttribute('aria-label', 'Voltar: ' + n); z.onclick = () => { muda((e) => { delete e.c[k]; }); i.value = p; ver(); }; l.append(el('span', n), i, z); u.append(l); });
  J.append(u, av); ver(); pe(['Pronto', fechar, 'p']);
}
function janelaRecado() { abrir('Recado para o João'); const c = el('textarea'); c.id = 'recado'; c.setAttribute('aria-label', 'Recado'); c.placeholder = 'Ideias que não dá para mostrar aqui, e o porquê das mudanças.'; c.style.minHeight = '180px'; c.value = E.r; c.oninput = () => muda((e) => { e.r = c.value; }, 'r'); J.append(c); pe(['Pronto', fechar, 'p']); c.focus(); }
function janelaLista() {
  abrir('O que você mudou'); const u = el('ul'), li = (a, s) => { const l = el('li'), x = el('span', a); if (s) x.prepend(el('s', s)); l.append(x); u.append(l); };
  Object.values(E.t).forEach((v) => li(v.para, v.de)); CORES.forEach(([k, n]) => E.c[k] && li(n + ': ' + E.c[k])); Object.keys(E.g).forEach((k) => li('Imagem trocada: ' + k)); if (E.o) li('Ordem das partes'); E.h.forEach((i) => li('Parte escondida: ' + nome(i))); if (E.r) li('Recado: ' + E.r);
  J.append(u.children.length ? u : el('p', 'Nada ainda. Toque num texto da página para começar.')); pe(['Pronto', fechar, 'p']);
}
/* a página como vai ficar, sem o modo de edição */
function limpa() { const c = BASE.cloneNode(true); c.querySelectorAll('[data-ed]').forEach((x) => x.remove()); aplicar(pecas(c), E); return '<!doctype html>\n' + c.outerHTML; }
function celular() { const t = q('.t'), ab = t.hidden; fechar(); t.hidden = !ab; B('cel').classList.toggle('on', ab); t.replaceChildren(); if (ab) { const f = el('iframe'); f.title = 'A página no celular'; f.srcdoc = limpa(); t.append(f); } }
function modo(v) { editando = window.__editando = v; D.documentElement.classList.toggle('ed-sim', v); D.querySelectorAll('.faq details').forEach((d) => { d.open = v; }); B('ver').textContent = v ? 'Ver pronto' : 'Voltar a editar'; B('ver').classList.toggle('on', !v); q('.m.f').hidden = true; if (!v) fechar(); pinta(); }
function salvar() {
  const c = BASE.cloneNode(true); c.querySelector('#estado').textContent = JSON.stringify(E).replace(/</g, '\\u003c');
  const u = URL.createObjectURL(new Blob(['<!doctype html>\n' + c.outerHTML], { type: 'text/html' })), a = el('a'); a.href = u; a.download = 'pagina-sallos-editada.html'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); sujo = false;
  abrir('Arquivo salvo'); J.append(el('p', 'Procure pagina-sallos-editada.html nos seus downloads e mande para o João. Para continuar depois, abra esse mesmo arquivo.')); pe(['Pronto', fechar, 'p']);
}
const ACOES = { ver: () => { q('.t').hidden = true; B('cel').classList.remove('on'); modo(!editando); }, cel: celular, partes: janelaPartes, cores: janelaCores, recado: janelaRecado, lista: janelaLista, salvar, desf: () => { if (volta.length) { E = JSON.parse(volta.pop()); ultimo = null; sujo = true; guardar(); fechar(); pinta(); } } };
S.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b) ACOES[b.dataset.a](); });
addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fechar(); });
addEventListener('beforeunload', (ev) => { if (sujo) ev.preventDefault(); });
window.__rascunho = { estado: () => E, limpa };
modo(true);
})();
