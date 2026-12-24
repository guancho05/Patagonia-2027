#!/usr/bin/env python3
"""Hornea el tramo de cada destino (prototipos/viaje/datos): trazado, calles, lagos, relieve y costa del papel.
Uso: python3 tools/recorrido/tramos.py CARPETA_GEO SALIDA destino…   (después de papel.py)
"""
import sys, json, math, re, os, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
GEO, OUT, KS = sys.argv[1], sys.argv[2], sys.argv[3:]
N, S, W, E = -39.52, -41.44, -72.08, -70.92; KY = 111.13; KX = 111.32 * math.cos(math.radians((N + S) / 2)); dd = lambda p, q: math.hypot((p[0] - q[0]) * KX, (p[1] - q[1]) * KY)
alt = np.load(GEO + '/alt.npy'); geo0 = alt.T[::-1]; h, w = geo0.shape; r = lambda la, lo: (int((N - la) / (N - S) * h), int((lo - W) / (E - W) * w))
src = open(os.path.dirname(os.path.abspath(__file__)) + '/hornear.py').read(); ns = {}; exec(src[src.index('def anillos'):src.index('SS = 2')], ns)
carga = lambda f: json.load(open(f'{GEO}/{f}.json'))['elements'] if os.path.exists(f'{GEO}/{f}.json') else []
AG = carga('agua'); RU = json.load(open(GEO + '/ruta.json')); C = RU['routes'][0]['geometry']['coordinates']; WP = [x['location'] for x in RU['waypoints']]; ix = []; i0 = 0
for p in WP: i0 = min(range(i0, len(C)), key=lambda i: dd(C[i], p)); ix.append(i0)
cum = [0]
for a, b in zip(C, C[1:]): cum.append(cum[-1] + dd(a, b))
camp = min(range(ix[2], ix[3]), key=lambda i: abs(cum[i] - cum[ix[2]] - .045 * (cum[ix[3]] - cum[ix[2]])))          # Camping Lago Falkner, 2,6 km después del mirador
frey = next(s for s in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../../data/terreno.json'))['senderos'] if s['name'] == 'frey')
F = dict(sma=(C[ix[0]:ix[1] + 1], 10.4, 'c_sma', (-71.3530, -40.1572)), falkner=(C[ix[1]:camp + 1], 5.8, None, None), traful=(C[camp:ix[3] + 1], 5.5, 'c_traful', (-71.4005, -40.6553)), angostura=(C[ix[3]:ix[4] + 1], 5.6, 'vla', (-71.6448, -40.7622)),
         frey=([[p[1], p[0]] for p in frey['pts']], 21, 'c_frey', (-71.4395, -41.1650)), bariloche=(C[ix[5]:ix[6] + 1], 13.5, 'brc_ca', (-71.3100, -41.1335)))
def costa(sal, agua, la0, la1, lo0, lo1, ancho, rango, mini):
    al = int(round(ancho * (la0 - la1) * KY / ((lo1 - lo0) * KX))); SS = 2; im = Image.new('L', (ancho * SS, al * SS), 0); d = ImageDraw.Draw(im); q = lambda p: ((p[0] - lo0) / (lo1 - lo0) * ancho * SS, (la0 - p[1]) / (la0 - la1) * al * SS)
    for e in agua:
        if e.get('tags', {}).get('natural') != 'water': continue
        ext, inn = ns['anillos'](e) if e['type'] == 'relation' else ([[(p['lon'], p['lat']) for p in e.get('geometry', [])]], [])
        for l, v in [(x, 255) for x in ext] + [(x, 0) for x in inn]:
            if len(l) > 3 and any(lo0 - .1 < p[0] < lo1 + .1 and la1 - .1 < p[1] < la0 + .1 for p in l): d.polygon([q(p) for p in l], fill=v)
    a = np.asarray(im) > 127; km = (lo1 - lo0) * KX / (ancho * SS); s = (nd.distance_transform_edt(~a) - nd.distance_transform_edt(a)) * km; s = np.asarray(Image.fromarray(s.astype(np.float32)).resize((ancho, al), Image.BOX))
    q = np.clip(s / rango * 127.5 + 127.5, 0, 255) if mini else s / (np.abs(s) + 2.6) * 127.5 + 127.5; Image.fromarray(q.astype(np.uint8)).save(f'{OUT}/{sal}.webp', quality=88, method=6)
for k in KS:
    t, ESC, f, cen = F[k]; km = [0]
    for p, q in zip(t, t[1:]): km.append(km[-1] + dd(p, q))
    o = [t[0]]
    for p in t[1:]:
        if dd(p, o[-1]) > .67 / ESC: o.append(p)
    o.append(t[-1]) if o[-1] != t[-1] else 0; json.dump([[round(p[0], 5), round(p[1], 5)] for p in o], open(f'{OUT}/tramo-{k}.json', 'w'), separators=(',', ':'))
    loc = carga(f) if f else []; agua = AG + [e for e in loc if e.get('tags', {}).get('natural') == 'water'] if k == 'frey' else AG; calles, casas = [], []
    if cen and k != 'frey':                                # al Frey no hay calles: es un sendero
        xy = lambda p: [round((p['lon'] - cen[0]) * KX * 1000), round((p['lat'] - cen[1]) * KY * 1000)]
        for e in loc:
            g = e.get('geometry'); hw = e.get('tags', {}).get('highway', '')
            if not g: continue
            l = [xy(p) for p in g]
            if re.match('trunk|primary|tertiary|secondary|residential|living|service|pedestrian|unclass', hw) and any(abs(p[0]) < 1500 and abs(p[1]) < 1100 for p in l): calles.append([0 if hw in ('trunk', 'primary') else 1 if hw in ('tertiary', 'secondary') else 2, [q for p in l for q in p]])
    json.dump({'centro': cen, 'calles': calles}, open(f'{OUT}/pueblo-{k}.json', 'w'), separators=(',', ':'))
    bx = [min(p[0] for p in t), max(p[0] for p in t), min(p[1] for p in t), max(p[1] for p in t)]; cx, cy = (bx[0] + bx[1]) / 2, (bx[2] + bx[3]) / 2; MX = 42 / ESC; ax = (bx[1] - bx[0]) * KX + 2 * MX; az = (bx[3] - bx[2]) * KY + 2 * MX; lo0, lo1, la0, la1 = cx - ax / 2 / KX, cx + ax / 2 / KX, cy + az / 2 / KY, cy - az / 2 / KY
    costa(f'costa-mini-{k}', agua, la0, la1, lo0, lo1, 1152 if ax > az * .8 else 768, 6.72 / ESC, True); m = max(ax / 1.4, az) / 2 * 1.25; costa(f'costa-{k}', agua, cy + m / KY, cy - m / KY, cx - m * 1.4 / KX, cx + m * 1.4 / KX, 640, 0, False)
    a, b = r(la0, lo0), r(la1, lo1); z = np.asarray(Image.fromarray(geo0[max(0, a[0]):b[0], max(0, a[1]):b[1]]).resize((448, int(448 * az / ax)), Image.BICUBIC)); z = nd.gaussian_filter(z, 2.5); base = np.percentile([geo0[min(h - 1, max(0, r(p[1], p[0])[0])), min(w - 1, max(0, r(p[1], p[0])[1]))] for p in o], 60)
    Image.fromarray((np.clip((z - base) / 1400, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/alto-mini-{k}.webp', quality=86); q = lambda p: [round((p[0] - cx) * KX * ESC, 2), round((cy - p[1]) * KY * ESC, 2)]
    json.dump({'esc': ESC, 'lx': round(ax * ESC, 2), 'lz': round(az * ESC, 2), 'rango': 6.72, 'km': round(km[-1], 1), 'ruta': [q(p) for p in o]}, open(f'{OUT}/mini-{k}.json', 'w'), separators=(',', ':'))
    lag = {}; paso = max(1, len(t) // 220); T = t[::paso]
    for e in agua + loc:
        g = e.get('tags', {}); n = g.get('name')
        if not n or not (g.get('natural') or g.get('waterway') or g.get('tourism') in ('viewpoint', 'wilderness_hut', 'alpine_hut')): continue
        P = [(p['lon'], p['lat']) for m in (e.get('members') or [e]) for p in m.get('geometry', [])] or ([(e['lon'], e['lat'])] if 'lat' in e else []); P = P[::max(1, len(P) // 80)]
        if not P: continue
        ds = [min(dd(p, z) for z in P) for p in T]; i = int(np.argmin(ds))
        if ds[i] < (1.6 if k in ('falkner', 'traful') else .7) and (n not in lag or ds[i] < lag[n][0]): lag[n] = (round(ds[i], 2), round(km[i * paso] / km[-1], 3))
    print(k, 'km', round(km[-1], 1), 'suelo', round(ax * ESC), round(az * ESC), 'calles', len(calles), sorted(lag.items(), key=lambda x: x[1][1])[:40])
