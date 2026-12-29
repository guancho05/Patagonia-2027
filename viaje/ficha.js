// Ficha de un lugar: foto, día y hora, qué se hace, trayecto en auto y mapa de Google. En el celular ocupa la pantalla; en la computadora va al costado del mapa.
/* global DAYS */
import { LUGARES } from './lugares.js';
import { DESTINOS } from './datos.js';
import { qp } from './destino.js';
import { viajeAuto, afuera, noCortar } from './util.js';
const lugar = s => encodeURIComponent(s).replace(/%20/g, '+').replace(/%2C/g, ','), embed = (o, d) => 'https://www.google.com/maps/embed?origin=mfe&pb=!1m6!4m4!4m1!2s' + lugar(qp(o)) + '!4m1!2s' + lugar(qp(d)) + '!5e0!3m1!1ses!5m1!1ses', llegar = (o, d) => 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(qp(o)) + '&destination=' + encodeURIComponent(qp(d)) + '&travelmode=driving', link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${afuera(t)}</a>`;
export function crearFicha({ raiz, alCerrar, verDia, irDestino, verMapa, enMapa }) {
  let k = null, antes = null, t;
  // el mapa de Google se carga recién acá. Sin señal queda el aviso, y aparece solo cuando vuelve
  const ponerMapa = () => { const g = raiz.querySelector('.gm'), l = LUGARES[k]; if (!g || g.firstElementChild?.tagName === 'IFRAME') return; g.innerHTML = navigator.onLine === false ? '<p>Sin señal: el mapa de Google se ve cuando vuelva la conexión.</p>' : `<iframe src="${l.auto ? embed(l.auto.o, l.auto.d) : 'https://maps.google.com/maps?hl=es&z=12&output=embed&q=' + encodeURIComponent(l.donde)}" title="Mapa de Google: ${l.auto ? l.auto.o + ' a ' + l.auto.d : l.n}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>` };
  addEventListener('online', () => k && ponerMapa());
  const cerrar = () => { if (!k) return; k = null; raiz.classList.remove('ab'); clearTimeout(t); t = setTimeout(() => { raiz.hidden = true; raiz.innerHTML = '' }, 420); alCerrar(); antes?.isConnected && antes.focus({ preventScroll: true }) };
  const abrir = id => {
    const l = LUGARES[id], d = DESTINOS[l.base], x = l.dia && DAYS.find(q => q.d === l.dia), f = l.foto, c = f[2]; if (!k) antes = document.activeElement; k = id; clearTimeout(t);
    raiz.innerHTML = `<button class="fx" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button><div class="fr2" tabindex="-1">
      <figure><img src="mapa/fotos/${id}.webp" alt="${f[0]}"><figcaption>${f[1] ? '<b>Foto de referencia</b> ' : ''}<h2 id="fiN">${l.n}</h2></figcaption></figure>
      <div class="fc"><p class="fd">${x && !l.opcional ? `<b>${x.w} ${x.d}</b><span>${l.hora}</span>` : `<b class="op">${l.opcional}</b>`}</p><p class="ft">${l.texto}</p>
      ${l.aviso ? `<div class="fav"><p>${l.aviso.t}</p>${link(l.aviso.u, 'Fuente: ' + l.aviso.de)}</div>` : ''}
      ${l.horarios ? `<div class="fho"><h3>${l.horarios.t}</h3><dl>${l.horarios.f.map(h => `<div><dt>${h[0]}</dt><dd>${h[1]}</dd></div>`).join('')}</dl>${link(l.horarios.u, 'Fuente: ' + l.horarios.de)}</div>` : ''}
      ${l.autoTxt ? `<p class="fat">${l.autoTxt}</p>` : ''}${l.auto ? viajeAuto(l.auto, llegar) : `<p class="fsin">${l.sin}</p>`}${l.pie ? `<p class="fpie">${l.pie}</p>` : ''}<div class="gm"></div>${l.auto ? '' : link('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.donde), 'Abrir en Google Maps')}
      <div class="fb">${x ? `<button data-a="dia">Ver el día ${x.d}</button>` : ''}<button data-a="des">Ir a ${d.corto}</button>${enMapa() ? '' : '<button data-a="map">Ver en el mapa</button>'}</div>
      <p class="cre">Foto: <a href="${c.u}" target="_blank" rel="noopener">${c.n}${c.en ? ', en ' + c.en : ''}</a> (<a href="${c.lu}" target="_blank" rel="noopener">${c.l}</a>), recortada.${l.auto ? ' Tiempo y distancia: Google Maps, sin tráfico ni paradas.' : ''}</p></div></div>`;
    noCortar(raiz); raiz.hidden = false; void raiz.offsetWidth; raiz.classList.add('ab'); raiz.querySelector('.fx').focus({ preventScroll: true }); ponerMapa();
  };
  raiz.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'fx') cerrar(); else if (b.dataset.a === 'dia') verDia(LUGARES[k].dia); else if (b.dataset.a === 'des') irDestino(LUGARES[k].base); else if (b.dataset.a === 'map') verMapa(k) });
  addEventListener('keydown', e => { if (!k) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); cerrar() } else if (e.key === 'Tab') { const f = [...raiz.querySelectorAll('button,a,iframe')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus() } } }, true);
  return { abrir, cerrar, get abierta() { return k } };
}
