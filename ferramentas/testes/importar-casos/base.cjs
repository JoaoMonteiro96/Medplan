const { chromium } = require('playwright'); const R=require('path').resolve(__dirname,'../../..')+'/';
const { servidor, abrirApp } = require(R+'ferramentas/comum.cjs'); const fs=require('fs');
const X=require(R+'libs/xlsx-0.18.5.full.min.js');
exports.xlsx=(abas,tipo='xlsx')=>{const w=X.utils.book_new();for(const [n,l] of Object.entries(abas))X.utils.book_append_sheet(w,X.utils.aoa_to_sheet(l),n);return X.write(w,{type:'buffer',bookType:tipo})};
exports.pdf=async(nav,linhas)=>{const p=await nav.newPage();await p.setContent('<pre style="font:11px monospace">'+[].concat(linhas).join('\n').replace(/</g,'&lt;')+'</pre>');const b=await p.pdf({format:'A3'});await p.close();return b};
exports.tela=async(nav,html,w=412)=>{const c=await nav.newContext({viewport:{width:w,height:800},deviceScaleFactor:2.35});const p=await c.newPage();await p.setContent('<body style="margin:0;font-family:Arial,sans-serif;background:#fff;color:#222">'+html);const b=await p.screenshot({fullPage:true});await c.close();return b};
exports.abre=async(nav,url,fonte,op={})=>{const {p}=await abrirApp(nav,url,{largura:412,altura:900,...op});
 await p.click('button[aria-label="Mais seções"]');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('.dk-item[data-tab="importar"]').click());await p.waitForTimeout(800);
 if(fonte==='fatura')await p.evaluate(()=>[...document.querySelectorAll('.choice')].find(x=>/Fatura/.test(x.textContent)).click());
 else if(fonte==='nota')await p.click('#src-nota'); else {await p.click('#src-carteira');await p.waitForTimeout(200);await p.click(`[data-fonte="${fonte}"]`)}
 await p.waitForTimeout(250);return p};
exports.poe=async(p,arqs)=>{arqs=[].concat(arqs);await p.setInputFiles('input[type=file]',arqs.map(a=>({name:a.n,mimeType:a.m||'',buffer:Buffer.from(a.b)})));
 await p.waitForFunction(()=>!document.querySelector('.com-giro')&&document.querySelector('.imp-row,.ci-row,.note-bad'),{timeout:60000}).catch(()=>{});await p.waitForTimeout(250);
 return ver(p)};
const ver=exports.ver=(p)=>p.evaluate(()=>({linhas:[...document.querySelectorAll('.imp-row,.ci-row')].map(x=>{const s=x.querySelector('select'),i=[...x.querySelectorAll('input:not([type=checkbox])')].map(y=>y.value).join(' ; ');return x.innerText.replace(/\s+/g,' ').slice(0,150)+(i?' {'+i+'}':'')+(s&&s.value?' ['+s.value+']':'')}),avisos:[...document.querySelectorAll('.note-bad')].map(x=>x.innerText.replace(/\s+/g,' ')).join(' | ')}));
exports.roda=async(casos,ESPERA={},par=4)=>{let erros=0;const s=await servidor(),nav=await chromium.launch();const f=[...casos];const res=[];
 await Promise.all(Array.from({length:par},async()=>{while(f.length){const c=f.shift();let r;try{const a=typeof c.a==='function'?await c.a(nav):c.a;const p=await exports.abre(nav,s.url,c.f,c.op);r=await exports.poe(p,a);if(c.depois)r.depois=await c.depois(p);if(c.fig)await p.screenshot({path:c.fig,fullPage:true});await p.context().close()}catch(e){r={linhas:[],avisos:'ERRO '+e.message.slice(0,200)}}
 res.push([c.n,r])}}));
 for(const c of casos){const r=res.find(x=>x[0]===c.n)[1];console.log('\n## '+c.n+'  ('+r.linhas.length+')');r.linhas.slice(0,c.max||7).forEach(l=>console.log('   '+l));if(r.avisos)console.log('   AVISO: '+r.avisos.slice(0,300));if(r.depois)console.log('   DEPOIS: '+JSON.stringify(r.depois).slice(0,900));
  if(ESPERA[c.n]===undefined){erros++;console.log('   ERRO: caso sem resposta esperada')}else{const [n,...re]=ESPERA[c.n],tudo=r.linhas.join('\n')+'\n'+r.avisos+'\n'+JSON.stringify(r.depois||'');if(n!==r.linhas.length){erros++;console.log(`   ERRO: esperava ${n} linhas`)}re.forEach(x=>{const nao=x instanceof Array,y=nao?x[0]:x;if(y.test(tudo)===nao){erros++;console.log('   ERRO: '+(nao?'não podia ter ':'faltou ')+y)}})}}
 console.log(erros?`\n${erros} erro(s)`:'\nTudo certo ('+casos.length+' arquivos)');process.exitCode=erros?1:0;
 await nav.close();s.fechar()};
