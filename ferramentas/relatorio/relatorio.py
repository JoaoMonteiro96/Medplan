#!/usr/bin/env python3
"""Relatório de uso do Sallos em PDF (só totais, sem dados de ninguém).

Uso:
  python3 ferramentas/relatorio/relatorio.py            # busca os números no Supabase (função resumo_uso)
  python3 ferramentas/relatorio/relatorio.py --exemplo  # usa números inventados, para ver o visual
  --dias 3   período do relatório (padrão: os 3 últimos dias completos; o dia de hoje fica para o próximo relatório)
  --saida arquivo.pdf

Usa só a chave pública do app (a mesma do app.jsx). Nenhuma chave secreta.
"""
import argparse, datetime as dt, json, os, random, re, ssl, sys, urllib.request

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))

TELAS = {
    "inicio": "Hoje", "calendario": "Agenda", "faturamento": "Recebimentos", "despesas": "Contas",
    "organizacao": "Organizar (antiga)", "investimentos": "Investimentos", "metas": "Metas", "visao": "Relatórios (antiga)",
    "importar": "Importar", "backup": "Configurações",
    "ferias": "Férias", "vale": "Vale a pena?", "metaplantoes": "Metas em plantões", "ajuda": "Ajuda", "menosplantoes": "Menos plantões", "retro": "Retrospectiva", "semana": "Sua semana",
    "_modo:simples": "Usou no modo Simples", "_modo:completo": "Usou no modo Completo",
    "_m:guia": "1º passo: viu o guia", "_m:plantao": "1º passo: lançou plantão", "_m:conta": "1º passo: lançou conta",
    "_m:recebi": "1º passo: marcou recebido", "_m:indicou": "Convidou um colega",
    "_m:convite": "Chegou por convite", "_guia:plantao": "Fim do guia: lançar 1º plantão", "_guia:ver": "Fim do guia: ver o app primeiro",
    "_a:instalar": "Abriu como instalar",
    "voz": "Sallos Voice", "ano": "Visão do ano (computador)", "contato": "Falar com a gente", "agenda-ics": "Plantões na agenda do celular",
    "contabilidade": "Impostos",
    "deve": "Quem me deve", "_a:fatura": "Importar fatura (pelo cadastro de despesa)",
}
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
SEMANA = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]

VERDE, VERDE2 = HexColor("#0B3D2E"), HexColor("#0E5640")
VERDE_CLARO, VERDE_FUNDO = HexColor("#B9D8CB"), HexColor("#EEF5F1")
TINTA, CINZA, LINHA = HexColor("#14201B"), HexColor("#5F6B66"), HexColor("#E3E8E5")
BRANCO, BRANCO_70 = HexColor("#FFFFFF"), HexColor("#C9DDD4")
SOBE, DESCE = HexColor("#0E7A4F"), HexColor("#B4442E")


def fontes():
    f = os.path.join(AQUI, "fontes")
    for nome, arq in [("Titulo", "Manrope_800ExtraBold.ttf"), ("Numero", "Manrope_700Bold.ttf"),
                      ("Texto", "Inter_400Regular.ttf"), ("Forte", "Inter_600SemiBold.ttf")]:
        pdfmetrics.registerFont(TTFont(nome, os.path.join(f, arq)))


def nuvem():
    src = open(os.path.join(RAIZ, "app.jsx"), encoding="utf-8").read()
    m = re.search(r'CLOUD_DEFAULT = \{ url: "([^"]+)", key: "([^"]+)"', src)
    if not m or not m.group(2).startswith("sb_publishable_"):
        sys.exit("Não achei a chave pública no app.jsx")
    return m.group(1), m.group(2)


def buscar(dias):
    url, chave = nuvem()
    cab = {"apikey": chave, "Authorization": "Bearer " + chave, "Content-Type": "application/json"}
    # a senha do relatório (x-relatorio-key) normalmente é posta pelo próprio ambiente do Claude; aqui só se vier por variável
    if os.environ.get("RELATORIO_KEY"):
        cab["x-relatorio-key"] = os.environ["RELATORIO_KEY"]
    req = urllib.request.Request(url + "/rest/v1/rpc/resumo_uso", data=json.dumps({"dias": dias}).encode(), headers=cab)
    ca = os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE")
    ctx = ssl.create_default_context(cafile=ca) if ca and os.path.exists(ca) else ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.load(r)


