// Conecta las pantallas: intro → carga → mapa → transición → destino → miniatura. Ninguna aparece de golpe.
import { montarMapa, avisar, DEST } from './mapa-ui.js';
import { crearIntro, lineaRuta } from './intro.js';
import { crearOrilla } from './orilla.js';
import { sonido } from './sonido.js';
import { animar, espera, AVION } from './util.js';
import { crearSecciones, SECC, ALIAS } from './secciones.js';
import './visor.js';
import { crearGuia } from './guia.js';
import { crearFicha } from './ficha.js';
import { LUGARES, HASH_L } from './lugares.js';
import { DATO, DESTINOS, RECORRIDO } from './datos.js';
const $ = i => document.getElementById(i), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = new URLSearchParams(location.search), foto = Q.has('foto'), PAPEL = [244, 237, 213], PAPEL2 = [235, 229, 208];
{ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 } x.putImageData(d, 0, 0); $('grano').style.background = `url(${c.toDataURL()}) 0 0/170px` }
addEventListener('keydown', () => document.documentElement.classList.add('tecla'), true); addEventListener('pointerdown', () => document.documentElement.classList.remove('tecla'), true);
const lim01 = v => Math.min(1, Math.max(0, v)), R = await fetch('viaje/datos/ruta.json').then(r => r.json());

// --- parches
const leer = () => { try { return JSON.parse(localStorage.getItem('pat-parches') || '[]') } catch { return [] } }; const parches = new Set(leer().filter(k => DESTINOS[k] && !DESTINOS[k].dePaso)), contar = () => document.querySelectorAll('.contador b').forEach(b => b.textContent = parches.size + '/6'); contar();
export const conseguir = k => { if (DESTINOS[k].dePaso || parches.has(k)) return false; parches.add(k); try { localStorage.setItem('pat-parches', JSON.stringify([...parches])) } catch { } return true };

