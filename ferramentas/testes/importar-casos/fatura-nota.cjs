// Casos inventados do Importar: mostra o que o app leu em cada um (não aprova nem reprova). Achados: docs/testes/importar-2026-12-29.md
const B=require('./base.cjs');const csv=(n,t)=>({n,m:'text/csv',b:t});const f='fatura';
const nota=(num,data,l)=>['NOTA DE CORRETAGEM','Nr. nota '+num+' Folha 1','Data pregão','99999999 1 '+data,...l];
B.roda([
{n:'CSV com hora na data',f,a:csv('a.csv','Data;Descrição;Valor\n15/12/2026 14:32;MERCADO BOM;210,45\n16/12/2026 09:10;POSTO SOL;150,00')},
{n:'CSV compras negativas',f,a:csv('b.csv','Data,Descrição,Valor\n2026-12-15,MERCADO BOM,-210.45\n2026-12-16,POSTO SOL,-150.00\n2026-12-17,PAGAMENTO,900.00')},
{n:'fatura em Excel',f,a:{n:'c.xlsx',m:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',b:B.xlsx({F:[['Fatura'],['Data','Lançamento','Valor (R$)'],['15/12/2026','MERCADO BOM',210.45],['16/12/2026','POSTO SOL',150]]})}},
{n:'foto na fatura',f,a:async v=>({n:'d.png',m:'image/png',b:await B.tela(v,'<h2>Fatura</h2>15/12 MERCADO BOM R$ 210,45<br>16/12 POSTO SOL R$ 150,00')})},
{n:'PDF sem texto (escaneado)',f,a:async v=>({n:'e.pdf',m:'application/pdf',b:await B.pdf(v,[''])})},
{n:'arquivo vazio',f,a:csv('v.csv','')},
{n:'PDF estragado',f,a:{n:'q.pdf',m:'application/pdf',b:'%PDF-1.4 lixo'}},
{n:'PDF Nubank',f,a:async v=>({n:'nu.pdf',m:'application/pdf',b:await B.pdf(v,['FATURA 10 JAN 2027 EMISSÃO E ENVIO 03 JAN 2027','Data de vencimento: 10 JAN 2027','28 DEZ •••• 1234 Mercado Bom R$ 210,45','02 JAN •••• 1234 Posto Sol R$ 150,00','03 JAN •••• 1234 Loja X - Parcela 2/3 R$ 99,90'])})},
{n:'PDF virada, texto com mais 2026',f,op:{},a:async v=>({n:'vi.pdf',m:'application/pdf',b:await B.pdf(v,['Fatura mensal - compras de 2026 e 2026 e 2026','Vencimento 10/01/2027','28/12 MERCADO BOM 210,45','02/01 POSTO SOL 150,00','03/01 FARMACIA LUA 99,90'])})},
{n:'mesmo arquivo 2x (toca de novo)',f,a:csv('a.csv','Data;Descrição;Valor\n15/12/2026;MERCADO BOM;210,45'),depois:async p=>(await B.poe(p,csv('a.csv','Data;Descrição;Valor\n15/12/2026;MERCADO BOM;210,45'))).linhas},
{n:'nota de corretagem na fatura',f,a:async v=>({n:'n.pdf',m:'application/pdf',b:await B.pdf(v,nota(123,'15/12/2026',['1-BOVESPA C VISTA PETR4 PN N2 100 30,00 3.000,00 D']))})},
{n:'CSV R$ e milhar com aspas',f,a:csv('m.csv','Data,Estabelecimento,Valor\n15/12/2026,"LOJA, SA","R$ 1.234,56"\n16/12/2026,POSTO,"R$ 50,00"')},
{n:'CSV ponto e virgula, valor 1234.5',f,a:csv('p.csv','Data;Descrição;Valor\n15/12/2026;LOJA;1234.5\n16/12/2026;POSTO;50')},
{n:'CSV data 2026/12/15',f,a:csv('dd.csv','Data;Descrição;Valor\n2026/12/15;LOJA;100,00')},
{n:'CSV sem cabeçalho',f,a:csv('sc.csv','15/12/2026;LOJA A;100,00\n16/12/2026;LOJA B;1.050,00')},
{n:'CSV tab utf16',f,a:{n:'u.csv',m:'text/csv',b:Buffer.concat([Buffer.from([255,254]),Buffer.from('Data\tDescrição\tValor\n15/12/2026\tLOJA\t100,00\n','utf16le')])}},
{n:'OFX cartão',f,a:{n:'o.ofx',b:'<OFX><STMTTRN><DTPOSTED>20261215120000[-3:BRT]<TRNAMT>-210.45<FITID>1<MEMO>MERCADO BOM</STMTTRN><STMTTRN><DTPOSTED>20261216<TRNAMT>-1.250,00<FITID>2<MEMO>LOJA</STMTTRN>'}},
{n:'OFX cartão com compra positiva',f,a:{n:'o2.ofx',b:'<OFX><CREDITCARDMSGSRSV1><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261215<TRNAMT>210.45<FITID>1<MEMO>MERCADO BOM</STMTTRN><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261216<TRNAMT>1250.00<FITID>2<MEMO>LOJA</STMTTRN>'}},
{n:'OFX duas compras mesmo FITID',f,a:{n:'o3.ofx',b:'<OFX><STMTTRN><DTPOSTED>20261215<TRNAMT>-20<FITID>0<MEMO>UBER</STMTTRN><STMTTRN><DTPOSTED>20261216<TRNAMT>-20<FITID>0<MEMO>UBER</STMTTRN>'}},
{n:'2 notas, 1 ilegível',f:'nota',a:async v=>[{n:'n1.pdf',m:'application/pdf',b:await B.pdf(v,nota(123,'15/12/2026',['1-BOVESPA C VISTA PETR4 PN N2 100 30,00 3.000,00 D']))},{n:'n2.pdf',m:'application/pdf',b:await B.pdf(v,['nada aqui'])}]},
{n:'mesma nota 2x no lote',f:'nota',a:async v=>{const b=await B.pdf(v,nota(123,'15/12/2026',['1-BOVESPA C VISTA PETR4 PN N2 100 30,00 3.000,00 D']));return[{n:'n1.pdf',m:'application/pdf',b},{n:'n1 (1).pdf',m:'application/pdf',b}]}},
{n:'fatura na nota',f:'nota',a:async v=>({n:'fat.pdf',m:'application/pdf',b:await B.pdf(v,['Fatura','15/12 MERCADO BOM 210,45'])})},
{n:'nota nome da empresa/BDR/ETF/FII',f:'nota',a:async v=>({n:'n5.pdf',m:'application/pdf',b:await B.pdf(v,nota(55,'15/12/2026',['1-BOVESPA C VISTA PETROBRAS PN N2 100 30,00 3.000,00 D','1-BOVESPA C VISTA APPLE DRN 10 50,00 500,00 D','1-BOVESPA C VISTA ISHARE BOVA CI 10 120,00 1.200,00 D','1-BOVESPA C VISTA FII CSHG LOG HGLG11 CI ER 10 160,00 1.600,00 D','1-BOVESPA C VISTA AAPL34 DRN 5 50,00 250,00 D','1-BOVESPA V FRACIONARIO VALE ON NM 7 60,00 420,00 C']))}),max:9},
]);
