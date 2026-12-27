#!/usr/bin/env python3
"""Hornea la maqueta del mapa 3D (mapa/datos).
Uso: python3 tools/recorrido/hornear.py CARPETA_GEO SALIDA
CARPETA_GEO: GLO-30 (*.tif), agua.json, limites.json, rios.json (Overpass), ruta.json y desvios.json (OSRM y Overpass). Ver tools/recorrido/LEEME.md

La maqueta se mira desde la estepa hacia el oeste: x = norte (derecha), z = este (hacia el que mira).
Se hornea una zona grande. El centro (por donde pasa el viaje) sale con todo el detalle; el resto, en `lejos*`, para que el terreno siga hasta el horizonte.
1 km = ESC unidades del mapa.
"""
import sys, json, math, os, glob
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds
GEO, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
ESC, ESC_ALT = 1.35, 1.2
CEN = (-39.52, -41.44, -72.08, -70.92)          # centro: norte, sur, oeste, este. El 0,0 del mapa es su medio
SUR = -41.66                                    # el detalle sigue hacia el sur hasta acá (entra el río Manso)
N, S, W, E = -39.0, -42.0, -73.0, -70.3        # zona completa
LAT0 = (CEN[0] + CEN[1]) / 2; KX = 111.32 * math.cos(math.radians(LAT0)); KY = 111.13
LX, LZ = (N - S) * KY, (E - W) * KX           # ancho (norte-sur) y fondo (este-oeste) en km
PX = (CEN[0] - CEN[1]) * KY / 4096; TW, TH = int(LX / PX / 4) * 4, int(LZ / PX / 4) * 4   # km por píxel
OX, OZ = ((CEN[0] + CEN[1]) / 2 - S) * KY, ((CEN[2] + CEN[3]) / 2 - W) * KX                  # el 0,0 del mapa es el medio del centro
CLX, CLZ = (CEN[0] - CEN[1]) * KY, (CEN[3] - CEN[2]) * KX; CW = 4096; CH = int(round(CW * CLZ / CLX / 4) * 4); CX, CZ = int(round((OX - CLX / 2) / PX)), int(round((OZ - CLZ / 2) / PX))
CW0, CX0 = CW, CX; EXT = int(round((CEN[1] - SUR) * KY / PX / 8)) * 8; CX -= EXT; CW += EXT; X0 = -CLX / 2 - EXT * PX; ANCHO = CLX + EXT * PX   # km
MOV = CW // 2          # ancho de las texturas del celular
centro = lambda m: m[CZ:CZ + CH, CX:CX + CW]
rng = np.random.default_rng(27)
print('km', LX, LZ, 'textura', TW, TH)
# lon/lat -> píxel de la maqueta
def px(lon, lat): return (lat - S) * KY / PX, (lon - W) * KX / PX
def mundo(lon, lat): return ((lat - S) * KY - OX) * ESC, ((lon - W) * KX - OZ) * ESC

# ---------- relieve
cache = os.path.join(GEO, 'alt-g.npy')
if os.path.exists(cache): alt, cob = np.load(cache), np.load(os.path.join(GEO, 'cob-g.npy'))
else:
    # en norte arriba: columnas = lon (TH), filas = lat (TW)
    T = from_bounds(W, S, E, N, TH, TW)
    a = np.zeros((TW, TH), np.float32); lleno = np.zeros((TW, TH), bool)
    for f in glob.glob(GEO + '/S*.tif'):
        t = np.full((TW, TH), np.nan, np.float32)
        with rasterio.open(f) as d:
            reproject(rasterio.band(d, 1), t, dst_transform=T, dst_crs='EPSG:4326', dst_nodata=np.nan, resampling=Resampling.average)
        m = ~np.isnan(t) & ~lleno; a[m] = t[m]; lleno |= m
    print('sin dato', (~lleno).mean())
    if (~lleno).any(): a = a[tuple(nd.distance_transform_edt(~lleno, return_distances=False, return_indices=True))]
    c = np.zeros((TW, TH), np.uint8)
    for t in ('S42W072', 'S42W075'):
        u = f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif'
        with rasterio.open(u, overview_level=2) as d:
            q = np.zeros((TW, TH), np.uint8)
            reproject(rasterio.band(d, 1), q, dst_transform=T, dst_crs='EPSG:4326', resampling=Resampling.nearest)
            c = np.where(q > 0, q, c)
    # rotar: x = norte hacia la derecha, filas = este hacia abajo
    giro = lambda m: m[::-1, :].T
    alt, cob = giro(a).copy(), giro(c).copy()
    np.save(cache, alt); np.save(os.path.join(GEO, 'cob-g.npy'), cob)