// --- sonido
const pintaSonido = on => document.querySelectorAll('.sonido').forEach(b => { b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Apagar' : 'Prender' }); sonido.alCambiar(pintaSonido); document.querySelectorAll('.sonido').forEach(b => b.onclick = () => sonido.poner(!sonido.on));

// --- frente de papel que tapa y destapa la pantalla
const frente = crearOrilla($('frente'), { src: 'viaje/datos/costa-angostura.webp', color: PAPEL, foco: [.55, .55] });
const tapar = (ms = 900) => frente.listo.then(() => animar(ms, k => frente.poner(k), t => t)), destapar = (ms = 900) => animar(ms, k => frente.poner(k, 1), t => t);

// al recargar se vuelve a la imagen del inicio. Un link abierto por primera vez (#gastos, #bariloche) va directo a su pantalla
function alInicio() { try { if (sessionStorage.sinInicio) { delete sessionStorage.sinInicio; return false } } catch { } if (new URLSearchParams(location.search).has('foto') || performance.getEntriesByType('navigation')[0]?.type !== 'reload') return false; history.replaceState(null, '', location.pathname + location.search); return true }

// --- mapa: se descarga y se compila mientras se ve la intro
const lCarga = lineaRuta($('lCarga'), R, { paradas: ['sma', 'bariloche'] }), destinoDe = (alInicio() ? '' : location.hash.slice(1)).split('/'); let real = 0, visto = 0, mapa = null; $('sabe').innerHTML = DATO.join(' <br>');
const directo = destinoDe[0] !== '' || foto; if (directo) $('intro').remove(); else $('intro').classList.add('ab'); const alPlan = !!(SECC[destinoDe[0]] || ALIAS[destinoDe[0]]); if (!alPlan) $('carga').classList.add('ab', 'entraC');
// si se entra directo al plan, el 3D no se baja hasta que haga falta
let pedirMapa; const hace3D = new Promise(r => pedirMapa = r); if (!alPlan) pedirMapa();
const cargaMapa = hace3D.then(() => montarMapa({ alCargar: p => real = p * .82, alEntrar: (k, corta) => irA(k, corta), alLugar: k => { FI.abrir(k); poner('#' + HASH_L[k]); if (innerWidth <= 760) setTimeout(() => FI.abierta && mapa?.pausar(), 700) } })).then(m => { mapa = m; real = 1; if (m && pantalla !== 'mapa' && (alPlan || !directo)) m.pausar(); return m });
const dibujarCarga = () => new Promise(r => { const t0 = performance.now(); let ant = t0; const paso = t => { const dt = Math.min(.1, (t - ant) / 1000); ant = t; const tope = quieto || foto ? 1 : Math.min(1, (t - t0) / 1500); visto += Math.max(0, Math.min(real, tope) - visto) * (1 - Math.exp(-dt * 9)); if (real >= 1 && tope >= 1 && visto > .994) visto = 1; lCarga.poner(visto); $('carga').setAttribute('aria-valuenow', Math.round(visto * 100)); visto < 1 ? requestAnimationFrame(paso) : r() }; requestAnimationFrame(paso) });

const sin3D = !document.createElement('canvas').getContext('webgl2'); document.documentElement.classList.toggle('sin3d', sin3D); let pantalla = 'intro'; const barraLista = import('./destino.js').catch(e => (console.warn(e), null));
const abrirMapa = async () => { mapa?.seguir(); $('carga').classList.remove('ab'); frente.color(PAPEL2); frente.poner(0, 1); pantalla = 'mapa'; await destapar(1000); frente.color(PAPEL); if (!foto) mapa?.M && $('lienzo').focus({ preventScroll: true }) };
const terminarCarga = async () => { await dibujarCarga(); await cargaMapa; await espera(quieto ? 0 : 260) };
const empezar = async () => {      // siempre en silencio: el sonido se prende solo desde el botón Sonido
  if (pantalla !== 'intro') return; pantalla = 'carga'; intro.salir(); frente.color(PAPEL2); await tapar(950); intro.quitar(); frente.poner(0); $('carga').classList.remove('entraC'); void $('carga').offsetWidth; $('carga').classList.add('entraC');
  await terminarCarga(); await abrirMapa();
};
const intro = directo ? null : crearIntro($('intro'), R, quieto); if (intro) { $('empezar').onclick = empezar; $('soloDatos').onclick = () => { if (pantalla !== 'intro') return; pantalla = 'carga'; $('carga').classList.remove('ab'); intro.salir(); S.abrir('dias'); setTimeout(() => intro.quitar(), 500) } }

// --- transición: del mapa a un destino y entre destinos
const lTrans = lineaRuta($('lTrans'), R, { paradas: ['sma', 'falkner', 'traful', 'angostura', 'catedral', 'bariloche'] }), av = k => k === 'ba' ? 0 : lTrans.en(k === 'frey' ? 'catedral' : k); let ocupada = false, actual = null, D = null;
const deAtras = {}, retratoAtras = pie => { const M = mapa?.M; if (!M) return; const k = pie === 'ba' ? 'avion' : pie ? 'pie' : M.autoActual(); $('autoAtras').replaceWith(Object.assign(deAtras[k] ||= M.retrato(k, 760, 640, Math.PI / 2, pie === 'ba' ? [1.9, 21, .56, 5.6] : pie ? [1.7, 21, .92, 6.0] : [1.5, 21, .74, 5.6]), { id: 'autoAtras' })) };
// asfalto: un óvalo que se funde en el papel, con la línea amarilla que pasa por debajo del auto
const asfalto = (() => {
  const c = $('asfalto'), x = c.getContext('2d'), W = c.width = 1040, H = c.height = 300, base = document.createElement('canvas'); base.width = W; base.height = H; const b = base.getContext('2d'), d = b.createImageData(W, H), hz = 46;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i - W / 2) / (W / 2), v = (j - hz) / (H - hz), arriba = lim01((j - hz + 26 * (1 - u * u) - 4) / 15), r = Math.hypot(u * 1.02, Math.max(0, v) * 1.12), n = Math.random(), a = arriba * Math.pow(lim01((1 - r) / .74), 1.25) * (.90 + n * .2), g = 84 + (n - .5) * 46 + (1 - v) * -14, o = (j * W + i) * 4; const s = Math.max(0, 1 - Math.hypot(u / .40, (j - hz - 12) / 34)); d.data[o] = g * (1 - s * .75) + 4; d.data[o + 1] = g * .93 * (1 - s * .75); d.data[o + 2] = g * .95 * (1 - s * .72) + 3; d.data[o + 3] = Math.min(255, a * 268) }
  b.putImageData(d, 0, 0); let vivo = 0, f = 0, sinRaya = 0; const pinta = () => { x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0); if (sinRaya) return; for (let i = 0; i < 5; i++) { const z = k => { const q = lim01(k); return hz + 12 + Math.pow(q, 1.9) * (H - hz - 30) }, t = ((i + f) % 5) / 4.2, y0 = z(t), y1 = z(t + .115), an = y => 11 + (y - hz) * .115; if (t > .9) continue; x.globalAlpha = lim01(t * 9) * lim01((.92 - t) * 3.4); x.fillStyle = '#f1cf7c'; x.beginPath(); x.moveTo(W / 2 - an(y0), y0); x.lineTo(W / 2 + an(y0), y0); x.lineTo(W / 2 + an(y1), y1); x.lineTo(W / 2 - an(y1), y1); x.fill() } x.globalAlpha = 1 };
  return { andar(pie) { sinRaya = pie; vivo = 1; let a = performance.now(); const paso = t => { f = (f + (quieto || foto ? 0 : (t - a) / 340)) % 5; a = t; pinta(); vivo && !quieto && !foto && requestAnimationFrame(paso) }; f = .35; pinta(); requestAnimationFrame(paso) }, parar() { vivo = 0 } };
})();
export async function transicion(k, cambiar, corta) {   // corta: desde el menú, para llegar rápido
  if (ocupada) return; ocupada = true; const i = RECORRIDO.indexOf(k), d = DESTINOS[k], T = $('trans'), de = actual ? av(actual) : i ? av(RECORRIDO[i - 1]) : 0, a = av(k); pedirMapa(); const tipo = k === 'ba' ? 'ba' : d.aPie; if (mapa) retratoAtras(tipo); else { $('autoAtras').width = 1; cargaMapa.then(() => retratoAtras(tipo)) } asfalto.andar(d.aPie); $('tNum').innerHTML = i ? i : AVION; $('tNom').textContent = d.completo || d.nombre.join(' '); lTrans.poner(de); T.classList.remove('viva', 'chau');
  await espera(quieto || corta ? 0 : 420); await tapar(corta ? 600 : 900); mapa?.pausar(); T.classList.add('ab'); frente.poner(0); void T.offsetWidth; T.classList.add('viva'); const t0 = performance.now(), listo = cambiar(); await espera(quieto ? 0 : 300); await Promise.all([listo, animar(corta ? 700 : 1500, f => lTrans.poner(de + (a - de) * f))]); await espera(quieto ? 200 : Math.max(corta ? 0 : 250, (corta ? 900 : 2300) - (performance.now() - t0)));
  T.classList.add('chau'); await espera(quieto ? 0 : 300); frente.poner(0, 1); T.classList.remove('ab', 'viva', 'chau'); asfalto.parar(); actual = k; await destapar(corta ? 650 : 950); ocupada = false;
}
async function irA(k, corta) {
  const m = await barraLista; if (!m) return avisar('No se pudo abrir el destino'); D ||= m.crearDestino({ raiz: $('destino'), R, conseguir, contar, volver, ir, abrirMini, quieto, foto, abrirLugar: k => FI.abrir(k) }); if (ocupada) return;
  await transicion(k, async () => { dejarMini(); await D.preparar(k); $('destino').classList.add('ab'); pantalla = 'destino' }, corta === true); poner('#' + HASH[k]); D.entrar();
}
const HASH = { ba: 'buenos-aires', sma: 'san-martin', falkner: 'lago-falkner', traful: 'villa-traful', angostura: 'la-angostura', frey: 'refugio-frey', bariloche: 'bariloche' }, deHash = h => Object.keys(HASH).find(k => HASH[k] === h), poner = h => { if (location.hash !== h) history.replaceState(null, '', h) };
async function volver(k = actual) {   // del destino al mapa
  if (ocupada) return; ocupada = true; await tapar(700); dejarMini(); D?.salir(); $('destino').classList.remove('ab'); pedirMapa(); await cargaMapa; mapa?.seguir(); if (mapa && k) { mapa.M.saltar(mapa.M.cerca(k === 'frey' ? 'catedral' : k === 'ba' ? 'chapelco' : k)); } pantalla = 'mapa'; poner('#mapa'); await espera(80); frente.poner(0, 1); await destapar(900); ocupada = false;
}
const ir = k => irA(k);
let mini = null, miniDe = ''; const dejarMini = () => { if (pantalla !== 'mini') return; mini?.salir(); $('mini3d').classList.remove('ab') }; async function abrirMini(k) {
  if (ocupada || DESTINOS[k].dePaso) return; ocupada = true; await tapar(800); D?.pausar(); $('mini3d').classList.add('ab'); $('mini3d').querySelector('#miniCarga') || $('mini3d').insertAdjacentHTML('afterbegin', '<p id="miniCarga">Armando el tramo</p>'); $('miniCarga').hidden = false; frente.poner(0, 1);
  try { const m = await import('./miniatura.js'); const id = k + (DESTINOS[k].aPie ? '' : mapa?.M.autoActual()); if (miniDe !== id) { mini?.cerrar(); mini = null; miniDe = '' } if (!mini) $('miniCarga').hidden = false; mini ||= await m.crearMiniatura({ raiz: $('mini3d'), k, auto: mapa?.M.autoActual() || 'cronos', cerrar: cerrarMini, quieto, foto, dpr: +Q.get('dpr') || 0 }); miniDe = id } catch (e) { console.warn(e); await tapar(400); $('mini3d').classList.remove('ab'); D?.seguir(); frente.poner(0, 1); await destapar(700); ocupada = false; return avisar('Este equipo no puede mostrar el 3D') } mini.entrar(); $('miniCarga').hidden = true; pantalla = 'mini'; poner('#' + HASH[k] + '/3d'); await destapar(900); ocupada = false;
}
async function cerrarMini() { if (ocupada) return; ocupada = true; await tapar(700); mini.salir(); $('mini3d').classList.remove('ab'); D?.seguir(); pantalla = 'destino'; poner('#' + HASH[actual]); frente.poner(0, 1); await destapar(800); ocupada = false }

