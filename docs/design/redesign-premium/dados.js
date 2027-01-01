/* dados inventados; hoje = quarta, 16/12/2026. Tudo o que aparece na tela é somado daqui. */
const HOJE=16,DS=['dom','seg','ter','qua','qui','sex','sáb'],DSL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],MES=['','janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const H={HC:{n:'Hospital Central',cu:'Central',sg:'HC',b:1700,pg:'dia 10 do mês seguinte'},UPA:{n:'UPA Norte',cu:'UPA Norte',sg:'UPA',b:1200,pg:'dia 15, plantões até o dia 10'},HSL:{n:'Hospital São Lucas',cu:'São Lucas',sg:'HSL',b:1600,pg:'dia 8 do mês seguinte'}};
const T={SD:{n:'Dia',h:'7h às 19h',c:12,i:7},SN:{n:'Noite',h:'19h às 7h',c:12,i:19},'24':{n:'24 horas',h:'7h às 7h',c:24,i:7}};
const mk=(m,d,h,t)=>({id:`${m}-${d}-${h}-${t}`,m,d,h,t,b:H[h].b*(t==='24'?2:1),novo:false,recM:false});
let P=[[12,2,'UPA','SD'],[12,3,'HC','SN'],[12,5,'UPA','SD'],[12,6,'HSL','24'],[12,8,'HC','SN'],[12,9,'UPA','SN'],[12,12,'HC','SD'],[12,13,'HSL','SD'],[12,17,'HC','SN'],[12,19,'HSL','SD'],[12,20,'UPA','SD'],[12,22,'HC','SN'],[12,26,'HC','SD'],[12,27,'HSL','24'],[12,30,'UPA','SD'],
 [11,2,'HC','SN'],[11,5,'UPA','SD'],[11,8,'HSL','SD'],[11,10,'HC','SN'],[11,14,'HC','SD'],[11,16,'UPA','SD'],[11,19,'HC','SN'],[11,22,'HSL','24'],[11,24,'HC','SN'],[11,28,'UPA','SD'],
 [1,3,'HSL','24'],[1,5,'HC','SN'],[1,9,'UPA','SD'],[1,12,'HC','SN'],[1,16,'HC','SD'],[1,19,'HC','SN'],[1,24,'HSL','SD'],[1,26,'HC','SN']].map(a=>mk(...a));
const liq=p=>p.b*.85;
const cai=p=>p.h==='UPA'?(p.d<=10?`15/${String(p.m).padStart(2,'0')}`:`15/${String(p.m%12+1).padStart(2,'0')}`):`${p.h==='HC'?'10':'08'}/${String(p.m%12+1).padStart(2,'0')}`;
const sit=p=>p.recM||p.m===11||(p.m===12&&p.h==='UPA'&&p.d<=10)?'rec':p.m===12&&p.d<=HOJE?'feito':'fut';
const SIT={rec:'Recebido',feito:'Feito, a receber',fut:'Marcado'};
/* caixa de dezembro: t r=entra, s=sai */
let F=[{id:'r1',d:5,t:'r',n:'Diarismo Hospital Norte',v:18700,ok:1},{id:'r2',d:8,t:'r',n:'Hospital São Lucas',e:'2 plantões de outubro',v:5440,ok:0},{id:'r3',d:10,t:'r',n:'Hospital Central',e:'5 plantões de novembro',v:7225,ok:1},{id:'r4',d:14,t:'r',n:'Proventos',e:'fundos e ações',v:1284,ok:1},{id:'r5',d:15,t:'r',n:'UPA Norte',e:'3 plantões de dezembro',v:3060,ok:1},{id:'r6',d:21,t:'r',n:'Clínica Sul',e:'consultas',v:4250,ok:0},{id:'r7',d:28,t:'r',n:'Proventos',e:'previstos',v:612,ok:0},
 {id:'s1',d:5,t:'s',n:'Plano de saúde',v:1340,ok:1},{id:'s2',d:10,t:'s',n:'Aluguel',v:4800,ok:1},{id:'s3',d:10,t:'s',n:'Contador',v:650,ok:1},{id:'s4',d:12,t:'s',n:'Condomínio',v:980,ok:1},{id:'s5',d:15,t:'s',n:'Escola',v:2900,ok:1},{id:'s6',d:18,t:'s',n:'Cartão de crédito',v:6420,ok:0},{id:'s7',d:22,t:'s',n:'Internet e luz',v:640,ok:0},{id:'s8',d:28,t:'s',n:'Seguro do carro',v:410,ok:0}];
const CX0=42380,INVMES=5000;
const som=(f)=>F.filter(f).reduce((a,x)=>a+x.v,0);
const saldo=()=>CX0-INVMES+som(x=>x.t==='r'&&x.ok)-som(x=>x.t==='s'&&x.ok),previsto=()=>saldo()+som(x=>x.t==='r'&&!x.ok)-som(x=>x.t==='s'&&!x.ok);
let GUIA={v:4120,d:20,ok:0};const SEPARE=[['Diarismo Hospital Norte',3300],['Hospital Central',1275],['UPA Norte',540]];
const C=[{k:'rf',n:'Renda fixa',v:178400,g:14210,a:[['Tesouro IPCA+ 2035',72300],['CDB 110% do CDI',61100],['LCI 93% do CDI',45000]]},{k:'ac',n:'Ações',v:102350,g:11940,a:[['ITSA4',38210],['BBAS3',33640],['CXSE3',30500]]},{k:'fi',n:'Fundos imobiliários',v:84730,g:3120,a:[['KNRI11',31480],['HGLG11',29050],['MXRF11',24200]]},{k:'et',n:'ETFs',v:41900,g:4310,a:[['BOVA11',23500],['IVVB11',18400]]},{k:'ex',n:'Exterior',v:23900,g:1550,a:[['VOO',23900]]}];
const INV=C.reduce((a,c)=>a+c.v,0),GANHO=C.reduce((a,c)=>a+c.g,0);
const PROV=[1180,1310,1420,1240,1690,1515,1380,1610,1725,1490,1560,1284];
const RENT=[.9,-.4,1.3,.7,1.1,-.8,.6,1.4,.2,1.2,-.3,1.1];
/* patrimônio por dia (0 = hoje), curva inventada e sempre igual */
const onda=d=>Math.sin(d/9.3)*1900+Math.sin(d/23+1.3)*3100+Math.sin(d/3.1+.4)*620+Math.sin(d/61+2)*5200;
const base=d=>{const t=(d+1080)/1080;return 196000+292000*(t*.78+t*t*.22)};
const hist=d=>base(d)+onda(d);
const patr=d=>hist(d)*(1)+(saldo()+INV-hist(0))*Math.pow((d+1080)/1080,6);
const dt=d=>new Date(2026,11,16+d);const dbr=x=>`${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}`;const m3=x=>MES[x.getMonth()+1].slice(0,3);
