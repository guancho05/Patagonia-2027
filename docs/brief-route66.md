# Patagonia 2027 · La Route 66 de la Patagonia

> Para Claude Code (Opus 5.6). Leelo entero antes de tocar nada. Reemplaza a todos los prompts y briefs anteriores. `CLAUDE.md` sigue vigente en lo que este documento no cambie.

## 1. Qué hay que hacer

Una web **prácticamente igual a https://www.expedia.com/route66/**, pero con nuestro viaje por la Patagonia: mismas pantallas, misma composición, mismas proporciones, misma navegación, mismo ritmo y mismo nivel de terminación. Cambian el territorio, los textos, las fotos, los autos y el color de acento (rojo polar en lugar de amarillo).

**Regla de decisión:** ante cualquier duda de diseño, mirá la captura y hacé lo que hace la referencia. No inventes una alternativa "inspirada en". Solo te apartás donde este brief lo dice.

**Cómo se construye:** todo se hace nuevo en este repo (código, terreno, modelos 3D, texturas, íconos y sonido). No van los logos de Expedia, Hertz ni Route 66: en su lugar va nuestro título.

### Tomate el tiempo que haga falta

**La prioridad es el parecido y la calidad, no la velocidad.** Prefiero que demores mucho y que quede igual a la de Route 66, antes que algo rápido a medias.

- **Investigá todo lo que quieras:** la página de punta a punta, las veces que necesites, y también cómo se logran esos efectos (terreno pintado, tilt-shift, sombras, árboles instanciados, borde de costa animado), con documentación, ejemplos de three.js y casos de estudio. Volvé a la página cada vez que tengas una duda.
- **Probá antes de decidir.** Para lo difícil (textura del terreno, luz, árboles, autos), hacé varias versiones, comparalas con la referencia y quedate con la mejor.
- **No simplifiques en silencio.** Si algo no te sale igual, buscá otro camino. Si después de intentarlo en serio no se puede, decímelo con lo que probaste.
- **No entregues una primera versión.** Cada fase pasa por varias vueltas del control de la sección 6 antes de que yo la vea.

### Entrá a la página y recorrela

Antes de diseñar, abrí **https://www.expedia.com/route66/** en un navegador real (Claude in Chrome o el navegador integrado, si los tenés) y usala como la usaría una persona:

1. Intro y "Start your journey", mirando la carga completa.
2. Mapa: arrastrar, pasar por un pin amarillo y por uno marrón, cambiar de vehículo.
3. Entrar a un estado, bajar hasta el final **despacio** y volver a subir: mirá cómo avanza el borde de papel.
4. "Explore in 3D", recorrer el tramo y tocar el edificio.
5. "Next state", para ver la transición.
6. "States" y el contador de llaveros.
7. Todo otra vez en 390 px de ancho.

Sacá capturas en cada paso y anotá en `docs/informe-recorrido.md` lo que una foto no muestra: duración de cada transición, curvas, qué responde al scroll y qué al arrastre, cómo se mueve la cámara, qué suena.

**Si aparece un captcha,** no intentes pasarlo: pedime que lo resuelva yo en esa ventana, esperá y seguí. Si en tu entorno no hay navegador o la página no abre, decímelo y trabajá con las capturas y los videos.

### Las 10 capturas adjuntas

| # | Hora en el nombre | Pantalla | Sección |
|---|---|---|---|
| 1 | 10.50.54 | Intro | 3.1 |
| 2 | 10.50.42 | Carga | 3.2 |
| 3 | 10.50.27 | Mapa 3D | 3.3 |
| 4 | 10.59.10 | Postal al pasar por un pin | 3.4 |
| 5 | 10.59.23 | Transición "Heading to" | 3.5 |
| 6 | 10.59.57 | Portada de un estado | 3.6 |
| 7 | 10.59.46 | Sección de color al bajar | 3.7 |
| 8 | 11.24.21 | Miniatura 3D, inicio del tramo | 3.8 |
| 9 | 11.24.26 | Miniatura 3D, a mitad del tramo | 3.8 |
| 10 | 10.56.10 | Intro con el inspector abierto | 3.1 |

## 2. Sistema visual

