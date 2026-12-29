# Rediseño "Recorrido 3D" — informe

> **Vigente: la sección "Fase 0 (v2)" de abajo** (pedido del 23/11 con la referencia de Route 66 y 10 capturas). Lo que sigue hasta ahí es el primer plan (21/11) y queda como antecedente.

Rama `recorrido-3d` (sale de `main` 5ff8558). Preview: https://patagonia-2027-git-recorrido-3d-juans-projects-9f7b2d3f.vercel.app

Concepto aprobado: `docs/referencias/maqueta-recorrido.html`.
1. Intro con título.
2. Mapa 3D que se recorre, con dos autos por la ruta real.
3. Cada parada abre una ficha con sus días.
4. Parches coleccionables.
5. Barra de secciones: Recorrido · Destinos · Casas · Autos · Gastos.

El itinerario por días deja de existir como página: los días viven dentro de cada destino.

---

## 1. Referencias estudiadas

### Route 66 · Centennial (Expedia × Hertz, Unseen Studio + E Studio)
https://www.expedia.com/route66/

**Qué pude ver y qué no.** El sitio está detrás de un control anti-bots con captcha: devolvió 429 y "Bot or Not?" tanto al lector web como a un Chromium automatizado. No lo intenté saltar. No pude ver su HTML, sus bundles ni sus recursos.

