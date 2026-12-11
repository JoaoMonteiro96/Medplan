# Vídeo curto do Sallos (até 2 min, 1920x1080, 30 fps). Dados fictícios.
# Uso:  python3 video.py quadro N SEG saida.jpg     (confere um quadro da cena N no segundo SEG)
#       python3 video.py partes 0 1 2 ...          (gera as cenas em parts/NN.mp4)
#       bash montar.sh                              (junta tudo com a trilha)
import json, math, os, sys, subprocess
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter

V = os.path.dirname(os.path.abspath(__file__)); CAP = os.path.join(V, 'cap')
B = os.path.abspath(os.path.join(V, '..', '..', '..'))
FONTES = os.path.join(B, 'fontes')
T = json.load(open(os.path.join(V, 'pontos.json')))
W, H, FPS = 1920, 1080, 30

def fonte(nome, s): return ImageFont.truetype(os.path.join(FONTES, nome), s)
MAN = lambda s, p=800: fonte(f'manrope-latin-{p}-normal.woff2', s)
INT = lambda s, p=400: fonte(f'inter-latin-{p}-normal.woff2', s)

# 11/12/2026: mesmo visual da página de apresentação (papel claro, texto escuro, verde só nos detalhes)
PAPEL = (247, 246, 242); INK = PAPEL; VERDE = (14, 86, 64); VERDE2 = (34, 197, 94); LINHA = (211, 208, 198)
TXT = (22, 32, 28); DIM = (94, 106, 101); BRANCO = (255, 255, 255)

def ease(x): x = max(0.0, min(1.0, x)); return x * x * x * (x * (x * 6 - 15) + 10)
def back(x):  # passa um pouco e volta (entrada com mola)
    x = max(0.0, min(1.0, x)); c = 1.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def kf(lst, t):
    if t <= lst[0][0]: return lst[0][1:]
    for a, b in zip(lst, lst[1:]):
        if a[0] <= t <= b[0]:
            k = ease((t - a[0]) / max(1e-6, b[0] - a[0])); return tuple(x + (y - x) * k for x, y in zip(a[1:], b[1:]))
    return lst[-1][1:]

@lru_cache(maxsize=None)
def img(n):
    im = Image.open(os.path.join(CAP, n)); return im.convert('RGBA') if n.endswith('.png') else im.convert('RGB')

@lru_cache(maxsize=1)
def fundo_base():
    bg = Image.new('RGB', (W, H), BG1); g = Image.new('L', (W, H), 0); d = ImageDraw.Draw(g)
    d.ellipse((1000, -400, 2400, 1000), fill=140); d.ellipse((-600, 500, 600, 1500), fill=70)
    g = g.filter(ImageFilter.GaussianBlur(240)); return Image.composite(Image.new('RGB', (W, H), BG2), bg, g)

@lru_cache(maxsize=1)
def brilho():
    g = Image.new('L', (900, 900), 0); ImageDraw.Draw(g).ellipse((150, 150, 750, 750), fill=60)
    g = g.filter(ImageFilter.GaussianBlur(140)); im = Image.new('RGBA', (900, 900), VERDE + (0,)); im.putalpha(g); return im

def fundo(tg):
    return Image.new('RGB', (W, H), PAPEL)

def alfa(im, a):
    if a >= 0.999: return im
    im = im.copy(); im.putalpha(im.split()[3].point(lambda v: int(v * a))); return im

def cola(cv, im, xy, a=1.0):
    if a <= 0.01: return
    im = alfa(im, a); cv.paste(im, (int(round(xy[0])), int(round(xy[1]))), im)

