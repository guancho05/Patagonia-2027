#!/usr/bin/env python3
"""Versiones grandes, sin recortar, para ver a pantalla completa. Uso: python3 tools/recorrido/fotos-grandes.py PARQUES UNSPLASH FALKNER CASAS
Mismos originales que fotos-act.py; nunca agranda: usa la mejor resolución que hay."""
import sys, glob, os
from PIL import Image, ImageOps
A, U, F, C = sys.argv[1:5]
L = dict(rafting=(A, '00'), bahia=(A, '01'), rio=(A, '03'), puente=(A, '05'), lopez=(A, '07'), sup=(A, '13'), arrayanes=(A, '34'), bosque=(A, '41'), kayak=(A, '42'), playa=(A, '45'), sendero=(A, '52'),
         bandurrias=(U, 'sma'), lacar=(U, 'yuco'), circuito=(U, 'circuito'))
L |= {'pesca-rio': (A, '43'), 'mirador-bici': (A, '47'), 'camping-bici': (A, '57'), 'camping-playa': (A, '58'), 'pesca-costa': (A, '62'), 'arrayanes-bici': (A, '68'), 'traful-muelle': (U, 'traful'), 'traful-pesca': (U, 'sumergido'),
      'frey-laguna': (U, 'frey'), 'frey-agujas': (U, 'frey'), 'angostura-mirador': (U, 'angostura'), 'falkner-cerros': (F, 'lagof1'), 'falkner-cartel': (F, 'lagof2')}
def guardar(o, d, m, q):
    a = ImageOps.exif_transpose(Image.open(o)).convert('RGB'); a.thumbnail((m, m), Image.LANCZOS); a.save(d, quality=q, method=6); print(os.path.basename(d), a.size, os.path.getsize(d) // 1000, 'KB')
for k, (c, n) in L.items(): guardar(f'{c}/{n}.jpg', f'viaje/fotos/act/g/{k}.webp', 1800, 76)
for f in sorted(glob.glob(f'{C}/*.jpg')): guardar(f, 'viaje/fotos/casas/' + os.path.basename(f)[:-4] + '.webp', 1600, 74)