// --- ficha de un lugar: se abre sobre el mapa o sobre el destino
const FI = crearFicha({ raiz: $('ficha'), alCerrar: () => { if (pantalla === 'mapa') { poner('#mapa'); if (!S.abierta) mapa?.seguir() } }, verDia: f => { FI.cerrar(); S.abrir('dias', f) }, irDestino: k => { FI.cerrar(); if (pantalla === 'destino' && actual === k) return D.rollo.scrollTo({ top: 0, behavior: 'smooth' }); saltarA(k) }, verMapa: async k => { FI.cerrar(); if (S.abierta) S.cerrar(true); if (pantalla === 'destino') await volver(); mapa?.verLugar(k, false) }, enMapa: () => pantalla === 'mapa' && !!mapa });

// --- lista de destinos: versión liviana, para quien quiere el dato
function abrirDestinos() { const p = $('destinos'); barraLista.then(m => { m.listaDestinos(p.querySelector('.fichas'), { parches, ir: k => { cerrarDestinos(1); irA(k) } }); p.classList.add('ab', 'viva'); p.querySelector('.cerrar').focus() }) }
function cerrarDestinos(va) { if (va !== 1 && pantalla === 'carga' && !S.abierta) S.abrir('dias'); $('destinos').classList.remove('viva'); setTimeout(() => $('destinos').classList.remove('ab'), 420) }
$('bDestinos').onclick = () => $('destinos').classList.contains('viva') ? cerrarDestinos() : abrirDestinos(); $('destinos').querySelector('.cerrar').onclick = cerrarDestinos; document.querySelector('.barra .contador').onclick = abrirDestinos; addEventListener('keydown', e => { if (e.key === 'Escape' && $('destinos').classList.contains('viva')) cerrarDestinos() });
const alMapa = e => { e.preventDefault(); if ($('destinos').classList.contains('viva')) { cerrarDestinos(1); if (pantalla === 'mapa' && !S.abierta) return } if (S.abierta) { const p = pantalla; S.cerrar(); if (p === 'carga' || p === 'mapa') return } if (pantalla === 'destino') volver(); else if (pantalla === 'mini') volver(); else mapa?.verTodo() }; document.querySelector('.marca').onclick = $('verTodo').onclick = alMapa;