def exemplo(dias):
    rnd = random.Random(7)
    hoje = dt.date.today() - dt.timedelta(days=1)  # o relatório fecha em ontem (dia completo)
    por_dia = []
    for i in range(13, -1, -1):
        d = hoje - dt.timedelta(days=i)
        a = rnd.randint(9, 16) + (14 - i) // 3 - (3 if d.weekday() >= 5 else 0)
        por_dia.append({"dia": d.isoformat(), "aparelhos": a, "aberturas": a * rnd.randint(5, 9)})
    base = [("inicio", 21, 160), ("calendario", 18, 96), ("faturamento", 15, 71), ("despesas", 12, 54),
            ("organizacao", 6, 19), ("metas", 4, 9), ("backup", 3, 4), ("investimentos", 2, 7)]
    tela = [{"tela": t, "aparelhos": a, "aberturas": v} for t, a, v in base]
    tela30 = [{"tela": t, "aparelhos": a * 2 + 3, "aberturas": v * 9} for t, a, v in base] + [{"tela": "visao", "aparelhos": 3, "aberturas": 5}]
    return {"v": 2, "de": (hoje - dt.timedelta(days=dias - 1)).isoformat(), "ate": hoje.isoformat(), "dias": dias,
            "aparelhos": 23, "aparelhos_antes": 19, "aberturas": 420, "aberturas_antes": 446, "novos": 4,
            "aparelhos_30": 41, "aparelhos_total": 58, "por_dia": por_dia, "por_tela": tela, "por_tela_30": tela30,
            "equipe": 3, "volta": {"d1_base": 31, "d1": 17, "d7_base": 24, "d7": 11, "d30_base": 12, "d30": 5},
            "passos": {"novos": 14, "guia": 11, "plantao": 9, "conta": 6, "recebi": 4},
            "modos": {"simples": 15, "completo": 8},
            "chamam": {"ativos30": 41, "instalou": 17, "avisos": 9},
            "lancar": {"guia_plantao": 9, "guia_ver": 4, "abriu": 12, "onde": 11, "dia": 10, "dinheiro": 10, "valor": 9, "cai": 6, "salvou": 6},
            "acoes": {"recebi": 9 * dias // 3, "cobrar": 3 * dias // 3, "cobrou": 2 * dias // 3, "indicou": 2 * dias // 3, "convite": 1 * dias // 3},
            "volta_plantao": {"no_dia": True, "com": 14, "com_base": 19, "sem": 4, "sem_base": 22, "com_semana": 9, "com_semana_base": 15, "sem_semana": 1, "sem_semana_base": 18}}


def data_br(s):
    d = dt.date.fromisoformat(s)
    return d.day, MESES[d.month - 1], d.year


def periodo(r):
    d1, m1, a1 = data_br(r["de"]); d2, m2, a2 = data_br(r["ate"])
    if r["de"] == r["ate"]:
        return f"{d2} de {m2} de {a2}"
    if m1 == m2 and a1 == a2:
        return f"{d1} a {d2} de {m2} de {a2}"
    return f"{d1} de {m1} a {d2} de {m2} de {a2}" if a1 == a2 else f"{d1} de {m1} de {a1} a {d2} de {m2} de {a2}"


def num(n):
    return f"{int(n):,}".replace(",", ".")


def variacao(agora, antes):
    if not antes:
        return ("primeiro período medido", CINZA) if agora else ("igual", CINZA)
    p = round((agora - antes) * 100 / antes)
    if p == 0:
        return "igual ao período anterior", CINZA
    return (f"{'+' if p > 0 else '−'}{abs(p)}% que o período anterior", SOBE if p > 0 else DESCE)


def montar(r, saida, extras=None):
    fontes()
    W, H = A4
    M = 40
    c = canvas.Canvas(saida, pagesize=A4)
    c.setTitle("Sallos: relatório de uso")
    c.setAuthor("Sallos")
    c.setFillColor(BRANCO); c.rect(0, 0, W, H, fill=1, stroke=0)

    # ---- faixa verde do topo ----
    topo = 196
    c.setFillColor(VERDE); c.rect(0, H - topo, W, topo, fill=1, stroke=0)
    c.setFillColor(BRANCO_70); c.setFont("Forte", 9.5)
    c.drawString(M, H - 42, "SALLOS  ·  RELATÓRIO DE USO")
    c.setFillColor(BRANCO); c.setFont("Titulo", 24)
    novo = int(r.get("v") or 1) >= 2  # função de 27/12/2026: fecha em ontem, só dias completos
    rotulo = (f"Últimos {r['dias']} dias completos" if novo else "Últimas 72 horas" if r["dias"] == 3 else f"Últimos {r['dias']} dias")
    c.drawString(M, H - 74, rotulo)
    c.setFillColor(BRANCO_70); c.setFont("Texto", 11)
    c.drawString(M, H - 93, periodo(r))

    # número principal
    c.setFillColor(BRANCO); c.setFont("Numero", 46)
    c.drawString(M, H - 156, num(r["aparelhos"]))
    w = pdfmetrics.stringWidth(num(r["aparelhos"]), "Numero", 46)
    c.setFont("Forte", 12); c.drawString(M + w + 10, H - 140, "pessoas usaram o app")
    txt, _ = variacao(r["aparelhos"], r["aparelhos_antes"])
    c.setFillColor(BRANCO_70); c.setFont("Texto", 10)
    c.drawString(M + w + 10, H - 156, txt if not r["aparelhos_antes"] else f"{txt} (antes: {num(r['aparelhos_antes'])})")

    # ---- três cartões ----
    y = H - topo - 22
    cw, ch, gap = (W - 2 * M - 2 * 12) / 3, 78, 12
    cartoes = [
        ("Telas abertas", num(r["aberturas"]), variacao(r["aberturas"], r["aberturas_antes"])),
        ("Pessoas novas", num(r["novos"]), ("abriram o app pela 1ª vez", CINZA)),
        ("Nos últimos 30 dias", num(r["aparelhos_30"]), (f"{num(r['aparelhos_total'])} desde o começo", CINZA)),
    ]
    for i, (tit, val, (sub, cor)) in enumerate(cartoes):
        x = M + i * (cw + gap)
        c.setFillColor(VERDE_FUNDO); c.roundRect(x, y - ch, cw, ch, 10, fill=1, stroke=0)
        c.setFillColor(CINZA); c.setFont("Forte", 9); c.drawString(x + 14, y - 22, tit)
        c.setFillColor(TINTA); c.setFont("Numero", 22); c.drawString(x + 14, y - 49, val)
        c.setFillColor(cor); c.setFont("Texto", 8.5); c.drawString(x + 14, y - 66, sub)
    y -= ch + 34

    # ---- gráfico: pessoas por dia (14 dias) ----
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Pessoas por dia")
    c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "últimos 14 dias  ·  em verde escuro, o período do relatório")
    y -= 16
    gh = 120
    hoje = dt.date.fromisoformat(r["ate"])
    dias14 = [hoje - dt.timedelta(days=i) for i in range(13, -1, -1)]
    mapa = {p["dia"]: p for p in r["por_dia"]}
    vals = [int(mapa.get(d.isoformat(), {}).get("aparelhos", 0)) for d in dias14]
    mx = max(vals + [1])
    topo_eixo = max(5, ((mx + 4) // 5) * 5)
    base_y = y - gh
    c.setStrokeColor(LINHA); c.setLineWidth(0.6)
    for k in range(0, 3):
        yy = base_y + gh * k / 2
        c.line(M + 22, yy, W - M, yy)
        c.setFillColor(CINZA); c.setFont("Texto", 7.5); c.drawRightString(M + 16, yy - 2.5, num(topo_eixo * k / 2))
    bw_total = (W - 2 * M - 22) / 14
    de = dt.date.fromisoformat(r["de"])
    for i, (d, v) in enumerate(zip(dias14, vals)):
        x = M + 22 + i * bw_total + bw_total * 0.18
        bw = bw_total * 0.64
        h = gh * v / topo_eixo
        c.setFillColor(VERDE2 if d >= de else VERDE_CLARO)
        if h > 0:
            c.roundRect(x, base_y, bw, h, 3, fill=1, stroke=0)
        c.setFillColor(TINTA); c.setFont("Numero", 8); c.drawCentredString(x + bw / 2, base_y + h + 4, str(v))
        c.setFillColor(CINZA); c.setFont("Texto", 7.5)
        c.drawCentredString(x + bw / 2, base_y - 11, str(d.day))
        c.drawCentredString(x + bw / 2, base_y - 20, SEMANA[d.weekday()])
    y = base_y - 50

    # ---- telas ----
    def tabela(y, titulo, linhas, sub):
        c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, titulo)
        c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, sub)
        y -= 20
        cx_pes, cx_abr, bar_x = W - M - 150, W - M, M + 145
        c.setFont("Forte", 8); c.setFillColor(CINZA)
        c.drawString(M, y, "TELA"); c.drawRightString(cx_pes, y, "PESSOAS"); c.drawRightString(cx_abr, y, "ABERTURAS")
        y -= 8
        mxp = max([l["aparelhos"] for l in linhas] + [1])
        passo = max(17, min(25, (y - 45 - reserva) / max(1, len(linhas))))  # cabe tudo antes do rodapé
        for l in linhas:
            c.setStrokeColor(LINHA); c.line(M, y, W - M, y)
            y -= passo - 8
            c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, TELAS.get(l["tela"], l["tela"]))
            bmax = cx_pes - 50 - bar_x
            c.setFillColor(VERDE_FUNDO); c.roundRect(bar_x, y - 1, bmax, 8, 4, fill=1, stroke=0)
            c.setFillColor(VERDE2); c.roundRect(bar_x, y - 1, max(8, bmax * l["aparelhos"] / mxp), 8, 4, fill=1, stroke=0)
            c.setFillColor(TINTA); c.setFont("Numero", 10)
            c.drawRightString(cx_pes, y, num(l["aparelhos"])); c.drawRightString(cx_abr, y, num(l["aberturas"]))
            y -= 8
        return y

    usadas = {l["tela"] for l in r["por_tela"]}
    paradas = [n for k, n in TELAS.items() if k not in usadas and k[0] != "_" and "antiga" not in n]
    txt_paradas = simpleSplit(", ".join(paradas), "Texto", 10, W - 2 * M) if paradas else []
    reserva = 40 + 13 * len(txt_paradas) if txt_paradas else 0  # guarda lugar para a lista do fim

    linhas = r["por_tela"][:11]
    if linhas:
        y = tabela(y, "Telas mais abertas", linhas, "no período do relatório")
    else:
        c.setFillColor(CINZA); c.setFont("Texto", 10); c.drawString(M, y, "Ninguém abriu o app no período.")
        y -= 20

    if txt_paradas and y - 33 - 13 * (len(txt_paradas) - 1) >= 40:
        y -= 18
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, "Telas que ninguém abriu no período")
        y -= 15
        c.setFillColor(CINZA); c.setFont("Texto", 10)
        for linha in txt_paradas:
            c.drawString(M, y, linha); y -= 13

    agora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3)))
    def rodape():
        c.setFillColor(CINZA); c.setFont("Texto", 7.5)
        c.drawString(M, 26, f"Gerado em {agora.day} de {MESES[agora.month - 1]} de {agora.year}, {agora:%H:%M} (Brasília)")
        c.drawRightString(W - M, 26, "Contagem anônima: um código aleatório por aparelho")
    rodape()
    if r.get("volta") or r.get("passos"):
        c.showPage()
        pagina_volta(c, r, W, H, M)
        rodape()
    lz = r.get("lancar") or {}
    if lz.get("abriu") or lz.get("guia_plantao") or lz.get("guia_ver"):
        c.showPage(); pagina_lancar(c, lz, W, H, M); rodape()
    if extras:
        c.showPage(); pagina_periodos(c, r, extras, W, H, M); rodape()
        r30 = extras.get(30) or {}
        if r30.get("por_tela"):
            c.showPage(); pagina_telas(c, r30, W, H, M); rodape()
    c.showPage(); c.save()


