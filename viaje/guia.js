// Botones Mapa y Menú, siempre en la barra de arriba, y el panel lateral para saltar a cualquier destino o al plan.
import { DESTINOS, RECORRIDO } from './datos.js';
import { AVION } from './util.js';
import { SECC } from './secciones.js';
export function crearGuia({ marco, alMapa, irDestino, irPlan, donde }) {
  const nav = document.createElement('nav'); nav.className = 'guia'; nav.setAttribute('aria-label', 'Navegación');
  nav.innerHTML = `<button class="g1"><svg viewBox="0 0 23 20" aria-hidden="true"><path d="M2 4.500 8 2.500l7 2 6-2v13l-6 2-7-2-6 2zM8 2.500v13M15 4.500v13"/></svg>Mapa</button><button class="g2" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 23 20" aria-hidden="true"><path d="M3 5h17M3 10h17M3 15h17"/></svg>Menú</button>`; marco.append(nav);
  const P = document.createElement('dialog'); P.className = 'lado'; P.setAttribute('aria-label', 'Menú');
  P.innerHTML = `<div class="lh"><button class="lm"><svg viewBox="0 0 23 20" aria-hidden="true"><path d="M2 4.500 8 2.500l7 2 6-2v13l-6 2-7-2-6 2zM8 2.500v13M15 4.500v13"/></svg>Mapa principal</button><button class="cerrar" aria-label="Cerrar el menú">×</button></div>
    <h2>Destinos</h2><ol>${RECORRIDO.map((k, i) => `<li><button data-k="${k}"><img src="mapa/fotos/${k}.webp" alt="" loading="lazy"><span><b>${DESTINOS[k].corto}</b>${DESTINOS[k].fechas}</span><i>${i || AVION}</i></button></li>`).join('')}</ol><h2>El viaje</h2><div class="lp">${Object.entries(SECC).map(([k, n]) => `<button data-p="${k}">${k === 'plano' ? 'Mapa plano' : n}</button>`).join('')}</div>`;
  document.body.append(P); const bN = nav.querySelector('.g2'); let t;
  const cerrar = () => { if (!P.classList.contains('ab')) return; P.classList.remove('ab'); bN.setAttribute('aria-expanded', false); clearTimeout(t); t = setTimeout(() => P.close(), 280) };
  const abrir = () => { clearTimeout(t); const [k, s] = donde(); P.querySelectorAll('[data-k],[data-p]').forEach(b => (b.dataset.k ? !s && b.dataset.k === k : b.dataset.p === s) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); P.showModal(); P.scrollTop = 0; void P.offsetWidth; P.classList.add('ab'); bN.setAttribute('aria-expanded', true) };
  bN.onclick = abrir; nav.querySelector('.g1').onclick = alMapa;
  P.addEventListener('click', e => { if (e.target === P) { const r = P.getBoundingClientRect(); if (e.clientX < r.left) cerrar(); return } const b = e.target.closest('button'); if (!b) return; cerrar(); if (b.className === 'lm') alMapa(e); else if (b.dataset.k) irDestino(b.dataset.k); else if (b.dataset.p) irPlan(b.dataset.p) });
  P.addEventListener('cancel', e => { e.preventDefault(); cerrar() }); P.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); cerrar() } });
  let x0 = 0, y0 = 0; P.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true }); P.addEventListener('touchend', e => { const d = e.changedTouches[0]; if (d.clientX - x0 > 60 && Math.abs(d.clientY - y0) < 50) cerrar() }, { passive: true });
  return { abrir, cerrar };
}