Las medidas salen de las capturas, llevadas a una ventana de **1440 px de ancho**. Son el punto de partida: afinalas comparando contra la captura.

### Color

| Uso | Referencia | Nosotros |
|---|---|---|
| Papel (barra, tarjetas, transición) | `#F4EDD5` | igual |
| Papel de la carga | `#EBE5D0` | igual |
| Papel claro / oscuro | `#FAF5E6` / `#C1B79D` | igual |
| Texto y celda activa | `#4B3D2E`, `#3D3125` | igual |
| Acento (botón, contador, pines, ruta) | amarillo | **rojo polar `#9D2F23`**, con texto en papel |
| Fondo de la sección de color | verde azulado `#2D5A62` | uno por destino, misma saturación y profundidad |

El rojo es el único acento. Verdes, azules, tierra y nieve viven en el terreno.

### Tipografía (Google Fonts)

| Rol | En la referencia | Candidatas |
|---|---|---|
| Título gigante ("ROUTE66", "MISSOURI") | Geométrica muy pesada, O casi circular | Outfit 900, Urbanist 900, Poppins 900 |
| Números y titulares ("100", "A LAND OF RIVERS") | Grotesca pesada y compacta | Barlow 800/900 |
| Script ("Years", "Stories", "To", "End") | Script de cartel, trazo parejo | Yellowtail, Damion, Oleo Script |
| Líneas chicas anchas ("CELEBRATING THE MOTHER ROAD") | Extendida | Krona One |
| Etiquetas y texto | Geométrica legible | Outfit, Figtree |

Elegí cada una superponiendo la palabra sobre la captura, no de memoria. Mostrame la comparación en la Fase 1. Tildes y ñ obligatorias.

### Textura y movimiento

- Grano fino sobre **toda** la pantalla, también sobre el 3D y las fotos.
- La página vive en un marco con las esquinas inferiores redondeadas sobre negro.
- Curvas de nivel apenas visibles en los fondos lisos; las nuestras son las reales de la zona.
- Curvas de animación: entrada `cubic-bezier(.8,0,1,1)`, salida `cubic-bezier(0,0,.2,1)`, ida y vuelta `cubic-bezier(.33,0,.2,1)`.
- Ninguna pantalla aparece de golpe: todas se conectan con una transición.

## 3. Pantalla por pantalla

### 3.1 Intro (capturas 1 y 10)

- **Fondo:** en la referencia, un video de ruta. En el nuestro, el vuelo 3D que ya existe (`js/hero.js`), más cerca de Bariloche y con la ciudad y la costa más detalladas, siguiendo el sendero desde Villa Catedral hasta el **Refugio Frey**. En loop, con luz cálida y un velo que oscurece hacia abajo.
- **Título:** "PATAGONIA" centrado, una sola línea, color papel, ≈52 % del ancho y ≈130 px de alto de letra. A los costados, chicos y a media altura: "2026" y "2027".
- **Arriba del título**, donde van los logos: "8 amigos × 2 autos".
- **Debajo**, mezclando grotesca y script como "100 *Years* 100 *Stories*": "15 *Días* 6 *Destinos*". Después, en tres líneas anchas y chicas: "27 DE DICIEMBRE / AL 10 DE ENERO / RUTA DE LOS 7 LAGOS".
- **Línea de ruta:** nuestro recorrido real cruza toda la pantalla, pasando por delante de unas letras y por detrás de otras, con su sombra punteada. Se dibuja al entrar.
- **Botón** píldora centrado, ≈190 × 50 px, con anillo exterior fino, al 88 % del alto: "EMPEZAR EL VIAJE". Debajo, "ENTRAR SIN SONIDO".
- **Abajo a la izquierda**, con filete vertical: fechas de salida y vuelta. Abajo a la derecha, discreto: "VER LOS DESTINOS", para quien solo quiere el dato.

### 3.2 Carga (captura 2)

- Papel liso con curvas de nivel. "15 *Días* 6 *Destinos*" en el centro, ≈480 px de ancho.
- Debajo, nuestra ruta de San Martín a Bariloche con un círculo en cada punta: **se dibuja según el progreso real de carga**.
- Abajo, "¿SABÍAS QUE?" y un dato real en dos líneas, con su fuente en el informe.
- Detrás se carga y se compila el mapa entero. Al terminar, entra ya fluido.

