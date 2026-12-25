// Fotos a pantalla completa. Cualquier elemento con data-grande="archivo" la abre; las que comparten data-galeria pasan juntas.
// Deslizar pasa de foto, pellizcar o doble toque agranda, deslizar hacia abajo, la X o Escape cierran. Si la grande no baja (sin señal), queda la chica.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let V, pista, cuenta, pie, L = [], i = 0, z = 1, x = 0, y = 0, dx = 0, dy = 0, origen = null;
const P = new Map(); let g = null, toque = null;
const foto = (n = i) => pista.children[n]?.querySelector('img');
const caja = () => { const f = foto(), W = V.clientWidth, H = V.clientHeight, r = f?.naturalWidth ? f.naturalWidth / f.naturalHeight : 1.5, w = Math.min(W, H * r); return { W, H, w, h: w / r } };
const pintar = suave => {
  const t = suave && !quieto ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none', f = foto(); V.classList.toggle('zoom', z > 1.01); pista.style.transition = t; pista.style.transform = `translate3d(calc(${-i * 100}% + ${dx - i * 24}px),0,0)`;
  if (f) { f.style.transition = t; f.style.transform = `translate3d(${x}px,${y + dy}px,0) scale(${z * (1 - Math.min(.18, Math.max(0, dy) / 1600))})` } V.style.setProperty('--fondo', 1 - Math.min(.75, Math.max(0, dy) / 420));
};
const tope = () => { const c = caja(), mx = Math.max(0, (c.w * z - c.W) / 2), my = Math.max(0, (c.h * z - c.H) / 2); x = lim(x, -mx, mx); y = lim(y, -my, my) };
// agranda dejando quieto el punto que se toca
const zoom = (n, px, py) => { const c = caja(), cx = px - c.W / 2, cy = py - c.H / 2; n = lim(n, 1, 5); x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; if (z <= 1.01) z = 1, x = y = 0 };
const cargar = n => { const q = L[n], f = foto(n); if (!q || !f || f.dataset.ya) return; f.dataset.ya = 1; if (q.chica) f.src = q.chica; if (q.grande === q.chica) return; const m = new Image(); m.referrerPolicy = 'no-referrer'; m.onload = () => { f.src = m.src }; m.src = q.grande };
const ir = (n, suave = true) => { const a = foto(); n = lim(n, 0, L.length - 1); if (n !== i && a) a.style.transform = ''; i = n; z = 1; x = y = dx = dy = 0; [i, i + 1, i - 1].forEach(cargar); cuenta.textContent = `${i + 1} / ${L.length}`; pie.textContent = L[i].pie; V.querySelector('.va').disabled = !i; V.querySelector('.vs').disabled = i === L.length - 1; pintar(suave) };
const cerrar = () => { if (V.open) V.close() };
function armar() {
  V = document.createElement('dialog'); V.className = 'visor'; V.setAttribute('aria-label', 'Fotos'); const ic = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
  V.innerHTML = `<div class="vp"></div><p class="vc" role="status"></p><p class="vt"></p><button class="vx" aria-label="Cerrar">${ic('M4 4l12 12M16 4 4 16')}</button><button class="va" aria-label="Foto anterior">${ic('M12.500 3.500 6 10l6.500 6.500')}</button><button class="vs" aria-label="Foto siguiente">${ic('M7.500 3.500 14 10l-6.500 6.500')}</button>`;
  document.body.append(V); pista = V.querySelector('.vp'); cuenta = V.querySelector('.vc'); pie = V.querySelector('.vt');
  V.querySelector('.vx').onclick = cerrar; V.querySelector('.va').onclick = () => ir(i - 1); V.querySelector('.vs').onclick = () => ir(i + 1);
  V.addEventListener('close', () => { P.clear(); g = null; pista.innerHTML = ''; const o = origen?.[i] || origen?.[0]; if (o) { const c = o.closest('.fotos,.fotos2'); if (c) c.scrollLeft += o.getBoundingClientRect().left - c.getBoundingClientRect().left; o.focus({ preventScroll: true }) } });
  V.addEventListener('keydown', e => { e.stopPropagation(); const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); ir(i + k) } else if (e.key === '+' || e.key === '-') { zoom(z * (e.key === '+' ? 1.5 : 1 / 1.5), V.clientWidth / 2, V.clientHeight / 2); tope(); pintar(true) } else if (e.key === 'Escape') { e.preventDefault(); cerrar() } });
  for (const t of ['gesturestart', 'gesturechange']) V.addEventListener(t, e => e.preventDefault());   // iPhone: que no agrande la página
  V.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) { zoom(z * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); tope(); pintar() } }, { passive: false });
  const nuevo = () => { const a = [...P.values()]; g = a.length > 1 ? { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2, z, dos: true } : a.length ? { x0: a[0].x, y0: a[0].y, px: x, py: y, eje: z > 1 ? 'mueve' : '', l: [[a[0].x, a[0].y, performance.now()]], pinzo: g?.dos || g?.pinzo } : null };
  V.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.button) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { V.setPointerCapture(e.pointerId) } catch { } if (P.size === 2) { dx = dy = 0 } nuevo() });
  V.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p || !g) return; p.x = e.clientX; p.y = e.clientY; const a = [...P.values()];
    if (g.dos) { const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2; zoom(g.z * d / g.d, mx, my); x += mx - g.mx; y += my - g.my; g.mx = mx; g.my = my; if (z === 1) x = y = 0; else tope(); return pintar() }
    const ux = p.x - g.x0, uy = p.y - g.y0; g.l.push([p.x, p.y, performance.now()]); if (g.l.length > 6) g.l.shift(); if (!g.eje && Math.hypot(ux, uy) > 8) g.eje = Math.abs(ux) > Math.abs(uy) ? 'pasa' : 'baja';
    if (g.eje === 'mueve') { x = g.px + ux; y = g.py + uy; tope() } else if (g.eje === 'pasa') dx = (ux > 0 && !i) || (ux < 0 && i === L.length - 1) ? ux * .3 : ux; else if (g.eje === 'baja') dy = uy > 0 ? uy : uy * .2; pintar();
  });
  const fin = e => {
    if (!P.delete(e.pointerId) || !g) return; if (P.size) return nuevo(); const q = g, a = q.l?.[0], t = performance.now(), dt = Math.max(16, a ? t - a[2] : 16), vx = a ? (e.clientX - a[0]) / dt : 0, vy = a ? (e.clientY - a[1]) / dt : 0; g = null;
    if (e.type === 'pointercancel' || q.dos) { dx = dy = 0; tope(); return pintar(true) }
    if (q.eje === 'pasa') { const W = V.clientWidth, s = Math.abs(dx) > W * .22 || (Math.abs(vx) > .35 && vx * dx > 0) ? -Math.sign(dx) : 0; return ir(i + s) }
    if (q.eje === 'baja') { if (dy > 110 || (vy > .55 && dy > 20)) return cerrar(); dy = 0; return pintar(true) }
    if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 10 && !q.pinzo) { if (toque && t - toque[2] < 320 && Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) < 36) { toque = null; zoom(z > 1 ? 1 : 2.6, e.clientX, e.clientY); tope(); pintar(true) } else toque = [e.clientX, e.clientY, t] }
  };
  V.addEventListener('pointerup', fin); V.addEventListener('pointercancel', fin); addEventListener('resize', () => V.open && (tope(), pintar()));
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-grande]'); if (!b) return; if (!V) armar(); const G = b.closest('[data-galeria]'), vistas = new Set();
  // data-lista: varias fotos detrás de un solo botón
  origen = b.dataset.lista ? [b] : [...(G ? G.querySelectorAll('[data-grande]') : [b])].filter(q => !vistas.has(q.dataset.grande) && vistas.add(q.dataset.grande));
  L = b.dataset.lista ? b.dataset.lista.split('|').map(u => ({ grande: u, chica: u, pie: '' })) : origen.map(q => { const m = q.querySelector('img'); return { grande: q.dataset.grande, chica: m?.currentSrc || m?.src, pie: q.dataset.pie || '' } });
  pista.innerHTML = L.map((q, n) => `<div><img alt="${q.pie || `Foto ${n + 1} de ${L.length}`}" draggable="false" referrerpolicy="no-referrer"></div>`).join(''); V.showModal(); ir(Math.max(0, L.findIndex(q => q.grande === b.dataset.grande)), false);
});
