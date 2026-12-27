// Lugares del mapa con ficha. El día y la hora salen de DAYS (js/datos.js); los tiempos y km, de DAYS o de Google Maps (26/12/2026).
/* global DAYS */
const auto = (d, x) => { for (const a of DAYS.find(q => q.d === d).a) if (a[2]?.d === x) return a[2] }, hora = (d, r) => DAYS.find(q => q.d === d).a.find(a => r.test(a[1]))?.[0] || '';
const PEX = (n, a, u) => ({ n: a, en: 'Pexels', u: 'https://www.pexels.com/photo/' + n + '/', l: 'licencia de Pexels', lu: 'https://www.pexels.com/license/' });
export const LUGARES = {
  yuco: {
    n: 'Playa Yuco', base: 'sma', dia: '29/12', get hora() { return hora('29/12', /Cinco playas/) }, texto: 'Cinco playas sobre el lago Lácar. Son 30 km de ripio por la RP 48, a 40 km/h; el estacionamiento se llena temprano.',
    foto: ['Una playa con bosque sobre el lago Lácar', 1, PEX('7-lagos-san-martin-de-los-andes-28212551', 'Fernanda Cardona')], get auto() { return auto('29/12', 'Playa Yuco') }
  },
  lopez: {
    n: 'Bahía López', base: 'bariloche', dia: '7/1', hora: 'Tarde, en bici', texto: 'Mirador en el km 31 de Circuito Chico, sobre el Nahuel Huapi y al pie del cerro López. Ese día se llega en bici desde Colonia Suiza (salida 15:15, ≈4 h todo el circuito).',
    foto: ['El cerro López y los lagos desde Circuito Chico', 1, { n: 'Parques Nacionales', en: 'argentina.gob.ar', u: 'https://www.argentina.gob.ar/parquesnacionales', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.es' }], autoTxt: 'En auto, desde Bariloche', auto: { o: 'Centro de Bariloche', d: 'Bahía López', t: '47 min', km: '30 km' }
  },
  otto: {
    n: 'Cerro Otto', base: 'bariloche', dia: '9/1', get hora() { return hora('9/1', /Cerro Otto/) }, texto: 'Opcional, o compras en el centro. Se sube en teleférico hasta la confitería de la cumbre, a 1.405 m. Horario y precio: a confirmar.',
    foto: ['La cumbre del Cerro Otto con la confitería giratoria y el Nahuel Huapi', 0, PEX('aerial-view-of-building-on-top-of-the-mountain-13525802', 'elmaurix')], get auto() { return auto('9/1', 'Teleférico Cerro Otto') }
  },
  pampa: {
    n: 'Pampa Linda', base: 'bariloche', opcional: 'Opcional, sin fecha', texto: 'Valle al pie del Cerro Tronador, dentro del Parque Nacional Nahuel Huapi. Desde Mascardi el camino es de ripio y se paga la entrada al Parque. Precio: a confirmar.',
    foto: ['El Monte Tronador, con su glaciar y una cascada', 1, { n: 'raandree', en: 'Pixabay', u: 'https://pixabay.com/photos/south-america-argentina-2775628/', l: 'licencia de Pixabay', lu: 'https://pixabay.com/service/license-summary/' }], auto: { o: 'Centro de Bariloche', d: 'Pampa Linda', t: '1 h 59 min', km: '73 km' },
    horarios: { t: 'Horarios del camino', f: [['10:30 a 14:00', 'Solo subida, desde Los Rápidos'], ['16:00 a 18:00', 'Solo bajada'], ['19:30 a 9:00', 'Doble mano']], u: 'https://nahuelhuapi.gov.ar/pampa-linda/', de: 'Parque Nacional Nahuel Huapi' },
    aviso: { t: 'Ventisquero Negro cerrado, según información de noviembre y diciembre de 2026. Confirmar con el Parque antes de ir.', u: 'https://barilochenotecalles.com.ar/turismo-bariloche/pampa-linda-cerro-tronador/', de: 'barilochenotecalles.com.ar' }
  }
};
// los demás pines: nombre y destino al que pertenecen
export const NOMBRES = {
  yuco: ['Playa Yuco', 'sma'], caleufu: ['Pozones del Caleufú', 'sma'], bandurrias: ['Mirador Bandurrias', 'sma'], catritre: ['Playa Catritre', 'sma'], pilpil: ['Mirador del Pil Pil', 'sma'],
  cfalkner: ['Cerro Falkner', 'falkner'], machonico: ['Lago Machónico', 'falkner'], hermoso: ['Lago Hermoso', 'falkner'], vulinanco: ['Cascada Vuliñanco', 'falkner'], villarino: ['Villarino–Escondido', 'falkner'],
  sumergido: ['Bosque sumergido', 'traful'], viento: ['Mirador del Viento', 'traful'], coaco: ['Cascadas Coa Có y Co Lochi', 'traful'],
  belvedere: ['Filo del Belvedere', 'angostura'], arrayanes: ['Bosque de Arrayanes', 'angostura'], inacayal: ['Cascada Inacayal', 'angostura'], correntoso: ['Río Correntoso', 'angostura'], espejo: ['Lago Espejo', 'angostura'],
  schmoll: ['Laguna Schmoll', 'frey'], circuito: ['Circuito Chico', 'bariloche'], lopez: ['Bahía López', 'bariloche'], suiza: ['Colonia Suiza', 'bariloche'], patagonia: ['Cervecería Patagonia', 'bariloche'], bonita: ['Playa Bonita', 'bariloche'], berlina: ['Berlina km 12', 'bariloche'], otto: ['Cerro Otto', 'bariloche'], encuentro: ['Encuentro del rafting', 'bariloche'], manso: ['Rafting en el Manso', 'bariloche'], pampa: ['Pampa Linda', 'bariloche']
};
// los que se ven de lejos; el resto aparece al acercarse
export const PRIMEROS = ['yuco', 'caleufu', 'cfalkner', 'sumergido', 'arrayanes', 'circuito', 'manso', 'pampa'];
export const HASH_L = { yuco: 'playa-yuco', lopez: 'bahia-lopez', otto: 'cerro-otto', pampa: 'pampa-linda' };