def pct(a, b):
    return f"{round(a * 100 / b)}%" if b else "—"


def pagina_volta(c, r, W, H, M):
    """2ª página: quem volta, primeiros passos e modo usado."""
    c.setFillColor(BRANCO); c.rect(0, 0, W, H, fill=1, stroke=0)
    y = H - 56
    c.setFillColor(TINTA); c.setFont("Titulo", 20); c.drawString(M, y, "Quem volta e como começa")
    y -= 18
    c.setFillColor(CINZA); c.setFont("Texto", 10)
    c.drawString(M, y, "Números mínimos: quem desligou a contagem não aparece. Celular e computador contam como 2.")
    if r.get("equipe"):
        y -= 14
        c.drawString(M, y, f"Fora da conta: {num(r['equipe'])} aparelho(s) da equipe (marcados com sallos.com.br/?equipe=1).")
    novo = int(r.get("v") or 1) >= 2
    if novo:
        y -= 14
        c.drawString(M, y, "Desde 27/12/2026 o relatório conta só dias completos (até ontem). Não compare com os relatórios de antes.")
    y -= 26 if novo else 30

    # ---- três cartões de volta ----
    v = r.get("volta") or {}
    cw, ch, gap = (W - 2 * M - 2 * 12) / 3, 92, 12
    cards = [("Voltou no dia seguinte", v.get("d1", 0), v.get("d1_base", 0)),
             ("Voltou na 2ª semana", v.get("d7", 0), v.get("d7_base", 0)),
             ("Voltou depois de 1 mês", v.get("d30", 0), v.get("d30_base", 0))]
    for i, (tit, a, b) in enumerate(cards):
        x = M + i * (cw + gap)
        c.setFillColor(VERDE_FUNDO); c.roundRect(x, y - ch, cw, ch, 10, fill=1, stroke=0)
        c.setFillColor(CINZA); c.setFont("Forte", 9); c.drawString(x + 14, y - 22, tit)
        c.setFillColor(TINTA); c.setFont("Numero", 26); c.drawString(x + 14, y - 54, pct(a, b))
        c.setFillColor(CINZA); c.setFont("Texto", 8.5)
        c.drawString(x + 14, y - 74, f"{num(a)} de {num(b)} que começaram" if b else "ainda sem gente suficiente")
    y -= ch + 40

    # ---- primeiros passos ----
    p = r.get("passos") or {}
    novos = p.get("novos", 0)
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Primeiros passos")
    c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "de quem começou nos últimos 30 dias")
    y -= 22
    etapas = [("Começaram a usar", novos), ("Terminaram o guia de abertura", p.get("guia", 0)),
              ("Lançaram o 1º plantão", p.get("plantao", 0)), ("Colocaram a 1ª conta", p.get("conta", 0)),
              ("Marcaram o 1º \"Caiu na conta\"", p.get("recebi", 0))]
    bar_x, bar_w = M + 190, W - 2 * M - 190 - 90
    for nome, val in etapas:
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, nome)
        c.setFillColor(VERDE_FUNDO); c.roundRect(bar_x, y - 1, bar_w, 9, 4, fill=1, stroke=0)
        if novos and val:
            c.setFillColor(VERDE2); c.roundRect(bar_x, y - 1, max(9, bar_w * min(1, val / novos)), 9, 4, fill=1, stroke=0)
        c.setFillColor(TINTA); c.setFont("Numero", 10)
        c.drawRightString(W - M - 40, y, num(val)); c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, pct(val, novos))
        y -= 24
    y -= 20

    # ---- modo ----
    m = r.get("modos") or {}
    s_, co = m.get("simples", 0), m.get("completo", 0)
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Modo usado")
    c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "no período do relatório")
    y -= 26
    tot = s_ + co
    largura = W - 2 * M
    if tot:
        ws = largura * s_ / tot
        c.setFillColor(VERDE2); c.roundRect(M, y - 4, max(ws, 1), 16, 6, fill=1, stroke=0)
        c.setFillColor(VERDE_CLARO); c.roundRect(M + ws, y - 4, max(largura - ws, 1), 16, 6, fill=1, stroke=0)
        y -= 22
        c.setFillColor(TINTA); c.setFont("Forte", 10)
        c.drawString(M, y, f"Simples: {num(s_)} ({pct(s_, tot)})"); c.drawRightString(W - M, y, f"Completo: {num(co)} ({pct(co, tot)})")
    else:
        c.setFillColor(CINZA); c.setFont("Texto", 10); c.drawString(M, y, "Ainda sem dados do modo (começa a contar com a versão nova do app).")

    def barra(y, nome, val, base, obs=""):
        bx, bw = M + 250, W - 2 * M - 250 - 110
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, nome)
        c.setFillColor(VERDE_FUNDO); c.roundRect(bx, y - 1, bw, 9, 4, fill=1, stroke=0)
        if base and val:
            c.setFillColor(VERDE2); c.roundRect(bx, y - 1, max(9, bw * min(1, val / base)), 9, 4, fill=1, stroke=0)
        pouca = base < 20  # com pouca gente a porcentagem engana: fica só "N de M"
        c.setFillColor(TINTA); c.setFont("Numero", 10); c.drawRightString(W - M - 40, y, f"{num(val)} de {num(base)}")
        if not pouca:
            c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, pct(val, base))
        return y - 22

    # ---- quem lançou o 1º plantão volta mais? ----
    vp = r.get("volta_plantao")
    if vp:
        y -= 38
        # 27/12/2026: só vale o plantão lançado no 1º dia de uso. Antes valia em qualquer dia, e quem voltou e só então lançou contava como "lançou e voltou".
        nd = bool(vp.get("no_dia"))
        c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Quem lança o plantão já no 1º dia volta mais?" if nd else "Quem lança o primeiro plantão volta mais?")
        c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "de quem começou há 7 dias ou mais")
        y -= 22
        sim, nao = ("Lançou no 1º dia", "Não lançou no 1º dia") if nd else ("Lançou plantão", "Não lançou")
        y = barra(y, f"{sim} e voltou outro dia", vp.get("com", 0), vp.get("com_base", 0))
        y = barra(y, f"{nao} e voltou outro dia", vp.get("sem", 0), vp.get("sem_base", 0))
        y = barra(y, f"{sim} e voltou depois de 1 semana", vp.get("com_semana", 0), vp.get("com_semana_base", 0))
        y = barra(y, f"{nao} e voltou depois de 1 semana", vp.get("sem_semana", 0), vp.get("sem_semana_base", 0))

    # ---- o que chama de volta ----
    ch = r.get("chamam")
    if ch:
        y -= 16
        c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Instalou e ligou os avisos")
        c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "de quem usou nos últimos 30 dias")
        y -= 22
        y = barra(y, "Abre pelo ícone (app instalado)", ch.get("instalou", 0), ch.get("ativos30", 0))
        y = barra(y, "Ligou os avisos do celular", ch.get("avisos", 0), ch.get("ativos30", 0))
        c.setFillColor(CINZA); c.setFont("Texto", 9)
        c.drawString(M, y + 4, "Só conta quem abriu o app depois de 25/12/2026; nos primeiros dias o número é menor que o real.")
        y -= 8

    # ---- 27/12/2026: o que fizeram no período (só o fato: nunca valor, nome nem contato) ----
    ac = r.get("acoes")
    if ac is not None:
        y -= 16
        c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "O que fizeram")
        c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "aparelhos, no período do relatório  ·  conta da versão de 27/12/2026 em diante")
        y -= 12
        itens = [("Marcaram Recebi", "recebi"), ("Abriram Cobrar", "cobrar"), ("Enviaram a cobrança", "cobrou"),
                 ("Convidaram colega", "indicou"), ("Vieram por convite", "convite")]
        g2 = 8
        w5, h5 = (W - 2 * M - 4 * g2) / 5, 50
        for i, (nome, k) in enumerate(itens):
            x = M + i * (w5 + g2)
            c.setFillColor(VERDE_FUNDO); c.roundRect(x, y - h5, w5, h5, 8, fill=1, stroke=0)
            c.setFillColor(CINZA); c.setFont("Forte", 8); c.drawString(x + 10, y - 17, nome)
            c.setFillColor(TINTA); c.setFont("Numero", 18); c.drawString(x + 10, y - 39, num(ac.get(k, 0)))