### 3.3 Mapa 3D (captura 3): la pieza central

**El territorio**
- Maqueta de Chapelco y San Martín de los Andes a Bariloche y el Tronador. Borde cortado a pique, con el canto de tierra visible y agua pintada alrededor.
- Relieve real (Copernicus GLO-30), exageración 1,5. Se tienen que reconocer el Lanín, el Lácar, el Traful, el Nahuel Huapi, el Catedral y el Tronador.
- Lagos y costas exactos de OSM, con el azul de pincelada y destellos blancos de la referencia.
- Textura con el mismo tratamiento: verdes y tierras saturados, manchas pintadas y surcos marcados. Estepa ocre al este, bosque húmedo al oeste, roca y nieve arriba.
- Límites como surcos oscuros grabados: el límite con Chile y el de Neuquén con Río Negro.
- Árboles grandes y fuera de escala, con sombra: coihues, lengas y cipreses. Más piedras y matas de coirón.
- Cámara en perspectiva inclinada y **desenfoque tilt-shift** arriba y abajo. Ese desenfoque es la mitad del efecto.

**La ruta y los autos**
- Línea continua en rojo polar, gruesa, pegada al terreno. El sendero al Frey, punteado. Nunca se ve a través de las montañas.
- El auto va grande, muy fuera de escala, y avanza al arrastrar.
- **"Swap vehicle" → "CAMBIAR DE AUTO":** píldora abajo a la derecha (≈180 × 54 px) que alterna entre el **Fiat Cronos** y el **Citroën Basalt**. Al abrirla se ven los dos, con precio y link a Autos.

**Los pines**
- Medallones 3D con forma de escudo que **giran sobre su eje**; a veces se ven de canto.
- **Rojo polar con ícono:** los 6 destinos.
- **Marrones con cartel indicador:** actividades y desvíos, como los "detours". Son: Playa Yuco, Pozones del Caleufú, Cerro Falkner, Bosque sumergido, Filo del Belvedere, Bosque de Arrayanes, Circuito Chico, Rafting en el Manso y Cerro Otto. El que quede fuera de la maqueta va en el borde más cercano.

**La interfaz**
- **Barra superior** de 60 px, en papel, con celdas separadas por filetes. Izquierda: "PATAGONIA 2027". Centro: "15 *Días*", un escudo propio y "6 *Destinos*". Derecha: `DESTINOS`, `MAPA 3D` (la activa va en marrón) y el contador en rojo, `JUNTÁ LOS PARCHES 0/6`.
- **Casas, Autos, Gastos y Pesca** se conservan en esa misma barra, como una celda `EL VIAJE` que despliega las cuatro.
- **Tarjeta de ayuda** abajo a la izquierda (≈300 × 100 px), con miniatura animada: "RECORRÉ LA RUTA. **Arrastrá** el mapa y avanzá por los 7 Lagos".
- **Sonido** abajo a la izquierda: "APAGAR *Sonido*". Bosque, viento y motor suave, con licencia libre.

### 3.4 Postal (captura 4)

- Al pasar por un pin, o al primer toque en el celular, salta una postal de ≈360 × 235 px, girada unos −10°, con borde de papel y esquinas redondeadas.
- Foto real, medallón chico arriba a la izquierda, "*Destino*" en script y el nombre grande abajo: "VILLA TRAFUL".
- El cursor se vuelve un círculo rojo con una flecha. Un clic abre el destino.

### 3.5 Transición (captura 5)

- Papel con curvas de nivel. En el centro, **nuestro auto visto de atrás** (≈105 px) sobre una mancha de asfalto con la línea discontinua en movimiento.
- Debajo, el número del destino en grande y "RUMBO *a* VILLA TRAFUL". Abajo, la ruta completa con el avance.
- Se usa del mapa a un destino y entre destinos. Dura lo que tarda en cargar.

### 3.6 Portada del destino (captura 6)

- Foto a pantalla completa con movimiento lento, grano y luz cálida.
- Nombre gigante centrado (≈96 px de alto de letra), con una línea en script y otra ancha arriba: "*Del* / 1 AL 2 DE ENERO".
- A los costados, rombos con flecha: "DESTINO ANTERIOR" y "DESTINO SIGUIENTE". También con las flechas del teclado y deslizando.
- Abajo, "BAJÁ PARA VER EL PLAN". El parche se consigue acá y el contador sube con una animación.

