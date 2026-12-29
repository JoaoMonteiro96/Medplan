// Casos inventados do Importar: mostra o que o app leu em cada um (não aprova nem reprova). Achados: docs/testes/importar-2026-12-29.md
const B=require('./base.cjs');const {execFileSync}=require('child_process');const fs=require('fs');const csv=(n,t)=>({n,m:'text/csv',b:t});
const pdf=(n,l)=>async v=>({n,m:'application/pdf',b:await B.pdf(v,l)});
const nota=(num,data,l)=>['NOTA DE CORRETAGEM','Nr. nota '+num+' Folha 1','Data pregão','99999999 1 '+data,...l];
const tranca=(b,i)=>{process.chdir(require('os').tmpdir());fs.writeFileSync(`s${i}.pdf`,b);execFileSync('python3',['-I','-c',`import pypdf;w=pypdf.PdfWriter(clone_from="s${i}.pdf");w.encrypt("123");w.write("s${i}x.pdf")`]);return fs.readFileSync(`s${i}x.pdf`)};
B.roda([
{n:'2 notas com senha, digita 1x',f:'nota',a:async v=>[{n:'k1.pdf',m:'application/pdf',b:tranca(await B.pdf(v,nota(1,'15/12/2026',['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D'])),1)},{n:'k2.pdf',m:'application/pdf',b:tranca(await B.pdf(v,nota(2,'16/12/2026',['1-BOVESPA C VISTA VALE3 ON 10 60,00 600,00 D'])),2)}],depois:async p=>{await p.fill('input[type=password]','123');await p.click('text=Abrir PDF');await p.waitForTimeout(2500);return B.ver(p)}},
{n:'nota boa + nota com senha',f:'nota',a:async v=>[{n:'g1.pdf',m:'application/pdf',b:await B.pdf(v,nota(1,'15/12/2026',['1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D']))},{n:'g2.pdf',m:'application/pdf',b:tranca(await B.pdf(v,nota(2,'16/12/2026',['1-BOVESPA C VISTA VALE3 ON 10 60,00 600,00 D'])),3)}],depois:async p=>{await p.fill('input[type=password]','123');await p.click('text=Abrir PDF');await p.waitForTimeout(2500);return B.ver(p)}},
{n:'nota com a data só no fim',f:'nota',a:pdf('df.pdf',['NOTA DE CORRETAGEM','1-BOVESPA C VISTA PETR4 PN 100 30,00 3.000,00 D','Líquido para 17/12/2026 3.001,00'])},
{n:'planilha própria: 2 compras do mesmo',f:'cplan',a:csv('c1.csv','Ativo;Quantidade;Preço médio\nITSA4;100;10,00\nITSA4;300;12,00\nBBAS3;50;27,00')},
{n:'planilha própria com renda fixa',f:'cplan',a:csv('c2.csv','Ativo;Quantidade;Preço médio;Valor investido\nITSA4;100;10,00;1.000,00\nCDB Banco X 2028;1;5.000,00;5.000,00\nTesouro Selic 2029;0,5;15.000,00;7.500,00')},
{n:'planilha própria "Preço de compra"',f:'cplan',a:csv('c3.csv','Papel;Qtd;Preço de compra\nITSA4;100;10,00')},
{n:'planilha própria excel sem cabeçalho',f:'cplan',a:{n:'c4.xlsx',b:B.xlsx({A:[['ITSA4',100,10],['BBAS3',50,27.5]]})}},
{n:'planilha .ods',f:'cplan',a:{n:'c5.ods',b:B.xlsx({A:[['Ativo','Quantidade','Preço médio'],['ITSA4',100,10]]},'ods')}},
{n:'2 corretoras: PETR4 em cada',f:'cplan',a:[csv('xp.csv','Ativo;Quantidade;Preço médio\nITSA4;100;10,00'),csv('rico.csv','Ativo;Quantidade;Preço médio\nITSA4;200;13,00')]},
{n:'2 planilhas, 1 ruim',f:'cplan',a:[csv('ruim.csv','oi;tudo;bem'),csv('ok.csv','Ativo;Quantidade;Preço médio\nITSA4;200;13,00')]},
{n:'B3 posição (abas)',f:'b3',a:{n:'posicao.xlsx',b:B.xlsx({'Acoes':[['Produto','Instituição','Conta','Código de Negociação','CNPJ da Empresa','Quantidade','Preço de Fechamento','Valor Atualizado'],['ITSA4 - ITAUSA S.A.','XP','1','ITSA4','','1300',11.17,14521],['','','','','','','',''],['','','','','','','Total',14521]],'Tesouro Direto':[['Produto','Instituição','Código ISIN','Indexador','Vencimento','Quantidade','Valor Aplicado','Valor bruto','Valor líquido','Valor Atualizado'],['Tesouro Selic 2029','XP','','SELIC','01/03/2029',0.5,7500,8000,7900,8000]],'Renda Fixa':[['Produto','Instituição','Emissor','Código','Indexador','Tipo','Quantidade','Preço Atualizado MTM','Valor Atualizado MTM','Preço Atualizado CURVA','Valor Atualizado CURVA'],['CDB - CDB123 - BANCO X','XP','BANCO X','CDB123','DI','',5,'-','-',1100,5500]]})}},
{n:'planilha própria mandada na B3',f:'b3',a:csv('pp.csv','Ativo;Quantidade;Preço médio\nITSA4;100;10,00')},
{n:'B3 posição mandada em Planilha própria',f:'cplan',a:{n:'posicao.xlsx',b:B.xlsx({'Acoes':[['Produto','Instituição','Código de Negociação','Quantidade','Preço de Fechamento','Valor Atualizado'],['ITSA4 - ITAUSA','XP','ITSA4',1300,11.17,14521]]})}},
{n:'colar: tab do site',f:'cplan',a:csv('t.txt','ITSA4\t1.300\t11,17\nHGLG11\t180\t165,00')},
{n:'PDF carteira mista ações + RF',f:'cpdf',a:pdf('cm.pdf',['Posição consolidada','Ações','ITSA4 1.300 11,17 14.521,00','Renda Fixa','CDB BANCO X 110% CDI 5.000,00 5.500,00','Tesouro Selic 2029 7.500,00 8.000,00'])},
{n:'exterior CSV IBKR',f:'ext',a:csv('ib.csv','Symbol,Quantity,Cost Basis,Close Price,Value\nAAPL,10,1500.00,200.00,2000.00\nVOO,2.5,1000.00,500.00,1250.00')},
{n:'exterior frações e milhar',f:'ext',a:csv('ib2.csv','Symbol,Quantity,Average Price,Market Value\nBRK.B,1.234,400.00,"1,234.50"\nT,100,20.00,"2,000.00"')},
{n:'print: arquivo HEIC/estragado',f:'print',a:{n:'IMG.heic',m:'image/heic',b:'xxxx'}},
{n:'PDF na opção print/seletor',f:'print',a:pdf('x.pdf',['ITSA4 100 10,00 1.000,00'])},
]);
