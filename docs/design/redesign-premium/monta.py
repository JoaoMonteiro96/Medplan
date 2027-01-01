import re,base64,os,json
D=os.path.dirname(os.path.abspath(__file__))+'/';RZ=os.path.abspath(D+'../../..')+'/';F=RZ+'fontes/';b=lambda p:base64.b64encode(open(p,'rb').read()).decode();r=lambda p:open(D+p,encoding='utf-8').read()
I=json.loads(r('icones.json'))  # Lucide 0.468 (ISC)
fo=''.join(f"@font-face{{font-family:{f};font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b(F+a)}) format('woff2')}}" for f,w,a in [('Manrope',500,'manrope-latin-500-normal.woff2'),('Manrope',600,'manrope-latin-600-normal.woff2'),('Manrope',700,'manrope-latin-700-normal.woff2'),('Inter',400,'inter-latin-400-normal.woff2'),('Inter',500,'inter-latin-500-normal.woff2'),('Inter',600,'inter-latin-600-normal.woff2')])
h=r('casca.html').replace('/*FONTES*/',fo).replace('/*CSS*/',r('estilo.css')).replace('LOGO',b(RZ+'sallos-180.png'))
h=re.sub(r'\{([a-z-]+)\}',lambda m:I.get(m[1],m[0]),h)
h=h.replace('/*JS*/','/* ícones: Lucide 0.468, licença ISC */const ICO='+json.dumps(I)+';\n'+r('dados.js')+r('app.js'))
i=h.index('</style>')+8  # a cabeça (título, fontes e estilo) vai no <head>
os.makedirs(D+'saida',exist_ok=True)
open(D+'saida/index.html','w',encoding='utf-8').write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+h[:i]+'</head><body>'+h[i:]+'</body></html>');print(round(len(h)/1024),'KB')