def pagina_lancar(c, lz, W, H, M):
    """Onde a pessoa para ao lançar o 1º plantão (só o passo, nunca o que foi escrito)."""
    c.setFillColor(BRANCO); c.rect(0, 0, W, H, fill=1, stroke=0)
    y = H - 56
    c.setFillColor(TINTA); c.setFont("Titulo", 20); c.drawString(M, y, "Onde a pessoa para no 1º plantão")
    y -= 18
    c.setFillColor(CINZA); c.setFont("Texto", 10); c.drawString(M, y, "Últimos 30 dias. Só o passo a que ela chegou, nunca o que escreveu.")
    y -= 38

    def linha(y, nome, val, base, obs=""):
        bx, bw = M + 215, W - 2 * M - 215 - 80
        c.setFillColor(TINTA); c.setFont("Forte", 10.5); c.drawString(M, y, nome)
        c.setFillColor(VERDE_FUNDO); c.roundRect(bx, y - 2, bw, 12, 5, fill=1, stroke=0)
        if base and val:
            c.setFillColor(VERDE2); c.roundRect(bx, y - 2, max(12, bw * min(1, val / base)), 12, 5, fill=1, stroke=0)
        c.setFillColor(TINTA); c.setFont("Numero", 11); c.drawRightString(W - M - 38, y, num(val))
        c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, pct(val, base))
        if obs:
            c.setFillColor(DESCE); c.setFont("Texto", 9); c.drawString(M, y - 13, obs)
        return y - 36

    gp, gv = lz.get("guia_plantao", 0), lz.get("guia_ver", 0)
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "No fim da abertura, a pessoa escolheu")
    y -= 26
    y = linha(y, "Lançar o 1º plantão", gp, gp + gv)
    y = linha(y, "Ver o app primeiro", gv, gp + gv)
    y -= 22
    abriu = lz.get("abriu", 0)
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "De quem abriu a tela Lançar pela 1ª vez")
    y -= 26
    if not abriu:
        c.setFillColor(CINZA); c.setFont("Texto", 10); c.drawString(M, y, "Ainda ninguém desde que esta contagem começou.")
        return
    etapas = [("Abriu a tela Lançar", "abriu"), ("Escreveu o hospital", "onde"), ("Marcou o dia", "dia"), ("Chegou na parte do dinheiro", "dinheiro"),
              ("Escreveu o valor", "valor"), ("Disse quando cai", "cai"), ("Salvou", "salvou")]
    ant = None
    quedas = []
    for nome, k in etapas:
        v = lz.get(k, 0)
        fora = max(0, ant - v) if ant is not None else 0
        if fora: quedas.append((fora, nome))
        y = linha(y, nome, v, abriu, f"{num(fora)} {'pararam' if fora > 1 else 'parou'} antes daqui" if fora else "")
        ant = v
    y -= 6
    if quedas and abriu >= 5:
        maior = max(q[0] for q in quedas); onde = [n for q, n in quedas if q == maior]
        txt = f"Onde mais gente para: antes de \u201c{onde[0]}\u201d ({num(maior)} de {num(abriu)})."
        if len(onde) > 1:
            txt = f"Os pontos em que mais gente para: antes de {' e '.join(chr(8220) + n + chr(8221) for n in onde[:2])}."
        ls = simpleSplit(txt, "Forte", 11, W - 2 * M - 28); alt = 20 + 14 * len(ls)  # quebra a linha para não sair da caixa
        c.setFillColor(VERDE_FUNDO); c.roundRect(M, y + 12 - alt, W - 2 * M, alt, 8, fill=1, stroke=0)
        c.setFillColor(TINTA); c.setFont("Forte", 11)
        for k, l in enumerate(ls):
            c.drawString(M + 14, y - 9 - 14 * k, l)
    elif abriu < 5:
        c.setFillColor(CINZA); c.setFont("Texto", 10); c.drawString(M, y - 6, "Ainda é pouca gente para tirar conclusão.")


