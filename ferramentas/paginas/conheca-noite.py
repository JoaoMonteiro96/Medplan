# Proposta "Uma noite só" da /conheca (31/12/2026): o modelo que o João mandou, com o celular do Sallos no lugar do globo.
# As listas e o motor do teste vêm da página atual (conheca.py e conheca-molde.html): nada de texto em dois lugares.
# Uso, na raiz: python3 ferramentas/paginas/conheca-noite.py SAIDA.html [--junto]   (--junto = um arquivo só, com imagens e letras dentro)
import base64, html, json, os, re, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "../..")
ler = lambda n: open(os.path.join(AQUI, n), encoding="utf-8").read()
e = lambda x: html.escape(x, quote=False)
L = {}; exec(ler("conheca.py").split("AQUI = ")[0], L)  # só as listas
guia = json.loads(ler("guia.json")); ag = json.loads(ler("agenda.json")); tela = guia["telas"]
junto = "--junto" in sys.argv; SITE = "https://sallos.com.br" if junto else ""; LINK = SITE + L["LINK_COMECAR"]
LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="26" fill="#34D399"/><g transform="translate(0 4)" fill="#0B2A20"><rect x="32" y="44" width="13" height="34" rx="6.5"/><rect x="55" y="28" width="13" height="50" rx="6.5"/><circle cx="61.5" cy="17" r="7"/></g></svg>'
SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
CRIAR = f'<a class="bt" href="{LINK}"><span><i data-t="Criar minha conta">Criar minha conta</i></span></a>'
frases = "".join(f'<div class="frase" data-k="{k}"><i class="pt"></i><h2><button type="button">{t}</button></h2><p>{e(p)}</p></div>' for k, t, p in [
 (1, "Quando é <br>o plantão.", f'{ag["total"]} plantões em {ag["mes"]}, {ag["feitos"]} feitos. O próximo é sexta, {ag["prox"]["dia"]}.'),
 (2, "Quem <br>te deve.", "UPA Girassol, R$ 1.700, atrasado desde 10 de dezembro."),
])
grupos = {g["nome"]: g for g in guia["etapas"]}; passos = {"t": tela, "e": []}
for n, k, q, ps, f in L["ETAPAS"]:
    g = grupos[k]; assert len(g["pts"]) == len(ps) == len(g["telas"]) - 1, k
    passos["e"].append({"n": n, "q": q, "i": g["telas"], "p": [[r, *x] for r, x in zip(g["pts"], ps)], "f": f})
etapas = "".join(f'<button type="button" class="lin" aria-pressed="{"true" if i == 0 else "false"}"><i class="pt"></i><b>{e(x[0])}</b><small>{e(x[2])}</small><em>{len(x[3])} toques</em></button>' for i, x in enumerate(L["ETAPAS"]))
pri = passos["e"][0]["i"][0]
telas = "".join(f'<img {"src" if i == pri else "data-src"}="img/g-{i:02d}.webp"{" loading=lazy class=on" if i == pri else ""} width="780" height="1688" alt="{"Tela Hoje do Sallos (valores de exemplo)" if i == pri else ""}">' for i in range(len(tela)))
def fala(f):
    fs = [x if x.endswith(".") else x + "." for x in f.split(". ")]
    return " ".join(f'<span>{"“" if i == 0 else ""}{e(x)}{"”" if i == len(fs) - 1 else ""}</span>' for i, x in enumerate(fs))
falas = "".join(f'<figure class="fala ver sobe"><blockquote>{fala(f)}</blockquote><figcaption><i class="pt"></i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, _ in L["DONOS"])
d = [L["datetime"].datetime.strptime(x, "%d/%m/%Y") for x, _ in L["DATAS"]]; assert (d[0].day, d[0].month, d[-1].day, d[-1].month) == (9, 12, 10, 2)
# o motor do teste é o mesmo da página atual: do comentário "o teste:" até o fim do atalho do link
m = ler("conheca-molde.html"); a = m.index("const G=/*PASSOS*/"); b = m.index("/* barra de cima: depois da abertura")
motor = m[a:b].replace(",calmo=matchMedia('(prefers-reduced-motion:reduce)'),lim=(x,a=0,z=1)=>Math.min(z,Math.max(a,x))", "").replace("$('gq').textContent=e.q;", "").replace("b.classList.toggle('ok',i<gn)", "0")
assert "calmo=matchMedia" not in motor and "'gq'" not in motor
fatias = "".join(f'<i class="fatia{" b" if abs(z) == 8 else ""}" style="transform:translateZ({z}px)"></i>' for z in (-8, -6, -4, -2, 0, 2, 4, 6, 8))
filtros = "".join(f'<filter id="bz{i}" x="-30%" width="160%" y="-5%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="70 0"/></filter>' for i in (0, 1))
t = ler("conheca-noite.html")
for k, v in {"/*MOTOR*/": motor, "/*PASSOS*/": json.dumps(passos, ensure_ascii=False, separators=(",", ":")), "<!--LOGO-->": LOGO, "<!--CRIAR-->": CRIAR, "<!--SETA-->": SETA, "<!--FATIAS-->": fatias, "<!--FRASES-->": frases, "<!--ETAPAS-->": etapas, "<!--TELAS-->": telas,
             "<!--FALAS-->": falas, "<!--DIAS-->": str((d[-1] - d[0]).days), "<!--FILTROS-->": filtros, "<!--MAIS-->": "".join(f"<li><b>{e(n)}</b><span>{e(x)}</span></li>" for n, x in L["MAIS"]),
             "<!--E-PARA-->": "".join(f"<li>{e(x)}</li>" for x in L["E_PARA"]), "<!--NAO-E-->": "".join(f"<li><b>{e(a)}</b> {e(b)}</li>" for a, b in L["NAO_E"]),
             "<!--FAQ-->": "".join(f"<details><summary>{e(q)}</summary><p>{e(r)}</p></details>" for q, r in L["FAQ"]), "<!--LINK-->": LINK, "<!--SITE-->": SITE}.items():
    assert k in t, k
    t = t.replace(k, v)
t = t.replace("R$ ", "R$\u00a0").replace("'R$\u00a0'", "'R$ '")
if junto:
    uri = lambda c, tipo: f"data:{tipo};base64," + base64.b64encode(open(os.path.join(RAIZ, c), "rb").read()).decode()
    # as três telas do celular que gira viram uma lista só, para não repetir as imagens
    tres = [uri(f"conheca/img/p-{n}.webp", "image/webp") for n in ("hoje", "agenda", "recebimentos")]
    t = re.sub(r"const TEL=\[.*?\]\.map\(s=>.*?\)\),", "const TEL=" + json.dumps(tres) + ",", t, count=1, flags=re.S)
    t = re.sub(r'(src|data-src)="img/([^"]+)"', lambda x: f'{x[1]}="{uri("conheca/img/" + x[2], "image/webp")}"', t)
    t = re.sub(r'<link rel="preload"[^>]*>\n', "", t)
    t = t.replace("</title>", '</title>\n<meta name="claude:search" content="Proposta de página de apresentação do Sallos, app de plantões e finanças para médicos. Fundo escuro, um celular que gira com a mão, um campo que calcula o dia em que o hospital paga e um teste do app por toques, com valores de exemplo." />', 1)
    t = re.sub(r"url\(\.\./fontes/([^)]+)\)", lambda x: f'url({uri("fontes/" + x[1], "font/woff2")})', t)
open(sys.argv[1], "w", encoding="utf-8").write(t); print(len(t) // 1024, "KB")
