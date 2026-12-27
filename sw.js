/* Patagonia 2027 · service worker: después de abrirla una vez con señal, la web queda completa en el teléfono.
   - Al instalar guarda BASE: página, estilos, scripts, datos, tipografías y mapa plano.
   - Después la página manda "guardar" y se baja RESTO: maqueta 3D, tramos y fotos (retoma donde quedó si se corta).
   - No se guardan los videos de la intro (queda la foto), los mapas de Google ni las fotos de las casas descartadas.
   Las listas las escribe tools/recorrido/listas-sw.py. Para publicar cambios: subir VERSION y correrlo. */
const VERSION = 'pat27-v28', CACHE = VERSION;
const BASE = [
  './', 'index.html', '404.html', 'manifest.webmanifest', 'js/datos.js', 'data/mapa.svg', 'img/icono.svg', 'img/icono-192.png', 'img/icono-180.png',
  'mapa/aeropuerto.js', 'mapa/autos.js', 'mapa/coche.js', 'mapa/fuentes/Barlow-800.woff2', 'mapa/fuentes/KronaOne-400.woff2',
  'mapa/fuentes/LeagueSpartan-900.woff2', 'mapa/fuentes/Norican-400.woff2', 'mapa/fuentes/Outfit.woff2', 'mapa/mapa.js', 'mapa/modelos.js',
  'viaje/caminante.js', 'viaje/datos.js', 'viaje/destino.css', 'viaje/destino.js', 'viaje/ficha.css', 'viaje/ficha.js', 'viaje/guia.js',
  'viaje/intro.js', 'viaje/lugares.js', 'viaje/mapa-ui.js', 'viaje/mapa.css', 'viaje/miniatura.js', 'viaje/orilla.js', 'viaje/parches.js',
  'viaje/piezas.js', 'viaje/plano.css', 'viaje/plano.js', 'viaje/secciones.css', 'viaje/secciones.js', 'viaje/sonido.js', 'viaje/tramos.js',
  'viaje/util.js', 'viaje/viaje.css', 'viaje/viaje.js', 'viaje/visor.js', 'vendor/recorrido/three.module.min.js',
  'vendor/recorrido/three.core.min.js', 'viaje/datos/curvas.webp', 'viaje/datos/ruta.json', 'viaje/pelicula/intro-v.jpg', 'viaje/pelicula/intro.jpg',
  'mapa/respaldo.jpg'
];
const RESTO = {
  'viaje/fotos/auto-basalt.webp': '897be7ad53',
  'viaje/fotos/auto-cronos.webp': '05de542908',
  'viaje/fotos/casas/brc-1.webp': '52c1587393',
  'viaje/fotos/casas/brc-2.webp': '5507e5468d',
  'viaje/fotos/casas/brc-3.webp': '0866e3a5f6',
  'viaje/fotos/casas/brc-4.webp': '5873ea2d8f',
  'viaje/fotos/casas/brc-5.webp': 'bb87a2767d',
  'viaje/fotos/casas/sma-1.webp': '7ee4249185',
  'viaje/fotos/casas/sma-2.webp': '9cdb0caafc',
  'viaje/fotos/casas/sma-3.webp': '57687c2152',
  'viaje/fotos/casas/sma-4.webp': 'bf3949bf4e',
  'viaje/fotos/casas/sma-5.webp': 'a8c93c71d3',
  'viaje/fotos/casas/sma-6.webp': '362c778fa4',
  'viaje/fotos/casas/sma-7.webp': '8e886fded9',
  'viaje/fotos/casas/sma-8.webp': 'f078acad2b',
  'viaje/fotos/casas/vla-1.webp': '3cd8de178e',
  'viaje/fotos/casas/vla-2.webp': 'fb255ab72c',
  'viaje/fotos/casas/vla-3.webp': 'd62d49f4b3',
  'viaje/fotos/casas/vla-4.webp': '3876fde8a4',
  'viaje/fotos/casas/vla-5.webp': '865d4638a0',
  'viaje/fotos/casas/vla-6.webp': 'abf5adc6a2',
  'viaje/fotos/casas/vla-7.webp': '3a064419e0',
  'viaje/fotos/casas/vla-8.webp': 'cf1ab79ad4',
  'mapa/fotos/angostura.webp': 'aed369972e',
  'mapa/fotos/arrayanes.webp': '58efa10892',
  'mapa/fotos/ba.webp': '7b7f13605d',
  'mapa/fotos/bandurrias.webp': 'df349bf710',
  'mapa/fotos/bariloche.webp': '5ddeeb2de0',
  'mapa/fotos/belvedere.webp': '89d9ec8244',
  'mapa/fotos/berlina.webp': 'bc4f0adaea',
  'mapa/fotos/bonita.webp': '12bc33eaa1',
  'mapa/fotos/caleufu.webp': '872d281461',
  'mapa/fotos/catritre.webp': '16a4907b9f',
  'mapa/fotos/cfalkner.webp': 'ae185aa27b',
  'mapa/fotos/circuito.webp': '0fdd86f669',
  'mapa/fotos/coaco.webp': '0482dc86f7',
  'mapa/fotos/correntoso.webp': '422a623eb2',
  'mapa/fotos/encuentro.webp': '143ae653c6',
  'mapa/fotos/espejo.webp': '82fa14bee7',
  'mapa/fotos/falkner.webp': 'a7cde42226',
  'mapa/fotos/frey.webp': 'b0d9bc6852',
  'mapa/fotos/hermoso.webp': 'd77bbe7cc0',
  'mapa/fotos/inacayal.webp': 'd39f52ac9e',
  'mapa/fotos/lopez.webp': '183a1d669f',
  'mapa/fotos/machonico.webp': 'a9b8973cf3',
  'mapa/fotos/manso.webp': '719e64203b',
  'mapa/fotos/otto.webp': 'ae2150b88e',
  'mapa/fotos/pampa.webp': 'f4ca722801',
  'mapa/fotos/patagonia.webp': 'a0b524ad40',
  'mapa/fotos/pilpil.webp': '73631c3a14',
  'mapa/fotos/schmoll.webp': '9abb769d5c',
  'mapa/fotos/sma.webp': 'c452efcb3e',
  'mapa/fotos/suiza.webp': '66bb3f55f0',
  'mapa/fotos/sumergido.webp': '6d8cac4b5e',
  'mapa/fotos/traful.webp': '1ca96286e5',
  'mapa/fotos/viento.webp': 'c5c3da667e',
  'mapa/fotos/villarino.webp': '327fd42a39',
  'mapa/fotos/vulinanco.webp': 'f81cc1b50e',
  'mapa/fotos/yuco.webp': 'd3eaaee873',
  'viaje/datos/costa-angostura.webp': '7ea21a6630',
  'viaje/datos/costa-ba.webp': 'd70fd71cc4',
  'viaje/datos/costa-bariloche.webp': '0f4e1beb42',
  'viaje/datos/costa-falkner.webp': '8d32f3f280',
  'viaje/datos/costa-frey.webp': '907633bb3c',
  'viaje/datos/costa-mini-angostura.webp': '7aacf5b942',
  'viaje/datos/costa-mini-bariloche.webp': 'dfe7f2f23c',
  'viaje/datos/costa-mini-falkner.webp': 'ade2349215',
  'viaje/datos/costa-mini-frey.webp': '392ee32296',
  'viaje/datos/costa-mini-sma.webp': '6ff6f58aeb',
  'viaje/datos/costa-mini-traful.webp': '0f0e450796',
  'viaje/datos/costa-sma.webp': '8884f3fb02',
  'viaje/datos/costa-traful.webp': 'b9c7e5d39c',
  'viaje/datos/mini-angostura.json': '265768f3d2',
  'viaje/datos/mini-bariloche.json': '1da50bd862',
  'viaje/datos/mini-falkner.json': 'a5636cf7d0',
  'viaje/datos/mini-frey.json': '646dd58e6c',
  'viaje/datos/mini-sma.json': '597ef48e80',
  'viaje/datos/mini-traful.json': 'bb56ca6c8f',
  'viaje/datos/pueblo-angostura.json': 'b08df2c004',
  'viaje/datos/pueblo-bariloche.json': 'e6ded28412',
  'viaje/datos/pueblo-falkner.json': 'e970eb74a3',
  'viaje/datos/pueblo-frey.json': '08bbf8bbad',
  'viaje/datos/pueblo-sma.json': 'f668904b6a',
  'viaje/datos/pueblo-traful.json': '830ea2e1f2',
  'viaje/datos/puntos.json': '859582d552',
  'viaje/datos/rel-mini-angostura.png': '14fc30e88a',
  'viaje/datos/rel-mini-bariloche.png': 'f2a453d3ab',
  'viaje/datos/rel-mini-falkner.png': '9be49172e7',
  'viaje/datos/rel-mini-frey.png': 'f4f0c2947c',
  'viaje/datos/rel-mini-sma.png': 'e0744dd492',
  'viaje/datos/rel-mini-traful.png': '9a40336b41',
  'viaje/datos/tramo-angostura.json': '8984f71548',
  'viaje/datos/tramo-ba.json': '1b09e1e7c4',
  'viaje/datos/tramo-bariloche.json': '724821d20b',
  'viaje/datos/tramo-falkner.json': '1f3814eb63',
  'viaje/datos/tramo-frey.json': '11db5f4b61',
  'viaje/datos/tramo-sma.json': '3684fe6b41',
  'viaje/datos/tramo-traful.json': 'f3be50b9df',
  'mapa/datos/alturas.png': '1d7298d92a',
  'mapa/datos/color-m.webp': 'd5296b2dfb',
  'mapa/datos/dist.png': 'ca26928f1f',
  'mapa/datos/lejos-a.png': 'bf614efd7e',
  'mapa/datos/lejos-d.webp': 'e15ec4b8a5',
  'mapa/datos/lejos-n.webp': '264e0eae9d',
  'mapa/datos/lejos.webp': '6f435791ba',
  'mapa/datos/maqueta.json': 'f0a73ee35f',
  'mapa/datos/normal-m.webp': '6bf31637fc',
  'viaje/fotos/act/angostura-mirador.webp': '366d6b3951',
  'viaje/fotos/act/arrayanes-bici.webp': '94cc219b9a',
  'viaje/fotos/act/arrayanes.webp': 'e84810a020',
  'viaje/fotos/act/ba-atardecer.webp': '82b02240c9',
  'viaje/fotos/act/ba-diques.webp': 'ff3c07a2b9',
  'viaje/fotos/act/ba-puente.webp': '8c61002f2f',
  'viaje/fotos/act/bahia.webp': 'c83cad24ed',
  'viaje/fotos/act/bandurrias.webp': 'dfed95adc5',
  'viaje/fotos/act/berlina.webp': '5e62059451',
  'viaje/fotos/act/bosque.webp': '6b46e67557',
  'viaje/fotos/act/camping-bici.webp': '1417021896',
  'viaje/fotos/act/camping-playa.webp': '019f58bb36',
  'viaje/fotos/act/circuito.webp': 'e82bc72409',
  'viaje/fotos/act/falkner-cartel.webp': '59312c6dd2',
  'viaje/fotos/act/falkner-cerros.webp': 'bce05b24a2',
  'viaje/fotos/act/frey-agujas.webp': '4eb2dab9e6',
  'viaje/fotos/act/frey-laguna.webp': '8ef60e105a',
  'viaje/fotos/act/kayak.webp': '3b6e9bd609',
  'viaje/fotos/act/lacar.webp': '90a22990a4',
  'viaje/fotos/act/lopez.webp': 'ac2b39b884',
  'viaje/fotos/act/mirador-bici.webp': '48d16bcc78',
  'viaje/fotos/act/otto.webp': '9e313892a6',
  'viaje/fotos/act/pesca-costa.webp': 'f5f79a9709',
  'viaje/fotos/act/pesca-rio.webp': 'bae4594dca',
  'viaje/fotos/act/playa.webp': 'f7d5f95495',
  'viaje/fotos/act/puente.webp': 'c0b0aa9f9a',
  'viaje/fotos/act/rafting.webp': 'd8baeb9d08',
  'viaje/fotos/act/rio.webp': '056e279262',
  'viaje/fotos/act/sendero.webp': '3cb59a392b',
  'viaje/fotos/act/sup.webp': '68b676e7ac',
  'viaje/fotos/act/traful-muelle.webp': '84c447bae5',
  'viaje/fotos/act/traful-pesca.webp': 'bce642bf58',
  'viaje/fotos/act/tronador.webp': '42617de64d',
  'viaje/fotos/angostura-2.webp': 'ca740e8cb5',
  'viaje/fotos/angostura-3.webp': '28072c9cfe',
  'viaje/fotos/angostura-3d.webp': 'b99674c538',
  'viaje/fotos/angostura-4.webp': 'c743237a84',
  'viaje/fotos/angostura-m.webp': '20e5370c53',
  'viaje/fotos/angostura.webp': '50f09dd8e5',
  'viaje/fotos/ba-m.webp': 'e7fdae8602',
  'viaje/fotos/ba.webp': 'f3033ec3ba',
  'viaje/fotos/bariloche-2.webp': '5a9ad7cb35',
  'viaje/fotos/bariloche-3.webp': 'd618dfd275',
  'viaje/fotos/bariloche-3d.webp': '76e658ace4',
  'viaje/fotos/bariloche-4.webp': 'a801afe151',
  'viaje/fotos/bariloche-m.webp': 'bae19d1f51',
  'viaje/fotos/bariloche.webp': '63a6adfc78',
  'viaje/fotos/falkner-2.webp': 'cf31ec5000',
  'viaje/fotos/falkner-3.webp': '77e4b73fda',
  'viaje/fotos/falkner-3d.webp': '44595a00f2',
  'viaje/fotos/falkner-4.webp': 'b50cd28492',
  'viaje/fotos/falkner-m.webp': '203755b3d5',
  'viaje/fotos/falkner.webp': 'b91f6179dc',
  'viaje/fotos/frey-2.webp': '0c7f539bbc',
  'viaje/fotos/frey-3.webp': '051ea37153',
  'viaje/fotos/frey-3d.webp': '8d518b41c8',
  'viaje/fotos/frey-4.webp': '7de566cfde',
  'viaje/fotos/frey-m.webp': 'a3b4e67694',
  'viaje/fotos/frey.webp': 'fadce10455',
  'viaje/fotos/sma-2.webp': 'abe359a3fc',
  'viaje/fotos/sma-3.webp': 'a8c6537870',
  'viaje/fotos/sma-3d.webp': '0a06146fb9',
  'viaje/fotos/sma-4.webp': 'a564ac70a5',
  'viaje/fotos/sma-m.webp': 'c452efcb3e',
  'viaje/fotos/sma.webp': '09069bc0bf',
  'viaje/fotos/traful-2.webp': '9a0895e8e0',
  'viaje/fotos/traful-3.webp': 'd2885ec704',
  'viaje/fotos/traful-3d.webp': '42843f6860',
  'viaje/fotos/traful-4.webp': 'af0b0e6a9f',
  'viaje/fotos/traful-m.webp': '196e28a05b',
  'viaje/fotos/traful.webp': 'd4406014d0'
};