**Lo verificable, de fuentes públicas:**
- Ficha de Awwwards (https://www.awwwards.com/sites/route-66-centennial): nominado el 17/11/2026. Elementos listados:
  - Loader Transition, Intro Sequence, 3D Map.
  - Interactive Journey e Immersive Journey (una por estado).
  - Collectable Keychains (llaveros coleccionables).
  - Editorial Page y Pull Out (panel que sale de costado).
  - Tags: WebGL, Storytelling, Typography, Interaction Design. No nombra librerías.
- La página misma (según su descripción pública y posts de los socios): WebGL hecho de cero, mapas 3D por estado que se arrastran, scroll interactivo, puntos que al tocarlos abren el estado y desvíos, y páginas editoriales con contenido de creadores.

**Lo que tomo como estructura de experiencia (no código, textos, ilustraciones, sonido ni marca):**
- la carga como una pieza más, con transición a la intro;
- la intro como secuencia corta antes del mapa;
- el mapa que se arrastra, además del scroll;
- las paradas que abren un panel lateral sin salir del mapa;
- los coleccionables por parada.

**Pendiente:** cámara, tipografía, sonido y rendimiento móvil no se pudieron observar. Si querés, grabá la pantalla del celular recorriéndolo (2 o 3 minutos) y lo analizo cuadro por cuadro.

### Otros sitios
| Sitio | Fuente | Qué tomo |
|---|---|---|
| **San Rita** (Atelier San Rita, Awwwards 2026) | https://www.awwwards.com/mapping-the-uncharted-the-san-rita-project.html | Relieve real como base con estética de mapa topográfico de época y grano de papel en shader. Un canvas persistente que no se desmonta al cambiar de sección. Calidad adaptativa: baja grano y sombras si caen los fps. Texturas comprimidas. |
| **Orano** (Immersive Garden, Site of the Month) | https://www.awwwards.com/orano-from-immersive-garden-wins-site-of-the-month-novemeber.html | Altura codificada en canales de imagen. Un mismo terreno visto desde distintos ángulos para que el mundo parezca más grande sin más datos. Mallas más simples en el celular. Antialias solo con DPR < 2. |
| **Rewind the Red Planet** (National Geographic) | https://source.opennews.org/articles/how-we-made-rewind-red-planet/ | DEM real con colores horneados en Python o GIS. Etiquetas en HTML proyectadas desde lat/lon en cada cuadro. Un solo `requestAnimationFrame` para todo. Texturas sin sobredimensionar. Columna única en el celular. |
| **The Boat** (SBS, Site of the Day 2015) | https://www.awwwards.com/sites/the-boat | Narrativa por scroll con paleta corta y tipografía contenida: el contenido manda. |

Ridgeline (Codrops, relieve SRTM con R3F y ScrollTrigger) no se pudo leer: Codrops devuelve 403 a este entorno.

---

## 2. Fase 0 · Plan

### 2.1 Dirección de arte

**Paleta:** "Paleta 4 · Fitz Roy y polares" (CLAUDE.md y `docs/investigacion-estetica.md`), sin colores nuevos.
- Nieve `#F2F6F9` y tinta `#131A22` como base.
- Polar `#9D2F23`: único acento (ruta, autos, parada activa, botones).
- Marino `#22375C`: agua profunda e interfaz secundaria.
- Abeto `#3D594F` y lenga `#A9561F`: bosque y "a confirmar".
- Pastizal `#D8B273`: estepa y fechas.
- Granito `#58758B` y cielo `#B8D3E7`: cumbres, bruma y luz.

**Tipografía:** la misma familia, autoalojada en woff2 recortados a latín y español para que ande sin conexión.
- Caprasimo: título y nombres de paradas grandes.
- Fraunces: relato breve de la ficha.
- Atkinson Hyperlegible: datos.
- IBM Plex Mono: fechas, km y coordenadas.
- Escala fluida con `clamp()`. Interlineado ajustado en los títulos.

**Lenguaje gráfico:** catálogo outdoor y atlas de época.
- Bordes finos, fichas con esquinas rectas, sombras duras cortas.
- Grano de papel solo en la interfaz, nunca en el terreno.
- Parches bordados como único elemento "juguetón".

**Motion:**
- Curvas `power3.inOut` y `expo.out`.
- La cámara nunca corta: siempre interpola por spline.
- Los textos entran por línea (máscara y desplazamiento de 12 px).
- Las fichas salen de abajo en el celular y del costado en escritorio.
- Duraciones de 450 a 900 ms. Nada en loop salvo el agua y los autos.
- Con `prefers-reduced-motion`: cortes con fundido de 200 ms y sin vuelo de cámara.

### 2.2 Arquitectura técnica (sin paso de build)

**Librerías:** three.js **r170** (`three@0.170.0`) y GSAP **3.12.5** con ScrollTrigger (licencia gratuita de GSAP). Las dos se sirven desde `vendor/`, con su licencia, y se cargan por importmap. Van en el repo y no en una CDN para que el service worker las guarde y todo ande sin señal.

**Módulos** (ES modules en `js/recorrido/`):
- `main.js`: arranque, carga por etapas, bucle único de render, calidad adaptativa.
- `terreno.js` + `terreno-worker.js`: quadtree de bloques con LOD. El worker decodifica alturas y arma geometría fuera del hilo principal.
- `agua.js`: lagos de OSM como mallas planas a su cota real, con reflejo de cielo y Fresnel.
- `rutas.js`: rutas y senderos pegados al terreno. Línea punteada roja de ancho fijo en pantalla, con test de profundidad.
- `autos.js`: los dos Basalt (modelo procedural liviano) avanzando por la ruta real.
- `camara.js`: spline de la cámara y del punto mirado; control por scroll, arrastre, flechas y línea de tiempo; vista general.
- `carteles.js`: carteles HTML proyectados, con margen de 12 px y sin choques (lo que ya resolvimos en `relato`).
- `parches.js`: diseño SVG de cada parche, álbum y `localStorage` (`pat-parches`).
- `sonido.js`: ambiente opcional, apagado por defecto, cargado solo al prenderlo.
- `ui.js`: intro, carga, fichas, barra.

**Datos:** todos desde `js/datos.js` (sin duplicar la maqueta). Se agrega `PARADAS`, armado desde `DAYS` y `BASES` en tiempo de carga: no se repite ningún dato.

**Casas, Autos, Gastos y Pesca:** siguen en `js/app.js`, re-estilizados en la fase 3.

### 2.3 Presupuesto de rendimiento

| Qué | Celular gama media | PC |
|---|---|---|
| Carga inicial (HTML + CSS + JS de la intro + fuentes), gzip | ≤ 250 KB | ≤ 250 KB |
| Primer terreno visible (bloques gruesos + color) | ≤ 1,2 MB | ≤ 2 MB |
| 3D completo descargado durante el recorrido | ≤ 6 MB | ≤ 14 MB |
| Triángulos en pantalla | ≤ 350 mil | ≤ 1,2 millones |
| Draw calls | ≤ 60 | ≤ 120 |
| DPR del canvas | máximo 1,5 (baja a 1 si cae) | máximo 2 |
| Objetivo | 30 fps estables (apunto a 45) | 60 fps |
| LCP de la intro (Lighthouse móvil, 4G lenta) | ≤ 2,5 s | — |

- **Calidad adaptativa:** promedio móvil de los fps. Si queda por debajo de 28 durante 2 s, baja un escalón (DPR, nivel de LOD, reflejo del agua). Si queda por encima de 55, sube.
- **Carga por etapas:**
  1. Intro (solo HTML y CSS).
  2. Terreno grueso de toda la zona (~400 KB).
  3. Detalle de la primera parada.
  4. El resto, a demanda según dónde esté la cámara.
- **Formatos:** color en WebP (con respaldo JPEG para Safari viejo). Alturas en PNG RGB con codificación Terrarium (24 bits, sin pérdida, se decodifica con `createImageBitmap` en el worker).

### 2.4 Cómo armo el terreno (fase 1)

**Zona:**
- Pedida: lat −39,95 a −41,35, lon −72,0 a −70,95.
- **Propuesta:** extender el núcleo al norte hasta **−39,55** para que el **Lanín** (−39,64, −71,50) quede en alta resolución; si no, queda en el anillo lejano.
- Anillo exterior de ±0,6° con AWS Terrain Tiles para que nunca se vea el borde. Se funde con la bruma y tiene skirts.

**Relieve:**
- Copernicus GLO-30 (30 m; los tiles S40–S42 × W071–W073 responden desde acá).
- Escala real en metros.
- **Exageración vertical 1,3:** el Tronador y el Lanín se leen sin parecer agujas. Se puede probar 1,2 y 1,5 con el selector de la fase 1.

**LOD:**
- Quadtree de 5 niveles, bloques de 128×128 cuadros con skirts.
- 30 m solo en un corredor de ~4 km alrededor de la ruta, los senderos y las paradas.
- 60–120 m en el resto, y 250 m o más en el anillo.
- Elección de nivel por error en pantalla (píxeles), no por distancia fija.

**Datos de OSM** (API oficial v0.6 por cajas chicas más Nominatim; Overpass y Geofabrik no responden desde este entorno):
- Agua y costas de lagos: `natural=water`, `water=lake/river`, multipolígonos.
- Glaciares: `natural=glacier`.
- Rutas por `ref` (RN 40, RN 231, RN 234, RN 237, RP 65, RP 82, RP 81 y RP 63 si corresponde): la geometría de OSM, unida y simplificada a 5 m.
- Senderos al Frey y al Meiling: los mismos de la versión actual, con `tools/senderos.py`.
- Bosques: si `landuse=forest` / `natural=wood` resulta incompleto en la zona (pasa en Neuquén), completo con **ESA WorldCover 10 m** (CC BY 4.0) y lo anoto.

**Posiciones:** Nominatim y OSM para San Martín, Chapelco, Falkner, Traful, La Angostura, Villa Catedral, Refugio Frey, Otto Meiling, Pampa Linda y Bariloche. Coordenadas y fuente en `data/recorrido/lugares.json`.

**Texturas** (dos propuestas en el mismo preview, con selector A/B):
- **A · Ilustrada:**
  - Hillshade multidireccional horneado.
  - Tintas hipsométricas con la paleta: pastizal en la estepa, abeto en el bosque real, granito arriba de ~1.600 m y nieve según altura, pendiente y orientación (la cara sur conserva más nieve).
  - Lagos exactos de OSM en marino y celeste.
  - Líneas de costa finas y bosque de WorldCover/OSM.
  - Sin ruido inventado.
- **B · Satelital:**
  - Sentinel-2 cloudless de EOX (z13, ~15 m/px en esta latitud), corregido hacia la paleta con una curva de color suave para que no choque con la interfaz.
  - **Licencia:** el mosaico 2016 es CC BY 4.0; los de 2018 en adelante son CC BY-NC-SA 4.0 (uso no comercial y con atribución; un sitio personal del viaje lo cumple, pero tenés que elegir). Lo verifico en la página de EOX en la fase 1 y pongo el crédito exacto en el pie.
- **En las dos:**
  - Normal map horneado de 30 m (la luz se ve fina aunque la malla sea más gruesa).
  - Sol de verano de la tarde.
  - Bruma atmosférica por distancia y altura.
  - Agua con reflejo suave del cielo y Fresnel.

**Scripts y salidas:**
- Scripts en `tools/recorrido/` (Python: numpy, scipy, rasterio, Pillow; todos instalados acá).
- Datos horneados en `data/recorrido/`.
- Créditos en el pie: Copernicus, AWS Terrain Tiles (SRTM y otros), ESA WorldCover, EOX y © OpenStreetMap.

**Entregable de la fase 1:**
- Terreno solo, navegable (orbitar, zoom, arrastre con un dedo y pellizco), con selector A/B y exageración.
- Capturas JPEG de San Martín, Nahuel Huapi, Catedral/Frey y Tronador en 390x844 y 1440x900.
- fps medidos.

### 2.5 Fases siguientes (resumen)
- **Fase 2:**
  - Carga con progreso real (bytes de la etapa 2), intro, cámara por spline con scroll, arrastre, flechas y línea de tiempo.
  - Los dos Basalt por la ruta; tramo a pie al Frey; Meiling opcional.
  - Carteles sin cortes ni choques, parches con álbum, sonido opcional (CC0 de Freesound).
  - Video corto del recorrido grabado con Playwright.
- **Fase 3:** fichas y "Destinos" desde `datos.js`, y Casas, Autos, Gastos y Pesca re-estilizados.
- **Fase 4:** rendimiento y Lighthouse, versión liviana, service worker (`VERSION`), AA, 404, Open Graph, CLAUDE.md, CHECKPOINTS.md y este informe.

### 2.6 Lo que necesito que definas
1. **Lanín:** ¿extiendo la zona al norte hasta −39,55 para tenerlo en alta resolución?
2. **Satelital (B):** ¿mosaico 2016 (CC BY, imágenes más viejas) o 2024 (más actual, CC BY-NC-SA)?
3. **Exageración:** ¿arranco en 1,3?
4. **Autos:** ¿colores de los dos Basalt? Propuesta: uno rojo polar y uno nieve con techo tinta (el modelo admite techo de otro color).
5. **Route 66:** ¿podés mandarme una grabación de pantalla recorriéndolo? Yo no puedo entrar por el captcha.


---

# Fase 0 (v2) · 23/11/2026

**Propuesta para revisar (artifact):** https://claude.ai/artifact/HL7Gj71o68WYX44ht7SPjW
- Análisis de la referencia, las ocho pantallas, tipografías con selector, paleta con contrastes, diorama, presupuesto y preguntas.
- Usa curvas de nivel reales (AWS Terrain Tiles, cada 200 m y 1.000 m) y la ruta real de OSRM.

**Capturas:** `docs/capturas/30-plan-recorrido/`.

**Rama:** `recorrido-3d`, con `main` traído (La Angostura confirmada).

## Route 66 · 100 Years 100 Stories, analizada con 10 capturas
El sitio sigue detrás de un captcha anti-bots: no se pudo ver su código ni sus archivos. No lo intenté saltar. Lo que sigue sale de las capturas y de su ficha en Awwwards.

1. **Carga.** Papel beige con curvas de nivel tenues y contador grande. "Loading *the* experience" mezcla sans gruesa y script. Una ruta fina avanza hasta un círculo; abajo, "Did you know" con un dato. Marco con esquinas redondeadas.
2. **Intro.** Foto cálida con grano y título enorme muy ancho. Una ruta punteada cruza entre dos años. Botón grande y debajo "entrar sin audio". Texto corto abajo a la izquierda con filete vertical.
3. **Ruta en foto.** Toma cinematográfica de la ruta, a modo de transición.
4. **Mapa 3D.**
   - Diorama del país con canto cortado y agua pintada con espuma alrededor.
   - Árboles y rocas instanciados, bordes de estados y cinta de ruta pegada al suelo.
   - Pines 3D parados (estrella para estados, cartel para desvíos) y auto sobre la ruta.
   - Profundidad de campo fuerte en los bordes (efecto maqueta) y luz cálida con sombras.
   - Barra superior con Estados, 3D Map y contador de llaveros 1/8.
   - Tarjeta de ayuda abajo a la izquierda con miniatura y barra de progreso, "Turn off *sound*" y "Swap vehicle".
5. **Postal.** Inclinada, con borde de papel, foto, "*State*" en script y el nombre enorme. La URL cambia a `/state/oklahoma`.
6. **Portada del estado.** Foto a pantalla completa, subtítulo con script, nombre gigante, flechas en rombo a los costados y "Scroll to explore".
7. **Plan al bajar.**
   - Barra con foto chica, "*Exploring* Oklahoma", pasos Welcome · Stories · Deals y botón de color.
   - Fondo verde con papel y curvas.
   - Izquierda: ciudades del tramo y millas. Centro: la ruta que se dibuja, con "*Start* / *End*". Derecha: título condensado y texto.
   - Abajo, silueta de costa beige que sube.
   - Botón ovalado "Explore in 3D" con miniatura.
8. **Tramo 3D con el scroll.**
   - Al seguir bajando, 3D de cerca con cuadrícula de mapa sobre el terreno.
   - El auto avanza por la ruta roja con el scroll.
   - Nombres de pueblos en relieve sobre el piso, carteles y edificios.
   - La barra muestra el progreso entre las dos ciudades.
   - "New keychain!" al conseguir un llavero.

**Lo que tomamos:** estructura y nivel de experiencia (1, 2, 4, 5, 6, 7 y los coleccionables).

**Lo que no:** código, textos, fotos, modelos, sonidos, tipografías y marca.

**El tramo 3D con el scroll (8)** no estaba en el pedido; queda como decisión.

## Plan
El detalle está en el artifact. Resumen de decisiones:
- **Tipografía (propuesta):**
  - Archivo Expanded Black (variable: el mismo archivo da la condensada para datos).
  - Yellowtail como script de acento.
  - Atkinson Hyperlegible Next para el cuerpo.
  - Alternativas en el selector: Krona One, Unbounded, Barlow Condensed y Damion.
  - Fuentes alojadas en el sitio y recortadas al español, para que anden sin conexión.
- **Paleta:** papel `#EFE6D2`, papel claro `#F7F0E1`, beige oscuro `#D9CBAA`, tierra `#5B4636`, tinta `#2B211A` y rojo polar `#9D2F23` como único acento.

| Destino | Fondo | Contraste con texto papel |
|---|---|---|
| San Martín | abeto `#3D594F` | 6,2 |
| Falkner | marino `#22375C` | 9,6 |
| Traful | granito oscuro `#4C677B` | 4,8 |
| La Angostura | oliva oscuro `#5E5440` | 6,0 |
| Frey | pizarra `#2E353E` | 10,0 |
| Bariloche | lenga oscura `#8E4519` | 5,6 |

- **Diorama:**
  - Caja de lat −39,50 a −41,40 y lon −72,10 a −70,90: entran el Lanín y el Tronador.
  - Copernicus GLO-30 con malla de ≈150 m y normal map horneado a 30 m. Exageración 1,5 (selector 1,2 / 1,5 / 1,8). Canto cortado sobre mesa de agua pintada.
  - Lagos de OSM con espuma en la orilla.
  - Árboles instanciados desde OSM y WorldCover: ciprés, coihue y lenga, araucarias cerca del Lanín. Hasta ≈6.000 en el celular y ≈20.000 en PC, con sombras horneadas.
  - Rocas, nieve, glaciares, ruta real y pines rojo polar.
  - Desenfoque de bordes, grano y tono cálido.
- **Técnica:** three.js r170 y GSAP 3.13 + ScrollTrigger, desde `vendor/` con versión fija. Texturas KTX2 con respaldo WebP; calidad adaptativa.
- **Presupuesto:**

| Qué | Celular gama media | PC |
|---|---|---|
| Primera pantalla | ≤ 300 KB | ≤ 300 KB |
| Intro con vuelo 3D liviano | ≤ 1,5 MB | ≤ 2,5 MB |
| Diorama completo (detrás de la carga) | ≤ 5 MB | ≤ 10 MB |
| Triángulos / draw calls | ≤ 400 mil / ≤ 60 | ≤ 1,5 millones / ≤ 120 |
| Cuadros por segundo | 30 estables | 60 |
| LCP (Lighthouse móvil) | ≤ 2,5 s | — |

- **Datos:** el Otto Meiling pasa a ser opcional dentro de Bariloche, sin pin ni parche (cambio autorizado). Se aplica al integrar (fase 3), no en esta fase.

## Pendiente de tu definición
1. Tipografía.
2. Colores de los dos Basalt (propuesta: rojo polar y beige papel con techo tinta).
3. Tramo 3D con el scroll dentro de cada destino: ¿sí o no?
4. Exageración del relieve.
5. Fotos de portada: ¿las de `FOTOS` o tenés propias?

---

# Brief definitivo (`docs/brief-route66.md`) · Fase 1: mapa y estilo · 24/12/2026

**Prototipo:** `prototipos/31-mapa.html`. Capturas y comparaciones: `docs/capturas/32-mapa-y-estilo/`.

## Qué se pudo ver de la referencia
- La página responde 429 y "Bot or Not?" en un navegador real desde este entorno. No se intentó pasar el control.
- Llegaron 5 capturas de las 10: intro, mapa, postal, un collage de Texas ("Wide open roads…", que no está en la lista del brief) y la miniatura 3D con la van. Faltan carga (2), transición (5), portada (6), sección de color (7) y una de las miniaturas (8 o 9).
- Por eso no hay duraciones ni curvas medidas: las del prototipo son las del brief.

## Decisiones
- **Orientación:** se mira desde la estepa hacia el oeste, con el norte a la derecha. La maqueta queda apaisada, la ruta va de arriba a la derecha hacia la izquierda como la Route 66 y la cordillera queda al fondo.
- **Relieve:** GLO-30, malla con exageración 1,5. La luz se calcula con normales a ≈52 m por píxel, apenas reforzadas (×1,12).
- **Agua:** costas de OSM por campo de distancia, nítidas a cualquier zoom. Trazos blancos animados.
- **Árboles:** hasta 300 en PC y 190 en celular, repartidos según el bosque real (WorldCover) y sin tapar ruta, pines ni cumbres.
- **Pines marrones:** en su lugar de OSM, corridos unos km si un pin rojo los tapaba. Rafting en el Manso queda fuera de la maqueta y va en el borde.
- **Tipografías:** League Spartan 900 (título), Barlow 800 (números), Norican (script), Krona One (líneas anchas), Outfit (texto).
- **Técnica:** three.js 0.180.0 en `vendor/recorrido/`, sin paso de build. La portada actual sigue con su versión.

## Control de parecido
Cuatro vueltas contra la captura. Se corrigieron cantidad de árboles, saturación, encuadre, pines acostados, grosor de la ruta, brillo, pliegues del relieve, desenfoque, lente y pines tapados.

Diferencias que quedan: el relieve andino es más quebrado que el de EE.UU.; hay más bosque; arriba asoma agua en las esquinas; el canto de tierra se ve menos en los costados.

## Pruebas
- Con Chromium por software: arrastre, postal, clic, teclado, cambio de auto, menús, sonido, toque en 390 px, botones de 44 px o más, sin scroll horizontal, versión sin WebGL.
- **Sin medir:** cuadros por segundo en una placa de video o un celular real; este entorno no tiene GPU. La escena de PC tiene ≈965 mil triángulos y 140 llamadas; si los fps caen, baja sola la resolución.

## Pendiente
- Sonido de bosque: hoy hay viento y motor sintetizados, y arranca apagado.
- Fotos propias para Pozones del Caleufú, Filo del Belvedere y Cerro Otto (usan una de la zona).
- Colores reales de los autos.

# Noche del 24/12/2026 (modo autónomo)

## Parte 1 · Mapa y auto

**Movimiento** (`tools/recorrido/medir-auto.mjs`, 12 viajes y un arrastre; "antes" es la versión de la fase 1):

| | Antes | Ahora | Pedido |
|---|---|---|---|
| Duración San Martín → Traful | 0,4 s | 4,9 s | 2,5 a 6 s |
| Duración San Martín → Falkner / todo el mapa | 0,4 / 0,4 s | 3,3 / 6,1 s | 2,5 a 6 s |
| Velocidad en el primer cuadro (San Martín → Traful) | 280 u/s | 0,1 u/s | arranque suave |
| Giro máximo | 1.183 °/s | 115 °/s | ≈120 °/s |
| Deslizamiento lateral máximo | 90° | 3,6° | menos de 5° |
| Ángulo máximo entre el frente y el avance | 180° (marcha atrás) | 3,6° | vuelta en U |
| Rueda al piso, máximo | 1,58 u | 0,000 u | 0 |
| Diferencia de trayectoria entre 30 y 60 fps | sin medir | 0,0000 u | 0 |
| Arrastre: velocidad y giro máximos | sin límite | 37 u/s · 105 °/s | con tope |

1 u = 1 km de la maqueta. Al cruzar bordes de lago angostos el auto pisa la banquina alisada: se separa hasta 0,5 u del agua dibujada.

**Color:** saturación 0,475 y brillo 0,468 (referencia, medida igual: 0,507 y 0,538). **Celular:** 212.950 triángulos y 27 llamadas (tope 350.000 y 80). PC: 744.572 y 41.
**Composición:** pines al costado de la ruta, nombre de cada destino sin choques, ayuda más chica que se cierra al primer arrastre, borde de tierra alisado en el horneado.
**Sin medir:** cuadros por segundo en un celular real (este entorno no tiene GPU).
Capturas en `docs/capturas/35-auto-y-mapa/`.

## Parte 2 · Intro, carga y transición

Todo vive en una sola página, `prototipos/32-viaje.html` (código en `prototipos/viaje/`). `31-mapa.html` ahora lleva a `32-viaje.html#mapa`. Links directos: `#mapa`, `#destinos`, `#la-angostura`, `#la-angostura/3d`.

- **Intro:** el vuelo de `js/hero.js` filmado cuadro por cuadro con más detalle (edificios de Bariloche de OSM, casas, 309.000 árboles, luz de tarde): costanera → Cerro Otto → Catedral → laguna Toncek. Se ve como video en loop de 32 s (5,2 MB en PC, 2,8 MB en el celular). `js/hero.js` no se tocó. Filmar de nuevo: `tools/recorrido/pelicula/`.
- **Línea de ruta:** la real, suavizada, pasa por delante de unas letras y por detrás de otras.
- **Carga:** la línea avanza con la descarga real del mapa. Dato: más de 1.700 hectáreas y árboles de más de 650 años en el Parque Nacional Los Arrayanes ([argentina.gob.ar](https://www.argentina.gob.ar/node/153941)).
- **Transición:** el papel con forma de costa tapa la pantalla, el auto elegido se ve de atrás y la línea marca el avance.

## Parte 3 · Villa La Angostura

- **Portada, sección de color, días, casa, Google Maps, opcionales y miniatura 3D.** La plantilla (`viaje/destino.js`) toma los datos de `js/datos.js`; lo propio de cada destino va en `viaje/datos.js`.
- **Borde de papel:** se calcula en cada cuadro con la distancia a la costa real del Nahuel Huapi y el Correntoso (`costa-angostura.webp`). Avanza y retrocede con el scroll.
- **Collage de lugares:** agregado por la captura de Texas del primer mensaje. Usa dos fotos de la zona, recortes de la bahía y fotos de la casa.
- **Miniatura:** lagos, trazado y calles reales; el auto usa el movimiento de la parte 1.

| Miniatura, tramo completo | Resultado | Pedido |
|---|---|---|
| Duración andando solo | 19,4 s | (sin límite) |
| Giro máximo | 97 °/s | ≈120 °/s |
| Deslizamiento máximo | 3,2° | menos de 5° |
| Triángulos y llamadas, celular | 237.668 y 21 | 350.000 y 80 |
| Triángulos y llamadas, PC | 650.432 y 28 | |

- **Distancia:** las pantallas nuevas dicen 57 km (de `LEGS`). El texto del 3/1 en `DAYS` dice 65 km y no se tocó.
- **Prueba funcional** (`tools/recorrido/flujo.cjs`): recorrido completo en PC, 390 px, sin WebGL y con movimiento reducido.

## Parte 4 · No empezada

Los otros cinco destinos usan esta misma plantilla. No se hicieron porque faltan las capturas de carga, transición, sección de color y portada, y las dos de la miniatura: esas pantallas salieron del texto del brief. Conviene corregir la plantilla antes de repetirla cinco veces.

## Sin verificar
- Fluidez en un celular real (este entorno no tiene GPU).
- Parecido con las seis capturas que no llegaron.
- La ubicación de casas, muelles y árboles de la miniatura es ilustrativa; ruta, lagos y calles son reales, con el pueblo ampliado unas tres veces.

## Entrega del 24/12/2026
- Capturas, comparaciones y videos: `docs/capturas/38-recorrido-completo/` (`comparacion.jpg`, `pantallas-1440.jpg`, `pantallas-390.jpg`, `auto-san-martin-traful.mp4`, `la-angostura-completa.mp4`). La comparación del mapa está en `docs/capturas/35-auto-y-mapa/comparacion.jpg`.
- Checkpoint: `checkpoint/38-la-angostura-lista`.
- Para seguir: recibir las seis capturas que faltan, corregir la plantilla y recién después repetirla en los otros destinos.

## Pedido del 24/12/2026 (tarde) — textual resumido, para retomar
Llegaron las 6 capturas (PDF). "Corregí la plantilla contra las capturas y después seguí de corrido con los otros cinco destinos, sin esperarme."
1. Transición: auto de atrás, casi a la altura del piso, grande y detallado, sobre asfalto que se difumina en el papel.
2. Autos: que se reconozcan el Fiat Cronos y el Citroën Basalt (faros, parrilla, espejos, molduras, llantas, patente, vidrios con reflejo).
3. Borde de costa: recorte nítido, sin sombra, entrantes finos e islitas sueltas adelante.
4. Entre la sección de color y "Días" la pantalla vacía dura demasiado: acortar.
5. Collage: el auto tapa el título; que pase por detrás de unas letras y delante de otras, o se corra.
6. Miniatura 3D: más densidad (postes con cables, construcciones, matas, cartelería), sombras largas; el auto no tapa carteles.
7. Mapa: en Traful el auto frena en tierra, no sobre el lago. La tarjeta de ayuda también se cierra al tocar un destino.

Respuestas: 3/1 = 57 km; usar siempre LEGS y corregir los textos de DAYS que no coincidan (también 75 km a Traful → 55). Fotos: las que hay, bien elegidas y del lugar correcto. Autos: blancos los dos. Sonido: se queda, apagado por defecto. Título de la intro: queda.

Después: los otros cinco destinos en orden de viaje (el Frey va a pie). Integración en la web de la rama: Destinos, Casas, Autos, Gastos y Pesca con este estilo, parches, sin conexión y sin Otto Meiling. **Prioridad: que el sábado 26/12 al mediodía esté todo usable en el celular y sin señal**, aunque queden detalles. Nada a `main` sin OK. Commits y push seguido, informe al día.

# Correcciones, seis destinos e integración · 24/12/2026 (tarde)

| Pedido | Qué quedó |
|---|---|
| 1. Transición | Auto de atrás, a la altura del piso, sobre asfalto que se funde en el papel. Al Frey van tres caminantes. |
| 2. Autos | Cronos y Basalt modelados de nuevo, blancos. |
| 3. Costa | Recorte nítido, sin sombra, con entrantes e islitas. |
| 4. Pantalla vacía | "Días" sube encima del final de la sección de color. |
| 5. Collage | Dos de cada tres letras van por delante del auto. |
| 6. Miniatura | Postes con cables, construcciones, matas, cercos, carteles detrás del auto y sol bajo. |
| 7. Mapa | El auto frena donde entra entero en tierra. La ayuda se cierra al tocar un destino. |
| Distancias | 48, 55, 57 y 23 km, iguales a `LEGS`. |

## Pruebas
- `flujo.cjs` y `flujo-plan.cjs` en 1440 y 390 px: sin errores, sin scroll horizontal y con botones de 44 px o más.
- **Sin señal:** se abre una vez, se apaga el servidor y se vuelve a abrir: intro, plan, casas, gastos, mapa plano, mapa 3D, destino y tramo 3D funcionan. No se guardan el video de la intro (queda la foto), los mapas de Google ni las fotos de las casas descartadas.
- **Paso desde la web anterior:** un teléfono con la copia vieja ve los datos nuevos en la primera visita.
- Capturas: `docs/capturas/42-web-completa/`.

## Fotos
- La que figuraba como "Lago Falkner" es el Lácar con San Martín de los Andes: pasó a San Martín.
- La de "Año Nuevo en el Lago Falkner" es la zona de Llao Llao: se sacó.
- No hay ninguna foto correcta del Falkner: esa pantalla usa una imagen de nuestra maqueta 3D.

## Sin verificar o a confirmar
- Fluidez en un celular real: este entorno no tiene GPU.
- Trayecto Villa Catedral → Bariloche: "a confirmar" en `LEGS`.
- Construcciones, muelles y árboles de las miniaturas son ilustrativos; ruta, lagos y calles son reales.

## Ajustes de la revisión (24/12)
Capturas en `docs/capturas/44-ajustes-revision/`.
- **Rueda del mouse:** en el mapa y en el tramo en 3D avanza y retrocede el auto. Ctrl + rueda (o pellizco) acerca el mapa.
- **Auto sobre la ruta:** el tramo en 3D usa `crearCarril` (`mapa/coche.js`). Antes, al volver un poco, la vuelta en U lo sacaba hasta 10 unidades de la línea; ahora, como mucho 1,8 (el auto mide unas 9), medido con una simulación. Para volver, gira en el lugar.
- **Ícono de la casa:** solo se ve en el tramo en 3D, al llegar, debajo del encabezado.
- **Orden del destino:** Llegada, Días, Actividades, Cómo llegar, Casa o Camping, tramo en 3D. Al 3D se entra solo desde ese último botón (o con el link `/3d`).
- **Fotos de actividades:** `viaje/fotos/act/`, con `FOTO_ACT`, `COLLA` y `CARPA` en `viaje/datos.js`. Se recortan con `tools/recorrido/fotos-act.py`.
  - Parques Nacionales, páginas de [Nahuel Huapi](https://www.argentina.gob.ar/parquesnacionales/regionpatagonia/parque-nacional-nahuel-huapi), [Lanín](https://www.argentina.gob.ar/parquesnacionales/regionpatagonia/parque-nacional-lanin) y [Los Arrayanes](https://www.argentina.gob.ar/parquesnacionales/regionpatagonia/parque-nacional-los-arrayanes): contenido CC BY 4.0, con crédito en cada destino.
  - Unsplash: las que ya usaba la web.
  - Las que muestran la actividad pero no el lugar exacto dicen "Foto de referencia".
- **Lo que no se consiguió:** fotos libres del cerro Falkner, la cascada Vuliñanco, el Caleufú y Coa Có. Wikimedia Commons y Flickr tienen algunas, pero no dejan bajarlas desde este entorno; las de nahuelhuapi.gov.ar tienen copyright. La portada del Falkner sigue siendo la ilustración 3D.
- **Pruebas:** `flujo.cjs` pc, cel, sin y quieto; `flujo-plan.cjs` plan, menu y destinos en 390 px; sin señal y paso desde la web anterior. Todo bien. `destinos` conviene correrla sola: junto con otras pruebas se pasa de tiempo.
- **Sección de color sin auto:** a pedido de Juan, se sacó el auto (y los caminantes del Frey) que tapaba los nombres. Quedan los nombres y las fotos.

## Etapa 46: mapa, tramos en 3D e inicio (24/12)

Pedidos de Juan: el auto se salía del camino, poca maniobra, un mar que no existe, el Frey sin subida, capturas del 3D donde iban fotos y un inicio sobre una ruta con lago y montaña.

- **Mapa:** 35 % más grande y auto más chico. El auto va siempre sobre la línea dibujada (diferencia 0,00 al andar; hasta 1,6 unidades mientras da la vuelta). El terreno real sigue hasta el horizonte en lugar del mar.
- **Fotos:** el Lago Falkner tiene fotos reales (Pexels y argentina.gob.ar). La postal del Cerro Falkner muestra los cerros sobre el lago; no está verificado que sea exactamente ese pico.
- **Tramos en 3D (los seis):** relieve real en metros (Copernicus GLO-30), perfil de altura con el punto donde va el auto o la caminata, y arroyos, lagos, miradores y cumbres con el nombre de OpenStreetMap. En el Frey hay una marca cada 100 m: sale a ≈1.050 m y llega a ≈1.750 m. Las alturas son del modelo de terreno, redondeadas a 10 m.
- **Inicio:** película generada en 3D (no es una filmación) del tramo real de la RN40 junto al lago Villarino. Dura 13,5 s y vuelve a empezar con un fundido de un tercio de segundo. PC: 1920 × 1080, 6,1 MB. Celular: 720 × 1280, 3,6 MB. Vista en el preview en 1440 y 390 px el 25/12. Cómo se hace: `tools/recorrido/LEEME.md`.
- **Sin señal:** las versiones 14 a 17 no guardaban el terreno lejano del mapa ni el relieve de los tramos, así que sin conexión no abrían el mapa, los destinos ni el 3D. Corregido en la 18: `listas-sw.py` ahora toma todos los archivos de esas carpetas. Probado sin red. El inicio muestra la foto en lugar del video.
- **Sin medir:** los cuadros por segundo en un celular real (acá no hay placa de video).

## Etapa 50: arreglos del iPhone y película andina (25/12)

- **Subido en la versión 19 (`checkpoint/50-iphone-listo`):** créditos de fotos simples, flechas dibujadas, fotos a pantalla completa (`viaje/visor.js`), auto que acompaña la velocidad del gesto, botones Mapa y Menú en todas las pantallas (`viaje/guia.js`), sin carteles colgados al salir del 3D, recarga desde el inicio, y video con reintentos y foto con acercamiento lento de respaldo.
- **Película nueva del inicio, terminada (versión 20 en celular, 21 en computadora):** cámara a 14–15 m, cordillera con roca y nieve, bosque andino, lago frío, luz de tarde, dos autos blancos, viento y polvo. Los cuadros de prueba se compararon con fotos reales de la Ruta de los 7 Lagos y se enviaron a Juan. Son 302 cuadros (12,6 s) con un fundido corto para repetir: `intro.mp4`, 1600×900 y 6,5 MB; `intro-v.mp4`, 720×1280 y 5,1 MB. La nieve de las cumbres es una licencia y la escena no reproduce un punto exacto de la ruta. Capturas en `docs/capturas/52-pelicula-andina/`. Para rehacerla: `tools/recorrido/LEEME.md`.
- **Ajustes de la película:** compresión con más calidad en las sombras (se veía una línea en el pasto) y la foto recién se acerca a los 4 s (al arrancar se veía doble con el video).
- **Límites:** sin señal queda la foto con el acercamiento lento, porque el video no se guarda en el teléfono. En computadora, las fechas y el botón tapan los autos en parte del recorrido. Falta que Juan lo pruebe en su iPhone.

## Etapa 51: bajada del Frey (26/12, versión 22)

- **Refugio Frey, Días:** segunda tarjeta con la mañana del 6/1, "Bajada del Frey", y el botón "Sigue en Bariloche". Los horarios y las ≈3 h salen de `DAYS`; se define en `sigue` de `viaje/datos.js`. No está en `dias`, así que la portada, la postal, las noches, los conteos y los gastos no cambian. El 6/1 sigue completo en Bariloche.
- **Tarjetas solas en PC:** de los otros destinos solo pasaba en Bariloche, con el 10/1. Ahora, si los días son impares, el último ocupa todo el ancho.
- Capturas en `docs/capturas/54-bajada-frey/`.

## Etapa 52: autos en el aeropuerto Chapelco (26/12, versión 24)

- **Dato de Juan:** los autos se retiran el 28/12 y se devuelven el 10/1, las dos veces a las 10:30 en Hertz, en el aeropuerto Chapelco. Se sacaron los traslados entre el centro y el aeropuerto.
- **10/1:** Bariloche → aeropuerto Chapelco, 241 km y 3 h 17 min por RN237 y RN40, de Google Maps, consultado el 26/12 a la noche. Por la RN40 son 214 km y 3 h 41 min.

## Etapa 53: sin sonido al entrar y freno del auto (27/12, versión 25)

- **Sonido:** «Empezar el viaje» entra siempre en silencio y se sacó «Entrar sin sonido». El AudioContext se crea recién al tocar el botón Sonido; lo revisa `flujo.cjs`.
- **Causas confirmadas midiendo:** la inercia del trackpad se sumaba a la del auto, la meta quedaba lejos y `ritmo` bajaba lento.
- **Freno (`mapa/coche.js`):** el auto va a ≈0,1 s del gesto. Al parar, `frenar` baja la velocidad hasta cero en 0,1 a 0,4 s, sin retroceder. `inercia` reconoce los eventos que bajan solos y no los toma como gesto. Tocar o ir para el otro lado frena. Con la flecha apretada avanza parejo y al soltarla frena.
- **Cámara:** pierde velocidad junto con el auto (`resorte` con freno, en `mapa/mapa.js`).
- **Punta de un desvío (Traful, Catedral):** si el gesto termina mientras da la vuelta, la completa en 0,5 a 0,6 s. Ahí gira sobre su centro.
- **Los viajes automáticos dan los mismos números que antes.**
- **Tiempo y distancia hasta quedar quieto** (mediana / máximo; 1 u = 0,74 km del mapa; sin contar los casos que terminan dando la vuelta), con `medir-auto.mjs`:

| Gesto | Antes, s | Ahora, s | Antes, u | Ahora, u |
|---|---|---|---|---|
| Dedo, lento | 1,17 / 1,50 | 0,12 / 0,15 | 5,7 / 6,5 | 0,8 / 2,7 |
| Dedo, medio | 1,18 / 1,62 | 0,20 / 0,25 | 15,2 / 23,8 | 4,6 / 7,6 |
| Dedo, rápido | 1,40 / 1,53 | 0,37 / 0,40 | 119,9 / 125,1 | 27,5 / 47,7 |
| Trackpad con inercia, lento | 1,60 / 2,13 | 0,27 / 0,30 | 10,2 / 18,7 | 3,0 / 6,3 |
| Trackpad con inercia, medio | 2,10 / 5,80 | 0,30 / 0,43 | 67,1 / 80,6 | 14,5 / 23,9 |
| Trackpad con inercia, rápido | 2,10 / 6,55 | 0,40 / 0,50 | 66,3 / 166,9 | 55,0 / 79,1 |
| Rueda o trackpad sin inercia, lento | 1,17 / 1,90 | 0,17 / 0,20 | 5,6 / 13,7 | 1,3 / 3,9 |
| Rueda o trackpad sin inercia, medio | 1,50 / 2,30 | 0,20 / 0,37 | 43,9 / 59,4 | 5,3 / 20,1 |
| Rueda o trackpad sin inercia, rápido | 1,40 / 1,77 | 0,43 / 0,43 | 120,2 / 185,2 | 39,9 / 67,1 |
| Rueda de mouse, por pasos, lento | 1,95 / 2,53 | 0,17 / 0,20 | 20,8 / 28,7 | 2,0 / 4,6 |
| Rueda de mouse, por pasos, medio | 1,03 / 1,35 | 0,23 / 0,30 | 26,8 / 46,1 | 7,2 / 13,9 |
| Rueda de mouse, por pasos, rápido | 0,93 / 1,77 | 0,47 / 0,47 | 59,6 / 189,9 | 47,2 / 79,2 |
| Teclado | 1,47 / 2,17 | 0,20 / 0,28 | 17,8 / 24,2 | 5,6 / 10,6 |

- **En la página:** `node tools/recorrido/freno.cjs pc|cel` usa los eventos reales y un reloj de 60 cuadros por segundo. Todo dentro de 0,6 s en 1200 y 390 px. La inercia del trackpad está simulada: falta probarlo en la Mac y en el iPhone.
- El freno ya está integrado con las partes C y D (etapa 55).

## Etapa 54: primera publicación (27/12, versión 26)

- `main` pasó de la web vieja (pat27-v11) a la nueva. «Cómo llegar» de San Martín: aeropuerto Chapelco → Las Pendientes, 33 km y 1 h 3 min. Las actividades del mapa abren su día.

## Etapa 55: partes B, C y D, revisión y limpieza (27/12, versión 27)

- **Mapa y fichas:** prototipo integrado con el freno y la entrada en silencio; aeropuerto con «Ir a Buenos Aires», destino Buenos Aires y fichas de los 29 lugares, con foto, trayecto y mapa de Google. Pampa Linda, opcional y sin fecha.
- **Diseño:** tableta y celular horizontal con disposición propia; pines de 44 px; nueve fotos grandes traían un marco turquesa con esquinas blancas y se recortaron; el recorrido y «Llegada» no pisan texto; en Buenos Aires la llegada dice Aeropuerto de Ezeiza; «usá la rueda» no aparece en pantallas táctiles.
- **Contenido:** Lago Falkner aclara que los 48 km son desde el pueblo y que desde Las Pendientes son 41 km. Los trayectos coinciden entre `LEGS`, Días, fichas y tarjetas (`coherencia.cjs`).
- **Carga:** Días e inicio ya no esperan a Three.js: con 1,6 Mb/s, de 8,3 a 4,2 s hasta poder leer el plan, sin compresión del servidor. El mapa 3D, ≈45 s la primera vez en esa red.
- **Limpieza:** borrados `js/app.js`, `js/hero.js`, `css/estilos.css`, `vendor/three.module.min.js`, `data/terreno*`, `data/silueta.svg`, `FOTOS` y `MOSAICO`.
- **Copia sin señal:** ≈16 MB. Los mapas de Google y los links necesitan señal.
- **A confirmar:** inicio del sendero y distancia del Cerro Falkner; salida y precio del kayak; trayecto al inicio del Filo del Belvedere; distancias de los senderos Coa Có y Schmoll; precios del rafting, del barco de Arrayanes, del Cerro Otto y de Pampa Linda; campings y refugio.
- **Sin probar:** Safari y WebKit, un iPhone real y la inercia de un trackpad real. Desde este entorno no se pudieron abrir Booking, Expedia, Rentcars, Pexels ni Pixabay, que bloquean visitas automáticas.
- Capturas en `docs/capturas/64-revision/`.

## Etapa 56: envión del auto en el celular (27/12, versión 28)

- **Pedido de Juan:** en PC está bien; en el celular había que deslizar demasiado.
- **Qué cambia:** en pantalla táctil, al levantar el dedo en movimiento el auto sigue hasta ≈0,75 s y pierde velocidad de a poco (`soltar`, en `mapa/coche.js`). Con el dedo lento o quieto, para enseguida como antes. Tocar la pantalla corta el envión. Vale en el mapa y en el tramo en 3D; no se aplica con `prefers-reduced-motion`.
- **Pasadas de dedo de 230 px para recorrer todo, en 390 px:** mapa, de 22 a 8; tramo de La Angostura, de 15 a 9.
- **PC:** mouse, rueda, trackpad y teclado dan los mismos números que antes.
- Para ajustarlo: `T` en `soltar` (segundos que dura). Falta probarlo en un iPhone real.

## Etapa 57: un dedo corre el mapa a los costados (27/12, versión 29)

- **En pantalla táctil, mapa principal:** el primer movimiento del dedo decide. A los costados corre el mapa, con el auto quieto, y al soltar se desliza un poco. Hacia arriba el auto avanza y hacia abajo vuelve; la vista regresa sola al auto. Antes, un gesto vertical movía el auto al 35 %.
- Con el mouse, la rueda y el teclado no cambia. El tramo en 3D tampoco: ahí todo gesto maneja.
- La tarjeta «Recorré la ruta» lo explica en pantallas táctiles. Prueba: `correr-mapa.cjs`.

## Etapa 58: un dedo corre el mapa y el auto lo sigue (28/12, versión 30)

- **Reemplaza el gesto de la etapa 57** en el mapa principal, en pantalla táctil. Un dedo corre el mapa para cualquier lado, como antes con dos, y al soltar se desliza un poco. Con dos dedos se sigue acercando y alejando.
- **El auto** va solo por la ruta hasta la parte que se está mirando (`seguir` en `mapa/coche.js`). Cambia de destino en marcha, no responde a cambios chicos y saltea los desvíos que quedan de paso. La vista se queda donde la dejó el dedo.
- **Referencia:** es la mecánica de Route 66 que quedó anotada en `informe-noche.md` (se arrastra el mapa y el vehículo sigue la ruta). La página sigue respondiendo 429 y no hay video: el detalle fino (velocidad, giro, cuánto tarda) no está comparado con el original.
- Con el mouse, la rueda y el teclado no cambia: `medir-auto.mjs` da lo mismo. El tramo en 3D tampoco.
- Prueba: `correr-mapa.cjs`. Además, 120 recorridos simulados al azar: el auto no se aparta más de 0,15 u de la ruta y siempre termina quieto.

## Etapa 59: cambio de plan del 29/12 (28/12, versión 31)

- **29/12:** Pozones del Caleufú al mediodía y centro de San Martín a la tarde. Manejo: 3 h 3 min y 130 km (50 + 57 + 23), sin contar Playa Yuco.
- **Pozones del Caleufú → Centro de San Martín:** 1 h 12 min, 56,6 km por RP63 y RN40, de Google Maps, consultado el 28/12 a la noche.
- **Playa Yuco:** opcional, el 29/12 a la tarde, desde los pozones. Aviso con fuente: en diciembre de 2024 el ingreso era hasta las 11 (realidadsm.com). Saliendo de los pozones a las 14:30 se llega ≈16:30.
- **Pesca:** el Caleufú queda el 29/12 y el Lácar, solo el 28/12.
- Una ficha puede tener día y además una etiqueta propia (`dia` y `opcional` en `lugares.js`): se muestra la etiqueta y queda el botón del día.