### 3.7 Sección de color (captura 7)

- **La barra cambia:** miniatura redondeada, "RECORRIENDO / **VILLA TRAFUL**", una línea de progreso del 34 % al 67 % del ancho con cuatro paradas (**LLEGADA · DÍAS · CASA · OPCIONALES**) y un bloque rojo a la derecha: "ABRIR EN MAPS ↗".
- **Izquierda:** lista vertical de los lugares del tramo unidos por una línea, con damero en el inicio y el final. Debajo, el total grande: "55 KM · 1 H 19".
- **Centro:** el trazado real del tramo, que se dibuja con el scroll, con círculos en las puntas y "*Llegada* / VILLA TRAFUL".
- **Derecha (desde el 58 %):** un titular grande de dos líneas con lo principal del destino y el plan en frases cortas.
- **El borde de papel que avanza:** al bajar, una mancha color papel con **forma de costa** sube desde abajo y se come el color, con islas sueltas adelante, hasta dejar la pantalla en papel para la sección siguiente. Es el detalle más importante de esta pantalla. La nuestra usa la **costa real del lago de cada destino**. Tiene que avanzar y retroceder con el scroll, no ser una imagen que se desliza.
- Sobre el papel siguen: **Días** (tarjetas con horarios), **Casa** (fotos, estado, precio y link), **Google Maps** embebido del tramo y **Opcionales**.
- **Píldora flotante** abajo a la derecha (≈180 × 88 px), con miniatura del 3D: "VER EN 3D".

### 3.8 Miniatura 3D del tramo (capturas 8 y 9)

- Se entra desde "VER EN 3D" y también con el scroll.
- El suelo es pasto y tierra con la **trama de calles reales del pueblo** (OSM) dibujada en líneas claras, más una cuadrícula fina de mapa. El nombre del pueblo va acostado sobre el piso.
- El auto queda en el centro y **el mundo pasa por debajo** siguiendo la línea roja. Todo está fuera de escala, con tilt-shift fuerte y sombras largas.
- La barra muestra el tramo: "LAGO FALKNER ——— VILLA TRAFUL", y se llena con el avance.
- Por el camino, carteles verdes de ruta, postes de luz, árboles, matas y agua recortada con borde de tierra, como en las capturas.
- **La casa ocupa el lugar del local de Hertz:** un edificio en miniatura que se toca, con su tarjeta de ayuda: "DONDE DORMIMOS. Tocá la casa para ver fotos, precio y dirección".
- Abajo a la derecha, la miniatura para volver.

| Destino | Miniaturas |
|---|---|
| San Martín | Muelle del Lácar, centro, oficina de autos, casa en Las Pendientes |
| Lago Falkner | Playa, carpas, fogón de Año Nuevo, cerro Falkner |
| Villa Traful | Mirador del Viento, muelle, troncos del bosque sumergido, carpas |
| La Angostura | Av. Arrayanes, departamentos, muelle, arrayanes |
| Refugio Frey | Base de Catedral, sendero a pie, refugio de piedra, laguna Toncek, agujas, carpas |
| Bariloche | Centro Cívico, costanera, dúplex, bicis, gomón del Manso |

Al Frey no se llega en auto: los autos quedan en Villa Catedral y siguen 8 caminantes por la línea punteada.

### 3.9 Destinos y secciones del viaje

- **DESTINOS:** los 6 como postales, con el parche conseguido o en silueta. Es también la versión liviana y sin conexión, con todo el plan.
- **Casas, Autos, Gastos y Pesca:** mismo contenido y funciones que hoy, con este lenguaje.
- El itinerario tradicional y el mapa plano desaparecen.

## 4. Contenido

Fuente de verdad: `js/datos.js` de `main`. Traé `main` a la rama antes de empezar.

