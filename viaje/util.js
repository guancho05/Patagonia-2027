// Animaciones cortas por tiempo; con «reducir movimiento» quedan casi instantáneas.
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const espera = ms => new Promise(r => setTimeout(r, ms)), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), tramo = (p, a, b) => lim((p - a) / (b - a)), suave = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, sale = t => 1 - (1 - t) ** 3;
export const animar = (ms, f, curva = suave) => new Promise(r => { if (quieto) ms = Math.min(ms, 120); const t0 = performance.now(), paso = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); f(curva(k)); k < 1 ? requestAnimationFrame(paso) : r() }; requestAnimationFrame(paso) });
