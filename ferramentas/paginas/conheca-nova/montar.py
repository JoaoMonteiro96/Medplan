# Página /conheca no ar desde 01/01/2027 (a escolhida pelo Fernando, ajustada). Junta pagina.html, base.css, base.js e partes.html em conheca/index.html.
# Uso: python3 ferramentas/paginas/conheca-nova/montar.py
import os, re
A = os.path.dirname(os.path.abspath(__file__))
L = lambda f: open(os.path.join(A, f), encoding='utf-8').read()
# navegador antigo não conhece svh: escreve antes a mesma regra com vh
def antigo(s):
    return re.sub(r'<style>.*?</style>', lambda m: re.sub(r'(?<=[;{])([a-z-]+):([^;{}]*\dsvh[^;{}]*)', lambda d: d[0].replace('svh', 'vh') + ';' + d[0], m[0]), s, flags=re.S)
partes = dict(re.findall(r'<!--@(\w+)-->(.*?)(?=\n<!--@|\Z)', L('partes.html'), re.S))
s = L('pagina.html').replace('/*BASE*/', L('base.css')).replace('/*JS*/', L('base.js'))
for _ in range(3):
    s = re.sub(r'\[\[(\w+)\]\]', lambda x: partes[x[1]].strip(), s)
with open(os.path.join(A, '..', '..', '..', 'conheca', 'index.html'), 'w', encoding='utf-8') as f:
    f.write(antigo(s))
print('conheca/index.html', len(s) // 1024, 'KB')
