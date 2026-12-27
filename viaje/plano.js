/* Mapa plano (data/mapa.svg, de tools/mapa.py) con zoom por GPU en dos capas: A, el mapa completo; B, la vista actual con detalle fino. */
const sinMov = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export async function montarPlano(caja) { const r = await fetch('data/mapa.svg'); if (!r.ok) throw r.status; const t = await r.text(); caja.querySelector('.mapa-svg').removeAttribute('aria-busy'); mapaZoom(caja, t) }
function mapaZoom(fig, txt) {
  const box = fig.querySelector('.mapa-svg');
  try {
    box.innerHTML = '<div class="mv-capa mv-a"></div><div class="mv-capa mv-b" aria-hidden="true"></div>' +
      '<div class="mapa-zoom"><button type="button" data-z="in" aria-label="Acercar">+</button><button type="button" data-z="out" aria-label="Alejar">−</button><button type="button" data-z="gen" aria-label="Vista general" title="Vista general"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/></svg></button></div>';
    const A = box.querySelector('.mv-a'), B = box.querySelector('.mv-b');
    A.innerHTML = txt; B.innerHTML = txt.replace(/<title[^>]*>[\s\S]*?<\/title>/, '').replace(' role="img" aria-labelledby="mv-t"', ' aria-hidden="true"');
    const sa = A.querySelector('svg'), sb = B.querySelector('svg');
    sa.querySelectorAll('.capa-det,.g-det,.mv-fino,.mv-papel').forEach(e => e.remove()); sb.querySelectorAll('.mv-papel').forEach(e => e.remove());
    const Z0 = sa.getAttribute('viewBox').split(' ').map(Number), Z1 = sa.dataset.zoom.split(' ').map(Number), ARS = Z0[3] / Z0[2], M = 0.5, WMIN = Z1[2] / 3;
    for (const v of [sa, sb]) v.setAttribute('preserveAspectRatio', 'none');
    const kA = [...sa.querySelectorAll('.k')].map(g => [g, +g.dataset.x, +g.dataset.y]), kB = [...sb.querySelectorAll('.k')].map(g => [g, +g.dataset.x, +g.dataset.y]);
    const gen = sb.querySelector('.capa-gen'), det = sb.querySelector('.capa-det'), gg = [...sb.querySelectorAll('.g-gen')], gd = [...sb.querySelectorAll('.g-det')];
    const bR = fig.querySelector('[data-ir="ruta"]'), bG = fig.querySelector('[data-ir="general"]'), zIn = box.querySelector('[data-z="in"]'), zOut = box.querySelector('[data-z="out"]'), zGen = box.querySelector('[data-z="gen"]');
    const cl = (v, a, b) => Math.min(b, Math.max(a, v)), ba = kA.find(k => /Buenos Aires/.test(k[0].textContent));
    let W = 600, H = 600 * ARS, AR = ARS, WMAX = Z0[2], vb = Z0.slice(), vc = null, anim = 0, raf = 0, ct = 0, home = Z0.slice();
    // límites con zoom de detalle: la zona del viaje con margen (no se pierde el mapa de vista)
    const ZB = [Z1[0] - Z1[2] * 0.6, Z1[1] - Z1[3] * 0.35, Z1[2] * 2.2, Z1[3] * 1.7];
    const eje = (p, s, a, b, tot) => cl(s <= b - a ? cl(p, a, b - s) : (a + b - s) / 2, 0, Math.max(0, tot - s));
    const fix = v => {
      v[2] = cl(v[2], Math.min(WMIN, WMAX), WMAX); v[3] = v[2] * AR;
      const t = cl((W / v[2] - 2.2) / 1.4, 0, 1), L = (a, b) => a + (b - a) * t;
      v[0] = eje(v[0], v[2], L(0, ZB[0]), L(Z0[2], ZB[0] + ZB[2]), Z0[2]);
      v[1] = eje(v[1], v[3], L(0, ZB[1]), L(Z0[3], ZB[1] + ZB[3]), Z0[3]); return v;
    };
    const encuadre = r => { const w = cl(Math.max(r[2], r[3] / AR) * 1.04, WMIN, WMAX); return [r[0] + r[2] / 2 - w / 2, r[1] + r[3] / 2 - w * AR / 2, w, w * AR] };
    function medir() {
      W = box.clientWidth || 600; H = box.clientHeight || W * ARS; AR = H / W; WMAX = Math.min(Z0[2], Z0[3] / AR);
      A.style.height = (W * ARS).toFixed(1) + 'px';
      // vista general: todo el mapa si la caja es vertical; si es apaisada, la franja de ancho completo que va de Buenos Aires a la zona del viaje
      const h = WMAX * AR, arriba = (ba ? ba[2] : 100) - 30, abajo = Z1[1] + Z1[3] + 26;   // de Buenos Aires al final de la ruta
      home = [(Z0[2] - WMAX) / 2, cl(h >= abajo - arriba ? arriba - (h - (abajo - arriba)) / 2 : abajo - h, 0, Math.max(0, Z0[3] - h)), WMAX, h];
    }
    const zoomed = () => vb[2] < home[2] * 0.98;
    const labels = (ks, w) => { const u = (w / W * (W < 500 ? 0.8 : 1)).toFixed(5); for (const [g, x, y] of ks) g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + u + ')') };
    function render() {
      fix(vb); const k = W / vb[2];
      A.style.transform = 'translate3d(' + (-vb[0] * k).toFixed(2) + 'px,' + (-vb[1] * k).toFixed(2) + 'px,0) scale(' + (Z0[2] / vb[2]).toFixed(5) + ')';
      if (vc) B.style.transform = 'translate3d(' + ((vc[0] - M * vc[2] - vb[0]) * k).toFixed(2) + 'px,' + ((vc[1] - M * vc[3] - vb[1]) * k).toFixed(2) + 'px,0) scale(' + (vc[2] / vb[2]).toFixed(5) + ')';
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render() }) };
    // al terminar el gesto: la capa B se redibuja nítida para la vista actual. El detalle aparece según los píxeles por unidad de mapa.
    function commit(to) {
      const v = fix((to || vb).slice()), ppu = W / v[2];   // píxeles de pantalla por unidad del mapa
      if (ppu < 0.63) { vc = null; B.style.visibility = 'hidden' }
      else {
        vc = v; sb.setAttribute('viewBox', [v[0] - M * v[2], v[1] - M * v[3], (1 + 2 * M) * v[2], (1 + 2 * M) * v[3]].map(x => x.toFixed(4)).join(' ')); labels(kB, v[2]);
        const t = cl((ppu - 2.2) / 1.4, 0, 1); gen.style.opacity = 1 - t; gg.forEach(g => g.style.opacity = 1 - t); det.style.opacity = t; gd.forEach(g => g.style.opacity = t); det.style.visibility = t < 0.02 ? 'hidden' : 'visible';
        B.style.visibility = 'visible';
      }
      const zm = zoomed(); box.classList.toggle('zoom', zm); box.dataset.vista = vb.map(x => x.toFixed(2)).join(' ');
      bR.disabled = vb[2] <= encuadre(Z1)[2] * 1.05; bG.disabled = zGen.disabled = zOut.disabled = !zm; zIn.disabled = vb[2] <= WMIN * 1.01; render(); gpu(false);
    }
    // durante el gesto la capa B va por GPU sin redibujarse; al terminar se redibuja nítida a su escala final
    const gpu = on => { B.style.willChange = on ? 'transform' : 'auto' };
    const later = () => { clearTimeout(ct); ct = setTimeout(() => commit(), 140) };
    function ir(to) {
      cancelAnimationFrame(anim); clearTimeout(ct); to = fix(to.slice()); const from = vb.slice();
      commit(to); gpu(true);
      if (sinMov()) { vb = to; commit(); return }
      const t0 = performance.now(), D = 750;
      const step = now => { const k = cl((now - t0) / D, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const w = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * e), f = Math.abs(from[2] - to[2]) < 1e-6 ? e : (from[2] - w) / (from[2] - to[2]);
        vb = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, w, w * AR]; render(); if (k < 1) anim = requestAnimationFrame(step); else commit() };
      anim = requestAnimationFrame(step);
    }
    const around = f => { const w = cl(vb[2] / f, WMIN, WMAX); return [vb[0] + vb[2] / 2 - w / 2, vb[1] + vb[3] / 2 - w * AR / 2, w, w * AR] };
    bR.onclick = () => ir(encuadre(Z1)); bG.onclick = zGen.onclick = () => ir(home); zIn.onclick = () => ir(around(2)); zOut.onclick = () => ir(around(0.5));
    let rect = null;
    function zoomAt(f, px, py) { const fx = (px - rect.left) / rect.width, fy = (py - rect.top) / rect.height, ux = vb[0] + fx * vb[2], uy = vb[1] + fy * vb[3], w = cl(vb[2] / f, WMIN, WMAX); vb = [ux - fx * w, uy - fy * w * AR, w, w * AR] }
    const pan = (dx, dy) => { vb[0] -= dx / rect.width * vb[2]; vb[1] -= dy / rect.height * vb[3] };
    const stop = () => { cancelAnimationFrame(anim); clearTimeout(ct); gpu(true) };
    // táctil: un dedo mueve la página (o el mapa si hay zoom); dos dedos, pellizco
    let last = null, panOK = false;
    box.addEventListener('touchstart', e => { stop(); rect = box.getBoundingClientRect(); last = null; if (e.touches.length === 1) panOK = zoomed() }, { passive: true });
    box.addEventListener('touchmove', e => { const T = e.touches;
      if (T.length >= 2) { e.preventDefault(); const a = T[0], b = T[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2;
        if (last && last.n === 2) { zoomAt(d / last.d, cx, cy); pan(cx - last.cx, cy - last.cy); fix(vb); req() } last = { n: 2, d, cx, cy } }
      else if (T.length === 1 && panOK) { e.preventDefault(); const a = T[0]; if (last && last.n === 1) { pan(a.clientX - last.cx, a.clientY - last.cy); fix(vb); req() } last = { n: 1, cx: a.clientX, cy: a.clientY } }
    }, { passive: false });
    const tend = e => { last = null; if (e.touches.length === 1) panOK = zoomed(); if (!e.touches.length) later() };
    box.addEventListener('touchend', tend); box.addEventListener('touchcancel', tend);
    // mouse y teclado
    let drag = null;
    box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0 || !zoomed() || e.target.closest('button')) return; stop(); rect = box.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); box.classList.add('arrastre') });
    box.addEventListener('pointermove', e => { if (!drag) return; pan(e.clientX - drag.x, e.clientY - drag.y); drag = { x: e.clientX, y: e.clientY }; fix(vb); req() });
    const mup = () => { if (!drag) return; drag = null; box.classList.remove('arrastre'); later() };
    box.addEventListener('pointerup', mup); box.addEventListener('pointercancel', mup);
    box.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey || zoomed())) return; e.preventDefault(); stop(); rect = box.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.002)), e.clientX, e.clientY); fix(vb); req(); later() }, { passive: false });
    box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Mapa de la ruta. Con el teclado: + y − para acercar y alejar, flechas para mover, 0 para la vista general.');
    box.addEventListener('keydown', e => { if (e.target !== box) return; const s = vb[2] * 0.2, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (m) { if (!zoomed()) return; vb[0] += m[0]; vb[1] += m[1]; fix(vb); req(); later() } else if (e.key === '+' || e.key === '=') ir(around(2)); else if (e.key === '-') ir(around(0.5)); else if (e.key === '0') ir(home); else return; e.preventDefault() });
    const hint = fig.querySelector('.mapa-hint'); if (hint) hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Dos dedos para acercar; con zoom, un dedo mueve el mapa.' : 'Ctrl + rueda o + y − para acercar; con zoom, arrastrá con el mouse.';
    medir(); vb = home.slice(); labels(kA, Z0[2]); commit();
    new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; if (!w || (Math.abs(w - W) < 1 && Math.abs(h - H) < 1)) return; stop(); medir(); vb = home.slice(); labels(kA, Z0[2]); commit() }).observe(box);
  } catch (e) { console.warn('Mapa', e); box.innerHTML = txt }
}
