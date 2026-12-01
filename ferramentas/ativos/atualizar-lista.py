"""Atualiza a lista de papéis da busca do "Novo lançamento" (ASSET_RAW no app.jsx) com todos os papéis da B3.
Fonte: lista pública da brapi (sem chave). Mantém os nomes curtos que já estavam no app.
Uso, na raiz do projeto:  python3 ferramentas/ativos/atualizar-lista.py   (depois: npm run build)
A = ações e units; F = FIIs, Fiagro e FI-Infra; E = ETFs. BDRs ficam de fora (não há classe para eles)."""
import json, re, sys, urllib.request

def baixar(tipo):
    with urllib.request.urlopen(f"https://brapi.dev/api/quote/list?type={tipo}&limit=5000", timeout=60) as r:
        return json.load(r).get("stocks", [])

def nome_curto(n, t):
    n = re.sub(r"\s+", " ", (n or "").replace("|", " ").replace(";", " ").replace("`", "'")).strip()
    if not n or n.upper() == t:
        return t
    n = re.sub(r"\s+(S\.?\s?A\.?|S/A|LTDA\.?)$", "", n, flags=re.I).strip(" -,.")
    if n.isupper():  # "ITAUSA S.A" -> "Itausa"; siglas curtas ficam em maiúsculas
        pequenas = {"DE", "DA", "DO", "DAS", "DOS", "E", "EM", "NA", "NAS", "NO", "NOS"}
        n = " ".join(w.lower() if w in pequenas and k else (w if len(w) <= 3 and w.isalpha() and k else w.capitalize()) for k, w in enumerate(n.split()))
    return n[:60].rstrip(" -,.")

app = open("app.jsx", encoding="utf-8").read()
i = app.index("const ASSET_RAW = {"); j = app.index("\n};", i)
antigo = {}
for m in re.finditer(r"\n\s*(\w+):\s*`([^`]*)`", app[i:j]):
    for row in m.group(2).split(";"):
        if "|" in row:
            t, n = row.split("|", 1); antigo[t] = n

grupos = {"A": {}, "F": {}, "E": {}}
for x in baixar("stock") + baixar("fund"):
    t, st = x.get("stock", ""), x.get("subType")
    if not re.fullmatch(r"[A-Z0-9]{4}\d{1,2}", t or ""):
        continue
    ty = "A" if st in ("stock", "unit") else "E" if st == "etf" else "F" if st in ("fii", "fi-agro", "fi-infra", "fidc", "fip") else None
    if ty:
        grupos[ty][t] = antigo.get(t) or nome_curto(x.get("name"), t)
# papéis que já estavam e sumiram da lista (ex.: sem negócio no dia) continuam
for m in re.finditer(r"\n\s*(\w+):\s*`([^`]*)`", app[i:j]):
    for row in m.group(2).split(";"):
        if "|" in row:
            t, n = row.split("|", 1)
            if not any(t in g for g in grupos.values()) and m.group(1) in grupos:
                grupos[m.group(1)][t] = n

def linha(ty):
    # os que já estavam primeiro (os mais conhecidos aparecem antes na busca), depois o resto em ordem
    velhos = [t for t in antigo if t in grupos[ty]]
    novos = sorted(t for t in grupos[ty] if t not in antigo)
    return "  " + ty + ": `" + ";".join(f"{t}|{grupos[ty][t]}" for t in velhos + novos) + "`,"

novo = "const ASSET_RAW = {\n" + "\n".join(linha(ty) for ty in ("A", "F", "E"))
app = app[:i] + novo + app[j:]
open("app.jsx", "w", encoding="utf-8").write(app)
print({k: len(v) for k, v in grupos.items()})
