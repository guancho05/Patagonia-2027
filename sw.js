/* Patagonia 2027 · service worker: después de abrirla una vez con señal, la web queda completa en el teléfono.
   - Al instalar guarda BASE: página, estilos, scripts, datos, tipografías y mapa plano.
   - Después la página manda "guardar" y se baja RESTO: maqueta 3D, tramos y fotos (retoma donde quedó si se corta).
   - No se guardan los videos de la intro (queda la foto), los mapas de Google ni las fotos de las casas descartadas.
   Las listas las escribe tools/recorrido/listas-sw.py. Para publicar cambios: correrlo y subir VERSION. */
const VERSION = 'pat27-v19', CACHE = VERSION;
const BASE = [
  './', 'index.html', '404.html', 'manifest.webmanifest', 'js/datos.js', 'data/mapa.svg', 'img/icono.svg', 'img/icono-192.png', 'img/icono-180.png',
  'mapa/autos.js', 'mapa/coche.js', 'mapa/fuentes/Barlow-800.woff2', 'mapa/fuentes/KronaOne-400.woff2', 'mapa/fuentes/LeagueSpartan-900.woff2',
  'mapa/fuentes/Norican-400.woff2', 'mapa/fuentes/Outfit.woff2', 'mapa/mapa.js', 'mapa/modelos.js', 'viaje/caminante.js', 'viaje/datos.js',
  'viaje/destino.css', 'viaje/destino.js', 'viaje/guia.js', 'viaje/intro.js', 'viaje/mapa-ui.js', 'viaje/mapa.css', 'viaje/miniatura.js',
  'viaje/orilla.js', 'viaje/piezas.js', 'viaje/plano.css', 'viaje/plano.js', 'viaje/secciones.css', 'viaje/secciones.js', 'viaje/sonido.js',
  'viaje/tramos.js', 'viaje/util.js', 'viaje/viaje.css', 'viaje/viaje.js', 'viaje/visor.js', 'vendor/recorrido/three.module.min.js',
  'vendor/recorrido/three.core.min.js', 'viaje/datos/curvas.webp', 'viaje/datos/ruta.json', 'viaje/pelicula/intro-v.jpg', 'viaje/pelicula/intro.jpg',
  'mapa/respaldo.jpg'
];
const RESTO = [
  'viaje/fotos/auto-basalt.webp', 'viaje/fotos/auto-cronos.webp', 'viaje/fotos/casas/brc-1.webp', 'viaje/fotos/casas/brc-2.webp',
  'viaje/fotos/casas/brc-3.webp', 'viaje/fotos/casas/brc-4.webp', 'viaje/fotos/casas/brc-5.webp', 'viaje/fotos/casas/sma-1.webp',
  'viaje/fotos/casas/sma-2.webp', 'viaje/fotos/casas/sma-3.webp', 'viaje/fotos/casas/sma-4.webp', 'viaje/fotos/casas/sma-5.webp',
  'viaje/fotos/casas/sma-6.webp', 'viaje/fotos/casas/sma-7.webp', 'viaje/fotos/casas/sma-8.webp', 'viaje/fotos/casas/vla-1.webp',
  'viaje/fotos/casas/vla-2.webp', 'viaje/fotos/casas/vla-3.webp', 'viaje/fotos/casas/vla-4.webp', 'viaje/fotos/casas/vla-5.webp',
  'viaje/fotos/casas/vla-6.webp', 'viaje/fotos/casas/vla-7.webp', 'viaje/fotos/casas/vla-8.webp', 'mapa/fotos/angostura.webp',
  'mapa/fotos/arrayanes.webp', 'mapa/fotos/bariloche.webp', 'mapa/fotos/cfalkner.webp', 'mapa/fotos/circuito.webp', 'mapa/fotos/falkner.webp',
  'mapa/fotos/frey.webp', 'mapa/fotos/manso.webp', 'mapa/fotos/sma.webp', 'mapa/fotos/sumergido.webp', 'mapa/fotos/traful.webp',
  'mapa/fotos/yuco.webp', 'viaje/datos/costa-angostura.webp', 'viaje/datos/costa-bariloche.webp', 'viaje/datos/costa-falkner.webp',
  'viaje/datos/costa-frey.webp', 'viaje/datos/costa-mini-angostura.webp', 'viaje/datos/costa-mini-bariloche.webp',
  'viaje/datos/costa-mini-falkner.webp', 'viaje/datos/costa-mini-frey.webp', 'viaje/datos/costa-mini-sma.webp', 'viaje/datos/costa-mini-traful.webp',
  'viaje/datos/costa-sma.webp', 'viaje/datos/costa-traful.webp', 'viaje/datos/mini-angostura.json', 'viaje/datos/mini-bariloche.json',
  'viaje/datos/mini-falkner.json', 'viaje/datos/mini-frey.json', 'viaje/datos/mini-sma.json', 'viaje/datos/mini-traful.json',
  'viaje/datos/pueblo-angostura.json', 'viaje/datos/pueblo-bariloche.json', 'viaje/datos/pueblo-falkner.json', 'viaje/datos/pueblo-frey.json',
  'viaje/datos/pueblo-sma.json', 'viaje/datos/pueblo-traful.json', 'viaje/datos/puntos.json', 'viaje/datos/rel-mini-angostura.png',
  'viaje/datos/rel-mini-bariloche.png', 'viaje/datos/rel-mini-falkner.png', 'viaje/datos/rel-mini-frey.png', 'viaje/datos/rel-mini-sma.png',
  'viaje/datos/rel-mini-traful.png', 'viaje/datos/tramo-angostura.json', 'viaje/datos/tramo-bariloche.json', 'viaje/datos/tramo-falkner.json',
  'viaje/datos/tramo-frey.json', 'viaje/datos/tramo-sma.json', 'viaje/datos/tramo-traful.json', 'mapa/datos/alturas.png', 'mapa/datos/color-m.webp',
  'mapa/datos/dist.png', 'mapa/datos/lejos-a.png', 'mapa/datos/lejos-d.webp', 'mapa/datos/lejos-n.webp', 'mapa/datos/lejos.webp',
  'mapa/datos/maqueta.json', 'mapa/datos/normal-m.webp', 'viaje/fotos/act/angostura-mirador.webp', 'viaje/fotos/act/arrayanes-bici.webp',
  'viaje/fotos/act/arrayanes.webp', 'viaje/fotos/act/bahia.webp', 'viaje/fotos/act/bandurrias.webp', 'viaje/fotos/act/bosque.webp',
  'viaje/fotos/act/camping-bici.webp', 'viaje/fotos/act/camping-playa.webp', 'viaje/fotos/act/circuito.webp', 'viaje/fotos/act/falkner-cartel.webp',
  'viaje/fotos/act/falkner-cerros.webp', 'viaje/fotos/act/frey-agujas.webp', 'viaje/fotos/act/frey-laguna.webp', 'viaje/fotos/act/kayak.webp',
  'viaje/fotos/act/lacar.webp', 'viaje/fotos/act/lopez.webp', 'viaje/fotos/act/mirador-bici.webp', 'viaje/fotos/act/pesca-costa.webp',
  'viaje/fotos/act/pesca-rio.webp', 'viaje/fotos/act/playa.webp', 'viaje/fotos/act/puente.webp', 'viaje/fotos/act/rafting.webp',
  'viaje/fotos/act/rio.webp', 'viaje/fotos/act/sendero.webp', 'viaje/fotos/act/sup.webp', 'viaje/fotos/act/traful-muelle.webp',
  'viaje/fotos/act/traful-pesca.webp', 'viaje/fotos/angostura-2.webp', 'viaje/fotos/angostura-3.webp', 'viaje/fotos/angostura-3d.webp',
  'viaje/fotos/angostura-4.webp', 'viaje/fotos/angostura-m.webp', 'viaje/fotos/angostura.webp', 'viaje/fotos/bariloche-2.webp',
  'viaje/fotos/bariloche-3.webp', 'viaje/fotos/bariloche-3d.webp', 'viaje/fotos/bariloche-4.webp', 'viaje/fotos/bariloche-m.webp',
  'viaje/fotos/bariloche.webp', 'viaje/fotos/falkner-2.webp', 'viaje/fotos/falkner-3.webp', 'viaje/fotos/falkner-3d.webp',
  'viaje/fotos/falkner-4.webp', 'viaje/fotos/falkner-m.webp', 'viaje/fotos/falkner.webp', 'viaje/fotos/frey-2.webp', 'viaje/fotos/frey-3.webp',
  'viaje/fotos/frey-3d.webp', 'viaje/fotos/frey-4.webp', 'viaje/fotos/frey-m.webp', 'viaje/fotos/frey.webp', 'viaje/fotos/sma-2.webp',
  'viaje/fotos/sma-3.webp', 'viaje/fotos/sma-3d.webp', 'viaje/fotos/sma-4.webp', 'viaje/fotos/sma-m.webp', 'viaje/fotos/sma.webp',
  'viaje/fotos/traful-2.webp', 'viaje/fotos/traful-3.webp', 'viaje/fotos/traful-3d.webp', 'viaje/fotos/traful-4.webp', 'viaje/fotos/traful-m.webp',
  'viaje/fotos/traful.webp'
];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pat27') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let guardando = null;
async function guardar() {
  const c = await caches.open(CACHE), hay = new Set((await c.keys()).map(r => r.url)), lista = [...BASE, ...RESTO].map(u => new URL(u, self.registration.scope).href), total = lista.length, cola = lista.filter(u => !hay.has(u)); let listos = total - cola.length;
  const avisar = async () => { for (const w of await self.clients.matchAll()) w.postMessage({ tipo: 'guardado', listos, total, faltan: total - listos }) }; await avisar();
  const uno = async () => { for (let u; u = cola.shift();) { try { const r = await fetch(u); if (r.ok) { await c.put(u, r); listos++ } } catch { } if (listos % 8 === 0) await avisar() } };
  await Promise.all([uno(), uno(), uno()]); await avisar();
}
self.addEventListener('message', e => { if (e.data?.tipo === 'guardar') e.waitUntil(guardando ||= guardar().finally(() => guardando = null)) });

/* archivos propios: responde la copia y la actualiza en segundo plano */
async function copia(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true }), red = fetch(req).then(r => { if (r.status === 200) c.put(req, r.clone()).catch(() => { }); return r }).catch(() => null);
  return hit || (await red) || Response.error();
}
/* la página: primero la red (para ver cambios); si no hay o tarda más de 3 s, la copia */
async function pagina(req) {
  const c = await caches.open(CACHE);
  try { const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, 3000))]); if (r.ok && /\/(index\.html)?$/.test(new URL(req.url).pathname) && new URL(req.url).pathname.split('/').length === new URL(self.registration.scope).pathname.split('/').length) c.put('index.html', r.clone()).catch(() => { }); return r }
  catch { return (await c.match('index.html')) || fetch(req) }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || u.pathname.endsWith('.mp4')) return;
  e.respondWith(r.mode === 'navigate' ? pagina(r) : copia(r));
});