// salta a un destino desde cualquier pantalla
async function saltarA(k) { S.cerrar(true); if ($('destinos').classList.contains('viva')) cerrarDestinos(1); if (actual === k && pantalla === 'mini') return cerrarMini(); if (actual === k && pantalla === 'destino') { D?.rollo?.scrollTo({ top: 0 }); return poner('#' + HASH[k]) } irA(k, true) }
crearGuia({ marco: document.querySelector('.marco'), alMapa, irDestino: saltarA, irPlan: k => { if ($('destinos').classList.contains('viva')) cerrarDestinos(1); S.abrir(k) }, donde: () => [pantalla === 'destino' || pantalla === 'mini' ? actual : '', S.abierta || ''] });

// --- el plan en texto: se abre al instante, aunque el mapa 3D todavía se esté bajando
const S = crearSecciones({ raiz: $('secc'), irDestino: saltarA, alCerrar: () => { if (pantalla === 'carga') trasPlan(); else poner(pantalla === 'mapa' ? '#mapa' : '#' + HASH[actual] + (pantalla === 'mini' ? '/3d' : '')) } });
let tras = null; const trasPlan = () => tras ||= (async () => { pedirMapa(); poner('#mapa'); $('carga').classList.add('ab', 'entraC'); await terminarCarga(); await abrirMapa() })();
document.querySelectorAll('.lista a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('viaje').classList.remove('ab'); $('bViaje').setAttribute('aria-expanded', false); if ($('destinos').classList.contains('viva')) cerrarDestinos(); S.abrir(a.hash.slice(1)) }));
$('autos').addEventListener('click', e => { if (e.target.closest('a')) { e.preventDefault(); S.abrir('autos') } }); $('bDestinos').addEventListener('click', () => S.cerrar(true)); document.querySelector('.barra .contador').addEventListener('click', () => S.cerrar(true));
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (SECC[k] || ALIAS[k]) S.abrir(k) });

