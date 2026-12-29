// Casos inventados do Importar: mostra o que o app leu em cada um e confere com a resposta esperada. Achados: docs/testes/importar-2026-12-29.md
const B=require('./base.cjs');
let COR='#666';const L=(a,b,c='',d='')=>`<div style="display:flex;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #ddd"><div><b style="font-size:16px">${a}</b><div style="font-size:13px;color:${COR}">${c}</div></div><div style="text-align:right"><b style="font-size:16px">${b}</b><div style="font-size:13px;color:#1a8f4a">${d}</div></div></div>`;
const T=t=>`<h2 style="padding:0 16px;font-size:22px">${t}</h2>`;const P=(t,cor)=>`<p style="padding:0 16px;color:${cor||'#555'}">${t}</p>`;
const c=(n,html,op={})=>({n,f:op.f||'print',max:9,a:async v=>({n:'p.png',m:'image/png',b:await B.tela(v,op.escuro?`<div style="background:#101418;color:#eee">${html.replace(/#666/g,"#bbb")}</div>`:html)})});
B.roda([
c('ações: código, qtd e saldo',T('Ações')+L('ITSA4','R$ 14.521,00','1.300 ações','+2,30%')+L('BBAS3','R$ 1.375,00','50 ações','-1,20%')),
c('ações: qtd e PM na linha',T('Minha carteira')+L('ITSA4','R$ 14.521,00','Quantidade 1.300 · Preço médio R$ 10,02')+L('BBAS3','R$ 1.375,00','Quantidade 50 · Preço médio R$ 27,00')),
c('tela de um papel só',T('ITSA4')+P('Itaúsa PN')+L('Posição','R$ 14.521,00')+L('Quantidade','1.300')+L('Preço médio','R$ 10,02')+L('Preço atual','R$ 11,17')),
c('lista CDB: nome e valor (Inter/Nubank)',T('Renda fixa')+L('CDB Banco X 110% CDI','R$ 5.500,00','Vence em 10/05/2028','+R$ 500,00')+L('LCI Banco Y','R$ 10.200,00','Vence em 02/02/2027','+R$ 200,00')),
c('CDB: valor atual e aplicado',L('CDB Banco X','','110% do CDI')+L('Valor aplicado','R$ 5.000,00')+L('Valor atual','R$ 5.500,00')+L('Vencimento','10/05/2028')),
c('CDB: Valor bruto/líquido',T('CDB Banco X')+L('Valor investido','R$ 5.000,00')+L('Valor bruto','R$ 5.500,00')+L('Valor líquido','R$ 5.400,00')+L('Data de vencimento','10/05/2028')),
c('Tesouro no app do Tesouro',T('Tesouro Selic 2029')+L('Valor investido','R$ 7.500,00')+L('Valor bruto atual','R$ 8.000,00')+L('Rentabilidade','6,67%')),
c('mista: ações + renda fixa na mesma tela',T('Meus investimentos')+L('ITSA4','R$ 14.521,00','1.300 cotas · PM R$ 10,02')+L('CDB Banco X','R$ 5.500,00','Aplicado R$ 5.000,00')),
c('fundo na lista: nome e valor',T('Fundos')+L('Trend DI FIC RF Simples','R$ 3.300,00','Aplicado R$ 3.000,00')),
c('caixinha',T('Caixinhas')+L('Reserva de emergência','R$ 12.000,00','Rendeu R$ 300,00')),
c('previdência',T('Previdência privada')+L('Fundo Prev Multi XPTO','','PGBL')+L('Saldo','R$ 40.000,00')+L('Total investido','R$ 35.000,00')),
c('tema escuro ações',T('Ações')+L('ITSA4','R$ 14.521,00','Quantidade 1.300 · Preço médio R$ 10,02'),{escuro:1}),
c('cripto',T('Cripto')+L('Bitcoin','R$ 9.000,00','0,0150 BTC')),
c('tela que não é carteira',T('Extrato da conta')+L('Pix recebido','R$ 200,00')+L('Mercado Bom','R$ 90,00')),
c('exterior: Nomad',T('Carteira')+L('AAPL','US$ 2,000.00','10 shares','US$ 500.00')+L('VOO','US$ 1,250.00','2.5 shares','US$ 250.00'),{f:'ext'}),
c('print de carteira nos EUA mandado no Brasil',T('Carteira')+L('AAPL','US$ 2,000.00','10 shares','US$ 500.00')),
],{
'ações: código, qtd e saldo':[2,/ITSA4.*\{1300 ;  ; 11,17\}/,/BBAS3.*\{50/],'ações: qtd e PM na linha':[2,/\{1300 ; 10,02/,/\{50 ; 27 /],'tela de um papel só':[1,/\{1300 ; 10,02 ; 11,17\}/],'lista CDB: nome e valor (Inter/Nubank)':[2,/\{5000\}/,/\{10000\}/],'CDB: valor atual e aplicado':[1,/\{5000\}/],'CDB: Valor bruto/líquido':[1,/\{5000\}/],'Tesouro no app do Tesouro':[1,/\{7500\}/],
'mista: ações + renda fixa na mesma tela':[2,/\{1300 ; 10,02/,/\{5000\}/],'fundo na lista: nome e valor':[1,/Fundo de investimento.*\{3000\}/],'caixinha':[1,/\{11700\}/],'previdência':[1,/\{35000\}/],'tema escuro ações':[1,/\{1300 ; 10,02/],'cripto':[1,/BTC Cripto.*\{0,015/],'tela que não é carteira':[0],'exterior: Nomad':[2,/\{10 ;  ; 200\}/],'print de carteira nos EUA mandado no Brasil':[0]});
