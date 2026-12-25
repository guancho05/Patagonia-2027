// Intro: película del vuelo a Refugio Frey, título con la línea de ruta entretejida y la entrada al viaje.
export const NS = 'http://www.w3.org/2000/svg';
export const camino = (R, w, h, x0 = 0, y0 = 0, k = 1, desde = 0, hasta = 1e9) => R.linea.slice(desde, hasta + 1).map((p, i) => (i ? 'L' : 'M') + (x0 + p[0] * w).toFixed(1) + ' ' + (y0 + p[1] / R.alto * h * k).toFixed(1)).join('');
export function crearIntro(raiz, R, quieto) {
  const $ = q => raiz.querySelector(q), tit = $('.titulo'), chico = () => innerWidth <= 760; tit.innerHTML = [...'PATAGONIA'].map((l, i) => `<span style="transition-delay:${(.15 + i * .045).toFixed(2)}s">${l}</span>`).join('');
  const [atras, frente] = raiz.querySelectorAll('.linea'), delante = [1, 0, 1, 0, 0, 1, 0, 0, 1];           // letras por delante de las que pasa la línea
  const dibujar = () => {
    const W = raiz.clientWidth, H = raiz.clientHeight, b = tit.getBoundingClientRect(), cy = b.top + b.height / 2, alto = chico() ? H * .22 : H * .42, bajo = cy + b.height * .62, x0 = W * .035, w = W * .93, fin = R.paradas.catedral;
    // la ruta real: de Chapelco (izquierda) a Bariloche (derecha), prolongada hasta los bordes
    const L0 = R.linea.slice(0, fin + 1), n = L0.length - 1, my = Math.max(...L0.map(p => p[1])), P = L0.map((_, i) => { let x = 0, y = 0, t = 0; const m = Math.min(9, i, n - i); for (let j = -m; j <= m; j++) { const g = Math.exp(-j * j / 24); x += L0[i + j][0] * g; y += L0[i + j][1] * g; t += g } return [x0 + x / t * w, bajo - (my - y / t) / R.alto * alto] }), a = P[0], z = P[P.length - 1], d = `M-10 ${a[1] + 34}C${a[0] * .3} ${a[1] + 30} ${a[0] * .5} ${a[1] + 6} ${a[0]} ${a[1]}` + P.slice(1).map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + `C${z[0] + (W - z[0]) * .4} ${z[1] - 4} ${z[0] + (W - z[0]) * .6} ${z[1] - 26} ${W + 10} ${z[1] - 30}`;
    const cajas = [...tit.children].map(e => e.getBoundingClientRect()).map((r, i) => delante[i] ? `<rect x="${r.left}" y="${r.top - 4}" width="${r.width}" height="${r.height + 8}"/>` : '').join('');
    const mascara = `<mask id="mLinea" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path d="${d}" pathLength="1" style="fill:none;stroke:#fff;stroke-width:22" class="mL"/></mask>`, g = `<g mask="url(#mLinea)"><path class="s" d="${d}" transform="translate(-2.5 -6.5)"/><path class="r" d="${d}"/></g>`;
    for (const s of [atras, frente]) s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    atras.innerHTML = `<defs>${mascara}</defs>${g}`; frente.innerHTML = `<defs><clipPath id="cLetras">${cajas}</clipPath></defs><g clip-path="url(#cLetras)">${g}</g>`;
  };
  const v = $('video'); let t0;
  document.fonts.ready.then(() => { dibujar(); requestAnimationFrame(() => raiz.classList.add('viva')) }); let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(dibujar, 80) });
  // la foto se acerca despacio de fondo; la película aparece encima recién cuando está andando de verdad (iPhone la frena en modo de bajo consumo)
  const F = new AbortController(), oir = (o, n) => o.addEventListener(n, dale, { signal: F.signal, passive: true });
  function dale() { if (document.hidden || !v.paused || !v.isConnected) return; v.muted = true; v.play()?.catch(() => { }) }
  if (quieto || navigator.connection?.saveData) v.remove(); else {
    v.muted = v.defaultMuted = v.playsInline = true; for (const a of ['muted', 'playsinline', 'webkit-playsinline']) v.setAttribute(a, '');
    v.addEventListener('timeupdate', () => { if (v.currentTime > .05 && !v.paused) raiz.classList.add('anda') }); v.addEventListener('pause', () => setTimeout(dale, 300), { signal: F.signal });
    for (const n of ['loadeddata', 'canplay', 'canplaythrough']) oir(v, n); oir(document, 'visibilitychange'); oir(window, 'pageshow'); oir(window, 'focus'); for (const n of ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown']) oir(window, n);
    v.src = `viaje/pelicula/intro${chico() ? '-v' : ''}.mp4`; v.load(); dale();
  }
  return { salir() { raiz.classList.add('fuera') }, quitar() { F.abort(); v.pause?.(); v.removeAttribute('src'); v.load?.(); raiz.remove() } };
}
// Línea de la ruta con las paradas: la usan la carga y la transición. poner(0 a 1) dibuja el avance.
export function lineaRuta(svg, R0, { paradas = [], nombres = {}, margen = 14, extra = 0 } = {}) {
  const c0 = R0.paradas.sma, l0 = R0.linea.slice(c0), x0 = Math.min(...l0.map(p => p[0])), a0 = Math.max(...l0.map(p => p[0])) - x0, y0 = Math.min(...l0.map(p => p[1])), R = { alto: (Math.max(...l0.map(p => p[1])) - y0) / a0, linea: l0.map(p => [(p[0] - x0) / a0, (p[1] - y0) / a0]), paradas: Object.fromEntries(Object.entries(R0.paradas).map(([k, i]) => [k, Math.max(0, i - c0)])) };
  const W = 520, h = W * R.alto * .92, k = (W - margen * 2), d = R.linea.map((p, i) => (i ? 'L' : 'M') + (margen + p[0] * k).toFixed(1) + ' ' + (margen + p[1] / R.alto * h).toFixed(1)).join(''), ac = [0]; R.linea.forEach((p, i) => i && ac.push(ac[i - 1] + Math.hypot((p[0] - R.linea[i - 1][0]) * k, (p[1] - R.linea[i - 1][1]) / R.alto * h))); const L = ac[ac.length - 1];
  svg.setAttribute('viewBox', `0 0 ${W} ${h + margen * 2 + extra}`); svg.innerHTML = `<path class="base" d="${d}"/><path class="r" d="${d}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1"/>` + paradas.map(q => { const p = R.linea[R.paradas[q]], x = margen + p[0] * k, y = margen + p[1] / R.alto * h; return `<circle data-q="${q}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${paradas.length < 3 ? 7 : 5.5}"/>` }).join('');
  const r = svg.querySelector('.r'), en = q => ac[R.paradas[q]] / L; return { en, poner(f) { r.style.strokeDashoffset = 1 - f; svg.querySelectorAll('circle').forEach(c => c.classList.toggle('ok', f >= en(c.dataset.q) - .002)) } };
}