print('alt', alt.shape, alt.min(), alt.max(), np.unique(cob, return_counts=True))

# ---------- vectores de OSM
def anillos(rel):
    """une los tramos de una relación en anillos cerrados: (exteriores, interiores)"""
    res = {'outer': [], 'inner': []}
    for rol in res:
        seg = [[(p['lon'], p['lat']) for p in m['geometry']] for m in rel['members'] if m['type'] == 'way' and m.get('geometry') and (m['role'] or 'outer') == rol]
        while seg:
            r = seg.pop()
            while r[0] != r[-1]:
                for i, s in enumerate(seg):
                    if s[0] == r[-1]: r = r + s[1:]; seg.pop(i); break
                    if s[-1] == r[-1]: r = r + s[::-1][1:]; seg.pop(i); break
                else: break
            res[rol].append(r)
    return res['outer'], res['inner']
SS = 2
def dibujar(polis):
    im = Image.new('L', (TW * SS, TH * SS), 0); d = ImageDraw.Draw(im)
    for ext, inn in polis:
        for r, v in [(x, 255) for x in ext] + [(x, 0) for x in inn]:
            if len(r) > 2: d.polygon([(px(*p)[0] * SS, px(*p)[1] * SS) for p in r], fill=v)
    return np.asarray(im.resize((TW, TH), Image.BOX), np.float32) / 255
def polis(js, clave, valor, min_km2):
    out = []
    for e in js['elements']:
        if e.get('tags', {}).get(clave) != valor: continue
        if e['type'] == 'relation': ext, inn = anillos(e)
        elif e.get('geometry'): ext, inn = [[(p['lon'], p['lat']) for p in e['geometry']]], []
        else: continue
        ar = 0
        for r in ext:
            q = np.array(r); x, y = q[:, 0] * KX, q[:, 1] * KY
            ar += abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
        if ar > min_km2: out.append((ext, inn, ar, e.get('tags', {}).get('name', '')))
    return out
ag = [p for p in polis(json.load(open(GEO + '/agua.json')), 'natural', 'water', .35)]
print('lagos', len(ag), [(p[3], round(p[2])) for p in sorted(ag, key=lambda p: -p[2])[:16]])
agua = dibujar([(p[0], p[1]) for p in sorted(ag, key=lambda p: -p[2])])
# fuera de la caja de OpenStreetMap, el agua sale de WorldCover
_x0, _z0 = px(-72.34, -41.54); _x1, _z1 = px(-70.71, -39.36); fuera = np.ones((TH, TW), bool); fuera[int(max(0, _z0)):int(_z1), int(max(0, _x0)):int(_x1)] = False
wc = nd.gaussian_filter((cob == 80).astype(np.float32), 2.2) > .5; lab, k = nd.label(wc | (agua > .5)); tam = nd.sum(np.ones_like(lab, np.float32), lab, np.arange(k + 1)); wc &= (tam[lab] * PX * PX > .8); agua = np.where(fuera & wc, 1, agua).astype(np.float32); del lab, wc
R = json.load(open(GEO + '/rios.json'))
hielo = dibujar([(p[0], p[1]) for p in polis(R, 'natural', 'glacier', .05)])
def lineas(ls, ancho):
    im = Image.new('L', (TW, TH), 0); d = ImageDraw.Draw(im)
    for l in ls: d.line([px(*p) for p in l], fill=255, width=ancho, joint='curve')
    return np.asarray(im) > 0
GR = ('Río Limay', 'Río Collón Curá', 'Río Aluminé', 'Río Chimehuin', 'Río Caleufú', 'Río Traful', 'Río Manso', 'Río Malleo', 'Río Quilquihue', 'Río Meliquina', 'Río Pichi Traful', 'Río Correntoso')
rios = lineas([[(p['lon'], p['lat']) for p in e['geometry']] for e in R['elements'] if e['type'] == 'way' and e.get('tags', {}).get('name') in GR and e.get('geometry')], 3)
lim = lineas([[(p['lon'], p['lat']) for p in e['geometry']] for e in json.load(open(GEO + '/limites.json'))['elements']], 1)

