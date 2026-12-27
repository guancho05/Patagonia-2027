#!/usr/bin/env python3
"""Recorta las fotos de cada destino. Uso: python3 tools/recorrido/fotos.py CARPETA_FOTOS ."""
import sys
from PIL import Image
F, P = sys.argv[1:3]; ab = lambda n: Image.open(f'{F}/{n}.jpg').convert('RGB')
def rec(n, x0, y0, x1, w, h, sal, q=72):      # recorte en fracciones; el alto sale de la proporción pedida
    a = ab(n); W, H = a.size; X0, X1 = x0 * W, x1 * W; al = (X1 - X0) * h / w; Y0 = min(max(0, y0 * H), H - al); a.crop((int(X0), int(Y0), int(X1), int(Y0 + al))).resize((w, h), Image.LANCZOS).save(f'{P}/{sal}.webp', quality=q, method=6)
T = {'sma': [('sma', 0, .50, 1), ('lacar', .34, 0, .96), ('yuco', .06, .1, .92), ('sma', .25, .55, .95)], 'traful': [('traful', 0, .22, 1), ('sumergido', 0, .32, 1), ('traful', .2, .27, 1), ('sumergido', .2, .22, .9)],
     'frey': [('frey', 0, .05, 1), ('frey', .30, .36, .84), ('frey', 0, .0, .62), ('frey', .1, .52, .75)], 'bariloche': [('bariloche', .0, 0, .84), ('circuito', 0, .28, 1), ('puerto', 0, .22, 1), ('manso', 0, .28, 1)]}
for k, l in T.items():
    (n, a, b, c) = l[0]; rec(n, a, b, c, 2000, 1333, f'viaje/fotos/{k}', 66); rec(n, a, b, c, 900, 600, f'viaje/fotos/{k}-m', 72)
    for i, (n, a, b, c) in enumerate(l[1:]): rec(n, a, b, c, 640, 480, f'viaje/fotos/{k}-{i + 2}')
rec('sma', 0, .50, 1, 900, 600, 'mapa/fotos/sma'); rec('yuco', 0, .15, 1, 900, 600, 'mapa/fotos/yuco')

# Lago Falkner: lagof1 y lagof2, de Fernanda Cardona en Pexels (pexels.com/photo/28212546 y 28212549, licencia Pexels); ruta40, de argentina.gob.ar (CC BY 4.0, 3_foto_drone_3_ruta_7_lagos)
rec('lagof1', 0, .237, .6, 1600, 1067, 'viaje/fotos/falkner', 72); rec('lagof1', 0, .237, .6, 900, 600, 'viaje/fotos/falkner-m'); rec('lagof1', 0, .02, 1, 760, 507, 'mapa/fotos/falkner')
rec('lagof2', .12, .1, .95, 640, 480, 'viaje/fotos/falkner-2'); rec('lagof1', 0, .15, .55, 640, 480, 'viaje/fotos/falkner-3'); rec('ruta40', .15, 0, .85, 640, 480, 'viaje/fotos/falkner-4')
rec('lagof1', 0, .16, .62, 760, 507, 'mapa/fotos/cfalkner')
rec('lagof1', 0, .16, .62, 640, 480, 'viaje/fotos/act/falkner-cerros', 74); rec('lagof2', .12, .1, .95, 640, 480, 'viaje/fotos/act/falkner-cartel', 74)
