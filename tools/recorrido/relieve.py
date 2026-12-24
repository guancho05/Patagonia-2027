#!/usr/bin/env python3
"""Relieve en metros y lugares con nombre de cada tramo en 3D (viaje/datos/rel-mini-*.png y puntos.json).
Uso: python3 tools/recorrido/relieve.py CARPETA_GEO viaje/datos     (después de tramos.py)
Alturas: Copernicus GLO-30. Nombres y posiciones: OpenStreetMap.
"""
import sys, json, math, glob, numpy as np, rasterio
from scipy import ndimage as nd
from PIL import Image
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds
GEO, OUT = sys.argv[1:3]; KY = 111.13; KX = 111.32 * math.cos(math.radians(-40.48)); GW = 460
# tipo: a agua, r río o arroyo, c cumbre, m mirador o museo. El nombre de OpenStreetMap va segundo cuando es distinto.
P = dict(
  sma=[('Río Quilquihue', 'r'), ('Arroyo Chapelco Chico', 'r'), ('Arroyo Pichi Chacay', 'r'), ('Arroyo Maipú', 'r'), ('Mirador Los Radales', 'm'), ('Arroyo Quitrahué', 'r'), ('Mirador El Balcón', 'm', 'Mirador “El Balcón”'), ('Arroyo Pocahullo', 'r'), ('Museo La Pastera', 'm', 'La Pastera Museo del Che Guevara'), ('Mirador Michel Rinke', 'm'), ('Lago Lácar', 'a')],
  falkner=[('Mirador Michel Rinke', 'm'), ('Lago Lácar', 'a'), ('Arroyo Quilaquina', 'r'), ('Arroyo Culebra', 'r'), ('Río Hermoso', 'r', 'Rio Hermoso'), ('Laguna Fría', 'a'), ('Lago Machónico', 'a'), ('Pichi Machónico', 'a'), ('Laguna Pudú Pudú', 'a'), ('Lago Hermoso', 'a'), ('Cascada Vuliñanco', 'm', 'Mirador Cascada Vuliñanco'), ('Arroyo Filuco', 'r'), ('Lago Falkner', 'a'), ('Lago Villarino', 'a')],
  traful=[('Lago Falkner', 'a'), ('Río Villarino', 'r'), ('Lago Villarino', 'a'), ('Cerro Falkner', 'c', (-71.5363, -40.4961)), ('Lago Escondido', 'a'), ('Río Pichi Traful', 'r'), ('Río Ñivinco', 'r'), ('Arroyo Pedregoso', 'r'), ('Arroyo Machico', 'r'), ('Arroyo Catarata', 'r'), ('Lago Traful', 'a'), ('La Puntilla', 'm', 'La Puntilla Playa y Mirador'), ('Arroyo Blanco', 'r')],
  angostura=[('Bosque Sumergido', 'm', 'Buceo Bosque Sumergido de Villa Traful'), ('La Puntilla', 'm', 'La Puntilla Playa y Mirador'), ('Lago Traful', 'a'), ('Arroyo Catarata', 'r'), ('Arroyo Machico', 'r'), ('Arroyo Pedregoso', 'r'), ('Lago Correntoso', 'a'), ('Río Ruca Malén', 'r'), ('Lago Espejo Chico', 'a'), ('Laguna Bailey Willis', 'a'), ('Laguna Bullines', 'a'), ('Lago Espejo', 'a'), ('Laguna Ceferino', 'a'), ('Laguna Los Choros', 'a'), ('Río Correntoso', 'r'), ('Lago Nahuel Huapi', 'a')],
  frey=[('Arroyo La Cascada', 'r'), ('Dedo de San Martín', 'c'), ('Cerro San Martín', 'c'), ('Arroyo de la Menta', 'r'), ('Lago Gutiérrez', 'a'), ("Pico D'Agostini", 'c'), ('La Piedrita', 'm', 'La Piedrita (Pod Skalco)'), ('Arroyo Van Titter', 'r'), ('Pico Bara', 'c'), ('Aguja Frey', 'c'), ('El Abuelo', 'c'), ('Laguna Toncek', 'a', 'Laguna Tonchek'), ('Laguna Schmoll', 'a')],
  bariloche=[('Arroyo La Cascada', 'r'), ('Dedo de San Martín', 'c'), ('Cerro San Martín', 'c'), ('Río Gutiérrez', 'r'), ('Lago Nahuel Huapi', 'a'), ('Museo del Chocolate', 'm', 'El Museo del Chocolate')])
E = {}
for f in glob.glob(GEO + '/*.json'):
    for e in json.load(open(f)).get('elements', []) if 'ruta' not in f else []:
        n = e.get('tags', {}).get('name')
        if n: E.setdefault(n, []).append(e)
