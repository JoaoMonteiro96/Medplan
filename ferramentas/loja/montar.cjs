// Monta as imagens da loja do Google com as telas de capturar.cjs e o visual da /conheca (papel, letras, marca-texto).
// Saída: ferramentas/loja/imagens/ (01 a 08 em 1080 x 1920, destaque 1024 x 500, ícone 512). Uso: node ferramentas/loja/montar.cjs
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright'); const { servidor } = require('../comum.cjs');
const OUT = path.join(__dirname, 'imagens'), TMP = path.join(__dirname, '..', 'saida', 'loja'); fs.mkdirSync(OUT, { recursive: true });
// tela, título (o que vai entre * ganha o marca-texto; | quebra a linha), fundo, linha pequena
const IMGS = [
  ['agenda', 'Toda a escala|numa *folha só.*', 'papel'],
  ['deve', 'Veja *quem te|deve* e quanto.', 'limao'],
  ['cobrar', 'Atrasou? A cobrança|*já vem escrita.*', 'papel'],
  ['hoje', 'O que caiu e|o que *ainda falta.*', 'papel'],
  ['lancar', 'Lance *uma vez.*|A escala repete.', 'papel'],
  ['contas', 'Nenhum boleto|vence *escondido.*', 'papel'],
  ['voz', 'Saiu do plantão?|*É só falar.*', 'limao'],
  ['invest', 'Acompanhe o que|você *já investe.*', 'papel', 'Não compra, não vende e não recomenda.'],
];
const t = (s) => s.split('|').join('<br>').replace(/\*([^*]+)\*/g, (_, x) => x.split('<br>').map((y) => `<span class="mt">${y}</span>`).join('<br>'));
const CSS = `*{box-sizing:border-box}html,body{margin:0}.k{position:relative;overflow:hidden;font-family:Figtree;color:#052419}.papel{background:#F6F3EA}.limao{background:#D4F871}.k::before{content:"";position:absolute;inset:0;background:var(--grao);opacity:.4}.k>*{position:relative}
.mt{position:relative;display:inline-block;z-index:0;white-space:nowrap}.mt::before{content:"";position:absolute;z-index:-1;left:-.05em;right:-.07em;top:.5em;bottom:.02em;background:#D4F871}.limao .mt::before{background:#fff}
.s{width:540px;height:960px;display:flex;flex-direction:column;align-items:center}.s h1{margin:0;padding-top:46px;width:100%;text-align:center;font:800 58px/1 Gabarito;letter-spacing:-.04em}.s h1.g3{font-size:54px;padding-top:50px}
.s p{margin:14px 0 0;font:500 19px/1.3 Figtree;color:#33493E;text-align:center}.s .f{flex:1;width:100%;display:grid;place-items:center}
.cel{--l:345px;width:calc(var(--l) + 14px);height:calc(var(--l)*2 + 14px);padding:7px;border-radius:46px;background:#0B0D0C;box-shadow:0 26px 50px -26px rgba(5,36,25,.55)}.cel div{width:100%;height:100%;border-radius:39px;overflow:hidden}.cel.me{--l:330px}.cel img{display:block;width:100%;height:100%}
.d{width:1024px;height:500px}.d .m{position:absolute;left:56px;top:52px;display:flex;align-items:center;gap:13px;font:700 30px Gabarito;letter-spacing:-.02em}.d .m img{width:46px;border-radius:12px}.d h1{position:absolute;left:56px;top:172px;margin:0;font:800 78px/.98 Gabarito;letter-spacing:-.042em}.d .p{position:absolute;left:58px;top:418px;font:500 23px/1 Figtree;color:#33493E}
.k>.fo{position:absolute}.fo{left:520px;top:-34px;width:620px;height:590px;padding:40px 0 0 26px;background:#fff;border-radius:26px;box-shadow:0 0 0 1px rgba(5,36,25,.1),0 30px 60px -34px rgba(5,36,25,.5);transform:rotate(-4deg);display:grid;grid-template-columns:repeat(7,64px);grid-auto-rows:90px;gap:0 5px}
.fo i{font:600 14px/1 Figtree;color:#4E6257;font-style:normal;text-align:center;align-self:end;padding-bottom:12px}.fo .w{grid-row:1}.fo div{border-top:1px solid #E6EBE7;padding-top:9px;text-align:center;font:600 21px/1 Figtree}.fo div b{display:block;margin:9px auto 0;width:56px;padding:7px 0;border-radius:8px;font:700 15px/1 Figtree}.fo .hj span{display:inline-grid;place-items:center;width:34px;height:34px;margin:-7px 0 -6px;border-radius:50%;background:#052419;color:#F6F3EA}
.HC{background:#FBE3B8;color:#8A5200}.UN{background:#C4EBFB;color:#075985}.UG{background:#E1D5FB;color:#5B21B6}.HN{background:#CFDDFC;color:#1E40AF}.fo div b.np{position:absolute;z-index:2;left:-74px;top:36px;width:138px;margin:0;padding:10px 0;border-radius:10px;font-size:16px;background:#FDE047;color:#713F12;box-shadow:0 8px 18px -10px rgba(5,36,25,.6)}.fo .hj{position:relative}.k>.m,.k>h1,.k>.p{position:absolute}.s.k>h1{position:relative}`;
// o mesmo mês de exemplo das telas: dezembro de 2026 (dia 1 é terça)
const TAG = { 1: 'HC', 3: 'HN', 4: 'UN', 7: 'HN', 9: 'HC', 10: 'HN', 28: 'HN', 31: 'HN', 11: 'UN', 14: 'HN', 17: 'HN', 18: 'HC', 21: 'HN', 22: 'UN', 24: 'HN', 5: 'UG', 12: 'UG', 19: 'UG' }, NOME = { HC: 'HC', HN: 'HN', UN: 'UPAN', UG: 'UPA' };
const FOLHA = '<div class="fo">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<i class="w">${x}</i>`).join('') + [...Array(35)].map((_, i) => { const d = i - 1; if (d < 1 || d > 31) return '<div></div>'; return `<div class="${d === 16 ? 'hj' : ''}"><span>${d}</span>${TAG[d] ? `<b class="${TAG[d]}">${NOME[TAG[d]]}</b>` : d === 16 ? '<b class="np">UPA não pagou</b>' : ''}</div>`; }).join('') + '</div>';
(async () => {
  const s = await servidor(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 2 }); await p.goto(s.url + 'conheca/');
  const poe = async (html, sel, arq) => { await p.evaluate((h) => { document.body.innerHTML = h; scrollTo(0, 0); }, `<style>${CSS}</style>${html}`); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.waitForTimeout(150);
    const fora = await p.evaluate((q) => { const k = document.querySelector(q).getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(document.querySelector(q + ' h1')); const h = r.getBoundingClientRect(); return h.left < k.left + 30 || h.right > k.right - 30; }, sel); if (fora) console.log('TÍTULO ENCOSTA NA BORDA:', arq);
    await p.locator(sel).screenshot({ path: path.join(TMP, arq) }); };
  for (const [i, [tela, tit, fundo, pe]] of IMGS.entries()) await poe(`<div class="k s ${fundo}"><h1 class="${/cobrança/.test(tit) ? 'g3' : ''}">${t(tit)}</h1>${pe ? `<p>${pe}</p>` : ''}<div class="f"><div class="cel ${pe ? 'me' : ''}"><div><img src="/ferramentas/saida/loja/${tela}.png"></div></div></div></div>`, '.s', `img-${i + 1}.png`);
  await poe(`<div class="k d papel">${FOLHA}<div class="m"><img src="/sallos-180.png">Sallos</div><h1>Sua escala<br>e <span class="mt">quem te</span><br><span class="mt">deve.</span></h1><div class="p">Feito por médicos, para quem dá plantão</div></div>`, '.d', 'destaque.png');
  await b.close(); s.fechar();
  execFileSync('python3', ['-c', `import sys
from PIL import Image
t,o,r=sys.argv[1:4]
for i in range(1,9): Image.open(f'{t}/img-{i}.png').convert('RGB').save(f'{o}/0{i}.png',optimize=True)
Image.open(f'{t}/destaque.png').convert('RGB').resize((1024,500),Image.LANCZOS).save(f'{o}/destaque-1024x500.png',optimize=True)
Image.open(f'{r}/sallos-512.png').convert('RGBA').save(f'{o}/icone-512.png',optimize=True)
W=Image.new('RGB',(4*560+40,2*980+40),'#D9DDDA')
for i in range(8): W.paste(Image.open(f'{o}/0{i+1}.png').resize((540,960),Image.LANCZOS),(30+(i%4)*560,30+(i//4)*980))
W.save(f'{t}/visao-geral.jpg',quality=90)`, TMP, OUT, path.join(__dirname, '../..')]);
  for (const f of fs.readdirSync(OUT)) console.log(f, Math.round(fs.statSync(path.join(OUT, f)).size / 1024) + ' KB'); process.exit(0);
})();