def sdf(m): return (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * PX   # km, + adentro
s_agua = sdf(agua > .5); d_lim = nd.distance_transform_edt(~lim) * PX

# ---------- ruido
def ruido(cel, oct=5, semilla=0, an=1.0):
    r = np.random.default_rng(semilla); out = np.zeros((TH, TW), np.float32); amp = 1; tot = 0
    for o in range(oct):
        c = max(1.5, cel / 2 ** o); h, w = int(TH / c / an) + 4, int(TW / c) + 4
        g = r.random((h, w)).astype(np.float32)
        yy, xx = np.mgrid[0:TH:4, 0:TW:4].astype(np.float32) if c >= 24 else np.mgrid[0:TH, 0:TW].astype(np.float32)
        v = nd.map_coordinates(g, [yy / (c * an) + 1, xx / c + 1], order=3 if c >= 24 else 1)
        if c >= 24: v = np.asarray(Image.fromarray(v).resize((TW, TH), Image.BICUBIC))
        out += v * amp; tot += amp; amp *= .55
    out /= tot; return (out - out.mean()) / out.std()
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
n_gr, n_me, n_fi, n_x = ruido(700, 5, 1), ruido(180, 5, 2), ruido(28, 4, 3), ruido(420, 6, 4)

yy, xx = np.mgrid[0:TH, 0:TW].astype(np.float32); X, Z = xx * PX - OX, yy * PX - OZ
s_borde = np.minimum(np.minimum(X - X0, CLX / 2 - X), CLZ / 2 - np.abs(Z))       # distancia al borde del centro
s_agua = sdf(agua > .5)

# ---------- normales (con los surcos y las orillas talladas)
EX = 1.5
h = nd.gaussian_filter(alt, .8) / 1000 * EX
talla = h.copy()
talla -= .22 * np.exp(-(d_lim / .16) ** 2)                 # límites grabados
talla -= .35 * paso(-.22, .12, s_agua)                      # la orilla cae al agua
talla += (n_fi * .020 + n_me * .05) * (1 - paso(-.2, 0, s_agua))
F = 1.12   # la luz se dibuja más marcada que la malla, como los pliegues pintados de la referencia
gx, gz = np.gradient(talla, PX, axis=1) * F, np.gradient(talla, PX, axis=0) * F
gx[agua > .5] = 0; gz[agua > .5] = 0
inv = 1 / np.sqrt(gx ** 2 + gz ** 2 + 1)
nor = np.stack([-gx * inv, -gz * inv, inv], -1)            # x, z, y

# ---------- sombra arrojada por el relieve + oclusión
az, el = math.radians(38), math.radians(30)                # sol: arriba a la derecha (noroeste)
sx, sz = math.cos(az), -math.sin(az)
q = 4; hb = nd.zoom(h, 1 / q, order=1); som = np.zeros_like(hb); tope = hb.copy()
yb, xb = np.mgrid[0:hb.shape[0], 0:hb.shape[1]].astype(np.float32)
for i in range(1, 34):
    d = i * 1.0
    v = nd.map_coordinates(hb, [yb + sz * d, xb + sx * d], order=1, mode='nearest') - d * PX * q * math.tan(el) * .62
    som = np.maximum(som, v - hb)
som = np.asarray(Image.fromarray(paso(.0, .30, som).astype(np.float32)).resize((TW, TH), Image.BICUBIC))
oc = np.clip((nd.gaussian_filter(h, 14) - h) * 1.1, 0, 1) + np.clip((nd.gaussian_filter(h, 4) - h) * 2.2, 0, 1)
loma = np.clip((h - nd.gaussian_filter(h, 7)) * 2.0, 0, 1)

# ---------- color pintado
def C(x): return np.array([int(x[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def mez(a, b, t): return a + (b - a) * t[..., None]
bosque = nd.gaussian_filter((cob == 10).astype(np.float32), 9)
matas = nd.gaussian_filter((cob == 20).astype(np.float32), 9)
este = paso(-.15, .75, (Z / (CLZ / 2)) + n_gr * .16 + np.clip(X / CLX, -.8, .8) * .55)          # estepa: al este y al noreste
seco = np.clip(este * (1 - .75 * bosque) + .10 * n_me, 0, 1)
alta = alt / 1000
base = mez(mez(C('#7f8a35'), C('#a9a94c'), paso(-1.1, 1.2, n_me)), C('#5d7030'), paso(.25, .85, bosque + n_x * .07))
base = mez(base, C('#d2c06a'), paso(.5, 2.0, n_x) * .75 * (1 - bosque))
est = mez(mez(C('#cb9258'), C('#e0b878'), paso(-1.2, 1.0, n_me)), C('#c27046'), paso(-.3, 1.5, n_gr) * .85)
est = mez(est, C('#8d8a3c'), paso(.6, 1.9, n_x) * .55)
col = mez(base, est, paso(.30, .66, seco))
pend = np.hypot(gx, gz) / F
col = mez(col, mez(C('#d3aa72'), C('#b58658'), paso(-1, 1, n_me)), paso(.38, .85, pend + n_fi * .06) * .52)        # laderas peladas
roca = paso(1.55, 1.95, alta + n_me * .07 + pend * .10)
col = mez(col, mez(C('#c0a07e'), C('#94806c'), paso(-1, 1, n_fi + n_me)), roca * .92)
# nieve de enero: glaciares de OpenStreetMap, la que ve el satélite en WorldCover y, sin eso, solo manchas en lo más alto
blanco = nd.gaussian_filter((cob == 70).astype(np.float32), 2.5)
nieve = np.clip(paso(.25, .60, blanco + n_fi * .04) + paso(2.30, 2.80, alta + n_me * .08 - pend * .10) * .75 + hielo * .95, 0, 1)
col = mez(col, C('#f4f0e6'), nieve)
# manchas de pincel: dos tintas que cambian por parches, y grano grueso
pinc = nd.gaussian_filter(np.sign(n_fi) * .5 + np.sign(ruido(60, 3, 12, .6)) * .5, 1.6)
col *= (1 + pinc * .055 * (1 - nieve))[..., None]
col = mez(col, C('#efcb86') * 1.0, loma * .45 * (1 - nieve))                 # filos iluminados
col *= (1 - np.clip(oc, 0, 1) * .36)[..., None]
col = mez(col, col * np.array([.42, .40, .47], np.float32), som * .55)
rio = nd.gaussian_filter(rios.astype(np.float32), .8); col = mez(col, C('#3f86c9'), np.clip(rio * 1.2, 0, 1) * (1 - paso(-.1, .1, s_agua)))
col = mez(col, C('#2a1a10'), np.exp(-(d_lim / .15) ** 2) * .88)               # surcos de los límites
col = mez(col, C('#4a2d1a'), paso(-.42, -.02, s_agua) * .72)                  # barranca
g = col.mean(-1, keepdims=True); col = np.clip(g + (col - g) * 1.0, 0, 1)
ima = lambda m: Image.fromarray(np.ascontiguousarray(m)); u8 = (col * 255).astype(np.uint8); LW = 2560; LH = int(round(LW * TH / TW))
ima(centro(u8)).save(OUT + '/color.webp', quality=84, method=5)
ima(centro(u8)).resize((MOV, CH // 2), Image.LANCZOS).save(OUT + '/color-m.webp', quality=82, method=5)
ima(u8).resize((LW, LH), Image.LANCZOS).save(OUT + '/lejos.webp', quality=78, method=5)
nn = ((nor * .5 + .5) * 255).round().astype(np.uint8)
ima(centro(nn)).save(OUT + '/normal.webp', quality=88, method=5)
ima(centro(nn)).resize((MOV, CH // 2), Image.LANCZOS).save(OUT + '/normal-m.webp', quality=86, method=5)
ima(nn).resize((LW, LH), Image.LANCZOS).save(OUT + '/lejos-n.webp', quality=76, method=5)
# distancias: R agua, G borde del centro, B sombra
cod = lambda s, r: np.clip(127.5 + s / r * 127.5, 0, 255)
dist = np.stack([cod(s_agua, 2.5), cod(s_borde, 5), som * 255], -1).astype(np.uint8)
ima(centro(dist)).resize((MOV, CH // 2), Image.BOX).save(OUT + '/dist.png', optimize=True)
ima(dist[..., 0]).resize((LW // 2, LH // 2), Image.BOX).save(OUT + '/lejos-d.webp', quality=88, method=5)

# ---------- alturas de las mallas (16 bits en RG)
hs = nd.gaussian_filter(h, 1.2)
# cumbres con su altura oficial (m): el suavizado de la malla las bajaba
CUMBRES = dict(lanin=(-71.50235, -39.63722, 3776), tronador=(-71.8875, -41.16083, 3491), argentino=(-71.87808, -41.16046, 3220), catedral=(-71.49543, -41.21728, 2388), catedralN=(-71.49082, -41.17957, 2092), lopez=(-71.57224, -41.10195, 2076), otto=(-71.37595, -41.14462, 1405), falkner=(-71.54982, -40.46767, 2005), belvedere=(-71.61366, -40.70313, 1992))
yy, xx = np.mgrid[0:TH, 0:TW].astype(np.float32)
for k, (lo, la, m) in CUMBRES.items():
    i, j = px(lo, la); a0, b0 = int(j), int(i); v = (slice(a0 - 60, a0 + 61), slice(b0 - 60, b0 + 61)); d = np.hypot(xx[v] - i, yy[v] - j) * PX; antes = hs[a0, b0]
    hs[v] += (m / 1000 * EX - antes) * np.exp(-(d / .42) ** 2); print('cumbre', k, m, 'relieve', round(float(alt[a0 - 6:a0 + 7, b0 - 6:b0 + 7].max())), 'malla antes', round(float(antes) / EX * 1000))
def alturas(nombre, x0, z0, w, hh, MW):
    MH = int(round(MW * hh / w)); hm = nd.map_coordinates(hs, np.meshgrid(np.linspace(z0, z0 + hh - 1, MH), np.linspace(x0, x0 + w - 1, MW), indexing='ij'), order=1, mode='nearest')
    v = np.clip(hm / 7 * 65535, 0, 65535).astype(np.uint16)
    Image.fromarray(np.stack([v >> 8, v & 255, np.zeros_like(v)], -1).astype(np.uint8)).save(OUT + '/' + nombre, optimize=True); return [MW, MH]
malla = alturas('alturas.png', CX, CZ, CW, CH, 1025 + int(round(EXT / 4)))
hs = nd.gaussian_filter(hs, 4); mallaL = alturas('lejos-a.png', 0, 0, TW, TH, 480)

# ---------- ruta y sendero
from shapely.geometry import LineString
RU = json.load(open(GEO + '/ruta.json'))['routes'][0]
pr = np.array([mundo(*p) for p in RU['geometry']['coordinates']])
osm = json.load(open(os.path.join(os.path.dirname(__file__), '../../data/osm-fuente.json')))
frey = [mundo(p[1], p[0]) for p in next(s for s in osm['senderos'] if s['name'] == 'frey')['pts']]
r3 = lambda a: [[round(float(x), 3) for x in p] for p in a]
# lugares: OpenStreetMap, contrastados con Google Maps (docs/informe-recorrido.md)
paradas = dict(chapelco=(-71.1433, -40.0814), sma=(-71.35256, -40.15688), falkner=(-71.53445, -40.43949), traful=(-71.40179, -40.65308), angostura=(-71.64723, -40.76207), catedral=(-71.43949, -41.16525), bariloche=(-71.31015, -41.13348), frey=(-71.48628, -41.19825),
  yuco=(-71.5266, -40.16522), caleufu=(-71.20364, -40.49732), cfalkner=(-71.54982, -40.46767), sumergido=(-71.39192, -40.62606), belvedere=(-71.63172, -40.69962), arrayanes=(-71.6202, -40.85952), circuito=(-71.52215, -41.07177), manso=(-71.50195, -41.57923), otto=(-71.37595, -41.14462),
  bandurrias=(-71.37407, -40.16534), catritre=(-71.40378, -40.17388), pilpil=(-71.36163, -40.21329), machonico=(-71.41767, -40.33263), hermoso=(-71.47367, -40.35608), vulinanco=(-71.52574, -40.42951), villarino=(-71.5449, -40.44684), viento=(-71.34509, -40.66529), coaco=(-71.40218, -40.66288), inacayal=(-71.63754, -40.73263), correntoso=(-71.67177, -40.73594), espejo=(-71.69631, -40.68695),
  schmoll=(-71.49993, -41.19286), suiza=(-71.50976, -41.09544), lopez=(-71.56924, -41.07404), berlina=(-71.43455, -41.10821), patagonia=(-71.53812, -41.07017), bonita=(-71.39606, -41.12041), encuentro=(-71.31829, -41.13855), pampa=(-71.7732, -41.23057), lanin=(-71.50235, -39.63722), tronador=(-71.8875, -41.16083))
# desvíos en auto y senderos, por su traza real; las partes que van por la ruta del viaje no se repiten
DV = json.load(open(GEO + '/desvios.json')); L0 = LineString(pr); junto = L0.buffer(.12)
def desvio(k, corta=True):
    l = LineString([mundo(*p[:2]) for p in DV[k]['c']]); l = l.difference(junto) if corta else l
    g = [l] if l.geom_type == 'LineString' else list(l.geoms); return [r3(p.simplify(.02).coords) for p in g if p.length > .35]
desvios = dict(auto={k: desvio(k) for k in ('yuco', 'caleufu', 'circuito', 'otto-auto', 'manso')}, pie={k: desvio(k, False) for k in ('falknerN', 'belv', 'arr', 'schmoll', 'bandurrias')}, pampa=desvio('pampa'))
# pueblos: casitas donde WorldCover ve edificado, sin amontonarse
ed = nd.gaussian_filter((cob == 50).astype(np.float32), 3); r4 = np.random.default_rng(9); chicos = np.zeros_like(ed, bool)
for k in ('traful', 'angostura', 'catedral', 'suiza'):      # en los pueblos chicos el satélite ve menos techos
    i, j = px(*paradas[k]); chicos |= np.hypot(xx - i, yy - j) * PX < 3.2
fi, co = np.where((ed > np.where(chicos, .05, .34)) & (s_agua < -.06) & (s_borde > .8)); o = r4.permutation(len(fi)); casas = []; celda = {}
for q in o:
    x, z = float(X[fi[q], co[q]] * ESC), float(Z[fi[q], co[q]] * ESC); c = (int(x // .5), int(z // .5))
    if any((a[0] - x) ** 2 + (a[1] - z) ** 2 < .5 ** 2 for dx in (-1, 0, 1) for dz in (-1, 0, 1) for a in celda.get((c[0] + dx, c[1] + dz), ())): continue
    celda.setdefault(c, []).append((x, z)); casas.append((x, z))
print('casas', len(casas), 'edificado km2', round(float((ed > .34).sum() * PX * PX)))
# árboles: puntos del bosque real, en la grilla de la maqueta
bo = nd.gaussian_filter((cob == 10).astype(np.float32), 14); cand, lejos = [], []
for _ in range(60000):
    i, j = rng.integers(CH) + CZ, rng.integers(CW0) + CX0
    if s_borde[i, j] < 1 or s_agua[i, j] > -.55 or alta[i, j] > 1.62: continue
    p = bo[i, j]
    if rng.random() < p ** 1.4 * .9 + .012: cand.append((X[i, j] * ESC, Z[i, j] * ESC, float(p), float(este[i, j])))
for _ in range(40000):       # árboles de alrededor, ya separados entre sí
    i, j = rng.integers(TH), rng.integers(TW)
    if s_borde[i, j] > -1 or s_agua[i, j] > -.9 or alta[i, j] > 1.55 or len(lejos) >= 420: continue
    p = bo[i, j]; x, z = X[i, j] * ESC, Z[i, j] * ESC
    if rng.random() < p ** 1.4 * .5 + .004 and all((a[0] - x) ** 2 + (a[1] - z) ** 2 > 42 for a in lejos): lejos.append((x, z, float(p), float(este[i, j])))
sur = []; r5 = np.random.default_rng(28)       # y los de la franja del sur
while len(sur) < 700:
    i, j = r5.integers(CH) + CZ, r5.integers(EXT) + CX
    if s_borde[i, j] < 1 or s_agua[i, j] > -.55 or alta[i, j] > 1.62: continue
    p = bo[i, j]
    if r5.random() < p ** 1.4 * .9 + .012: sur.append((X[i, j] * ESC, Z[i, j] * ESC, float(p), float(este[i, j])))
r2 = lambda l: [[round(float(a), 2) for a in c] for c in l]
json.dump(dict(x0=X0 * ESC, lx=ANCHO * ESC, lz=CLZ * ESC, malla=malla, altMax=7 * ESC_ALT, rangoAgua=2.5 * ESC, rangoBorde=5 * ESC, km=[round(l['distance'] / 1000, 1) for l in RU['legs']],
  lejos=dict(x0=-OX * ESC, z0=-OZ * ESC, lx=TW * PX * ESC, lz=TH * PX * ESC, malla=mallaL), arbolesL=r2(lejos),
  ruta=r3(LineString(pr).simplify(.03).coords), frey=r3(frey), paradas={k: [round(c, 3) for c in mundo(*v)] for k, v in paradas.items()},
  desvios=desvios, casas=r2(casas), cumbres={k: [round(c, 3) for c in mundo(*v[:2])] + [v[2]] for k, v in CUMBRES.items()}, arbolesS=r2(sur), arboles=r2(cand[:9000])), open(OUT + '/maqueta.json', 'w'), separators=(',', ':'))
print('candidatos', len(cand), len(lejos)); os.system(f'ls -la {OUT}')