/* Una versión nueva se instala entera y espera; la página la activa cuando nadie la está usando y se vuelve a cargar. Así nunca se combinan archivos de dos versiones. */
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))));
const viejas = async () => (await caches.keys()).filter(k => k.startsWith('pat27') && k !== CACHE);
self.addEventListener('activate', e => e.waitUntil(viejas().then(ks => Promise.all(ks.filter(k => /^pat27-v\d+-/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const huella = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await r.arrayBuffer()))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
let guardando = null;
async function guardar() {
  const c = await caches.open(CACHE), abs = u => new URL(u, self.registration.scope).href, hay = new Set((await c.keys()).map(r => r.url)), lista = [...BASE, ...Object.keys(RESTO)], total = lista.length, cola = lista.filter(u => !hay.has(abs(u))); let listos = total - cola.length;
  const avisar = async () => { for (const w of await self.clients.matchAll()) w.postMessage({ tipo: 'guardado', listos, total, faltan: total - listos }) }; await avisar();
  const antes = []; for (const k of await viejas()) antes.push(await caches.open(k));
  // lo que no cambió se copia de la versión anterior, sin volver a bajarlo
  const copiado = async u => { for (const v of antes) { const r = await v.match(abs(u)); if (r && await huella(r.clone()) === RESTO[u]) { await c.put(abs(u), r); return true } } };
  const uno = async () => { for (let u; u = cola.shift();) { try { if (RESTO[u] && await copiado(u)) listos++; else { const r = await fetch(abs(u)); if (r.status === 200) { await c.put(abs(u), r); listos++ } } } catch { } if (listos % 8 === 0) await avisar() } };
  await Promise.all([uno(), uno(), uno()]); await avisar(); if (listos === total) for (const k of await viejas()) await caches.delete(k);
}
self.addEventListener('message', e => { if (e.data?.tipo === 'guardar') e.waitUntil(guardando ||= guardar().finally(() => guardando = null)); else if (e.data?.tipo === 'activar') self.skipWaiting() });

/* archivos propios: la copia de esta versión; si falta, la red; sin señal, las fotos y mapas de la versión anterior */
async function copia(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
  try { const r = await fetch(req); if (r.status === 200) c.put(req, r.clone()).catch(() => { }); return r }
  catch { for (const k of await viejas()) { const r = await (await caches.open(k)).match(req, { ignoreSearch: true }); if (r) return r } return Response.error() }
}
const RAIZ = new URL('./', self.registration.scope).pathname;
async function pagina(req) {
  const c = await caches.open(CACHE), p = new URL(req.url).pathname, hit = p === RAIZ || p === RAIZ + 'index.html' ? await c.match('index.html') : null;
  try { return hit || await fetch(req) } catch { return (await c.match('index.html')) || Response.error() }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || u.pathname.endsWith('.mp4')) return;
  e.respondWith(r.mode === 'navigate' ? pagina(r) : copia(r));
});
