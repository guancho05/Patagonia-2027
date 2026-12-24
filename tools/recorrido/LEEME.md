# Datos del mapa 3D

`hornear.py CARPETA_GEO SALIDA` arma `mapa/datos` (requiere numpy, scipy, pillow, rasterio, shapely y contourpy).

En `CARPETA_GEO` van:
- `S40..S42_W071..W073.tif`: Copernicus GLO-30, de `copernicus-dem-30m.s3.amazonaws.com`.
- `agua.json`, `limites.json`, `rios.json`: Overpass, caja -41.55,-72.35,-39.35,-70.7. `natural=water`; `boundary=administrative` con `admin_level` 2 y 4; `waterway=river` más `natural=glacier`. Todas con `out geom`.
- `ruta.json`: OSRM, Chapelco → San Martín → Falkner → Traful → La Angostura → Catedral → Bariloche.

El bosque sale de ESA WorldCover 10 m 2021 (se lee directo por red).

Créditos: Copernicus DEM GLO-30 (ESA/Airbus) · © colaboradores de OpenStreetMap (ODbL) · ESA WorldCover (CC BY 4.0) · OSRM.

## Relieve y nombres de los tramos en 3D

`python3 tools/recorrido/relieve.py CARPETA_GEO viaje/datos`, después de `tramos.py`. Escribe `rel-mini-*.png` (metros, 16 bits en rojo y verde) y `puntos.json` (nombre, tipo, posición y altura). La lista de lugares está arriba del script; los que no encuentra en OpenStreetMap los avisa.

## Película del inicio (ruta 40 junto al lago Villarino)

En `tools/recorrido/pelicula/`, con Blender como módulo de Python (`pip install bpy`), en una carpeta de trabajo `r40/` con `../ph/` al lado para los modelos:
1. `geo.py` (ruta y agua de OpenStreetMap), `dem.py` (relieve y bosque), `ruta.py` (une la RN40).
2. `modelos.py` desde la carpeta de arriba: árboles, texturas y cielo de Poly Haven (CC0).
3. `campo.py 23.6`: arma el terreno alrededor del km 23,6 del tramo bajado. `camara.py`: el vuelo para PC y para celular.
4. `escena.py kp/ 1920 1080 12 cam-pc.json 0 221 5` y `escena.py kc/ 720 1280 12 cam-cel.json 0 221 5`: un cuadro cada cinco, con profundidad (≈2 min cada uno en 4 núcleos).
5. `fin.py pc` y `fin.py cel`: calculan los cuadros intermedios con esa profundidad (`entre.py`), corrigen el color (`color.txt`), unen el final con el principio y comprimen.

## Medir el movimiento del auto

`node tools/recorrido/medir-auto.mjs`: recorre los viajes del mapa y muestra cuánto se aparta el auto de la línea, el giro, el deslizamiento y la duración.

## Prueba del recorrido completo

Con la carpeta del repo servida en `http://localhost:8123` (o `BASE=...`): `node tools/recorrido/flujo.cjs pc|cel|sin|quieto`.