@lru_cache(maxsize=32)
def sombra(w, h, r, blur, a):
    pad = blur * 3; im = Image.new('L', (w + 2 * pad, h + 2 * pad), 0)
    ImageDraw.Draw(im).rounded_rectangle((pad, pad + blur // 2, pad + w, pad + h + blur // 2), radius=r, fill=a)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.putalpha(im.filter(ImageFilter.GaussianBlur(blur))); return out, pad

@lru_cache(maxsize=64)
def mascara(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255); return m

# ---------- telas ----------
D = 2  # fotos do celular em dobro
def tela_cel(st):
    """st = ('vp', nome) ou ('full', nome, y_css). Devolve 780 x 1688 (+ barra de status)."""
    if st[0] == 'vp': base = img(st[1] + '.jpg')
    else:
        full = img(st[1] + '-full.jpg'); y = int(max(0, min(st[2], full.height / D - 844)) * D)
        base = full.crop((0, y, 780, y + 1688)).copy()
        top = img(st[1] + '-top.png'); base.paste(top.convert('RGB'), (0, 0))
        dk = img('m-dock.png'); x0, y0 = int(T['mdock'][0] * D), int(T['mdock'][1] * D); base.paste(dk, (x0, y0), dk)
    out = Image.new('RGB', (780, 1688 + 88), base.getpixel((390, 4))); out.paste(base, (0, 88))
    d = ImageDraw.Draw(out); cor = (17, 24, 22)
    d.text((100, 46), '9:41', font=INT(30, 600), fill=cor, anchor='mm')
    bx = 668; d.rounded_rectangle((bx, 32, bx + 48, 56), radius=7, outline=cor, width=3); d.rounded_rectangle((bx + 5, 37, bx + 38, 51), radius=4, fill=cor)
    for i in range(4): d.rounded_rectangle((580 + i * 15, 54 - 6 - i * 6, 589 + i * 15, 56), radius=2, fill=cor)
    return out

def tela_desk(st):
    if st[0] == 'vp': return img(st[1] + '.jpg')
    full = img(st[1] + '-full.jpg'); y = int(max(0, min(st[2], full.height - 900)))
    return full.crop((0, y, 1440, y + 900))

def mistura(fn, ests, t, dur=0.3):
    cur = 0
    for i, (t0, *_r) in enumerate(ests):
        if t >= t0: cur = i
    def st_de(i):
        e = ests[i]; s = e[1]
        if s[0] == 'full' and len(e) > 2: return (s[0], s[1], kf(e[2], t)[0])
        return s
    im = fn(st_de(cur))
    if cur > 0 and t - ests[cur][0] < dur:
        im = Image.blend(fn(st_de(cur - 1)).convert('RGB'), im.convert('RGB'), ease((t - ests[cur][0]) / dur))
    return im

# ---------- aparelhos ----------
def celular(cv, cx, cy, h, conteudo, a=1.0, rot=0.0):
    """desenha o celular centrado em (cx, cy) com altura h; devolve a área do app (x, y, escala css->tela)"""
    sw = h * 780 / (1688 + 88); bz = 2; w = sw + 2 * bz; hh = h + 2 * bz
    x, y = cx - w / 2, cy - hh / 2
    lay = Image.new('RGBA', (int(w) + 4, int(hh) + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle((0, 0, w, hh), radius=int(h * 0.062), fill=LINHA + (255,))
    tw, th = int(sw), int(h); scr = conteudo.resize((tw, th), Image.BICUBIC)
    lay.paste(scr, (int(bz), int(bz)), mascara(tw, th, int(h * 0.06)))
    sh, pad = sombra(int(w), int(hh), int(h * 0.062), 40, 60)
    cola(cv, sh, (x - pad, y - pad + 18), a)
    if rot: lay = lay.rotate(rot, resample=Image.BICUBIC, expand=False)
    cola(cv, lay, (x, y), a)
    k = th / (1688 + 88)
    return (x + bz, y + bz + 88 * k, tw / 390)

def janela(cv, x, y, w, conteudo, a=1.0):
    h = w * 900 / 1440 + 40
    lay = Image.new('RGBA', (int(w) + 2, int(h) + 2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle((0, 0, w, h), radius=14, fill=(236, 234, 228, 255), outline=LINHA + (255,), width=2)
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        cx = 22 + i * 20; d.ellipse((cx - 6, 14, cx + 6, 26), fill=c + (255,))
    uw = 320; d.rounded_rectangle((w / 2 - uw / 2, 8, w / 2 + uw / 2, 32), radius=8, fill=(255, 255, 255, 255))
    d.text((w / 2, 20), 'sallos.com.br', font=INT(14, 500), fill=(90, 104, 98, 255), anchor='mm')
    tw, th = int(w), int(w * 900 / 1440); scr = conteudo.convert('RGB').resize((tw, th), Image.BICUBIC)
    m = mascara(tw, th + 20, 14).crop((0, 20, tw, th + 20)); lay.paste(scr, (0, 40), m)
    sh, pad = sombra(int(w), int(h), 14, 40, 60); cola(cv, sh, (x - pad, y - pad + 14), a); cola(cv, lay, (x, y), a)
    return (x, y + 40, tw / 1440)

def toque(cv, area, xy_css, k):
    """k: -0.3 (aparece) .. 0 (toca) .. 1 (some)"""
    if xy_css is None or k < -0.3 or k > 1: return
    x0, y0, s = area; x, y = x0 + xy_css[0] * s, y0 + xy_css[1] * s
    a = ease((k + 0.3) / 0.3) if k < 0 else 1 - ease(k); r = 26 if k < 0 else 26 + 30 * ease(k)
    lay = Image.new('RGBA', (180, 180), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse((90 - r, 90 - r, 90 + r, 90 + r), fill=(255, 255, 255, int(110 * a)), outline=(16, 120, 80, int(200 * a)), width=4)
    if k >= 0: d.ellipse((76, 76, 104, 104), fill=(16, 120, 80, int(120 * a)))
    cv.paste(lay, (int(x - 90), int(y - 90)), lay)

def centro(nome):
    b = T.get(nome); return None if not b else (b[0] + b[2] / 2, b[1] + b[3] / 2)

# ---------- texto ----------
def quebra(txt, f, larg):
    out = []
    for par in txt.split('\n'):
        l = ''
        for w_ in par.split(' '):
            tt = (l + ' ' + w_).strip()
            if f.getlength(tt) <= larg: l = tt
            else: out.append(l); l = w_
        out.append(l)
    return out

@lru_cache(maxsize=256)
def rotulo(txt, f_nome, s, cor, p=800):
    f = MAN(s, p) if f_nome == 'man' else INT(s, p)
    im = Image.new('RGBA', (int(f.getlength(txt)) + 8, int(s * 1.35)), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, s * 0.08), txt, font=f, fill=cor + (255,)); return im

def texto(cv, t, x, yc, kicker, titulo, corpo, larg=640, ts=76, saida=None, alinha='esq'):
    """kicker verde, título palavra por palavra, corpo em seguida"""
    ft = MAN(ts); lt = quebra(titulo, ft, larg); fb = INT(30); lb = quebra(corpo, fb, larg) if corpo else []
    hk, ht, hb = 44, len(lt) * int(ts * 1.08), len(lb) * 44
    y = yc - (hk + 18 + ht + 40 + hb) / 2
    fora = 1 - ease((t - saida) / 0.35) if saida is not None else 1
    def x_de(w): return x if alinha == 'esq' else x - w / 2
    if kicker:
        k = ease((t - 0.15) / 0.5); im = rotulo(kicker, 'int', 30, VERDE, 600)
        cola(cv, im, (x_de(im.width), y + (1 - k) * 20), k * fora)
    y += hk + 18; n = 0
    for i, l in enumerate(lt):
        xx = 0; ws = l.split(' '); lw = ft.getlength(l)
        k = ease((t - 0.3 - i * 0.12) / 0.6); im = rotulo(l, 'man', ts, TXT)
        cola(cv, im, (x_de(lw), y + i * int(ts * 1.08) + (1 - k) * 18), k * fora); n += 2
    y += ht + 40
    for i, l in enumerate(lb):
        k = ease((t - 0.55 - n * 0.07 - i * 0.08) / 0.6); im = rotulo(l, 'int', 30, DIM, 400)
        cola(cv, im, (x_de(im.width), y + i * 44 + (1 - k) * 24), k * fora)

def pilula(cv, x, y, txt, a, cor=VERDE, fg=(4, 34, 24), s=34, centro_x=True):
    f = MAN(s, 800); pw = f.getlength(txt) + s * 2.2; ph = s * 2.1
    lay = Image.new('RGBA', (int(pw) + 2, int(ph) + 2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle((0, 0, pw, ph), radius=int(ph / 2), fill=cor + (255,)); d.text((pw / 2, ph / 2), txt, font=f, fill=fg + (255,), anchor='mm')
    cola(cv, lay, (x - pw / 2 if centro_x else x, y), a)

@lru_cache(maxsize=1)
def logo():
    return Image.open(os.path.join(B, 'sallos-512.png')).convert('RGBA')

def marca(cv, cx, cy, s, a, k):
    f = MAN(int(118 * s)); partes = [('Sallos', TXT)]
    tw = sum(f.getlength(p) for p, _ in partes); L = int(128 * s); gap = 30 * s; x0 = cx - (L + gap + tw) / 2
    kk = ease(k); Ls = max(1, int(L * (0.6 + 0.4 * kk)))
    cola(cv, logo().resize((Ls, Ls), Image.LANCZOS), (x0 + (L - Ls) / 2, cy - Ls / 2), a * min(1, k * 2))
    lay = Image.new('RGBA', (int(tw) + 20, int(170 * s)), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); xx = 0
    for p, c in partes: d.text((xx, lay.height / 2), p, font=f, fill=c + (255,), anchor='lm'); xx += f.getlength(p)
    cola(cv, lay, (x0 + L + gap + (1 - ease(k)) * 30, cy - lay.height / 2), a * ease((k - 0.2) / 0.8))

ICONES = {
 'offline': lambda d, c: (d.arc((14, 22, 66, 74), 200, 340, fill=c, width=6), d.arc((26, 34, 54, 62), 200, 340, fill=c, width=6), d.ellipse((35, 52, 45, 62), fill=c), d.line((14, 14, 66, 70), fill=c, width=6)),
 'duo': lambda d, c: (d.rounded_rectangle((8, 16, 56, 50), radius=5, outline=c, width=5), d.line((20, 62, 44, 62), fill=c, width=5), d.rounded_rectangle((52, 30, 74, 68), radius=5, outline=c, width=5, fill=(10, 30, 24))),
 'cadeado': lambda d, c: (d.rounded_rectangle((16, 36, 64, 72), radius=7, outline=c, width=6), d.arc((24, 10, 56, 50), 180, 360, fill=c, width=6), d.ellipse((35, 48, 45, 58), fill=c)),
 'sino': lambda d, c: (d.pieslice((14, 12, 66, 72), 180, 360, outline=c, width=6), d.line((14, 42, 14, 56), fill=c, width=6), d.line((66, 42, 66, 56), fill=c, width=6), d.line((8, 58, 72, 58), fill=c, width=6), d.ellipse((34, 62, 46, 74), fill=c)),
 'raio': lambda d, c: d.polygon([(46, 6), (16, 44), (38, 44), (30, 74), (64, 32), (42, 32), (52, 6)], fill=c),
 'nuvem': lambda d, c: (d.ellipse((10, 30, 42, 62), outline=c, width=6), d.ellipse((28, 16, 66, 54), outline=c, width=6), d.rectangle((24, 50, 60, 62), fill=(16, 40, 32)), d.line((24, 62, 60, 62), fill=c, width=6)),
}
def icone(n, cor=VERDE):
    im = Image.new('RGBA', (80, 80), (0, 0, 0, 0)); ICONES[n](ImageDraw.Draw(im), cor + (255,)); return im

# ---------- cenas ----------
from cenas import CENAS

def cena_app(cv, cn, t):
    lado = cn.get('lado', 'dir'); dur = cn['dur']
    ent = ease(t / 0.6); sai = 1 - ease((t - dur + 0.35) / 0.35)
    tx = cn['texto']
    if cn['tipo'] == 'cel':
        cx = 1330 if lado == 'dir' else 590; zoom = kf(cn['zoom'], t) if cn.get('zoom') else (1.0, 0, 0)
        h = 900 * zoom[0]; cy = 548 + (1 - ent) * 140 + zoom[2]; cx += zoom[1]
        area = celular(cv, cx, cy, h, mistura(tela_cel, cn['est'], t), a=1.0)
        for tq in cn.get('toques', []):
            toque(cv, area, tq[1] if isinstance(tq[1], tuple) else centro(tq[1]), (t - tq[0]) / 0.45)
        texto(cv, t, 150 if lado == 'dir' else 1080, 540, *tx, larg=660)
    elif cn['tipo'] == 'desk':
        wdw = 1180; x = 640 + (1 - ent) * 120; y = 210
        janela(cv, x, y, wdw, mistura(tela_desk, cn['est'], t))
        if cn.get('cel'):
            area = celular(cv, 1700, 700 + (1 - ease((t - 0.35) / 0.6)) * 400, 620, mistura(tela_cel, cn['cel'], t))
        texto(cv, t, 110, 540, *tx, larg=470, ts=64)
    return cv

def quadro(i, t):
    cn = CENAS[i]; tg = sum(c['dur'] for c in CENAS[:i]) + t; cv = fundo(tg); tp = cn['tipo']; dur = cn['dur']
    if tp in ('cel', 'desk'): return cena_app(cv, cn, t)
    if tp == 'abertura':
        k = (t - 0.2) / 0.9; marca(cv, 960, 470, 1.0, 1, k)
        texto(cv, t - 1.0, 960, 650, None, 'O dinheiro dos seus plantões, sem planilha.', None, larg=1500, ts=52, alinha='centro')
        return cv
    if tp == 'gancho':
        frases = cn['frases']; passo = dur / len(frases)
        for j, f in enumerate(frases):
            t0 = j * passo
            if t0 - 0.05 <= t <= t0 + passo + 0.05:
                kin = back((t - t0) / 0.45); kout = ease((t - t0 - passo + 0.3) / 0.3)
                a = ease((t - t0) / 0.45) * (1 - kout); dy = (1 - ease((t - t0) / 0.6)) * 16
                if isinstance(f, tuple):  # (dia, frase): o mês de quem dá plantão
                    dia, fr = f; n1 = rotulo('dia', 'int', 34, DIM, 600); n2 = rotulo(dia, 'man', 150, TXT); im = rotulo(fr, 'man', 64, TXT)
                    x0 = 960 - (n2.width + 70 + im.width) / 2
                    cola(cv, n1, (x0 + 6, 390 + dy), a); cola(cv, n2, (x0, 430 + dy), a)
                    cola(cv, im, (x0 + n2.width + 70, 540 - im.height / 2 + 14 + dy), a)
                else:
                    im = rotulo(f, 'man', 76, VERDE); cola(cv, im, (960 - im.width / 2, 540 - im.height / 2 + dy), a)
        return cv
    if tp == 'fluxo':
        texto(cv, t, 960, 110, None, cn['titulo'], None, larg=1700, ts=60, alinha='centro')
        linhas = cn['linhas']; x0, w = 420, 1080; y0 = 290; lh = 76; d = ImageDraw.Draw(cv)
        a = ease((t - 0.3) / 0.5)
        if a > 0:
            cab = Image.new('RGBA', (w, 50), (0, 0, 0, 0)); dc = ImageDraw.Draw(cab)
            dc.text((w / 2 - 70, 25), 'Entra', font=INT(26, 600), fill=DIM + (255,), anchor='rm'); dc.text((w / 2, 25), 'dia', font=INT(26, 600), fill=DIM + (255,), anchor='mm'); dc.text((w / 2 + 70, 25), 'Sai', font=INT(26, 600), fill=DIM + (255,), anchor='lm')
            cola(cv, cab, (x0, y0 - 50), a)
        atraso = ease((t - cn['t_atraso']) / 0.5)
        for j, (dia, en, ev, sa, sv, at) in enumerate(linhas):
            a = ease((t - 0.6 - j * 0.32) / 0.45)
            if a <= 0: continue
            lay = Image.new('RGBA', (w, lh), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            if at and atraso > 0: dl.rectangle((0, 0, w, lh), fill=(255, 247, 230, int(255 * atraso)))
            dl.line((0, 0, w, 0), fill=LINHA + (255,), width=2)
            dl.text((w / 2, lh / 2), dia, font=MAN(40), fill=TXT + (255,), anchor='mm')
            if en:
                cor = tuple(int(c0 + (c1 - c0) * (atraso if at else 0)) for c0, c1 in zip((21, 128, 61), (180, 83, 9)))
                dl.text((w / 2 - 70, lh / 2 - 15), en, font=INT(26, 500), fill=TXT + (255,), anchor='rm')
                dl.text((w / 2 - 70, lh / 2 + 18), '+ ' + ev, font=MAN(28), fill=cor + (255,), anchor='rm')
                if at and atraso > 0:
                    tw = INT(26, 600).getlength('Atrasou'); dl.text((w / 2 - 70 - max(INT(26, 500).getlength(en), MAN(28).getlength('+ ' + ev)) - 30, lh / 2), 'Atrasou', font=INT(26, 600), fill=(180, 83, 9, int(255 * atraso)), anchor='rm')
            if sa:
                dl.text((w / 2 + 70, lh / 2 - 15), sa, font=INT(26, 500), fill=TXT + (255,), anchor='lm')
                dl.text((w / 2 + 70, lh / 2 + 18), '− ' + sv, font=MAN(28), fill=TXT + (255,), anchor='lm')
            cola(cv, lay, (x0, y0 + j * lh + (1 - a) * 10), a)
        yr = y0 + len(linhas) * lh + 24
        for j, (rot, val) in enumerate(cn['resumo']):
            a = ease((t - cn['t_resumo'] - j * 0.35) / 0.5)
            if a <= 0: continue
            cw = w / 3; lay = Image.new('RGBA', (int(cw), 110), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            dl.line((0, 0, cw, 0), fill=TXT + (255,), width=3)
            dl.text((0, 20), rot, font=INT(26, 500), fill=DIM + (255,)); dl.text((0, 56), val, font=MAN(44), fill=TXT + (255,))
            cola(cv, lay, (x0 + j * cw + (12 if j else 0), yr + (1 - a) * 10), a)
        a = ease((t - cn['t_cobrar']) / 0.5)
        if a > 0:
            im = rotulo(cn['cobrar'], 'man', 34, (180, 83, 9)); cola(cv, im, (960 - im.width / 2, yr + 140 + (1 - a) * 10), a)
        return cv
    if tp == 'tecnologia':
        texto(cv, t, 360, 200, None, cn['texto'][1], None, larg=1300, ts=68)
        itens = cn['itens']; y0 = 330; lh = 112; d = ImageDraw.Draw(cv)
        for j, (tit, sub) in enumerate(itens):
            a = ease((t - 0.8 - j * 0.35) / 0.5)
            if a <= 0: continue
            y = y0 + j * lh + (1 - a) * 14
            lay = Image.new('RGBA', (1200, lh), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            dl.line((0, 0, 1200, 0), fill=LINHA + (255,), width=2)
            dl.text((0, 30), tit, font=MAN(40, 800), fill=TXT + (255,)); dl.text((560, 38), sub, font=INT(32), fill=DIM + (255,))
            cola(cv, lay, (360, y), a)
        return cv
    if tp == 'planos':
        texto(cv, t, 960, 250, None, cn['texto'][1], None, larg=1600, ts=68, alinha='centro')
        k = ease((t - 0.8) / 0.6); im = rotulo('R$ 29,90', 'man', 150, TXT); im2 = rotulo('por mês', 'int', 40, DIM, 600)
        x0 = 960 - (im.width + 20 + im2.width) / 2; cola(cv, im, (x0, 380 + (1 - k) * 16), k); cola(cv, im2, (x0 + im.width + 20, 380 + 108 + (1 - k) * 16), k)
        k = ease((t - 1.5) / 0.6); im = rotulo('ou R$ 299 por ano, que sai por R$ 24,92 por mês', 'int', 36, TXT, 500); cola(cv, im, (960 - im.width / 2, 620 + (1 - k) * 14), k)
        k = ease((t - 2.2) / 0.6); im = rotulo('7 dias grátis, sem cartão · Pix ou cartão pelo Mercado Pago · cancele quando quiser', 'int', 30, VERDE, 600); cola(cv, im, (960 - im.width / 2, 720 + (1 - k) * 14), k)
        return cv
    if tp == 'fim':
        k = (t - 0.1) / 0.9; marca(cv, 960, 360, 0.8, 1, k)
        texto(cv, t - 0.6, 960, 545, None, 'Comece pelo próximo plantão.', None, larg=1600, ts=76, alinha='centro')
        k = ease((t - 1.4) / 0.6); im = rotulo('sallos.com.br', 'man', 56, VERDE); cola(cv, im, (960 - im.width / 2, 660 + (1 - k) * 14), k)
        k = ease((t - 2.0) / 0.6); im = rotulo('App no celular e site no computador. 7 dias grátis.', 'int', 32, DIM, 500); cola(cv, im, (960 - im.width / 2, 770 + (1 - k) * 14), k)
        return cv
    return cv

def renderiza(i, saida):
    cn = CENAS[i]; n = int(round(cn['dur'] * FPS)); X = 9
    ant = quadro(i - 1, CENAS[i - 1]['dur'] - 1 / FPS) if i > 0 else Image.new('RGB', (W, H), INK)
    tmp = saida + '.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-threads', '1', tmp], stdin=subprocess.PIPE)
    for f in range(n):
        t = f / FPS; im = quadro(i, t).convert('RGB')
        if f < X: im = Image.blend(ant.convert('RGB'), im, ease((f + 1) / (X + 1)))
        if i == len(CENAS) - 1 and t > cn['dur'] - 0.8: im = Image.blend(im, Image.new('RGB', (W, H), INK), ease((t - cn['dur'] + 0.8) / 0.8))
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait()
    if p.returncode == 0: os.replace(tmp, saida)
    return p.returncode

if __name__ == '__main__':
    if sys.argv[1] == 'quadro':
        quadro(int(sys.argv[2]), float(sys.argv[3])).convert('RGB').save(sys.argv[4], quality=88)
    else:
        os.makedirs(os.path.join(V, 'parts'), exist_ok=True)
        for i in map(int, sys.argv[2:]): print(i, CENAS[i]['nome'], renderiza(i, os.path.join(V, 'parts', f'{i:02d}.mp4')), flush=True)
