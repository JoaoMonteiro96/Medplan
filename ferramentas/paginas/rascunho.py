# Rascunho da /conheca para quem ajuda no site (marketing): um arquivo só, que abre no computador da pessoa e edita clicando.
# Fazer:  python3 ferramentas/paginas/rascunho.py fazer PASTA/pagina-sallos.html
# Ler a volta (lista de mudanças; nada é executado):  python3 -I ferramentas/paginas/rascunho.py ler ARQUIVO.html [PASTA das imagens novas]
# As mudanças aprovadas pelo João são passadas à mão para conheca-molde.html e conheca.py. O arquivo não vai para o site nem para o Git.
import base64, hashlib, json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# os nomes daqui não podem ser iguais aos das cores do molde (--v, --lm, --noite, --nevoa, --tinta), senão a cor aponta para ela mesma
# desde 30/12/2026 o fundo da página é o papel (--papel); o verde do app só aparece nos botões de dentro do teste
CORES = [("verde", "Verde do app (botões do teste)", "#15803D"), ("limao", "Verde-limão (marca-texto e destaques)", "#D4F871"), ("escuro", "Verde-escuro (bloco escuro e botões)", "#052419"), ("fundo", "Fundo de papel", "#F6F3EA"), ("texto", "Texto", "#0F2219")]
if 'id="cena"' not in open(os.path.join(RAIZ, "conheca/index.html"), encoding="utf-8").read():
    sys.exit("O rascunho editável foi feito para a página antiga (até 01/01/2027). A página nova ainda não tem esse arquivo.")
b64 = lambda p: base64.b64encode(open(os.path.join(RAIZ, p), "rb").read()).decode()


def troca(s, a, b, n=None):
    assert s.count(a) >= 1 and (n is None or s.count(a) == n), (a, s.count(a))
    return s.replace(a, b)


def fazer(saida):
    s = open(os.path.join(RAIZ, "conheca/index.html"), encoding="utf-8").read()
    feito = hashlib.sha256(s.encode()).hexdigest()[:10]
    s = troca(s, '<html lang="pt-BR">', f'<html lang="pt-BR" data-feito="{feito}">', 1)
    s = re.sub(r'<title>.*?</title>', '<title>Rascunho da página do Sallos</title>\n<meta name="robots" content="noindex" />', s, count=1)
    s = re.sub(r'<link rel="(?:canonical|preload|icon|apple-touch-icon)"[^>]*>\n?|<meta (?:property="og:|name="twitter:)[^>]*>\n?', '', s)
    # as letras vão no fim do arquivo, para o código da página continuar fácil de ler
    s, n = re.subn(r'@font-face\{[^}]*\}\n?', '', s); assert n == 4
    letras = "".join(f'@font-face{{font-family:{f};font-weight:300 900;src:url(data:font/woff2;base64,{b64("fontes/" + f.lower() + "-latin-wght-normal.woff2")}) format("woff2")}}' for f in ("Gabarito", "Figtree"))
    letras += "".join(f'@font-face{{font-family:Manrope;font-weight:{w};src:url(data:font/woff2;base64,{b64(f"fontes/manrope-latin-{w}-normal.woff2")}) format("woff2")}}' for w in (600, 700))
    # cores com nome, para trocar num lugar só
    ini = s.index("<style>")
    cab, corpo = s[:ini], s[ini:]
    for k, _, h in CORES:
        corpo = troca(corpo, h, f"var(--{k})")
    raiz = ":root{" + ";".join(f"--{k}:{h}" for k, _, h in CORES) + "}\n"
    s = cab + corpo.replace("<style>\n", "<style>\n/* cores da página */\n" + raiz, 1)
    # imagens: ficam no fim, cada uma com o seu nome
    imgs = {}
    def foto(m):
        imgs[m[1]] = "data:image/webp;base64," + b64(f"conheca/img/{m[1]}.webp")
        return f'data-f="{m[1]}"'
    # a tela do calendário (em "Com o Sallos") tem nome próprio, mesmo quando o arquivo é igual ao de uma tela do teste: trocar uma não mexe na outra
    def agenda(m):
        imgs["agenda"] = "data:image/webp;base64," + b64(f"conheca/img/{m[2]}.webp")
        return m[1] + 'data-f="agenda"'
    s, n = re.subn(r'(<div class="cft"><img )src="img/([\w-]+)\.webp"', agenda, s); assert n == 1, n
    s = re.sub(r'(?:data-)?src="img/([\w-]+)\.webp"', foto, s); assert len(imgs) == 20, len(imgs)  # a tela do calendário e as telas do teste (telas iguais do teste usam um arquivo só)
    s = re.sub(r'href="/', 'href="https://sallos.com.br/', s)
    fim = '<!-- Daqui para baixo: letras, imagens e o modo de edição. Não precisa mexer. -->\n'
    fim += f'<style id="letras">{letras}</style>\n<script data-ed id="cores" type="application/json">{json.dumps(CORES, ensure_ascii=False)}</script>\n'
    fim += f'<script data-ed id="imagens" type="application/json">{json.dumps(imgs)}</script>\n<script data-ed id="estado" type="application/json">{{}}</script>\n'
    fim += "<script data-ed>" + open(os.path.join(RAIZ, "ferramentas/paginas/rascunho-editor.js"), encoding="utf-8").read() + "</script>\n"
    s = troca(s, "</body>", fim + "</body>", 1)
    assert "img/" not in s.split("<!-- Daqui para baixo")[0]
    open(saida, "w", encoding="utf-8").write(s)
    print(saida, round(len(s.encode()) / 1e6, 1), "MB,", len(imgs), "imagens")


def ler(arq, pasta=None):
    s = open(arq, encoding="utf-8").read()
    m = re.search(r'<script[^>]*id="estado"[^>]*>(.*?)</script>', s, re.S)
    e = json.loads(m[1]) if m else {}
    agora = hashlib.sha256(open(os.path.join(RAIZ, "conheca/index.html"), encoding="utf-8").read().encode()).hexdigest()[:10]
    if f'data-feito="{agora}"' not in s:
        print("ATENÇÃO: a página mudou depois que este rascunho foi feito.")
    for v in sorted(e.get("t", {}).values(), key=lambda v: v["i"]):
        print("- de:  ", v["de"], "\n  para:", v["para"])
    for k, v in e.get("c", {}).items():
        print("- cor", k, "->", v)
    print("- ordem:", e.get("o") or "igual", "| escondidas:", e.get("h") or "nenhuma")
    for k, v in e.get("g", {}).items():
        t = re.fullmatch(r"data:image/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)", v)
        print("- imagem", k, "trocada" if t else "em formato estranho")
        if t and pasta and re.fullmatch(r"[\w-]+", k):
            open(os.path.join(pasta, f"{k}.{t[1]}"), "wb").write(base64.b64decode(t[2]))
    print("- recado:", e.get("r") or "nenhum")
    print("(Se a pessoa mexeu no código à mão, compare também o começo do arquivo com um rascunho novo.)")


if __name__ == "__main__":
    fazer(sys.argv[2]) if sys.argv[1] == "fazer" else ler(*sys.argv[2:4])
