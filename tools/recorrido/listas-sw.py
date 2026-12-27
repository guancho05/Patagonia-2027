#!/usr/bin/env python3
"""Escribe sw.js con las listas de archivos para usar la web sin señal. Correr desde la raíz del repo."""
import glob,hashlib,os,re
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
huella=lambda x:hashlib.sha1(open(x,'rb').read()).hexdigest()[:10]
huellas=lambda l:'{\n'+',\n'.join(f"  '{x}': '{huella(x)}'" for x in l)+'\n}'
v=re.search(r"VERSION = '(.*?)'",open('sw.js').read()).group(1)
# la página y los datos llevan el número de versión: así se nota si el teléfono junta archivos de dos versiones
def sello(p,a,b):
    t=open(p).read();n,k=re.subn(a,b,t,count=1);assert k==1,p;open(p,'w').write(n)
sello('index.html',r'data-version="[^"]*"',f'data-version="{v}"');sello('js/datos.js',r',version:"[^"]*"',f',version:"{v}"')
open('sw.js','w').write('''/* Patagonia 2027 · service worker: después de abrirla una vez con señal, la web queda completa en el teléfono.
   - Al instalar guarda BASE: página, estilos, scripts, datos, tipografías y mapa plano.
   - Después la página manda "guardar" y se baja RESTO: maqueta 3D, tramos y fotos (retoma donde quedó si se corta).
   - No se guardan los videos de la intro (queda la foto), los mapas de Google ni las fotos de las casas descartadas.
   Las listas las escribe tools/recorrido/listas-sw.py. Para publicar cambios: subir VERSION y correrlo. */
const VERSION = '%s', CACHE = VERSION;
const BASE = %s;
const RESTO = %s;

/* Una versión nueva se instala entera y espera; la página la activa cuando nadie la está usando y se vuelve a cargar. Así nunca se combinan archivos de dos versiones. */
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))));
const viejas = async () => (await caches.keys()).filter(k => k.startsWith('pat27') && k !== CACHE);
self.addEventListener('activate', e => e.waitUntil(viejas().then(ks => Promise.all(ks.filter(k => /^pat27-v\\d+-/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const huella = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await r.arrayBuffer()))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
let guardando = null;
async function guardar() {
  const c = await caches.open(CACHE), abs = u => new URL(u, self.registration.scope).href, hay = new Set((await c.keys()).map(r => r.url)), lista = [...BASE, ...Object.keys(RESTO)], total = lista.length, cola = lista.filter(u => !hay.has(abs(u))); let listos = total - cola.length;
  const avisar = async () => { for (const w of await self.clients.matchAll()) w.postMessage({ tipo: 'guardado', listos, total, faltan: total - listos }) }; await avisar();
  const antes = []; for (const k of await viejas()) antes.push(await caches.open(k));
  // lo que no cambió se copia de la versión anterior, sin volver a bajarlo
  const copiado = async u => { for (const v of antes) { const r = await v.match(abs(u)); if (r && await huella(r.clone()) === RESTO[u]) { await c.put(abs(u), r); return true } } };
  const uno = async () => { for (let u; u = cola.shift();) { try { if (RESTO[u] && await copiado(u)) listos++; else { const r = await fetch(abs(u)); if (r.status === 200) { await c.put(abs(u), r); listos++ } } } catch { } if (listos %% 8 === 0) await avisar() } };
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
''' % (v,js(arch),huellas(resto)))
print(len(arch),tam(arch),len(resto),tam(resto))
