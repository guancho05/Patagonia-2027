// Textos de las pantallas nuevas. Los datos del viaje salen de js/datos.js (DAYS, LEGS, CITIES, STAY…).
export const RECORRIDO = ['sma', 'falkner', 'traful', 'angostura', 'frey', 'bariloche'];
export const DATO = ['El Parque Nacional Los Arrayanes conserva más de 1.700 hectáreas', 'y tiene árboles de más de 650 años.'];   // argentina.gob.ar, Parques Nacionales
export const DESTINOS = {
  sma: { corto: 'San Martín', nombre: ['San Martín', 'de los Andes'], fechas: '28 y 29 de diciembre' },
  falkner: { corto: 'Lago Falkner', nombre: ['Lago', 'Falkner'], fechas: '30 y 31 de diciembre' },
  traful: { corto: 'Villa Traful', nombre: ['Villa', 'Traful'], fechas: '1 y 2 de enero' },
  angostura: {
    corto: 'La Angostura', nombre: ['Villa La', 'Angostura'], completo: 'Villa La Angostura', fechas: '3 al 4 de enero', listo: true, color: [38, 80, 104], leg: '3/1', dias: ['3/1', '4/1'], ciudad: 'vla',
    tramo: ['Villa Traful', 'Lago Traful', 'Lago Correntoso', 'Lago Espejo', 'Lago Nahuel Huapi', 'Villa La Angostura'], via: 'RP65 y RN40', total: ['57 km', '1 h 26'],
    lugares: ['Belvedere', 'Inacayal', 'Correntoso', 'Arrayanes'],
    titular: ['Belvedere', 'y Correntoso'],
    plan: [['3/1', 'Traslado a la mañana. A la tarde, mirador Belvedere y cascada Inacayal (≈3 h, fácil). Al atardecer, desembocadura del Correntoso.'], ['4/1', 'A elegir: Filo del Belvedere, kayak en el Nahuel Huapi o Bosque de Arrayanes. A la noche, mochilas para el Frey.']],
    diasTxt: { '3/1': ['Belvedere, Inacayal y el Correntoso', [['Distancia', '57 km'], ['Trekking', 'Fácil, 3 h'], ['Pesca', 'Mosca, zona preferencial']]] },
    opcionales: [
      ['Filo del Belvedere', '4/1 · 8:30', '≈3 h de subida y ≈800 m de desnivel. Marcas rojas en los troncos. En la bajada, Lago Espejo.', 'Filo Cerro Belvedere, Villa La Angostura', 'belvedere'],
      ['Bosque de Arrayanes', '4/1 · tarde', '12 km de ida a pie por Quetrihué y la vuelta en barco. Horario y precio del barco: a confirmar.', 'Bosque de Arrayanes, Villa La Angostura', 'arrayanes'],
      ['Kayak en el Nahuel Huapi', '4/1 · mañana', 'En lugar del Filo. Lugar, horario y precio: a confirmar.', 'Kayak, Villa La Angostura', 'kayak'],
      ['Pesca en el Correntoso', '3/1 · atardecer', 'Solo mosca, con devolución de todo y anzuelo sin rebaba. Permiso adicional: ARS 12.500 por día.', 'Río Correntoso, Villa La Angostura', 'correntoso']
    ]
  },
  frey: { corto: 'Refugio Frey', nombre: ['Refugio', 'Frey'], fechas: '5 de enero' },
  bariloche: { corto: 'Bariloche', nombre: ['Bariloche', ''], fechas: '6 al 10 de enero' }
};
