# Datos del mapa 3D

`hornear.py CARPETA_GEO SALIDA` arma `prototipos/mapa/datos` (requiere numpy, scipy, pillow, rasterio, shapely y contourpy).

En `CARPETA_GEO` van:
- `S40..S42_W071..W073.tif`: Copernicus GLO-30, de `copernicus-dem-30m.s3.amazonaws.com`.
- `agua.json`, `limites.json`, `rios.json`: Overpass, caja -41.55,-72.35,-39.35,-70.7. `natural=water`; `boundary=administrative` con `admin_level` 2 y 4; `waterway=river` más `natural=glacier`. Todas con `out geom`.
- `ruta.json`: OSRM, Chapelco → San Martín → Falkner → Traful → La Angostura → Catedral → Bariloche.

El bosque sale de ESA WorldCover 10 m 2021 (se lee directo por red).

Créditos: Copernicus DEM GLO-30 (ESA/Airbus) · © colaboradores de OpenStreetMap (ODbL) · ESA WorldCover (CC BY 4.0) · OSRM.

## Medir el movimiento del auto

`python3 tools/recorrido/bins.py prototipos/mapa/datos /tmp` y después `node tools/recorrido/medir-auto.mjs /tmp/alt.bin /tmp/dist.bin`. Compara el movimiento anterior con el actual en los mismos viajes, a 30 y a 60 cuadros por segundo.

## Prueba del recorrido completo

Con la carpeta del repo servida en `http://localhost:8123` (o `BASE=...`): `node tools/recorrido/flujo.cjs pc|cel|sin|quieto`.