def media(a, b):
    return f"{a / b:.1f}".replace(".", ",") if b else "—"


def pagina_periodos(c, r, extras, W, H, M):
    """3ª página: 3, 7 e 30 dias lado a lado, e o dia a dia das últimas 2 semanas."""
    c.setFillColor(BRANCO); c.rect(0, 0, W, H, fill=1, stroke=0)
    y = H - 56
    c.setFillColor(TINTA); c.setFont("Titulo", 20); c.drawString(M, y, "Em 3, 7 e 30 dias")
    y -= 18
    c.setFillColor(CINZA); c.setFont("Texto", 10)
    c.drawString(M, y, "Entre parênteses, o período de mesmo tamanho logo antes.")
    y -= 34
    cols = [(r["dias"], r)] + [(d, extras[d]) for d in (7, 30) if extras.get(d) and d != r["dias"]]
    x0, cw = M + 190, (W - 2 * M - 190) / len(cols)
    c.setFont("Forte", 8); c.setFillColor(CINZA)
    for i, (d, _) in enumerate(cols):
        c.drawRightString(x0 + (i + 1) * cw, y, f"{d} DIAS")
    y -= 8

    def antes(a, b):
        return f"  ({num(b)})" if b is not None else ""
    linhas = [
        ("Pessoas que usaram", lambda x: (num(x["aparelhos"]), antes(0, x["aparelhos_antes"]))),
        ("Pessoas novas", lambda x: (num(x["novos"]), "")),
        ("Telas abertas", lambda x: (num(x["aberturas"]), antes(0, x["aberturas_antes"]))),
        ("Telas por pessoa", lambda x: (media(x["aberturas"], x["aparelhos"]), f"  ({media(x['aberturas_antes'], x['aparelhos_antes'])})")),
        ("No modo Simples", lambda x: (num((x.get("modos") or {}).get("simples", 0)), "")),
        ("No modo Completo", lambda x: (num((x.get("modos") or {}).get("completo", 0)), "")),
    ]
    if r.get("acoes") is not None:  # só o fato: nunca valor, nome nem contato
        ac = lambda k: (lambda x: (num((x.get("acoes") or {}).get(k, 0)) if x.get("acoes") is not None else "—", ""))
        linhas += [("Marcaram Recebi", ac("recebi")), ("Abriram Cobrar", ac("cobrar")), ("Enviaram a cobrança", ac("cobrou")),
                   ("Convidaram um colega", ac("indicou")), ("Vieram por convite", ac("convite"))]
    for nome, f in linhas:
        c.setStrokeColor(LINHA); c.line(M, y, W - M, y)
        y -= 16 if len(linhas) > 8 else 17
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, nome)
        for i, (_, x) in enumerate(cols):
            v, a = f(x)
            wa = pdfmetrics.stringWidth(a, "Texto", 9)
            c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(x0 + (i + 1) * cw, y, a)
            c.setFillColor(TINTA); c.setFont("Numero", 10); c.drawRightString(x0 + (i + 1) * cw - wa, y, v)
        y -= 7 if len(linhas) > 8 else 8
    y -= 28 if len(linhas) > 8 else 34

    # ---- dia a dia ----
    c.setFillColor(TINTA); c.setFont("Titulo", 13); c.drawString(M, y, "Dia a dia")
    c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawRightString(W - M, y, "últimos 14 dias")
    y -= 20
    hoje = dt.date.fromisoformat(r["ate"])
    mapa = {p["dia"]: p for p in r["por_dia"]}
    dias14 = [hoje - dt.timedelta(days=i) for i in range(0, 14)]
    mxv = max([int(mapa.get(d.isoformat(), {}).get("aberturas", 0)) for d in dias14] + [1])
    cx = [M + 150, M + 250, W - M]
    bar_x, bar_w = M + 270, W - M - 60 - (M + 270)
    c.setFont("Forte", 8); c.setFillColor(CINZA)
    c.drawString(M, y, "DIA"); c.drawRightString(cx[0], y, "PESSOAS"); c.drawRightString(cx[1], y, "TELAS ABERTAS"); c.drawRightString(cx[2], y, "POR PESSOA")
    y -= 8
    for d in dias14:
        p_ = mapa.get(d.isoformat(), {}); a, v = int(p_.get("aparelhos", 0)), int(p_.get("aberturas", 0))
        c.setStrokeColor(LINHA); c.line(M, y, W - M, y)
        y -= 15
        c.setFillColor(TINTA if a else CINZA); c.setFont("Forte", 10)
        c.drawString(M, y, f"{SEMANA[d.weekday()]}, {d.day:02d}/{d.month:02d}" + ("  (hoje)" if d == dt.date.today() else ""))
        c.setFont("Numero", 10); c.drawRightString(cx[0], y, num(a)); c.drawRightString(cx[1], y, num(v)); c.drawRightString(cx[2], y, media(v, a))
        if v:
            c.setFillColor(VERDE2 if d.weekday() < 5 else VERDE_CLARO); c.roundRect(bar_x, y - 1, max(4, bar_w * v / mxv), 8, 4, fill=1, stroke=0)
        y -= 7
    y -= 16
    c.setFillColor(CINZA); c.setFont("Texto", 9); c.drawString(M, y, "Barra clara: sábado e domingo.")


