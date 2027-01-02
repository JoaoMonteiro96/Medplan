#!/usr/bin/env python3
"""Letras do relatório do mês (PDF que a pessoa baixa no app): Manrope 700 e Inter 400/600, só com os caracteres do português
e com os números todos da mesma largura (para as colunas de valores alinharem). Gera libs/pdf-*.ttf. Uso: python3 ferramentas/relatorio/fontes-pdf.py"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

AQUI = os.path.dirname(os.path.abspath(__file__)); LIBS = os.path.join(AQUI, "..", "..", "libs")
USA = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2212]
for origem, destino in [("Manrope_700Bold", "pdf-manrope-700"), ("Inter_400Regular", "pdf-inter-400"), ("Inter_600SemiBold", "pdf-inter-600")]:
    f = TTFont(os.path.join(AQUI, "fontes", origem + ".ttf")); troca = {}
    if "GSUB" in f:
        g = f["GSUB"].table
        for r in g.FeatureList.FeatureRecord:
            if r.FeatureTag == "tnum":
                for i in r.Feature.LookupListIndex:
                    for st in g.LookupList.Lookup[i].SubTable:
                        st = getattr(st, "ExtSubTable", st); troca.update(getattr(st, "mapping", {}))
    for t in f["cmap"].tables:
        for c in list(t.cmap):
            if 0x30 <= c <= 0x39 or c in (0x2C, 0x2E): t.cmap[c] = troca.get(t.cmap[c], t.cmap[c])
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.glyph_names = True; o.name_IDs = [1, 2, 4, 6, 13, 14]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=USA); s.subset(f)
    p = os.path.join(LIBS, destino + ".ttf"); f.save(p)
    m, h = f.getBestCmap(), f["hmtx"]; print(destino, os.path.getsize(p) // 1024, "KB", "números:", {h[m[c]][0] for c in range(0x30, 0x3A)})
