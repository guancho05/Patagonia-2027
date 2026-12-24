# Pasa el terreno a binario para medir-auto.mjs: python3 tools/recorrido/bins.py prototipos/mapa/datos CARPETA
import json, sys, numpy as np
from PIL import Image
D, S = sys.argv[1:3]; m = json.load(open(D + '/maqueta.json')); a = np.asarray(Image.open(D + '/alturas.png').convert('RGB')).astype(np.float32)
((a[..., 0] * 256 + a[..., 1]) / 65535 * m['altMax']).astype(np.float32).tofile(S + '/alt.bin'); np.asarray(Image.open(D + '/dist.png').convert('RGB'))[..., :2].tofile(S + '/dist.bin')
