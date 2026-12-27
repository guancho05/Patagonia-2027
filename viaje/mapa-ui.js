// Interfaz del mapa: pines, postal, nombres, arrastre, autos y bucle de dibujo.
import { sonido } from './sonido.js';
import { medidor, ruedaAuto } from './util.js';
const $ = i => document.getElementById(i), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, chico = matchMedia('(max-width:760px)'), Q = new URLSearchParams(location.search);
// textos y fechas del brief y de js/datos.js
export const DEST = { sma: ['San Martín', '28 y 29/12'], falkner: ['Lago Falkner', '30 y 31/12'], traful: ['Villa Traful', '1 y 2/1'], angostura: ['La Angostura', '3 y 4/1'], frey: ['Refugio Frey', '5/1 · a pie desde Catedral'], bariloche: ['Bariloche', '6 al 10/1'] };
const DESV = { yuco: 'Playa Yuco', caleufu: 'Pozones del Caleufú', cfalkner: 'Cerro Falkner', sumergido: 'Bosque sumergido', belvedere: 'Filo del Belvedere', arrayanes: 'Bosque de Arrayanes', circuito: 'Circuito Chico', manso: 'Rafting en el Manso', otto: 'Cerro Otto' };
// día del plan en que se hace cada actividad
const DIA_DE = { yuco: '29/12', caleufu: '29/12', cfalkner: '31/12', sumergido: '2/1', belvedere: '4/1', arrayanes: '4/1', circuito: '7/1', manso: '8/1', otto: '9/1' };
const FOTO = { caleufu: 'yuco', belvedere: 'angostura', otto: 'bariloche' };   // sin foto propia todavía: se usa la de la zona
let tAviso; export const avisar = t => { $('aviso').textContent = t; $('aviso').classList.add('ab'); clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').classList.remove('ab'), 2800) };
document.querySelectorAll('[data-pronto]').forEach(b => b.onclick = () => avisar(b.dataset.pronto));
const abre = (b, p) => { const v = f => { b.setAttribute('aria-expanded', f); p.classList.toggle('ab', f) }; b.addEventListener('click', e => { e.stopPropagation(); v(b.getAttribute('aria-expanded') !== 'true') }); addEventListener('click', e => { if (!p.contains(e.target)) v(false) }); addEventListener('keydown', e => { if (e.key === 'Escape' && p.classList.contains('ab')) { v(false); b.focus() } }) };
abre($('bViaje'), $('viaje')); abre($('bAuto'), $('autos'));
const sin3d = () => { const s = $('sin3d'); s.hidden = false; s.innerHTML = '<img src="mapa/respaldo.jpg" alt="La ruta de San Martín a Bariloche sobre la maqueta"><ol>' + Object.values(DEST).map(d => `<li><b>${d[0]}</b> · ${d[1]}</li>`).join('') + '</ol>'; document.querySelectorAll('.ayuda,.cambiar,.sonido,#lienzo').forEach(e => e.style.display = 'none') };
export async function montarMapa({ alCargar = () => { }, destinoListo = () => false, alEntrar = () => { }, alDia = () => { } } = {}) {
let M; try { if (Q.has('sin3d')) throw 0; const { crearMapa } = await import('../mapa/mapa.js'); M = await crearMapa({ lienzo: $('lienzo'), base: 'mapa/datos/', destinos: Object.keys(DEST), desvios: Object.keys(DESV), alCargar, celular: chico.matches, quieto, calidad: +Q.get('dpr') || 0 }) } catch (e) { if (e) console.warn('Mapa 3D no disponible:', e.message); sin3d() }
if (!M) return null;
let andando = !Q.has('foto');
{
  // --- pines
  const bot = {}; for (const p of M.pines) { const b = document.createElement('button'); b.setAttribute('aria-label', p.chico ? `Actividad: ${DESV[p.id]}` : `Destino: ${DEST[p.id][0]}, ${DEST[p.id][1]}`); bot[p.id] = b; b._p = p }
  M.pines.slice().sort((a, b) => (a.chico - b.chico)).forEach(p => $('toques').append(bot[p.id]));
  const barra = () => $('lienzo').offsetTop; let activo = null, ult = {};
  const mostrar = id => { if (activo === id) return; activo = id; M.senalar(id); if (id && !$('ayuda').classList.contains('ya')) { $('ayuda').classList.add('ya'); setTimeout(medirFijos, 600) } const P = $('postal'); if (!id) { P.classList.remove('ab'); $('cursor').classList.remove('ab'); return }
    const d = DEST[id], n = d ? d[0] : DESV[id]; P.querySelector('img').src = `mapa/fotos/${FOTO[id] || id}.webp`; P.querySelector('i').textContent = d ? 'Destino' : 'Actividad'; const b = P.querySelector('b'); b.textContent = n; b.className = n.length > 15 ? 'muy' : n.length > 10 ? 'largo' : ''; P.querySelector('small').textContent = d ? d[1] : '';
    if (!chico.matches) { const o = ult[id], W = innerWidth, H = innerHeight; let x = o.x + 26, y = o.y + barra() - 118; if (x + 380 > W) x = o.x - 386; P.style.setProperty('--x', Math.max(20, x) + 'px'); P.style.setProperty('--y', Math.min(H - 275, Math.max(barra() + 34, y)) + 'px') }
    P.classList.add('ab') };
  const entrar = id => { $('ayuda').classList.add('ya'); setTimeout(medirFijos, 600); M.ir(M.cerca(id === 'frey' ? 'catedral' : id)); M.acercar(1); mostrar(null); if (destinoListo(id)) alEntrar(id); else if (DIA_DE[id]) alDia(DIA_DE[id]) };
  for (const id in bot) { const b = bot[id]; b.onpointerenter = e => { if (e.pointerType === 'mouse') { mostrar(id); $('cursor').classList.add('ab') } }; b.onpointerleave = e => { if (e.pointerType === 'mouse') mostrar(null) }; b.onfocus = () => b.matches(':focus-visible') && mostrar(id); b.onblur = () => activo === id && mostrar(null); b.onclick = e => { if (movio) return; if (e.pointerType === 'touch' && activo !== id) return mostrar(id); entrar(id) } }
  $('postal').onclick = () => activo && entrar(activo);
  addEventListener('pointermove', e => $('cursor').style.transform = `translate(${e.clientX}px,${e.clientY}px)`);
  // nombres junto a cada pin: prueba cuatro lugares y se queda con el primero que no choca con nada; cambia de lugar solo si hace falta
  const NOM = {}; for (const id in DEST) { const e = document.createElement('span'); e.className = 'nombre'; e.textContent = DEST[id][0]; e.setAttribute('aria-hidden', 'true'); $('toques').before(e); NOM[id] = { e, w: 0, h: 0, k: 0, dx: 0, dy: 0, on: false } }
  let fijos = [], nCuadro = 0; const medirFijos = () => { fijos = ['.ayuda:not(.ya)', '.sonido', '.cambiar .pildora'].flatMap(q => [...document.querySelectorAll(q)]).map(e => e.getBoundingClientRect()).map(b => [b.left - 4, b.top - 4, b.right + 4, b.bottom + 4]); for (const id in NOM) { NOM[id].w = NOM[id].e.offsetWidth; NOM[id].h = NOM[id].e.offsetHeight } }; document.fonts.ready.then(medirFijos); addEventListener('resize', () => setTimeout(medirFijos, 60));
  const nombres = ps => { if (nCuadro++ % 40 === 0) medirFijos(); const B = barra(), W = innerWidth, H = innerHeight - 6, cajas = fijos.slice(), a = M.est.auto, q = M.proy(a.x, M.alto(a.x, a.z) + 1, a.z), ra = 4.8 / M.kmPorPixel(), choca = (c, l) => l.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]); cajas.push([q[0] - ra * .72, q[1] + B - ra * .5, q[0] + ra * .72, q[1] + B + ra * .45]);
    for (const p of ps) if (p.y > 0) cajas.push([p.x - p.rx, p.y + B - p.r * .9, p.x + p.rx, p.y + B + p.r * 1.2]);
    for (const p of ps) { const n = NOM[p.id]; if (!n) continue; const x = p.x, y = p.y + B, r = p.r, q = p.rx + 4, L = [[q, -n.h / 2], [-q - n.w, -n.h / 2], [-n.w / 2, -r - n.h - 3], [q, r * .6], [-q - n.w, r * .6], [q, -r - n.h / 2], [-q - n.w, -r - n.h / 2], [-n.w / 2, r * 1.5 + 4]], c = k => [x + L[k][0], y + L[k][1], x + L[k][0] + n.w, y + L[k][1] + n.h], ok = k => { const b = c(k); return b[0] > 6 && b[2] < W - 6 && b[1] > B + 4 && b[3] < H && !choca(b, cajas) };
      const dentro = x > 4 && x < W - 4 && p.y > r * .5 && y < H; let k = dentro && ok(n.k) ? n.k : -1; if (dentro && k < 0) k = L.findIndex((_, i) => ok(i)); if (k >= 0) { n.k = k; cajas.push(c(k)); const s = quieto || !n.on ? 1 : .22; n.dx += (L[k][0] - n.dx) * s; n.dy += (L[k][1] - n.dy) * s; n.e.style.transform = `translate(${(x + n.dx).toFixed(1)}px,${(y + n.dy).toFixed(1)}px)` } const on = k >= 0 && activo !== p.id; if (on !== n.on) { n.on = on; n.e.classList.toggle('ab', on) } n.e.classList.toggle('llego', p.junto > .5) } };
  M.alCuadro(ps => { for (const p of ps) { ult[p.id] = p; const r = Math.max(p.r, chico.matches ? 22 : 16), s = bot[p.id].style; s.width = s.height = r * 2 + 'px'; s.transform = `translate(${(p.x - r).toFixed(1)}px,${(p.y + barra() - r).toFixed(1)}px)`; s.zIndex = 5; bot[p.id].style.visibility = p.y < 6 || p.x < -10 || p.x > innerWidth + 10 ? 'hidden' : '' } nombres(ps) });
  // --- arrastre: hacia la derecha se avanza de San Martín a Bariloche. El auto va pegado al gesto y, cuando para, frena enseguida; tocar la pantalla también lo frena
  let ag = null, movio = false; const dedo = medidor(), giro = ruedaAuto(), L = $('lienzo'), LARGO = M.andar.LARGO;
  const toma = e => { if (e.button) return; ag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; movio = false; dedo.cero(); M.frenar() };
  L.addEventListener('pointerdown', e => { toma(e); L.classList.add('agarra'); if (chico.matches) mostrar(null) }); $('toques').addEventListener('pointerdown', toma);
  addEventListener('pointermove', e => { if (!ag) return; if (!movio && Math.hypot(e.clientX - ag.x0, e.clientY - ag.y0) < 6) return; if (!movio) { movio = true; mostrar(null); $('ayuda').classList.add('ya'); setTimeout(medirFijos, 600) } const d = ((e.clientX - ag.x) - (e.clientY - ag.y) * .35) * M.kmPorPixel() / LARGO * 1.25; ag.x = e.clientX; ag.y = e.clientY; M.avanzar(d, dedo.suma(d)) });
  const suelta = () => { if (!ag) return; ag = null; L.classList.remove('agarra'); if (movio) M.frenar(); setTimeout(() => movio = false, 60) };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  // rueda: el auto avanza por la ruta. Con Ctrl (o pellizcando el panel táctil) se acerca o se aleja
  const rueda = e => { e.preventDefault(); if (e.ctrlKey || e.metaKey) return M.acercar(M.est.zoomMeta - e.deltaY * .006); if (activo) mostrar(null); if (!$('ayuda').classList.contains('ya')) { $('ayuda').classList.add('ya'); setTimeout(medirFijos, 600) } const g = giro(e); if (g) M.avanzar(g[0] / LARGO, g[1] / LARGO); else M.frenar(true) };
  for (const q of [L, $('toques'), $('ayuda'), $('postal')]) q.addEventListener('wheel', rueda, { passive: false });
  const FL = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }; let fle = null; const sueltaTecla = () => { if (fle) { fle = null; M.llevar(0) } }; L.addEventListener('keyup', e => e.key === fle && sueltaTecla()); L.addEventListener('blur', sueltaTecla);
  L.addEventListener('keydown', e => { const k = FL[e.key]; if (k) { e.preventDefault(); if (!e.repeat) { fle = e.key; M.llevar(k) } } else if (e.key === '+') M.acercar(1); else if (e.key === '-' || e.key === 'Escape') M.acercar(0) });
  const verTodo = () => { M.acercar(chico.matches ? 1 : 0); L.focus({ preventScroll: true }) };
  // --- autos
  const AU = { cronos: ['Fiat Cronos', 'USD 833'], basalt: ['Citroën Basalt', 'USD 903'] }, G = $('autos');
  for (const k in AU) { const b = document.createElement('button'); b.dataset.k = k; b.setAttribute('aria-pressed', k === 'cronos'); b.append(M.retrato(k, 320, 190)); b.insertAdjacentHTML('beforeend', `<strong>${AU[k][0]}</strong><span>${AU[k][1]} · 13 días</span>`); b.onclick = () => { M.cambiarAuto(k); G.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('fotoAuto').replaceChildren(M.retrato(k, 200, 150, .7)) }; G.append(b) }
  G.insertAdjacentHTML('beforeend', '<a href="#autos">Ver los autos</a>'); $('fotoAuto').append(M.retrato('cronos', 200, 150, .7));
  // --- miniatura animada de la ayuda
  const nC = quieto ? 1 : 14, cu = Array.from({ length: nC }, (_, i) => M.vistaChica(.30 + i * .007, 180, 180)), x = $('mini').getContext('2d'); let ic = 0; const pinta = () => { x.drawImage(cu[ic < nC ? ic : 2 * nC - 2 - ic], 0, 0); ic = (ic + 1) % Math.max(1, 2 * nC - 2) }; pinta(); if (!quieto) setInterval(pinta, 170);
  // --- bucle, con calidad que se adapta a los cuadros por segundo
  let ant = performance.now(), suma = 0, n = 0; window.FPS = 0; const fija = Q.has('dpr');
  const bucle = t => { const dt = Math.max(0, Math.min(.05, (t - ant) / 1000)); suma += t - ant; ant = t; if (++n === 60) { window.FPS = 60000 / suma; if (!fija && !document.hidden) { const q = M.calidad(); if (FPS < (chico.matches ? 29 : 50) && q > .75) M.calidad(Math.max(.75, q * .82)) } n = suma = 0 } sonido.motor(M.est.auto.v / 30); M.cuadro(dt); if (andando) requestAnimationFrame(bucle) };
  window.M = M; if (Q.has('foto')) { M.girarPines(.25); M.cuadro(.016) } else requestAnimationFrame(bucle);
  window.mostrar = mostrar;
  return { M, entrar, verTodo, pausar() { andando = false }, seguir() { if (andando || Q.has('foto')) return; andando = true; ant = performance.now(); n = suma = 0; requestAnimationFrame(bucle) } };
}
}