sal = {}
for k, L in P.items():
    m = json.load(open(f'{OUT}/mini-{k}.json')); t = json.load(open(f'{OUT}/tramo-{k}.json')); ESC, LX, LZ = m['esc'], m['lx'], m['lz']; GH = round(GW * LZ / LX)
    # lon/lat de un punto de la miniatura: se deduce del trazado, que está en los dos archivos
    cx = np.mean([p[0] - q[0] / (KX * ESC) for p, q in zip(t, m['ruta'])]); cy = np.mean([p[1] + q[1] / (KY * ESC) for p, q in zip(t, m['ruta'])]); ax, az = LX / ESC / KX, LZ / ESC / KY
    a = np.zeros((GH, GW), np.float32); T = from_bounds(cx - ax / 2, cy - az / 2, cx + ax / 2, cy + az / 2, GW, GH)
    for f in glob.glob(GEO + '/S*.tif'):
        q = np.full_like(a, np.nan)
        with rasterio.open(f) as d: reproject(rasterio.band(d, 1), q, dst_transform=T, dst_crs='EPSG:4326', dst_nodata=np.nan, resampling=Resampling.bilinear)
        a = np.where((a == 0) & ~np.isnan(q), q, a)
    if (a == 0).any(): a = a[tuple(nd.distance_transform_edt(a == 0, return_distances=False, return_indices=True))]
    # los lagos quedan planos y no se mezclan con la ladera de al lado
    ag = np.asarray(Image.open(f'{OUT}/costa-mini-{k}.webp').convert('L').resize((GW, GH), Image.BILINEAR)) < 124; lab, n = nd.label(ag)
    if n: a = np.where(ag, np.r_[0, nd.median(a, lab, range(1, n + 1))][lab], a)
    s = 1.6 if k == 'frey' else 2.2; w = nd.gaussian_filter((~ag).astype(np.float32), s); a = np.where(ag, a, nd.gaussian_filter(np.where(ag, 0, a), s) / np.maximum(w, 1e-3)); v = np.clip((a * 2).round(), 0, 65535).astype(np.uint16)
    Image.fromarray(np.stack([v >> 8, v & 255, np.zeros_like(v)], -1).astype(np.uint8)).save(f'{OUT}/rel-mini-{k}.png', optimize=True)
    alto = lambda x, z: float(a[int(np.clip((z / LZ + .5) * GH, 0, GH - 1)), int(np.clip((x / LX + .5) * GW, 0, GW - 1))]); R = np.array(m['ruta'], float); aM = lambda q: np.stack([(q[:, 0] - cx) * KX * ESC, (cy - q[:, 1]) * KY * ESC], 1); o = []
    ac = np.r_[0, np.cumsum(np.hypot(*np.diff(R, axis=0).T))]; ac /= ac[-1]
    for n, ti, *osm in L:
        b = osm[0] if osm else n; ele = None
        if isinstance(b, tuple): q = aM(np.array([b], float))
        else:
            q = []
            for e in E.get(b, []):
                g = [p for u in (e.get('members') or [e]) for p in (u.get('geometry') or [])] or ([e] if 'lat' in e else []); q += [(p['lon'], p['lat']) for p in g]; ele = ele or e['tags'].get('ele')
            if not q: print('FALTA', k, b); continue
            q = aM(np.array(q, float))
        d = np.hypot(q[:, None, 0] - R[None, :, 0], q[:, None, 1] - R[None, :, 1]); i, j = np.unravel_index(d.argmin(), d.shape); x, z = q[i]
        if ti == 'a':                                   # el nombre va adentro del lago, no en la orilla
            D = nd.distance_transform_edt(ag) * LX / GW; jj, ii = np.mgrid[0:GH, 0:GW]; X, Z = ((ii + .5) / GW - .5) * LX, ((jj + .5) / GH - .5) * LZ; dd = np.hypot(X - x, Z - z); c = np.where(ag & (dd < 16), np.minimum(D, 7) * 1.6 - dd * .6, -99); u = np.unravel_index(c.argmax(), c.shape)
            if c[u] > -99: x, z = X[u], Z[u]
        if abs(x) > LX / 2 or abs(z) > LZ / 2: print('afuera', k, n); continue
        o.append([n, ti, round(float(x), 1), round(float(z), 1), round(float(ac[j]), 3), int(float(ele)) if ti == 'c' and ele else round(alto(x, z)) if ti == 'a' else 0])
    pr = [alto(*p) for p in R]; print(k, 'ruta', round(pr[0]), '→', round(pr[-1]), 'mín', round(min(pr)), 'máx', round(max(pr)), [(p[0], p[4], p[5]) for p in o]); sal[k] = o
json.dump(sal, open(OUT + '/puntos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
