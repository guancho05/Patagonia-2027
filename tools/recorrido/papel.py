#!/usr/bin/env python3
"""Hornea lo que usan la carga, la transición y los destinos (prototipos/viaje/datos).
Uso: python3 tools/recorrido/papel.py CARPETA_GEO SALIDA   (después de hornear.py, que deja alt.npy)
"""
import sys, json, math, re, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
GEO, OUT = sys.argv[1], sys.argv[2]
N, S, W, E = -39.52, -41.44, -72.08, -70.92; KY = 111.13; KX = 111.32 * math.cos(math.radians((N + S) / 2))
# 1. curvas de nivel reales (Nahuel Huapi y alrededores, norte arriba), como máscara
alt = np.load(GEO + '/alt.npy')                         # x = norte, filas = este
geo = nd.gaussian_filter(alt.T[::-1], 5); h, w = geo.shape
r = lambda la, lo: (int((N - la) / (N - S) * h), int((lo - W) / (E - W) * w))
a, b = r(-40.62, -72.02), r(-41.02, -71.10); z = np.asarray(Image.fromarray(geo[a[0]:b[0], a[1]:b[1]]).resize((3200, 2000), Image.BICUBIC)); z = nd.gaussian_filter(z, 3)
gy, gx = np.gradient(z); g = np.hypot(gx, gy) + 1e-3; m = np.zeros_like(z)
for paso, an, op in ((210, 1.15, .62), (1050, 1.9, 1.0)): d = np.abs((z + paso / 2) % paso - paso / 2) / g; m = np.maximum(m, np.clip(an - d + .5, 0, 1) * op * np.clip((g - .12) / .25, 0, 1))
m = Image.fromarray((m * 255).astype(np.uint8)).resize((1600, 1000), Image.LANCZOS); im = Image.new('RGBA', m.size, (75, 61, 46, 0)); im.putalpha(m); im.save(OUT + '/curvas.webp', quality=55, alpha_quality=60, method=6)
# 2. costa real: distancia a la orilla (tierra +, agua -), norte arriba
src = open(__file__.replace('papel.py', 'hornear.py')).read(); ns = {}; exec(src[src.index('def anillos'):src.index('SS = 2')], ns)
def costa(nombre, la0, la1, lo0, lo1, ancho, rango):
    kx, ky = ancho / (lo1 - lo0), 0; al = int(round(ancho * (la0 - la1) * KY / ((lo1 - lo0) * KX))); SS = 2; im = Image.new('L', (ancho * SS, al * SS), 0); d = ImageDraw.Draw(im); q = lambda p: ((p[0] - lo0) / (lo1 - lo0) * ancho * SS, (la0 - p[1]) / (la0 - la1) * al * SS)
    for e in json.load(open(GEO + '/agua.json'))['elements']:
        if e.get('tags', {}).get('natural') != 'water': continue
        ext, inn = ns['anillos'](e) if e['type'] == 'relation' else ([[(p['lon'], p['lat']) for p in e.get('geometry', [])]], [])
        for l, v in [(x, 255) for x in ext] + [(x, 0) for x in inn]:
            if len(l) > 3 and any(lo0 - .1 < p[0] < lo1 + .1 and la1 - .1 < p[1] < la0 + .1 for p in l): d.polygon([q(p) for p in l], fill=v)
    agua = np.asarray(im) > 127; km = (lo1 - lo0) * KX / (ancho * SS); s = (nd.distance_transform_edt(~agua) - nd.distance_transform_edt(agua)) * km; s = np.asarray(Image.fromarray(s.astype(np.float32)).resize((ancho, al), Image.BOX))
    q = np.clip(s / rango * 127.5 + 127.5, 0, 255) if nombre == 'mini' else s / (np.abs(s) + 2.6) * 127.5 + 127.5            # el papel necesita distancias que no se corten
    Image.fromarray(q.astype(np.uint8)).save(f'{OUT}/costa-{nombre}.webp', lossless=True, method=6); print(nombre, ancho, al)
costa('angostura', -40.70, -41.02, -71.93, -71.33, 1024, 2.2)
# 3. tramo real Villa Traful → La Angostura y calles del pueblo
ru = json.load(open(GEO + '/ruta.json')); g = ru['routes'][0]['geometry']; c = g['coordinates'] if isinstance(g, dict) else None; print('ruta', len(c))
TR, AN = (-71.4005, -40.6553), (-71.6460, -40.7621); dd = lambda p, q: math.hypot((p[0] - q[0]) * KX, (p[1] - q[1]) * KY)
i = min(range(len(c)), key=lambda i: dd(c[i], TR)); j = min(range(i, len(c)), key=lambda j: dd(c[j], AN)); t = c[i:j + 1]; km = [0]
for p, q in zip(t, t[1:]): km.append(km[-1] + dd(p, q))
print('tramo km', km[-1], t[0], t[-1]); o = [t[0]]
for p in t[1:]:
    if dd(p, o[-1]) > .12: o.append(p)
