# Patagonia 2027 — contexto para Claude Code

Web del viaje de 8 amigos a la Patagonia: 27/12/2026 → 10/01/2027 (Buenos Aires de paso, San Martín de los Andes, Lago Falkner, Villa Traful, Villa La Angostura, Refugio Frey y Bariloche; Pampa Linda, opcional y sin fecha). La usan los 8 desde el celular para ver el plan, también sin señal.

## Cómo está hoy (27/12/2026: publicada en `main`, versión 27; `recorrido-3d` tiene la 29: en el celular, envión del auto y un dedo a los costados corre el mapa)
- Sitio estático sin paso de build:
  - `index.html`: intro, carga, mapa 3D, transición, destino, tramo en 3D y secciones del plan (marcado mínimo; lo dibuja `viaje/`).
  - `js/datos.js`: **único lugar con los datos del viaje** (`VIAJE`, `DAYS`, `BASES`, `LEGS`, `QP`, `STAY`, `OTHER`, `CITIES`, `CONF`, `AUTOS`, `PERMISO_PESCA`, `A_CARGAR`, `PZ`, `SPOTS`, `GUIDES`). Los km y tiempos salen siempre de `LEGS`; los textos de `DAYS` tienen que coincidir. Cada actividad que se hace en auto lleva un tercer elemento `V(origen, destino, tiempo, km)` con datos de Google Maps: se dibuja con `viajeAuto` (`viaje/util.js`). Al cambiar el plan, actualizar `VIAJE.actualizado`.
  - `viaje/`: `lugares.js` (los 29 lugares del mapa que no son destino: base, día, trayecto y foto) + `ficha.js` (su ficha), `parches.js` (dibujos, los escribe `tools/recorrido/parches.cjs`), `viaje.js` (conecta las pantallas, links `#…`, sin conexión), `mapa-ui.js`, `intro.js`, `destino.js` (plantilla de destino), `datos.js` (textos y color de cada destino, y fotos de actividades: `FOTO_ACT`, `COLLA`, `CARPA`), `miniatura.js` + `tramos.js` + `piezas.js` + `caminante.js` (tramo en 3D, con relieve `datos/rel-mini-*.png` y nombres `datos/puntos.json`), `secciones.js` (Días, Mapa plano, Casas, Autos, Gastos, Pesca; no necesita 3D), `plano.js`, `orilla.js` (borde de costa), `guia.js` (botones Mapa y Menú, y el panel lateral), `visor.js` (fotos a pantalla completa: `data-grande`, `data-galeria`; las grandes de actividades están en `fotos/act/g/` y no se guardan de antemano), CSS, `datos/`, `fotos/`, `pelicula/` (video del inicio: RN40, bosque andino y cordillera; no se guarda sin conexión).
  - `mapa/`: maqueta 3D (`mapa.js`), autos (`autos.js`), aeropuerto (`aeropuerto.js`), movimiento (`coche.js`), pinos e íconos (`modelos.js`), `datos/`, `fotos/`, `fuentes/`.
  - `vendor/recorrido/`: three.js. `data/mapa.svg`: mapa plano.
  - `sw.js`: guarda la web completa en el teléfono (≈16 MB) después de abrirla una vez. Sus listas las escribe `python3 tools/recorrido/listas-sw.py`. **Al publicar cambios: subir `VERSION` en `sw.js` y después correrlo** (también sella la versión en `index.html` y `js/datos.js`; si no coinciden, la página baja la nueva antes de mostrarse).
