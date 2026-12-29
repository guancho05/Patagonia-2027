// Textos de las pantallas nuevas. Los datos del viaje salen de js/datos.js (DAYS, LEGS, CITIES, STAY…).
export const RECORRIDO = ['ba', 'sma', 'falkner', 'traful', 'angostura', 'frey', 'bariloche'];
export const DATO = ['El Parque Nacional Los Arrayanes conserva más de 1.700 hectáreas', 'y tiene árboles de más de 650 años.'];   // Fotos de actividades (viaje/fotos/act/): [archivo, qué se ve, 1 si es de referencia y no del lugar exacto], en el orden de `opcionales`.
export const FOTO_ACT = {
  ba: [['ba-diques', 'Los diques de Puerto Madero', 1]],
  sma: [['bandurrias', 'San Martín de los Andes y el Lácar desde arriba'], ['sup', 'Una persona en tabla sobre un lago del Parque Nacional Lanín', 1], ['lacar', 'El lago Lácar entre cerros con bosque'], ['rio', 'Río de agua verde entre el bosque', 1]],
  falkner: [['falkner-cerros', 'Cerros nevados sobre el Lago Falkner'], ['falkner-cartel', 'El cartel del Lago Falkner, con el lago detrás'], ['puente', 'Río de montaña entre rocas y bosque, con un puente peatonal', 1], ['pesca-rio', 'Pescador con mosca metido en un río', 1]],
  traful: [['traful-muelle', 'Muelle de madera sobre el lago Traful', 1], ['kayak', 'Una persona en kayak en un lago', 1], ['rio', 'Río de agua verde entre el bosque', 1], ['traful-pesca', 'Pescador con mosca metido en el lago Traful']],
  angostura: [['angostura-mirador', 'Villa La Angostura y el Nahuel Huapi desde un mirador', 1], ['arrayanes', 'Troncos color canela en el Bosque de Arrayanes'], ['kayak', 'Una persona en kayak en un lago', 1], ['pesca-costa', 'Pescadores en la costa, con el bosque atrás', 1]],
  frey: [['bosque', 'Una persona camina por un sendero entre cañas y bosque', 1], ['sendero', 'Caminantes con mochila junto a un cartel del Parque Nacional Nahuel Huapi', 1], ['frey-laguna', 'La laguna Toncek, junto al Refugio Frey'], ['frey-agujas', 'Las agujas del Catedral sobre la laguna Toncek']],
  bariloche: [['mirador-bici', 'Ciclistas en un mirador sobre el lago', 1], ['lopez', 'El cerro López y los lagos desde Circuito Chico', 1], ['rafting', 'Un gomón lleno de gente remando en un río', 1], ['otto', 'La cumbre del Cerro Otto con la confitería giratoria'], ['pesca-rio', 'Pescador con mosca metido en un río', 1], ['berlina', 'Bariloche y el Nahuel Huapi desde arriba', 1], ['tronador', 'El Monte Tronador, con su glaciar y una cascada', 1]]
};
// Las seis fotos que pasan en la sección de color y la de la carpa donde todavía no hay foto propia del lugar.
export const COLLA = {
  ba: ['ba-puente', 'ba-diques', 'ba-atardecer'],
  sma: ['bandurrias', 'sup', 'lacar', 'rio', 'pesca-costa', 'playa'], falkner: ['falkner-cartel', 'pesca-rio', 'bosque', 'falkner-cerros', 'puente', 'camping-bici'], traful: ['traful-pesca', 'kayak', 'traful-muelle', 'rio', 'camping-bici', 'bosque'],
  angostura: ['arrayanes', 'kayak', 'angostura-mirador', 'pesca-costa', 'arrayanes-bici', 'bahia'], frey: ['frey-laguna', 'sendero', 'frey-agujas', 'bosque', 'camping-bici', 'lopez'], bariloche: ['mirador-bici', 'rafting', 'circuito', 'pesca-rio', 'kayak', 'lopez']
};
export const CARPA = { falkner: ['camping-playa', 'Una casilla y una mesa en la playa de un lago', 1], traful: ['camping-bici', 'Carpa y bicicletas junto a un lago', 1] };
/* global DAYS, LEGS */
import { conDia } from './util.js';
const dia = d => DAYS.find(x => x.d === d);
export const DESTINOS = {
  // de paso: no se duerme, no lleva casa, tramo en 3D ni parche. Los horarios, km y tiempos salen de DAYS y LEGS.
  ba: {
    corto: 'Buenos Aires', base: 'Buenos Aires', nombre: ['Buenos', 'Aires'], completo: 'Buenos Aires', fechas: '27 de diciembre y 10 de enero', listo: true, dePaso: true, color: [84, 42, 72], leg: '27/12', dias: ['27/12', '10/1'], foto: 'El Puente de la Mujer y las torres de Puerto Madero, de noche',
    tramo: ['Terminal Buquebus', 'Autopista 25 de Mayo', 'Autopista Riccheri', 'Aeropuerto de Ezeiza'], via: 'autopistas 25 de Mayo y Riccheri', get total() { const l = LEGS['27/12']; return [l.km, l.t] },
    lugares: ['Buquebus', 'Ezeiza', 'Aeroparque'], titular: ['Ida', 'y vuelta'],
    get plan() { return [['27/12', dia('27/12').lead], ['10/1', dia('10/1').st.map(s => `${s[0]} ${s[1]}`).join('. ') + '.']] },
    // tarjetas de Días: ida, el 27/12 entero y el vuelo del 28/12; vuelta, el 10/1 desde Aeroparque
    get tarjetas() { const i = dia('27/12'), v = dia('28/12'), r = dia('10/1'), n = r.a.findIndex(a => /Aeroparque y traslado/.test(a[1])); return [{ x: i, t: 'Ida', s: i.s, a: [...conDia(i), ...v.a.filter(a => /^Vuelo/.test(a[1])).map(a => [`${a[0]}<small>${v.d}</small>`, a[1], a[2]])], st: i.st }, { x: r, t: 'Vuelta', a: conDia(r).slice(n), st: r.st.filter(s => s[0] !== 'Vuelo') }] },
    get llegar() { const l = LEGS['27/12'], v = dia('10/1').a.find(a => a[2]?.o === 'Aeroparque')[2]; return [{ n: '28/12, a la ida', ...l }, { n: '10/1, a la vuelta', ...v }] },
    opcionales: [['Comer cerca de la terminal', '28/12 · al llegar, 00:10', 'Lugar a confirmar.', 'https://www.google.com/maps/search/?api=1&query=Terminal+Buquebus+Buenos+Aires', 'Ver la zona en el mapa']]
  },
  sma: {
    corto: 'San Martín', base: 'San Martín', nombre: ['San Martín', 'de los Andes'], completo: 'San Martín de los Andes', fechas: '28 y 29 de diciembre', listo: true, color: [36, 84, 66], leg: '28/12', dias: ['28/12', '29/12'], ciudad: 'sma', noches: 2, foto: 'San Martín de los Andes desde arriba: la playa, el muelle y el lago Lácar',
    tramo: ['Aeropuerto Chapelco', 'Chapelco Grande', 'Chapelco Chico', 'Arroyo del Molino', 'San Martín de los Andes'], via: 'RN40', total: ['23 km', '30 min'],
    lugares: ['Bandurrias', 'Catritre', 'Yuco', 'Caleufú'], titular: ['Caleufú', 'y centro'],
    plan: [['28/12', 'Vuelo 7:00 desde Ezeiza, llegada a Chapelco 9:24. Autos en Hertz a las 10:30 en el aeropuerto, compras y centro de San Martín. Casa desde las 15:00.'], ['29/12', 'Pozones del Caleufú a las 12:30, con empanadas para almorzar. A la tarde, centro de San Martín. En total, 3 h 3 min de manejo. Opcional: Playa Yuco.']],
    donde: 'Las Pendientes, ladera del Cerro Chapelco, a 25 min del centro. Entrada desde las 15:00.', titActs: 'Actividades',
    opcionales: [['Mirador Bandurrias', 'Si queda tiempo', 'Vista del pueblo y del lago Lácar.', 'Mirador Bandurrias, San Martín de los Andes'], ['Playa Catritre', 'Si queda tiempo', 'Playa sobre el Lácar.', 'Playa Catritre, San Martín de los Andes'], ['Playa Yuco', '29/12 a la tarde, opcional', 'Cinco playas sobre el Lácar. Por la RP 48, a 40 km/h. En las últimas temporadas se entraba solo hasta las 11: preguntar en San Martín antes de ir.', 'Playa Yuco, Lago Lácar', undefined, { o: 'Pozones del Caleufú', d: 'Playa Yuco', t: '1 h 56 min', km: '83 km' }], ['Pozones del Caleufú', '29/12 · 12:30', 'Plataformas de piedra y ollas profundas. Se llega por la RP 63.', 'Pozones del Caleufú, Neuquén', undefined, { o: 'Las Pendientes', d: 'Pozones del Caleufú', t: '1 h 12 min', km: '50 km' }]]
  },
  falkner: {
    corto: 'Lago Falkner', base: 'Lago Falkner', nombre: ['Lago', 'Falkner'], completo: 'Lago Falkner', fechas: '30 y 31 de diciembre', listo: true, color: [24, 82, 92], leg: '30/12', dias: ['30/12', '31/12'], foto: 'El Lago Falkner con los cerros nevados y el cartel del Parque Nacional Nahuel Huapi',
    tramo: ['San Martín de los Andes', 'Lago Lácar', 'Laguna Fría', 'Lago Machónico', 'Lago Hermoso', 'Lago Falkner'], via: 'RN40, Ruta de los 7 Lagos', viaTxt: 'Desde el pueblo, por RN40, según Google Maps sin tráfico ni paradas. Desde la casa de Las Pendientes son 41 km y 49 min', total: ['48 km', '51 min'],
    lugares: ['Machónico', 'Hermoso', 'Vuliñanco', 'Villarino'], titular: ['Año Nuevo', 'en el lago'],
    plan: [['30/12', 'Salida a las 9:00. Ruta de los 7 Lagos con paradas en miradores y lagos. Llegar temprano al camping para conseguir dos parcelas juntas.'], ['31/12', 'Cerro Falkner para el que quiera: día completo, difícil. El resto, costa del Villarino y el Escondido. A la noche, brindis con fogón.']],
    donde: 'Dos parcelas juntas, en carpa, del 30/12 al 1/1.', mapa: 'Camping Nuevo Falkner, Neuquén', titActs: 'Actividades', dorm: 'Camping',
    opcionales: [['Cerro Falkner', '31/12 · 8:00', 'Opcional. Día completo, difícil.', 'Cerro Falkner, Neuquén'], ['Costa Villarino–Escondido', '31/12', 'Para los que no suben al cerro.', 'Lago Villarino, Neuquén'], ['Cascada Vuliñanco', '30/12', '20 m de caída, al lado de la ruta.', 'Cascada Vuliñanco, Neuquén'], ['Pesca en el río Villarino', '31/12 · atardecer', 'Spinning o mosca, solo desde la costa. 2 truchas por día.', 'Río Villarino, Neuquén']]
  },
  traful: {
    corto: 'Villa Traful', base: 'Villa Traful', nombre: ['Villa', 'Traful'], completo: 'Villa Traful', fechas: '1 y 2 de enero', listo: true, color: [52, 62, 106], leg: '1/1', dias: ['1/1', '2/1'], foto: 'Muelle de madera sobre el lago Traful',
    tramo: ['Lago Falkner', 'Lago Villarino', 'Lago Escondido', 'Ruta 65', 'Lago Traful', 'Villa Traful'], via: 'RN40 y RP65', total: ['55 km', '1 h 19'],
    lugares: ['Mirador', 'del Viento', 'Coa Có', 'Co Lochi'], titular: ['Bosque', 'sumergido'],
    plan: [['1/1', 'Traslado por la RN 40 y la RP 65. A la tarde, Mirador del Viento. En Villa Traful hay una sola estación de servicio.'], ['2/1', 'Kayak a la mañana, antes de que suba el viento, hasta el bosque sumergido. A la tarde, cascadas Coa Có y Co Lochi.']],
    donde: 'En carpa, del 1/1 al 3/1. Fogón y luz en cada parcela.', mapa: 'Camping Paloma Araucana, Villa Traful', titActs: 'Actividades', dorm: 'Camping',
    opcionales: [['Mirador del Viento', '1/1 · tarde', 'Vista de todo el lago.', 'Mirador del Viento, Villa Traful', undefined, { o: 'Villa Traful', d: 'Mirador del Viento', t: '12 min', km: '6 km' }], ['Kayak al bosque sumergido', '2/1 · mañana', 'Antes del viento. Horario y precio: a confirmar.', 'Bosque Sumergido, Villa Traful'], ['Cascadas Coa Có y Co Lochi', '2/1 · tarde', 'Medio día.', 'Cascada Coa Có, Villa Traful'], ['Pesca en el Traful', '1 y 2/1 · atardecer', 'Hasta 2 arcoíris menores de 40 cm. El salmón encerrado se devuelve. Nada a menos de 100 m del bosque sumergido.', 'Lago Traful, Neuquén']]
  },
  angostura: {
    corto: 'La Angostura', base: 'La Angostura', nombre: ['Villa La', 'Angostura'], completo: 'Villa La Angostura', fechas: '3 y 4 de enero', listo: true, color: [38, 80, 104], leg: '3/1', dias: ['3/1', '4/1'], ciudad: 'vla', noches: 2, foto: 'Bahía del Nahuel Huapi en Villa La Angostura, con bosque y cerros',
    tramo: ['Villa Traful', 'Lago Traful', 'Lago Correntoso', 'Lago Espejo', 'Lago Nahuel Huapi', 'Villa La Angostura'], via: 'RP65 y RN40', total: ['57 km', '1 h 26'],
    lugares: ['Belvedere', 'Inacayal', 'Correntoso', 'Arrayanes'],
    titular: ['Belvedere', 'y Correntoso'],
    donde: 'Avenida Arrayanes 275.',
    plan: [['3/1', 'Traslado a la mañana. A la tarde, mirador Belvedere y cascada Inacayal (≈3 h, fácil). Al atardecer, desembocadura del Correntoso.'], ['4/1', 'A elegir: Filo del Belvedere, kayak en el Nahuel Huapi o Bosque de Arrayanes. A la noche, mochilas para el Frey.']],
    opcionales: [
      ['Filo del Belvedere', '4/1 · 8:30', '≈3 h de subida y ≈800 m de desnivel. Marcas rojas en los troncos. En la bajada, Lago Espejo.', 'Filo Cerro Belvedere, Villa La Angostura'],
      ['Bosque de Arrayanes', '4/1 · tarde', '12 km de ida a pie por Quetrihué y la vuelta en barco. Horario y precio del barco: a confirmar.', 'Bosque de Arrayanes, Villa La Angostura', undefined, { o: 'BOG Angostura', d: 'Parque Nacional Los Arrayanes', t: '8 min', km: '3,6 km' }],
      ['Kayak en el Nahuel Huapi', '4/1 · mañana', 'En lugar del Filo. Lugar, horario y precio: a confirmar.', 'Kayak, Villa La Angostura'],
      ['Pesca en el Correntoso', '3/1 · atardecer', 'Solo mosca, con devolución de todo y anzuelo sin rebaba. Permiso adicional: ARS 12.500 por día.', 'Río Correntoso, Villa La Angostura', undefined, { o: 'BOG Angostura', d: 'Río Correntoso', t: '10 min', km: '4,5 km' }]
    ]
  },
  frey: {
    corto: 'Refugio Frey', base: 'Refugio Frey', nombre: ['Refugio', 'Frey'], completo: 'Refugio Frey', fechas: '5 de enero', listo: true, aPie: true, color: [112, 62, 42], leg: '5/1', dias: ['5/1'], sigue: { dia: '6/1', t: 'Bajada del Frey', en: 'bariloche' }, foto: 'Laguna Toncek y las agujas del Catedral, junto al Refugio Frey',
    tramo: ['Villa Catedral', 'Arroyo de la Menta', 'La Piedrita', 'Laguna Toncek', 'Refugio Frey'], total: ['≈10 km', 'a pie'], viaTxt: 'Desnivel ≈750 m, dificultad media. Salida 10:30, llegada ≈14:30',
    lugares: ['Catedral', 'La Piedrita', 'Toncek', 'Schmoll'], titular: ['A pie', 'hasta Toncek'],
    plan: [['5/1', 'Salida de La Angostura 7:30 a Villa Catedral (102 km, 1 h 56). Los autos quedan en el estacionamiento. Sendero hasta la laguna Toncek y noche en carpa junto al refugio.'], ['6/1', 'Desayuno y bajada a las 8:00 (≈3 h).']],
    donde: 'En carpa, junto al refugio y la laguna Toncek. Noche del 5/1.', mapa: 'Refugio Frey, San Carlos de Bariloche', titActs: 'Actividades', dorm: 'Refugio',
    opcionales: [['Laguna Schmoll', '5/1 · tarde', 'Para el que quiera, después de armar las carpas.', 'Laguna Schmoll, Bariloche'], ['Registro de trekking', 'Antes de subir', 'Se completa en la web del Parque Nacional Nahuel Huapi.', 'https://nahuelhuapi.gov.ar/refugio-frey-desde-villa-catedral/', 'Abrir el registro'], ['Refugio Frey', 'Reserva', 'Acampe, comidas y precios: a confirmar con el refugio.', 'https://refugiofreybariloche.com/', 'Web del refugio'], ['Viento en el Catedral', 'Pronóstico', 'Windguru, estación Refugio Lynch.', 'https://www.windguru.cz/1179593', 'Abrir Windguru']]
  },
  bariloche: {
    corto: 'Bariloche', base: 'Bariloche', nombre: ['Bariloche', ''], completo: 'Bariloche', fechas: '6 al 10 de enero', listo: true, color: [122, 38, 32], leg: '6/1', dias: ['6/1', '7/1', '8/1', '9/1', '10/1'], ciudad: 'brc', noches: 4, foto: 'Bariloche: la costanera, la catedral y el lago Nahuel Huapi',
    tramo: ['Villa Catedral', 'Río Gutiérrez', 'Lago Nahuel Huapi', 'Bariloche'], total: ['19 km', '29 min'], viaTxt: 'Desde el estacionamiento de Villa Catedral, después de bajar del Frey',
    lugares: ['Llao Llao', 'Bahía López', 'Manso', 'Cerro Otto'], titular: ['Bici, rafting', 'y Cerro Otto'],
    plan: [['6/1', 'Bajada del Frey (≈3 h) y casa.'], ['7/1', 'Almuerzo en Colonia Suiza, Circuito Chico en bici con Bahía López (≈4 h) y Berlina.'], ['8/1', 'Rafting en el Manso, clase IV. Encuentro 8:30 en Campichuelo y Pioneros.'], ['9/1', 'Libre: pesca, playa o Cerro Otto. A la noche, asado en la casa.'], ['10/1', 'Salida 6:30. Vuelo 13:50 en Chapelco. Barco 19:50 en Buenos Aires.']],
    donde: 'Centro, a 10 min a pie de la plaza y el lago. Estacionamiento para un solo auto.', titActs: 'Actividades',
    opcionales: [['Circuito Chico en bici', '7/1 · 15:15', 'Llao Llao y Bahía López (mirador en el km 31), ≈4 h. Se sale después de almorzar en Colonia Suiza.', 'Mirador Bahía López, Circuito Chico, Bariloche', undefined, { o: 'Centro de Bariloche', d: 'Colonia Suiza', t: '40 min', km: '24 km' }], ['Bahía López', '7/1 · tarde, en bici', 'Mirador en el km 31 de Circuito Chico, al pie del cerro López.', 'Mirador Bahía López, Circuito Chico, Bariloche'], ['Rafting en el Manso', '8/1 · 8:30', 'Punto de encuentro: Campichuelo y Av. de los Pioneros. ≈2 h de rápidos clase IV hasta el límite con Chile. Sin experiencia previa. Precio: a confirmar.', 'Campichuelo y Avenida de los Pioneros, San Carlos de Bariloche', undefined, { o: 'Centro de Bariloche', d: 'Campichuelo y Pioneros', t: '5 min', km: '1,3 km' }], ['Cerro Otto', '9/1 · tarde', 'O compras en el centro.', 'Cerro Otto, San Carlos de Bariloche', undefined, { o: 'Centro de Bariloche', d: 'Teleférico Cerro Otto', t: '12 min', km: '6 km' }], ['Pesca', '9/1 · mañana', 'Nahuel Huapi y Gutiérrez: 2 truchas por día. Limay superior: solo mosca y devolución.', 'Lago Gutiérrez, Bariloche'], ['Berlina km 12', '7/1 · ≈20:00', 'Cervecería en Av. Bustillo 11750, a la vuelta del Circuito Chico.', 'Berlina km 12, Av. Bustillo 11750, San Carlos de Bariloche', undefined, { o: 'Colonia Suiza', d: 'Berlina km 12', t: '21 min', km: '12 km' }], ['Pampa Linda', 'Opcional, sin fecha', 'Valle al pie del Tronador. Camino de ripio desde Mascardi, con horarios de subida y bajada.', 'Pampa Linda, Río Negro', undefined, { o: 'Centro de Bariloche', d: 'Pampa Linda', t: '1 h 59 min', km: '73 km' }]]
  }
};