// --- links directos: #mapa, #destinos, #la-angostura, #la-angostura/3d
if (alPlan) { pantalla = 'carga'; S.abrir(destinoDe[0]) } else if (directo) { pantalla = 'carga'; await terminarCarga(); const kd = deHash(destinoDe[0]); if (kd) { const m = await barraLista; D = m.crearDestino({ raiz: $('destino'), R, conseguir, contar, volver, ir, abrirMini, quieto, foto, abrirLugar: k => FI.abrir(k) }); await D.preparar(kd); mapa?.pausar(); $('destino').classList.add('ab'); $('carga').classList.remove('ab'); actual = kd; pantalla = 'destino'; D.entrar(); if (destinoDe[1] === '3d') await abrirMini(kd) } else { const kl = Object.keys(HASH_L).find(k => HASH_L[k] === destinoDe[0]); if (kl && mapa) mapa.verLugar(kl, false); await abrirMapa(); if (destinoDe[0] === 'destinos') abrirDestinos(); if (kl) mapa ? mapa.verLugar(kl) : FI.abrir(kl) } }
Object.assign(window, { VIAJE_UI: { ir: irA, volver, abrirMini, empezar, frente, get pantalla() { return pantalla }, get mini() { return mini }, get destino() { return D } }, M: mapa?.M }); cargaMapa.then(m => { window.M = m?.M; window.listo = 1 });

// --- sin conexión: guarda la web completa en el teléfono y avisa cuándo termina
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !Q.has('nosw') && !foto) {
  navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.tipo !== 'guardado') return; S.guardado(d.faltan ? `Guardando para usar sin señal: ${d.listos} de ${d.total}` : 'Todo guardado en este teléfono para usar sin señal ✓') });
  // versión nueva: ya está bajada entera. Se activa si todavía no se tocó nada, o al volver después de más de 10 minutos
  const sw = navigator.serviceWorker, habia = !!sw.controller; let toco = false, cambia = false, desde = 0; for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, () => toco = true, { once: true, capture: true });
  const pasar = r => { if (!r.waiting || !habia) return; cambia = true; r.waiting.postMessage({ tipo: 'activar' }) }, nueva = r => toco || pasar(r);
  sw.addEventListener('controllerchange', () => { if (!cambia) return; try { sessionStorage.sinInicio = 1 } catch { } location.reload() });
  sw.getRegistration().then(r => { if (!r) return; nueva(r); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => w.state === 'installed' && nueva(r)) }); document.addEventListener('visibilitychange', () => { if (document.hidden) desde = Date.now(); else { if (desde && Date.now() - desde > 6e5) pasar(r); r.update().catch(() => { }) } }) });
  const pedir = () => navigator.serviceWorker.ready.then(r => r.active?.postMessage({ tipo: 'guardar' }));
  (alPlan ? espera(1500) : cargaMapa).finally(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(pedir).catch(() => { })); navigator.serviceWorker.addEventListener('controllerchange', pedir); addEventListener('online', pedir);
}