- Links: `#mapa`, `#destinos`, `#buenos-aires`, `#san-martin`, `#lago-falkner`, `#villa-traful`, `#la-angostura`, `#refugio-frey`, `#bariloche` (y `/3d`), `#dias` (o `#itinerario`), `#plano`, `#casas`, `#autos`, `#gastos`, `#pesca`, y uno por lugar (`#bahia-lopez`, `#pampa-linda`…; salen de `lugares.js`). Los del plan abren al instante y no bajan el 3D. Durante el viaje, Días abre en la fecha de hoy. Al recargar, siempre arranca en el inicio.
- Sin WebGL2 o con `prefers-reduced-motion` todo se puede usar igual.
- Deploy: Vercel publica `main` tal cual. **El link de Vercel lo usan los amigos: no romper `main`.** Las ramas tienen su preview.
- Pruebas (con `python3 -m http.server 8123` en la raíz): `node tools/recorrido/flujo.cjs pc|cel|sin|quieto` y `node tools/recorrido/flujo-plan.cjs plan|menu|destinos 390x844` y `node tools/recorrido/navegar.cjs guia|visor|recarga 390x844` y `node tools/recorrido/freno.cjs pc|cel`. `node tools/recorrido/fichas.cjs pc|cel`, `revision.cjs <ancho>x<alto> plan|destinos|mapa|links`, `llegada.cjs <ancho>x<alto> …`, `coherencia.cjs`, `correr-mapa.cjs`, `lenta.cjs` (4G lenta) y `produccion.cjs [url]`. Actualización y uso sin señal: `node tools/recorrido/actualizar.cjs <carpeta con la versión vieja>`. Cómo se generan los datos: `tools/recorrido/LEEME.md`.
- Informe y pedidos: `docs/informe-recorrido.md`, `docs/brief-route66.md`. Capturas en `docs/capturas/<etapa>/`, siempre JPEG.

## Reglas
- **Flujo de trabajo (regla permanente):** los cambios visuales o de contenido grandes se muestran primero como artifact (prototipo o maqueta que se pueda revisar). Juan lo revisa, junta todos los cambios y recién después se programa en el repo. No codear a ciegas y ajustar en vueltas sucesivas.
- Todo el texto visible en español rioplatense, con tildes y ñ. `<meta charset="utf-8">` siempre.
- Mobile first: tiene que andar bien en un celular de gama media con 4G y leerse sin conexión. Nada de scroll horizontal de página. Áreas táctiles de 44 px o más.
- Respetar `prefers-reduced-motion` y tener fallback liviano para todo lo 3D/animado.
- Sin paso de build salvo que se justifique en el plan.
- No perder funcionalidades existentes (itinerario, mapa, casas, autos, gastos, pesca, links a Windguru, Google Maps, Booking/Airbnb, modo sin conexión).
- Estética "marca outdoor" propia: no usar nombre, logo, tipografías propietarias ni layouts copiados de Patagonia Inc. ni de otra marca.
- Antes de programar: mostrar un plan y esperar aprobación (salvo que el pedido diga explícitamente que se trabaja en modo autónomo; en ese caso el plan va en `docs/informe-noche.md`).
- **Contenido (regla permanente):**
  - Solo información útil del viaje: fechas, lugares, horarios, distancias, precios, reservas y qué se hace cada día, en una o dos frases concretas.
  - Nada de relleno, slogans ni llamados del tipo "Bajá para volar".
  - Las actividades se van a ir definiendo: no inventar detalles. Lo que no está confirmado se marca "a confirmar".
  - Todo dato de la realidad (reglamentos, temporadas, precios, horarios) con fuente y link; si no se pudo verificar, "a confirmar".

## Checkpoints (para poder volver atrás)
- Commits chicos y frecuentes, con mensajes en español que digan qué cambió.
- Antes de empezar cada paso, crear un tag con el estado actual: `checkpoint/NN-antes-<paso>`. Al terminar, otro `checkpoint/NN-<paso>-listo`. Subir los tags (`git push origin --tags`). Si el entorno no deja subir tags (pasa en las sesiones en la nube), crear ramas con el mismo nombre (`git push origin HEAD:refs/heads/checkpoint/NN-...`) y aclararlo en `CHECKPOINTS.md`.
- Mantener `CHECKPOINTS.md` con una línea por checkpoint: fecha, nombre, qué tiene esa versión y el link al preview de Vercel si existe.
- Si pido volver a una versión: mostrarme la lista de checkpoints, confirmar cuál, y volver con un commit nuevo que restaure ese estado (`git revert` o `git checkout <tag> -- .` + commit). No usar `git reset --hard` ni `push --force` sobre `main` ni sobre ramas compartidas.
- Para probar una versión vieja sin tocar nada: crear una rama desde el tag (`git switch -c prueba-<tag> <tag>`) y abrir su preview en Vercel.
