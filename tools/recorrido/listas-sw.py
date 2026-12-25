#!/usr/bin/env python3
"""Escribe sw.js con las listas de archivos para usar la web sin señal. Correr desde la raíz del repo."""
import glob,os,re
arch=['./','index.html','404.html','manifest.webmanifest','js/datos.js','data/mapa.svg','img/icono.svg','img/icono-192.png','img/icono-180.png']+sorted(glob.glob('viaje/*.js')+glob.glob('viaje/*.css')+glob.glob('mapa/*.js')+glob.glob('mapa/fuentes/*.woff2'))+['vendor/recorrido/three.module.min.js','vendor/recorrido/three.core.min.js','viaje/datos/curvas.webp','viaje/datos/ruta.json','viaje/pelicula/intro-v.jpg','viaje/pelicula/intro.jpg','mapa/respaldo.jpg']
resto=['viaje/fotos/'+k for k in []]+sorted(glob.glob('viaje/fotos/casas/*')+glob.glob('viaje/fotos/auto-*'))+sorted(glob.glob('viaje/datos/*.json')+glob.glob('viaje/datos/*.webp')+glob.glob('viaje/datos/*.png')+glob.glob('mapa/fotos/*'))+[f for f in sorted(glob.glob('mapa/datos/*')) if os.path.basename(f) not in ('color.webp','normal.webp')]+sorted(glob.glob('viaje/fotos/*.webp')+glob.glob('viaje/fotos/act/*.webp'))
resto=[x for i,x in enumerate(resto) if x not in arch and x not in resto[:i]]
tam=lambda l:sum(os.path.getsize(x) for x in l if os.path.isfile(x))/1e6
def js(l):
    o='';ln='  '
    for x in l:
        q=f"'{x}', "
        if len(ln+q)>150: o+=ln.rstrip()+'\n';ln='  '
        ln+=q
    return '[\n'+o+ln.rstrip(', ')+'\n]'
v=re.search(r"VERSION = '(.*?)'",open('sw.js').read()).group(1)
open('sw.js','w').write('''/* Patagonia 2027 · service worker: después de abrirla una vez con señal, la web queda completa en el teléfono.
   - Al instalar guarda BASE: página, estilos, scripts, datos, tipografías y mapa plano.
   - Después la página manda "guardar" y se baja RESTO: maqueta 3D, tramos y fotos (retoma donde quedó si se corta).
   - No se guardan los videos de la intro (queda la foto), los mapas de Google ni las fotos de las casas descartadas.
   Las listas las escribe tools/recorrido/listas-sw.py. Para publicar cambios: correrlo y subir VERSION. */
const VERSION = '%s', CACHE = VERSION;
const BASE = %s;
const RESTO = %s;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pat27') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let guardando = null;
async function guardar() {
  const c = await caches.open(CACHE), hay = new Set((await c.keys()).map(r => r.url)), lista = [...BASE, ...RESTO].map(u => new URL(u, self.registration.scope).href), total = lista.length, cola = lista.filter(u => !hay.has(u)); let listos = total - cola.length;
  const avisar = async () => { for (const w of await self.clients.matchAll()) w.postMessage({ tipo: 'guardado', listos, total, faltan: total - listos }) }; await avisar();
  const uno = async () => { for (let u; u = cola.shift();) { try { const r = await fetch(u); if (r.ok) { await c.put(u, r); listos++ } } catch { } if (listos %% 8 === 0) await avisar() } };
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
  try { const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, 3000))]); if (r.ok && /\\/(index\\.html)?$/.test(new URL(req.url).pathname) && new URL(req.url).pathname.split('/').length === new URL(self.registration.scope).pathname.split('/').length) c.put('index.html', r.clone()).catch(() => { }); return r }
  catch { return (await c.match('index.html')) || fetch(req) }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || u.pathname.endsWith('.mp4')) return;
  e.respondWith(r.mode === 'navigate' ? pagina(r) : copia(r));
});
''' % (v,js(arch),js(resto)))
print(len(arch),tam(arch),len(resto),tam(resto))
