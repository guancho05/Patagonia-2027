#!/usr/bin/env python3
"""Recorta las fotos de las fichas a 900x600 (mapa/fotos/). Uso: python3 tools/recorrido/fotos-lugares.py CARPETA_PEXELS .
En CARPETA_PEXELS, cada original se llama como su número de Pexels. El resto sale de viaje/fotos. Créditos en viaje/lugares.js."""
import sys
from PIL import Image
X, P = sys.argv[1:3]
G = P + '/viaje/fotos/act/g/'
#    salida: archivo, centro x, centro y, zoom
L = {'caleufu': (G + 'rio.webp', .5, .5, 1), 'bandurrias': (G + 'bandurrias.webp', .5, .74, 1), 'arrayanes': (G + 'arrayanes.webp', .5, .5, 1), 'coaco': (G + 'puente.webp', .5, .5, 1), 'villarino': (G + 'falkner-cartel.webp', .5, .5, 1),
     'viento': (G + 'traful-muelle.webp', .5, .42, 1), 'schmoll': (G + 'frey-agujas.webp', .5, .3, 1), 'encuentro': (P + '/viaje/fotos/bariloche.webp', .5, .5, 1),
     'catritre': ('15282202', .5, .74, 1), 'pilpil': ('4613340', .5, .5, 1), 'machonico': ('8304013', .5, .5, 1), 'hermoso': ('35747415', .5, .5, 1), 'vulinanco': ('12713074', .5, .5, 1), 'sumergido': ('13159308', .5, .68, 1),
     'belvedere': ('13353974', .5, .55, 1), 'inacayal': ('15267807', .5, .6, 1), 'correntoso': ('18970199', .5, .62, 1), 'espejo': ('13988046', .5, .72, 1), 'suiza': ('33448192', .5, .5, 1), 'patagonia': ('38414415', .5, .42, 1), 'bonita': ('16219132', .5, .68, 1), 'berlina': ('13452177', .5, .4, 1)}
for k, (f, cx, cy, z) in L.items():
    a = Image.open(f if '/' in f else f'{X}/{f}.jpg').convert('RGB'); W, H = a.size; w = min(W, H * 1.5) * z; h = w / 1.5; x = min(max(cx * W - w / 2, 0), W - w); y = min(max(cy * H - h / 2, 0), H - h)
    a.crop((int(x), int(y), int(x + w), int(y + h))).resize((900, 600), Image.LANCZOS).save(f'{P}/mapa/fotos/{k}.webp', quality=66, method=6)
# tarjeta de Berlina en Actividades: 4:3 y la grande del visor
a = Image.open(f'{X}/13452177.jpg').convert('RGB'); W, H = a.size; w = H * 4 / 3; x = (W - w) / 2
a.crop((int(x), 0, int(x + w), H)).resize((640, 480), Image.LANCZOS).save(P + '/viaje/fotos/act/berlina.webp', quality=74, method=6); a.save(G + 'berlina.webp', quality=76, method=6)