json.dump([[round(p[0], 5), round(p[1], 5)] for p in o], open(OUT + '/tramo-angostura.json', 'w'), separators=(',', ':'))
v = json.load(open(GEO + '/vla.json'))['elements']; C = (-71.6448, -40.7622); xy = lambda p: [round((p['lon'] - C[0]) * KX * 1000), round((p['lat'] - C[1]) * KY * 1000)]
calles, casas = [], []
for e in v:
    k = e.get('tags', {}); g = e.get('geometry')
    if not g: continue
    l = [xy(p) for p in g]
    if re.match('trunk|tertiary|secondary|residential|living|service|pedestrian|unclass', k.get('highway', '')) and any(abs(p[0]) < 1500 and abs(p[1]) < 1100 for p in l): calles.append([0 if k['highway'] == 'trunk' else 1 if k['highway'] in ('tertiary', 'secondary') else 2, [q for p in l for q in p]])
    if k.get('building') and abs(l[0][0]) < 420 and abs(l[0][1]) < 300: casas.append([q for p in l[:-1] for q in p])
    if '275' == k.get('addr:housenumber'): print('275', k, l[0])
json.dump({'centro': C, 'calles': calles, 'casas': casas}, open(OUT + '/pueblo-angostura.json', 'w'), separators=(',', ':')); print('calles', len(calles), 'casas', len(casas))
for e in v:
    k = e.get('tags', {})
    if 'Arrayanes' in k.get('addr:street', '') : print(k.get('name'), k.get('addr:housenumber'), xy(e if 'lat' in e else e['geometry'][0]))
# 4. línea de la ruta completa, vista desde el oeste (el sur a la derecha): empieza a la izquierda en Chapelco
D = json.load(open(OUT + '/../../mapa/datos/maqueta.json')); R = np.array(D['ruta'], float)[:, :2] * -1; R -= R.min(0); R /= R[:, 0].max(); L = [R[0]]; idx = {}
par = {k: int(np.argmin(np.hypot(*(np.array(D['ruta'], float)[:, :2] - np.array(D['paradas'][k])).T))) for k in ('chapelco', 'sma', 'falkner', 'traful', 'angostura', 'catedral')}; par['bariloche'] = len(R) - 1; par['traful'] = int(par['traful'])
for i, p in enumerate(R):
    if np.hypot(*(p - L[-1])) > .0035: L.append(p)
    for k, v in par.items():
        if v == i: idx[k] = len(L) - 1
json.dump({'linea': [[round(float(a), 4), round(float(b), 4)] for a, b in L], 'paradas': idx, 'alto': round(float(R[:, 1].max()), 4)}, open(OUT + '/ruta.json', 'w'), separators=(',', ':')); print('línea', len(L), idx, R[:, 1].max())
# 5. suelo de la miniatura del tramo: x = este, z = sur; ESC unidades por km
ESC = 5.6; bx = [min(p[0] for p in t), max(p[0] for p in t), min(p[1] for p in t), max(p[1] for p in t)]; cx, cy = (bx[0] + bx[1]) / 2, (bx[2] + bx[3]) / 2; MX = 7.5; ax = (bx[1] - bx[0]) * KX + 2 * MX; az = (bx[3] - bx[2]) * KY + 2 * MX
lo0, lo1, la0, la1 = cx - ax / 2 / KX, cx + ax / 2 / KX, cy + az / 2 / KY, cy - az / 2 / KY; costa('mini', la0, la1, lo0, lo1, 1536, 1.2)
a, b = r(la0, lo0), r(la1, lo1); q = lambda p: [round((p[0] - cx) * KX * ESC, 2), round((cy - p[1]) * KY * ESC, 2)]
geo = np.asarray(Image.fromarray(alt.T[::-1][max(0, a[0]):b[0], max(0, a[1]):b[1]]).resize((512, int(512 * az / ax)), Image.BICUBIC)); geo = nd.gaussian_filter(geo, 2.5); e8 = np.clip((geo - 760) / 1400, 0, 1); Image.fromarray((e8 * 255).astype(np.uint8)).save(OUT + '/alto-mini.webp', lossless=True)
lag = {}
for e in json.load(open(GEO + '/agua.json'))['elements']:
    n = e.get('tags', {}).get('name', '')
    if n in ('Lago Traful', 'Lago Espejo', 'Lago Correntoso', 'Lago Espejo Chico', 'Lago Nahuel Huapi', 'Laguna Espejo'):
        P = [(p['lon'], p['lat']) for m in (e.get('members') or [e]) for p in m.get('geometry', [])]; ds = [min(dd(p, z) for z in P) for p in t[::12]]; k = int(np.argmin(ds)); cerca = [km[i * 12] for i, x in enumerate(ds) if x < .5]; lag[n] = (round(min(ds), 2), round(km[k * 12], 1), [round(cerca[0], 1), round(cerca[-1], 1)] if cerca else None)
rn = min(range(len(t)), key=lambda i: t[i][0]); print('lagos', lag, 'punto más al oeste km', km[rn], t[rn])
json.dump({'esc': ESC, 'lx': round(ax * ESC, 2), 'lz': round(az * ESC, 2), 'rango': 1.2 * ESC, 'km': round(km[-1], 1), 'ruta': [q(p) for p in o]}, open(OUT + '/mini-angostura.json', 'w'), separators=(',', ':')); print('mini', ax * ESC, az * ESC)
