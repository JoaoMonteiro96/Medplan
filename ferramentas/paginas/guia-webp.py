# Depois de capturar-guia.cjs: conheca/img/g-NN.webp e ferramentas/paginas/guia.json (onde tocar e o número do caixa em cada tela).
import glob, json, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); S = os.path.join(R, "ferramentas/saida/guia-site")
d = json.load(open(os.path.join(S, "guia.json"), encoding="utf-8")); telas = []
for i, t in enumerate(d["telas"]):
    im = Image.open(f"{S}/g-{i:02d}.png").convert("RGB"); assert im.size == (780, 1688), im.size
    im.save(os.path.join(R, f"conheca/img/g-{i:02d}.webp"), quality=84, method=6)
    if not t: telas.append(None); continue
    x, y, w, h = t["r"]; fundo = im.getpixel((int((x + w + 3) * 2), int((y + h / 2) * 2)))
    telas.append({"k": t["k"], "r": [x, y, w, h], "v": t["v"], "s": t["s"], "p": int(t["p"]), "l": float(t["l"][:-2]), "c": t["c"].replace(" ", ""), "f": "#%02x%02x%02x" % fundo})
Image.open(f"{S}/voz.png").convert("RGB").save(os.path.join(R, "conheca/img/t-voz.webp"), quality=84, method=6)
json.dump({"telas": telas, "etapas": d["grupos"]}, open(os.path.join(R, "ferramentas/paginas/guia.json"), "w"), separators=(",", ":"))
print(len(telas), "telas,", sum(os.path.getsize(f) for f in glob.glob(os.path.join(R, "conheca/img/g-*.webp"))) // 1024, "KB")