def pagina_telas(c, r30, W, H, M):
    """4ª página: todas as telas nos últimos 30 dias."""
    c.setFillColor(BRANCO); c.rect(0, 0, W, H, fill=1, stroke=0)
    y = H - 56
    c.setFillColor(TINTA); c.setFont("Titulo", 20); c.drawString(M, y, "Todas as telas em 30 dias")
    y -= 18
    tot = r30["aparelhos"]
    c.setFillColor(CINZA); c.setFont("Texto", 10)
    c.drawString(M, y, f"De {num(tot)} pessoas que usaram o app no período.")
    y -= 32
    cx = [M + 320, M + 385, M + 450, W - M]
    c.setFont("Forte", 8); c.setFillColor(CINZA)
    c.drawString(M, y, "TELA"); c.drawRightString(cx[0], y, "PESSOAS"); c.drawRightString(cx[1], y, "% DELAS")
    c.drawRightString(cx[2], y, "ABERTURAS"); c.drawRightString(cx[3], y, "POR PESSOA")
    y -= 8
    linhas = r30["por_tela"]
    passo = max(15, min(24, (y - 110) / max(1, len(linhas))))
    bar_x, bar_w = M + 180, 90
    for l in linhas:
        c.setStrokeColor(LINHA); c.line(M, y, W - M, y)
        y -= passo - 7
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, TELAS.get(l["tela"], l["tela"])[:32])
        c.setFillColor(VERDE_FUNDO); c.roundRect(bar_x, y - 1, bar_w, 8, 4, fill=1, stroke=0)
        c.setFillColor(VERDE2); c.roundRect(bar_x, y - 1, max(8, bar_w * min(1, l["aparelhos"] / max(1, tot))), 8, 4, fill=1, stroke=0)
        c.setFillColor(TINTA); c.setFont("Numero", 10)
        c.drawRightString(cx[0], y, num(l["aparelhos"])); c.drawRightString(cx[1], y, pct(l["aparelhos"], tot))
        c.drawRightString(cx[2], y, num(l["aberturas"])); c.drawRightString(cx[3], y, media(l["aberturas"], l["aparelhos"]))
        y -= 7
    usadas = {l["tela"] for l in linhas}
    paradas = [n for k, n in TELAS.items() if k not in usadas and "antiga" not in n and not k.startswith("_")]
    if paradas and y > 70:
        y -= 20
        c.setFillColor(TINTA); c.setFont("Forte", 10); c.drawString(M, y, "Ninguém abriu em 30 dias")
        y -= 15
        c.setFillColor(CINZA); c.setFont("Texto", 10)
        for linha in simpleSplit(", ".join(paradas), "Texto", 10, W - 2 * M):
            if y < 40: break
            c.drawString(M, y, linha); y -= 13


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--exemplo", action="store_true")
    ap.add_argument("--dias", type=int, default=3)
    ap.add_argument("--saida")
    ap.add_argument("--dados", help="arquivo JSON com a resposta de resumo_uso (quando não dá para buscar direto)")
    a = ap.parse_args()
    r = exemplo(a.dias) if a.exemplo else json.load(open(a.dados, encoding="utf-8")) if a.dados else buscar(a.dias)
    saida = a.saida or os.path.join(RAIZ, "ferramentas", "saida", f"relatorio-uso-{r['ate']}{'-exemplo' if a.exemplo else ''}.pdf")
    os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
    extras = {}
    if not a.dados:
        for d in (7, 30):
            try:
                extras[d] = exemplo(d) if a.exemplo else buscar(d)
            except Exception:
                pass
    montar(r, saida, extras)
    print(saida)


if __name__ == "__main__":
    main()