| # | Destino | Fechas | Llegada | Casa |
|---|---|---|---|---|
| – | Buenos Aires | 27/12 | Barco desde Montevideo | A confirmar |
| 1 | San Martín de los Andes | 28 y 29/12 | Chapelco 9:09 · 23 km, 30 min | Casa en Las Pendientes ✓ |
| 2 | Lago Falkner | 30 y 31/12 | 48 km, 51 min | Camping, a confirmar |
| 3 | Villa Traful | 1 y 2/1 | 55 km, 1 h 19 | Camping, a confirmar |
| 4 | Villa La Angostura | 3 y 4/1 | 57 km, 1 h 26 | BOG Angostura Apartments ✓ |
| 5 | Refugio Frey | 5/1 | 102 km, 1 h 56 a Catedral; a pie ≈10 km, +750 m | Carpa en la laguna Toncek |
| 6 | Bariloche | 6 al 10/1 | Desde Catedral, a confirmar | Dúplex con vista al lago ✓ |

- **Buenos Aires** no tiene pin ni parche. Está en Destinos y es el "anterior" de San Martín.
- **La vuelta del 10/1** cierra Bariloche: salida 6:30, autos 10:30 en el centro de San Martín, vuelo 13:50 desde Chapelco. El barco de vuelta va "a confirmar".
- **Distancias:** usá siempre `LEGS`. Algunos textos de `DAYS` dicen 75 km a Traful y 65 km a La Angostura: corregilos con `LEGS`.
- **Otto Meiling:** no vamos. Sacalo de toda la web (bases, días, gastos, links y textos).
- Ningún otro dato cambia. Lo que falta dice "a confirmar". Textos en español rioplatense, concretos, sin slogans ni relleno.

## 5. Técnica

- three.js con versión fija y GSAP con ScrollTrigger. Si Vite ayuda, usalo y dejá Vercel configurado; justificalo en el plan.
- Partí de lo que hay: `data/`, `tools/`, `js/hero.js` y la Fase 0 de `docs/informe-recorrido.md` en la rama `recorrido-3d`.
- Autos, casas y miniaturas con geometría propia, con biseles, materiales y sombras horneadas. Nada de cajas con ruedas: la maqueta anterior se descartó por eso.
- 60 fps en PC y 30 estables en un celular de gama media. En el celular, menos árboles y tilt-shift más barato, sin perder el aspecto.
- **Celular (390 px):** mismas pantallas. La barra se reduce a título, contador y menú; la postal sale desde abajo; la sección de color se apila en este orden: titular, trazado, lugares. Nada cortado, botones de 44 px o más, sin scroll horizontal.
- Sin conexión: Destinos con todo el plan, más Casas y Autos. Subí `VERSION` en `sw.js`.
- `prefers-reduced-motion`, versión sin WebGL, teclado, foco visible y contraste AA.

## 6. Cómo verificar el parecido

En cada pantalla, antes de mostrármela:

1. Sacá una captura propia a 1440 × 689, el mismo encuadre que las adjuntas.
2. Ponela **al lado de la referencia** y mirá: composición, tamaños, pesos, color, grano, desenfoque y luz.
3. Escribí las 5 diferencias más visibles y corregilas.
4. Repetí **como mínimo tres vueltas**, y todas las que hagan falta, hasta que las diferencias que queden sean las que pide este brief.

Mostrame siempre la comparación lado a lado. No alcanza con que funcione: si al entrecerrar los ojos no parecen la misma web, no está lista.

## 7. Fases

Primero prototipo (artifact o `prototipos/NN-nombre.html`), después integración. **Pará al final de cada fase y esperá mi OK.**

1. **Mapa y estilo.** El mapa 3D con barra, ruta, auto, pines y postal, más la comparación de tipografías. Es lo más difícil y define todo.
2. **Entrada.** Intro, carga y transición.
3. **Un destino completo:** Villa La Angostura, con portada, sección de color con la costa que avanza y miniatura 3D.
4. **Todo.** Los otros destinos, Destinos, Casas, Autos, Gastos y Pesca, parches, sonido, celular y sin conexión.

En cada parada: link, comparaciones lado a lado, capturas JPEG en 1440 y 390 px, y qué necesitás que defina.

Rama `recorrido-3d`. Checkpoints como ramas `checkpoint/NN-...` anotadas en `CHECKPOINTS.md`. Commits chicos en español, sin `push --force`. Nada va a `main` sin mi OK: es la web que usan mis amigos.
