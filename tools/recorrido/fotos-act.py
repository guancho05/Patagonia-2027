#!/usr/bin/env python3
"""Recorta a 4:3 las fotos de actividades. Uso: python3 tools/recorrido/fotos-act.py CARPETA_PARQUES CARPETA_UNSPLASH .
Parques Nacionales (argentina.gob.ar, CC BY 4.0): páginas de Nahuel Huapi, Lanín y Los Arrayanes; el archivo original va al lado. El resto: Unsplash (ver docs/informe-recorrido.md)."""
import sys
from PIL import Image
A, U, P = sys.argv[1:4]
#     salida             origen  número   centro x, zoom, centro y
L = [('rafting', A, '00', .58, 1, .5),            # actividades_nahuel_huapi.jpg
     ('bahia', A, '01', .55, 1, .5),              # como_llegar_nahuel_huapi.jpg
     ('rio', A, '03', .5, 1, .5),                 # pn_nahuel_huapi_ph_parquesnacionales_05_1.jpg
     ('puente', A, '05', .45, 1, .5),             # whatsapp_image_2023-06-23_at_14.23.47.jpeg
     ('lopez', A, '07', .4, 1, .4),               # carrusel_pn_nahuel_huapi_3.jpg
     ('sup', A, '13', .52, 1, .5),                # actividades_lanin.jpg
     ('arrayanes', A, '34', .6, 1, .5),           # pn_los_arrayanes_ph_parquesnacionales_planea_tu_visita.jpg
     ('bosque', A, '41', .36, .96, .5),           # panoramicas_nh14.png
     ('kayak', A, '42', .56, .96, .5),            # panoramicas_nh29.png
     ('pesca-rio', A, '43', .66, .96, .5),        # panoramicas_nh7.png
     ('playa', A, '45', .55, .96, .5),            # panoramicas_nh19.png
     ('mirador-bici', A, '47', .42, .96, .5),     # panoramicas_nh5.png
     ('sendero', A, '52', .55, .96, .5),          # panoramicas_nh3.png
     ('camping-bici', A, '57', .62, .96, .5),     # panoramicas_nh9.png
     ('camping-playa', A, '58', .62, .96, .5),    # panoramicas_nh21.png
     ('pesca-costa', A, '62', .42, .62, .5),      # actividades_-_pn_lanin.jpg
     ('arrayanes-bici', A, '68', .62, .96, .5),   # panoramicas_la.png
     ('bandurrias', U, 'sma', .5, 1, .8), ('lacar', U, 'yuco', .45, 1, .5), ('traful-muelle', U, 'traful', .5, 1, .5), ('traful-pesca', U, 'sumergido', .5, .75, .72),
     ('frey-laguna', U, 'frey', .5, 1, .5), ('frey-agujas', U, 'frey', .33, .6, .1), ('circuito', U, 'circuito', .5, 1, .5), ('angostura-mirador', U, 'angostura', .5, 1, .5)]
for sal, c, n, cx, z, cy in L:
    a = Image.open(f'{c}/{n}.jpg').convert('RGB'); W, H = a.size; w = min(W, H * 4 / 3) * z; h = w * 3 / 4
    x = min(max(cx * W - w / 2, (1 - z) * 20), W - w - (1 - z) * 20); y = min(max(cy * H - h / 2, 0), H - h)
    a.crop((int(x), int(y), int(x + w), int(y + h))).resize((640, 480), Image.LANCZOS).save(f'{P}/viaje/fotos/act/{sal}.webp', quality=74, method=6)
