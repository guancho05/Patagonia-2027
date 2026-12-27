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

## Película del inicio (ruta 40, bosque andino y cordillera)

Es una escena generada, no una filmación. Parte del relieve y la traza reales de la RN40 (km 21–22 del tramo bajado), con licencias: más curvas, nieve y picos de roca en las cumbres, y plantas modeladas.

En `tools/recorrido/pelicula/`, con Blender como módulo de Python (`pip install bpy`, Python 3.13), en una carpeta de trabajo:
1. `geo.py` (ruta y agua de OpenStreetMap), `dem.py` (relieve y bosque), `ruta.py` (une la RN40).
2. `campo.py`: terreno en cuatro niveles de detalle y lugar de cada planta (`campo.npz`). `camara.py`: vuelo a 14–15 m para PC y celular, sol y autos.
3. `autos.cjs`: exporta los dos autos del sitio (`cronos.glb`, `basalt.glb`). Necesita `web/GLTFExporter.js` de three.js al lado y el repo servido en el puerto 8123.
4. `plantas.py`: coihue, lenga, ciprés, notro, lupino, coirón, arbustos, troncos secos y piedras. Lo usa la escena.
5. `escena.py kc/ 720 1280 16 cam-cel.json 0 312 1` y `escena.py kp/ 1600 900 18 cam-pc.json 0 312 1`: todos los cuadros (≈47 y ≈78 s cada uno en 4 núcleos). Si se corta, sigue desde donde quedó. Las texturas de suelo son de Poly Haven (CC0), en `../ph/`.
6. `fin.py cel` y `fin.py pc`: color y grano (`color.txt`), empalme del final con el principio y compresión.

## Medir el movimiento del auto

`node tools/recorrido/medir-auto.mjs`: recorre los viajes del mapa y muestra cuánto se aparta el auto de la línea, el giro, el deslizamiento y la duración.

## Prueba del recorrido completo

Con la carpeta del repo servida en `http://localhost:8123` (o `BASE=...`): `node tools/recorrido/flujo.cjs pc|cel|sin|quieto`.

## Geografía del mapa

- Exageración vertical: una sola para todo el mapa, **1,33 veces** (1,8 unidades por km de altura contra 1,35 por km en planta).
- Zona con detalle: -39,52 a -41,66 de latitud (incluye el rafting en el Manso y Pampa Linda), -72,08 a -70,92 de longitud.
- `geo/desvios.json`: trazas de OSRM y OpenStreetMap de los desvíos en auto, los senderos y Pampa Linda. Se copia a la carpeta de datos antes de correr `hornear.py`.
- `geo/posiciones.json`: coordenada real, posición en el mapa y error de cada lugar, antes y después.
- `comparar-lagos.py`: cuánto coincide el agua dibujada con OpenStreetMap y con el satélite.

## Pruebas de la revisión final

Con el repo servido en el puerto 8123:
- `revision.cjs <ancho>x<alto> plan|destinos|mapa|links`: ancho de página, áreas táctiles, textos cortados o encimados y consola. `links` lista todos los links.
- `llegada.cjs <ancho>x<alto> …`: que el recorrido y «Llegada» no pisen texto en ningún destino.
- `fichas.cjs pc|cel`: las 29 fichas del mapa.
- `coherencia.cjs`: el mismo trayecto con el mismo tiempo y km en `LEGS`, Días, fichas y tarjetas.
- `lenta.cjs`: tiempo de carga con 1,6 Mb/s.
- `actualizar.cjs <carpeta vieja>`: actualización desde otra versión y uso sin señal, con destinos y fichas.
- `produccion.cjs [url]`: la web publicada.

`parches.cjs` escribe `viaje/parches.js`. Correrlo si cambia `ICONOS` en `mapa/modelos.js`.
