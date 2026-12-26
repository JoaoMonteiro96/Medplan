// A imagem que aparece quando alguém manda o link da /conheca (WhatsApp, Instagram): conheca/img/compartilhar.jpg, 1200 x 630.
// Usa a foto p-recebimentos.webp (rode capturar-pilares.cjs antes) e as letras da página. Uso: node ferramentas/paginas/capa.cjs [saida.jpg]
const path = require('path'); const { chromium } = require('playwright'); const { servidor } = require('../comum.cjs');
(async () => {
  const s = await servidor(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(s.url + 'conheca/');
  await p.evaluate(() => { document.body.innerHTML = `<style>.k{position:relative;width:1200px;height:630px;overflow:hidden;background:#052419;color:#fff;font-family:Figtree}.k i{font-style:normal;color:#D4F871}
    .k .m{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:14px;font:700 30px Gabarito}.k .m img{width:44px;border-radius:11px}.k h1{position:absolute;left:64px;top:172px;margin:0;font:800 88px/.95 Gabarito;letter-spacing:-.04em}
    .k p{position:absolute;left:66px;top:548px;margin:0;font-size:30px;line-height:1;color:#D5E2DB}.k .c{position:absolute;right:76px;top:34px;width:260px;border:7px solid #0A0D0B;border-radius:40px;overflow:hidden;box-shadow:0 0 0 1px #ffffff29}.k .c img{display:block;width:100%}</style>
    <div class="k"><div class="m"><img src="/sallos-180.png">Sallos</div><h1>Cada hospital<br>paga num dia.<br><i>O boleto<br>não espera.</i></h1><p>App de finanças para médico que dá plantão</p><div class="c"><img src="/conheca/img/p-recebimentos.webp"></div></div>`; scrollTo(0, 0); });
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.waitForTimeout(300);
  await p.screenshot({ path: process.argv[2] || path.join(__dirname, '../../conheca/img/compartilhar.jpg'), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } }); await b.close(); s.fechar(); process.exit(0);
})();
