# Miniaturas do mural em 3D da /conheca (conheca/img/m-NN.webp), tiradas das telas já prontas.
# Rode depois de trocar as fotos das telas: python3 ferramentas/paginas/mural-webp.py
import os
from PIL import Image
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../conheca/img")
TELAS = ["t-deve", "g-08", "g-07", "t-cotacoes", "t-ferias", "g-11", "t-impostos", "t-voz", "g-15", "t-dividendos", "t-cobrar", "g-19"]
t = 0
for i, n in enumerate(TELAS):
    f = f"{IMG}/m-{i:02d}.webp"; Image.open(f"{IMG}/{n}.webp").convert("RGB").resize((300, 649), Image.LANCZOS).save(f, quality=74, method=6); t += os.path.getsize(f)
print(len(TELAS), "miniaturas,", t // 1024, "KB")
