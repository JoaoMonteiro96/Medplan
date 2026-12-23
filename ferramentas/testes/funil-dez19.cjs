// 19/12/2026: (1) quem só vê a tela de entrar não entra na contagem de uso; (2) cargo fixo conta como 1º plantão;
// (3) fim do guia com "Lançar meu 1º plantão" (abre o cadastro) e "Ver o app primeiro". Aceita "fotos" (ferramentas/saida/funil).
const { chromium } = require('playwright');
const { servidor, abrirApp, irPara } = require('../comum.cjs');
const fs = require('fs'); const FOTOS = process.argv.includes('fotos'); const out = __dirname + '/../saida/funil'; if (FOTOS) fs.mkdirSync(out, { recursive: true });
(async () => {
  const s = await servidor(); const nav = await chromium.launch(); const falhas = [];
  // 1) tela de entrar: nada na fila
  { const p = await nav.newPage({ viewport: { width: 412, height: 900 } });
    await p.route('**/*supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await p.goto(s.url); await p.waitForTimeout(4500);
    if (!(await p.$('text=Criar conta'))) falhas.push('tela de entrar não apareceu');
    const f = await p.evaluate(() => localStorage.getItem('mediplan-uso-fila'));
    if (f && f !== '{}') falhas.push('contou quem só viu a tela de entrar: ' + f);
    // "Usar só neste aparelho" libera a contagem
    await p.click('text=Usar só neste aparelho'); await p.waitForTimeout(1200);
    const f2 = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-uso-fila') || '{}'));
    if (!Object.keys(f2).some((k) => k.endsWith('|inicio'))) falhas.push('depois de entrar não contou: ' + JSON.stringify(f2));
    await p.close(); }
  // 2) guia: último passo e o botão do 1º plantão
  for (const [w, h, tema] of [[412, 900, 'claro'], [344, 740, 'claro'], [412, 900, 'escuro'], [1440, 900, 'claro']]) {
    const { ctx, p } = await abrirApp(nav, s.url, { cenario: 'novo', largura: w, altura: h, tema });
    await p.evaluate(() => localStorage.removeItem('mediplan-uso-off')); await p.reload(); await p.waitForTimeout(2600); await p.addStyleTag({ content: '#splash{display:none!important}' });
    for (let i = 0; i < 12 && (await p.$('.bv-pular')); i++) { await p.click('.bv-seguir'); await p.waitForTimeout(220); }
    await p.waitForTimeout(400);
    if (!(await p.$('#bv-plantao'))) falhas.push(w + ': sem "Lançar meu 1º plantão"');
    if (!(await p.$('.gb-depois.bv-seguir'))) falhas.push(w + ': sem "Ver o app primeiro"');
    const larg = await p.evaluate(() => document.documentElement.scrollWidth); if (larg > w + 1) falhas.push(w + ': sai da tela (' + larg + ')');
    const vis = await p.evaluate(() => { const r = document.querySelector('.gb-depois').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; });
    if (!vis) falhas.push(w + ': "Ver o app primeiro" fora da tela');
    if (FOTOS) await p.screenshot({ path: `${out}/guia-fim-${w}-${tema}.jpg`, quality: 85 });
    await p.click('#bv-plantao'); await p.waitForTimeout(1500);
    const form = await p.evaluate(() => !!document.querySelector('#lancar-sheet #lz-nome'));
    if (!form) falhas.push(w + ': cadastro de plantão não abriu');
    if (FOTOS) await p.screenshot({ path: `${out}/guia-plantao-${w}-${tema}.jpg`, quality: 85 });
    const fila = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-uso-fila') || '{}'));
    if (!Object.keys(fila).some((k) => k.endsWith('|_guia:plantao'))) falhas.push(w + ': não contou _guia:plantao');
    await ctx.close();
  }
  // 3) cargo fixo conta como 1º plantão
  { const { ctx, p } = await abrirApp(nav, s.url, { cenario: 'novo' });
    await p.goto(s.url + 'manifest.json'); await p.waitForTimeout(300);
    await p.evaluate(() => { localStorage.setItem('mediplan-data-v2', JSON.stringify({ vinculos: [{ id: 'c1', nome: 'UPA Norte', tipo: 'mensal', valorMensal: 8000, startMonth: '2026-12', diaRecebimento: 5 }], shifts: [], contab: { modoApp: 'simples' } })); localStorage.removeItem('mediplan-uso-marcos'); localStorage.removeItem('mediplan-uso-off'); });
    await p.waitForTimeout(300); await p.goto(s.url); await p.waitForTimeout(3500);
    const m = JSON.parse(await p.evaluate(() => localStorage.getItem('mediplan-uso-marcos') || '{}'));
    if (!m.plantao) falhas.push('cargo fixo não contou como 1º plantão: ' + JSON.stringify(m));
    await ctx.close(); }
  // 4) link de convite abre em "Criar conta"; no iPhone, a dica de instalar antes
  for (const [nome, ua] of [['android', 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'], ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1']]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, locale: 'pt-BR', serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.route('**/*supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await p.goto(s.url + '?convite=1'); await p.waitForTimeout(4500);
    if (!(await p.$('#auth-convite'))) falhas.push(nome + ': convite não abriu em Criar conta');
    if (!(await p.$('#auth-nome'))) falhas.push(nome + ': sem os campos de criar conta');
    const temInst = !!(await p.$('#auth-inst'));
    if (nome === 'iphone' && !temInst) falhas.push('iphone: sem a dica de instalar antes');
    // 20/12/2026: a dica de instalar aparece nos dois, já aberta na primeira vez, com os passos do aparelho
    if (!temInst) falhas.push(nome + ': sem a dica de instalar no início');
    else { const t = await p.innerText('#auth-inst'); if ((await p.$$('#auth-inst li')).length < 3) falhas.push(nome + ': a dica devia abrir sozinha na primeira vez'); if (nome === 'iphone' ? !/Tela de Início/.test(t) : !/Instalar e criar atalho/.test(t)) falhas.push(nome + ': passos do aparelho errado');
      if (!(await p.$$eval('#auth-inst .inst-3 span', (l) => l.every((e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.closest('li').getBoundingClientRect(); return a.left >= b.left + 2 && a.right <= b.right - 2; })))) falhas.push(nome + ': texto saindo do quadrinho');
      for (const k of ['safari', 'google']) if (!(await p.isVisible(`#auth-inst [data-inst-nav="${k}"]`))) falhas.push(nome + ': sem a opção ' + k); }
    const larg = await p.evaluate(() => document.documentElement.scrollWidth); if (larg > 391) falhas.push(nome + ': convite sai da tela');
    if (FOTOS) await p.screenshot({ path: `${out}/convite-${nome}.jpg`, quality: 85 });
    await ctx.close();
  }
  // 5) Configurações: Convidar um colega e Instalar no celular (janela com os passos)
  { const { ctx, p } = await abrirApp(nav, s.url, { cenario: 'simples' });
    await irPara(p, 'backup'); await p.waitForTimeout(700);
    if (!(await p.$('[data-cfg="convidar"]'))) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Configura/.test(x.getAttribute('aria-label') || x.title || '')); b && b.click(); }); await p.waitForTimeout(600); }
    if (!(await p.$('[data-cfg="convidar"]'))) falhas.push('Configurações sem "Convidar um colega"');
    if (!(await p.$('[data-cfg="instalar"]'))) falhas.push('Configurações sem "Instalar no celular"');
    if (FOTOS) { const el = await p.$('[data-cfg="convidar"]'); if (el) { await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/cfg-convidar.jpg`, quality: 85 }); } }
    if (await p.$('[data-cfg="instalar"]')) { await p.click('[data-cfg="instalar"]'); await p.waitForTimeout(700);
      if (!(await p.$('#instalar-sheet'))) falhas.push('"Instalar no celular" não abriu os passos');
      if (FOTOS) await p.screenshot({ path: `${out}/instalar-android.jpg`, quality: 85 }); }
    await ctx.close(); }
  await nav.close(); s.fechar();
  console.log(falhas.length ? 'FALHAS:\n- ' + falhas.join('\n- ') : 'Tudo certo');
  process.exit(falhas.length ? 1 : 0);
})();
