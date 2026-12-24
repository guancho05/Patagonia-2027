// Movimiento del auto. Módulo puro (sin three.js): lo usan el mapa, la miniatura y la prueba tools/recorrido/medir-auto.mjs.
//  - trayectoria propia, más suave que la ruta dibujada, con vuelta en U (curvas de Dubins) cuando hay que cambiar de sentido;
//  - rumbo por dos ejes: el trasero y el delantero van apoyados sobre la curva;
//  - viajes con perfil de velocidad (aceleración y giro limitados); arrastre con velocidad máxima e inercia corta;
//  - todo avanza en pasos fijos de 1/240 s: da lo mismo a 30 que a 60 cuadros por segundo.
export const EJE = 3.1, TROCHA = 1.81, RADIO = .77;                 // medio entre ejes, media trocha y radio de rueda, en unidades del mapa
const DS = .15, RU = 5.8, GIRO = 95 * Math.PI / 180, PI2 = Math.PI * 2, LARGO_COLA = 14;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t) }, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), mod = a => ((a % PI2) + PI2) % PI2;

/* ---- curvas: listas de [x, z, t] ---- */
const remuestrear = (p, ds) => { const o = [p[0].slice()]; let r = ds; for (let i = 1; i < p.length; i++) { let a = p[i - 1], d = Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d < 1e-9) continue; let u = r; while (u <= d) { const k = u / d; o.push(a.map((v, j) => v + (p[i][j] - v) * k)); u += ds } r = u - d } return o };
function gauss(p, s, ds) {                                          // suaviza y conserva las puntas (relleno por reflexión)
  const w = s / ds, m = Math.ceil(w * 2.6), n = p.length - 1; if (n < 2 || m < 1) return p; const g = []; let t = 0; for (let j = -m; j <= m; j++) { const v = Math.exp(-.5 * (j / w) ** 2); g.push(v); t += v }
  const q = (i, c) => i < 0 ? 2 * p[0][c] - p[Math.min(n, -i)][c] : i > n ? 2 * p[n][c] - p[Math.max(0, 2 * n - i)][c] : p[i][c];
  return p.map((_, i) => { let x = 0, z = 0; for (let j = -m; j <= m; j++) { x += q(i + j, 0) * g[j + m]; z += q(i + j, 1) * g[j + m] } return [x / t, z / t, p[i][2]] });
}
function dubins(a, b, r) {                                          // a, b: [x, z, rumbo]; devuelve todas las combinaciones [largo, [tipo, largo]x3]
  const dx = b[0] - a[0], dz = b[1] - a[1], D = Math.hypot(dx, dz) / r, th = mod(Math.atan2(dz, dx)), A = mod(a[2] - th), B = mod(b[2] - th), sa = Math.sin(A), sb = Math.sin(B), ca = Math.cos(A), cb = Math.cos(B), cab = Math.cos(A - B), out = [];
  const suma = (tp, t, p, q) => out.push([(t + p + q) * r, [[tp[0], t], [tp[1], p], [tp[2], q]]]);
  let p2 = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (p2 >= 0) { const f = Math.atan2(cb - ca, D + sa - sb); suma('LSL', mod(-A + f), Math.sqrt(p2), mod(B - f)) }
  p2 = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (p2 >= 0) { const f = Math.atan2(ca - cb, D - sa + sb); suma('RSR', mod(A - f), Math.sqrt(p2), mod(-B + f)) }
  p2 = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (p2 >= 0) { const p = Math.sqrt(p2), f = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, p); suma('LSR', mod(-A + f), p, mod(-mod(B) + f)) }
  p2 = -2 + D * D + 2 * cab - 2 * D * (sa + sb); if (p2 >= 0) { const p = Math.sqrt(p2), f = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, p); suma('RSL', mod(A - f), p, mod(B - f)) }
  let c = (6 - D * D + 2 * cab + 2 * D * (sa - sb)) / 8; if (Math.abs(c) <= 1) { const p = mod(PI2 - Math.acos(c)), t = mod(A - Math.atan2(ca - cb, D - sa + sb) + p / 2); suma('RLR', t, p, mod(A - B - t + p)) }
  c = (6 - D * D + 2 * cab + 2 * D * (sb - sa)) / 8; if (Math.abs(c) <= 1) { const p = mod(PI2 - Math.acos(c)), t = mod(-A - Math.atan2(ca - cb, D + sa - sb) + p / 2); suma('LRL', t, p, mod(mod(B) - A - t + p)) }
  return out;
}
const trazarD = (a, tramos, r, t) => { let [x, z, h] = a; const o = [[x, z, t]]; for (const [k, l] of tramos) { const n = Math.max(1, Math.ceil(l * r / .2)), d = l / n, s = k === 'L' ? 1 : k === 'R' ? -1 : 0; for (let i = 0; i < n; i++) { if (s) { const c = 2 * r * Math.sin(d / 2); x += c * Math.cos(h + s * d / 2); z += c * Math.sin(h + s * d / 2); h += s * d } else { x += d * r * Math.cos(h); z += d * r * Math.sin(h) } o.push([x, z, t]) } } return o };

export function crearAndar({ ruta, agua = () => -9, sigma = 3.2 }) {
  // la ruta dibujada, cada 0,3 y con su avance (0 a 1) como tercera coordenada
  let ac = 0; const base = remuestrear(ruta.map((p, i) => { if (i) ac += Math.hypot(p[0] - ruta[i - 1][0], p[1] - ruta[i - 1][1]); return [p[0], p[1], ac] }), .3), LARGO = ac; base.forEach(p => p[2] /= LARGO);
  const N = base.length - 1, idx = t => lim(Math.round(t * N), 0, N);
  // puntas de los tramos de ida y vuelta (Traful, Catedral): la ruta vuelve sobre sí misma
  const puntas = []; for (let i = 14; i < N - 14; i++) { let k = 0; while (i - k - 1 >= 0 && i + k + 1 <= N && Math.hypot(base[i - k - 1][0] - base[i + k + 1][0], base[i - k - 1][1] - base[i + k + 1][1]) < .75) k++; if (k > 14 && (!puntas.length || i - puntas[puntas.length - 1].i > 30)) puntas.push({ i, k }); else if (k > 14 && k > puntas[puntas.length - 1].k) puntas[puntas.length - 1] = { i, k } }

  /* Curva suave entre dos avances. corta: en los viajes se saltean los desvíos de ida y vuelta que quedan en el medio */
  const tramos = (t0, t1, corta, sg) => {
    const f = t1 >= t0, a = idx(Math.min(t0, t1)), b = idx(Math.max(t0, t1)); let S = [[]];
    for (let i = a; i <= b; i++) { const c = puntas.find(c => i > c.i - c.k && i < c.i + c.k); if (c && corta) { if (a < c.i - 8 && b > c.i + 8) { const k = Math.min(c.k, c.i - a, b - c.i); if (i >= c.i - k && i < c.i + k) { i = c.i + k; if (i > b) break } } } else if (c && i === c.i && i > a + 8 && i < b - 8) { S[S.length - 1].push(base[i]); S.push([]) } S[S.length - 1].push(base[i]) }
    if (!f) S = S.map(s => s.slice().reverse()).reverse();
    return S.filter(s => s.length > 1).map(s => gauss(s, sg, .3));
  };
  const rumboDe = (p, i) => { const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]) };
  // une una pose con una curva: prueba varios puntos de enganche y se queda con el giro más corto que no pise el agua
  const unir = (pose, c, t) => {
    let mejor = null; const n = c.length - 1, alin = Math.abs(ang(rumboDe(c, 0) - pose[2])), d0 = Math.hypot(c[0][0] - pose[0], c[0][1] - pose[1]);
    if (alin < .02 && d0 < .05) return c;
    for (const u of [3, 6, 9, 12, 15, 18, 22, 27, 33]) { const i = Math.min(n, Math.round(u / .3)); if (u > 3 && i >= n - 4) break; const q = [c[i][0], c[i][1], rumboDe(c, i)];
      for (const [l, tr] of dubins(pose, q, RU)) { const cu = trazarD(pose, tr, RU, 0), giro = tr.reduce((s, [k, v]) => s + (k === 'S' ? 0 : v), 0); let mojado = 0; for (let j = 0; j < cu.length; j += 4) if (agua(cu[j][0], cu[j][1]) > -.6) mojado++;
        const costo = giro / GIRO + (l - u) / 26 + mojado * .14; if (!mejor || costo < mejor.costo) mejor = { costo, cu, i } } }
    const m = mejor.cu.length - 1, te = c[mejor.i][2]; mejor.cu.forEach((p, j) => p[2] = t + (te - t) * j / m); return mejor.cu.concat(c.slice(mejor.i + 1));
  };

  /* Pista: curva lista para andar, con rumbo por dos ejes y velocidad máxima en cada punto */
  function pista(pts, firme = 0) {                                // firme: largo inicial que no se toca (ahí están apoyados los dos ejes)
    let p = remuestrear(pts, DS); const g = gauss(p, 2.1, DS), f0 = firme / DS; p = remuestrear(p.map((q, i) => { const k = suave((i - f0) / 22); return [q[0] + (g[i][0] - q[0]) * k, q[1] + (g[i][1] - q[1]) * k, q[2]] }), DS); const n = p.length - 1, m = Math.round(EJE / DS), r = new Float64Array(n + 1), w = new Float64Array(n + 1), v = new Float64Array(n + 1), ej = i => [p[Math.max(0, i - m)], p[Math.min(n, i + m)]], c = p.map((_, i) => { const [a, b] = ej(i); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
    // rumbo: la recta entre los dos ejes, corregida hacia donde de verdad se mueve el centro (así no patina en las contracurvas)
    for (let i = 0; i <= n; i++) { const [a, b] = ej(i), q = Math.atan2(b[1] - a[1], b[0] - a[0]), d = c[Math.max(0, i - 3)], f = c[Math.min(n, i + 3)]; r[i] = q + ang(Math.atan2(f[1] - d[1], f[0] - d[0]) - q) * .8; if (i) r[i] = r[i - 1] + ang(r[i] - r[i - 1]) }
    const k0 = Math.round(.5 / DS); for (let i = 0; i <= n; i++) { const a = Math.max(0, i - k0), b = Math.min(n, i + k0); w[i] = (r[b] - r[a]) / ((b - a) * DS || 1); v[i] = GIRO / (Math.abs(w[i]) + 1e-6) }
    return { p, c, r, w, n, L: n * DS, m, lim: v };
  }
  // perfil: hacia adelante limita la aceleración y hacia atrás la frenada
  const perfil = (P, s0, s1, v0, top, a) => { const i0 = Math.round(s0 / DS), i1 = Math.round(s1 / DS), v = new Float64Array(i1 - i0 + 1); for (let i = i0; i <= i1; i++) v[i - i0] = Math.min(top, P.lim[i]); const n = v.length - 1; v[n] = 0; for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * a * DS)); v[0] = Math.min(v[0], v0); if (v0 > v[0]) v[0] = v0; for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * a * DS));
    const t = new Float64Array(n + 1); for (let i = 1; i <= n; i++) t[i] = t[i - 1] + 2 * DS / Math.max(.35, v[i - 1] + v[i]); return { t, T: t[n], i0 } };
  const PASO = 1 / 240, e = { x: 0, z: 0, rumbo: 0, v: 0, t: 0, s: 0, doblar: 0, giro: 0, dist: 0, cabeceo: 0, rolido: 0, vCab: 0, vRol: 0, modo: 'quieto', viaje: 0, dura: 0 };
  let P = null, tabla = null, reloj = 0, meta = 0, sentido = 1, resto = 0, atras = 0, vAnt = 0;

  const leer = s => { const f = lim(s / DS, 0, P.n - 1e-6), i = f | 0, k = f - i, a = P.p[i], b = P.p[i + 1]; e.s = s; e.t = lim(a[2] + (b[2] - a[2]) * k, 0, 1); const B = Math.min(P.n - 1e-6, f + P.m), q = P.c[i], d = P.c[i + 1]; e.x = q[0] + (d[0] - q[0]) * k; e.z = q[1] + (d[1] - q[1]) * k; e.rumbo = P.r[i] + (P.r[i + 1] - P.r[i]) * k; e.giro = P.w[i] * (1 - k) + P.w[i + 1] * k; const j = Math.min(P.n - 3, Math.round(B)), g = P.p[Math.max(0, j - 3)], h = P.p[j + 3 > P.n ? P.n : j + 3]; e.doblar = lim(ang(Math.atan2(h[1] - g[1], h[0] - g[0]) - e.rumbo), -.6, .6) };
  const poner = (t, haciaT = t + .01) => { const f = haciaT >= t ? 1 : -1, c = tramos(t, lim(t + f * .12, 0, 1), false, sigma)[0] || tramos(lim(t - f * .12, 0, 1), t, false, sigma)[0]; const fin = !tramos(t, lim(t + f * .12, 0, 1), false, sigma)[0], i = fin ? c.length - 1 : 0, h = rumboDe(c, i), o = [c[i][0], c[i][1], h]; const l = []; for (let u = -LARGO_COLA; u <= LARGO_COLA; u += .3) l.push([o[0] + u * Math.cos(h), o[1] + u * Math.sin(h), t]); P = pista(l); tabla = null; e.modo = 'quieto'; e.v = 0; sentido = f; meta = t; leer(LARGO_COLA) };

  /* Arma la pista desde donde está el auto hasta el avance t1, frenando primero si va rápido y tiene que pegar la vuelta */
  const planear = (t1, corta, acel) => {
    const f = t1 >= e.t ? 1 : -1, cola = [], i = Math.round(e.s / DS), sg = corta ? lim(sigma + Math.abs(t1 - e.t) * LARGO * .022, sigma, 7) : sigma;
    let S = tramos(e.t, t1, corta, sg); if (!S.length) return null;
    // cola recta detrás del auto: los dos ejes quedan donde están y el rumbo no salta
    for (let j = Math.max(0, i - Math.round(LARGO_COLA / DS)); j < i; j++) cola.push(P.p[j].slice());
    const pend = Math.abs(ang(rumboDe(S[0], 0) - e.rumbo)), frena = EJE + .3 + (pend > 1 ? Math.max(0, (e.v * e.v - 81) / (2 * acel)) + e.v * .08 : e.v * .12), n = Math.min(P.n, i + Math.round(frena / DS)); for (let j = i; j < n; j++) cola.push(P.p[j].slice());
    const ini = [P.p[n][0], P.p[n][1], rumboDe(P.p, n)];
    let c = cola; S.forEach((s, q) => { const k = c.length - 1, pose = q ? [c[k][0], c[k][1], rumboDe(c, k)] : ini; c = c.concat(unir(pose, s, q ? s[0][2] : e.t)) });
    const firme = cola.length * DS;
    const k = c.length - 1, h = rumboDe(c, k); for (let u = .3; u <= LARGO_COLA; u += .3) c.push([c[k][0] + u * Math.cos(h), c[k][1] + u * Math.sin(h), t1]);
    const Q = pista(c, firme); P = Q; sentido = f; e.s -= Math.max(0, i - Math.round(LARGO_COLA / DS)) * DS; return Q };

  return {
    est: e, LARGO, puntas: puntas.map(c => c.i / N), poner, base, get pista() { return P }, get meta() { return meta },
    curvas() { return [...tramos(0, 1, false, sigma)].flat() },
    /* Viaje a un destino: dura entre 2,5 y 6 s según la distancia */
    ir(t1) {
      t1 = lim(t1, 0, 1); meta = t1; if (Math.abs(t1 - e.t) * LARGO < 2) { return 0 }
      const v0 = e.v; let a = 30; planear(t1, true, a); const s1 = P.L - LARGO_COLA, Lv = s1 - e.s, T = lim(1.9 + Lv * .036, 2.5, 5.75); let q = perfil(P, e.s, s1, v0, 200, a); while (q.T > T && a < 100) { a += 6; q = perfil(P, e.s, s1, v0, 200, a) }
      if (q.T < T) { let lo = 4, hi = 200; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; (perfil(P, e.s, s1, v0, m, a).T > T ? lo = m : hi = m) } q = perfil(P, e.s, s1, v0, hi, a) }
      // s(t) cada 1/240 s, con un promedio de 0,25 s para que la aceleración no salte
      const n = Math.ceil(q.T / PASO), s = new Float64Array(n + 1); let j = 0; for (let i = 0; i <= n; i++) { const t = i * PASO; while (j < q.t.length - 2 && q.t[j + 1] < t) j++; s[i] = (q.i0 + j + lim((t - q.t[j]) / (q.t[j + 1] - q.t[j] || 1), 0, 1)) * DS }
      const h = 20, tot = n + 2 * h, o = new Float64Array(tot + 1), en = i => i < 0 ? s[0] + v0 * i * PASO : s[Math.min(n, i)]; let ac = 0; for (let i = -2 * h; i <= 0; i++) ac += en(i); const cor = e.s - ac / (2 * h + 1); for (let i = 0; i <= tot; i++) { o[i] = ac / (2 * h + 1) + cor * (1 - i / tot); ac += en(i + 1) - en(i - 2 * h) }
      tabla = o; reloj = 0; e.modo = 'viaje'; e.dura = tot * PASO; e.viaje = 0; return e.dura;
    },
    /* Arrastre: el dedo mueve la meta y el auto la sigue */
    arrastrar(d) { meta = lim((e.modo === 'arrastre' ? meta : e.t) + d, 0, 1); const adel = (meta - e.t) * LARGO; meta = e.t + lim(adel, -34, 34) / LARGO; meta = lim(meta, 0, 1); if (e.modo !== 'arrastre') { e.modo = 'arrastre'; tabla = null; atras = 0; e.libre = true } },
    soltar() { if (e.modo === 'arrastre') { const f = Math.sign(meta - e.t), q = Math.abs(meta - e.t) * LARGO; meta = lim(e.t + f * Math.min(q, 7 + e.v * .22) / LARGO, 0, 1) } },
    mover(dt) {
      resto += Math.min(.25, Math.max(0, dt)); let n = Math.floor(resto / PASO + 1e-9); resto -= n * PASO;
      while (n-- > 0) {
        const s0 = e.s; if (e.modo === 'viaje') { reloj++; const m = tabla.length - 1; e.s = tabla[Math.min(m, reloj)]; e.viaje = Math.min(1, reloj / m); if (reloj >= m) { e.modo = 'quieto'; e.t = meta } }
        else if (e.modo === 'arrastre') {
          const falta = (meta - e.t) * LARGO; if (e.libre && Math.abs(falta) > 1.2 || falta * sentido < -9) { atras += PASO; if (e.libre || atras > .12) { if (planear(falta > 0 ? 1 : 0, false, 34)) { frenar(P, 34); e.libre = false } atras = 0 } } else atras = 0;
          if (!e.libre) { const d = Math.max(0, falta * sentido), i = Math.min(P.n, Math.round(e.s / DS)), q = Math.min(58, P.fre[i], Math.sqrt(2 * 30 * d) * suave(d / 5 + .12), d * 5); e.v += lim(q - e.v, -46 * PASO, 34 * PASO); e.s = Math.min(P.L - LARGO_COLA, e.s + e.v * PASO); if (d < .12 && e.v < .3) { e.v = 0 } }
        }
        const v = (e.s - s0) / PASO; if (e.modo !== 'arrastre') e.v = v; e.dist += e.s - s0; e.acel = (v - vAnt) / PASO; vAnt = v;
        // balanceo de la carrocería: resorte amortiguado que responde a la frenada y a la curva
        const i = Math.min(P.n, Math.round(e.s / DS)), oC = lim(-e.acel * .0011, -.045, .045), oR = lim(v * v * P.w[i] * .0011, -.05, .05); e.vCab += ((oC - e.cabeceo) * 130 - e.vCab * 15) * PASO; e.vRol += ((oR - e.rolido) * 130 - e.vRol * 15) * PASO; e.cabeceo += e.vCab * PASO; e.rolido += e.vRol * PASO;
      }
      const t = e.t; leer(e.s); if (e.modo === 'quieto') e.t = Math.abs(t - e.t) < .02 ? t : e.t; return e;
    }
  };
  function frenar(P, a) { const f = Float64Array.from(P.lim), n = P.n; f[Math.max(0, n - Math.round(LARGO_COLA / DS))] = 0; for (let i = n - 1; i >= 0; i--) f[i] = Math.min(f[i], Math.sqrt(f[i + 1] ** 2 + 2 * a * DS)); P.fre = f }
}

/* Carril: el auto va siempre sobre la ruta. Lo usa el tramo en 3D, donde la rueda o el dedo lo llevan y lo traen.
   Para volver un poco retrocede; si se vuelve más de `retro` unidades, frena, gira en el lugar y sigue de frente. */
export function crearCarril({ ruta, sigma = 3.4, retro = 16 }) {
  let ac = 0; const crudo = remuestrear(ruta.map((p, i) => { if (i) ac += Math.hypot(p[0] - ruta[i - 1][0], p[1] - ruta[i - 1][1]); return [p[0], p[1], ac] }), .3), LARGO = ac; crudo.forEach(p => p[2] /= LARGO);
  const curva = gauss(crudo, sigma, .3), p = remuestrear(curva, DS), n = p.length - 1, m = Math.round(EJE / DS), rumboEn = (i, d) => { const a = p[Math.max(0, i - d)], b = p[Math.min(n, i + d)]; return Math.atan2(b[1] - a[1], b[0] - a[0]) };
  const pt = i => { if (i < 0 || i > n) { const f = i < 0, q = p[f ? 0 : n], h = rumboEn(f ? 2 : n - 2, 2), d = (f ? i : i - n) * DS; return [q[0] + Math.cos(h) * d, q[1] + Math.sin(h) * d] } return p[i] };
  const c = [], r = new Float64Array(n + 1), w = new Float64Array(n + 1), tope = new Float64Array(n + 1), ida = new Float64Array(n + 1), vuelta = new Float64Array(n + 1), ACE = 34;
  for (let i = 0; i <= n; i++) { const a = pt(i - m), b = pt(i + m); c.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) }
  for (let i = 0; i <= n; i++) { const a = pt(i - m), b = pt(i + m), q = Math.atan2(b[1] - a[1], b[0] - a[0]), d = c[Math.max(0, i - 3)], f = c[Math.min(n, i + 3)]; r[i] = q + ang(Math.atan2(f[1] - d[1], f[0] - d[0]) - q) * .8; if (i) r[i] = r[i - 1] + ang(r[i] - r[i - 1]) }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = Math.min(n, i + 3); w[i] = (r[b] - r[a]) / ((b - a) * DS); tope[i] = Math.min(90, GIRO / (Math.abs(w[i]) + 1e-6)) }
  vuelta[0] = ida[n] = 0; for (let i = n - 1; i >= 0; i--) ida[i] = Math.min(tope[i], Math.sqrt(ida[i + 1] ** 2 + 2 * ACE * DS)); for (let i = 1; i <= n; i++) vuelta[i] = Math.min(tope[i], Math.sqrt(vuelta[i - 1] ** 2 + 2 * ACE * DS));
  const MAX = n * DS, PASO = 1 / 240, e = { x: 0, z: 0, rumbo: 0, v: 0, t: 0, s: 0, doblar: 0, giro: 0, dist: 0, cabeceo: 0, rolido: 0, vCab: 0, vRol: 0, modo: 'quieto', lado: 1, acel: 0 };
  let meta = 0, vel = 0, mira = 1, fi = 0, gira = 0, ancla = 0, tapa = 58, resto = 0;     // mira: 1 de frente al destino, -1 hacia el origen; fi: ángulo entre el auto y la ruta
  const aS = t => { let a = 0, b = n; t = lim(t, 0, 1); while (b - a > 1) { const k = a + b >> 1; p[k][2] <= t ? a = k : b = k } const d = p[b][2] - p[a][2]; return lim(a + (d ? (t - p[a][2]) / d : 0), 0, n) * DS }, aT = s => { const f = lim(s / DS, 0, n - 1e-6), i = f | 0; return p[i][2] + (p[i + 1][2] - p[i][2]) * (f - i) };
  const leer = () => { const f = lim(e.s / DS, 0, n - 1e-6), i = f | 0, k = f - i; e.t = aT(e.s); e.x = c[i][0] + (c[i + 1][0] - c[i][0]) * k; e.z = c[i][1] + (c[i + 1][1] - c[i][1]) * k; e.eje = r[i] + (r[i + 1] - r[i]) * k; e.rumbo = e.eje + fi; e.lado = Math.cos(fi); e.v = Math.abs(vel); e.giro = w[i]; const a = pt(i + mira * m - 3), b = pt(i + mira * m + 3); e.doblar = gira ? 0 : lim(ang(Math.atan2(b[1] - a[1], b[0] - a[0]) - e.eje), -.6, .6) * mira };
  const paso = () => {
    const falta = meta - e.s, q = Math.sign(falta), v0 = vel;
    if (!gira && Math.abs(falta) > .3) { if (q === mira) ancla = e.s; else if (Math.abs(meta - ancla) > retro) gira = q }
    let quiere = 0; const d = Math.abs(falta), i = lim(Math.round(e.s / DS), 0, n);
    if (gira) { if (Math.abs(vel) < .4) { const fin = gira > 0 ? 0 : Math.PI; fi += (gira > 0 ? -1 : 1) * (.5 + 2.9 * Math.sin(Math.max(.02, Math.min(Math.PI - .02, fi)))) * PASO; if (gira > 0 ? fi <= 0 : fi >= Math.PI) { fi = fin; mira = gira; gira = 0; ancla = e.s } } }
    else if (d > .05) quiere = q * Math.min(q === mira ? tapa : 24, (q > 0 ? ida : vuelta)[i], Math.sqrt(2 * 30 * d) * suave(d / 5 + .12), d * 5);
    vel += lim(quiere - vel, -(Math.abs(quiere) < Math.abs(vel) || quiere * vel < 0 ? 60 : ACE) * PASO, (Math.abs(quiere) < Math.abs(vel) || quiere * vel < 0 ? 60 : ACE) * PASO);
    const s0 = e.s; e.s = lim(e.s + vel * PASO, 0, MAX); if (e.s === s0 && (e.s === 0 || e.s === MAX)) vel = 0; e.dist += (e.s - s0) * mira; if (d < .06 && Math.abs(vel) < .4) { vel = 0; if (!gira) e.modo = 'quieto' }
    e.acel = (vel - v0) / PASO * mira; const oC = lim(-e.acel * .0011, -.045, .045), oR = lim(vel * vel * w[i] * .0011, -.05, .05) * mira; e.vCab += ((oC - e.cabeceo) * 130 - e.vCab * 15) * PASO; e.vRol += ((oR - e.rolido) * 130 - e.vRol * 15) * PASO; e.cabeceo += e.vCab * PASO; e.rolido += e.vRol * PASO;
  };
  return {
    est: e, LARGO, get meta() { return aT(meta) }, curvas: () => curva,
    poner(t) { e.s = meta = ancla = aS(t); vel = fi = gira = 0; mira = 1; tapa = 58; e.modo = 'quieto'; e.cabeceo = e.rolido = e.vCab = e.vRol = 0; leer() },
    arrastrar(d) { const b = e.modo === 'arrastre' ? meta : e.s; meta = lim(lim(b + d * LARGO, e.s - 40, e.s + 40), 0, MAX); tapa = 58; e.modo = 'arrastre' },
    soltar() { if (e.modo === 'arrastre') { const f = meta - e.s; meta = lim(e.s + Math.sign(f) * Math.min(Math.abs(f), 7 + Math.abs(vel) * .22), 0, MAX) } },
    ir(t) { meta = aS(t); const L = Math.abs(meta - e.s); tapa = lim(L / 3, 20, 85); e.modo = 'viaje'; if (L > 2 && Math.sign(meta - e.s) !== mira) gira = -mira; return L / tapa + 1.5 },
    frente() { if (mira < 0 && !gira) gira = 1 },
    mover(dt) { resto += Math.min(.25, Math.max(0, dt)); let k = Math.floor(resto / PASO + 1e-9); resto -= k * PASO; while (k-- > 0) paso(); leer(); return e }
  };
}

/* ---- terreno ---- */
// Banquina: alisa el relieve en una faja alrededor de la ruta. El auto anda sobre ese mismo terreno, así nunca flota ni se hunde.
export function banquina(alt, MW, MH, LX, LZ, curvas, esAgua) {
  const dx = LX / (MW - 1), r = Math.round(2.0 / dx); let a = Float32Array.from(alt), b = new Float32Array(alt.length);
  const paso = (o, d, nx, ny, sx, sy) => { for (let j = 0; j < ny; j++) { let s = 0; const k = j * sy; for (let i = -r; i <= r; i++) s += o[k + lim(i, 0, nx - 1) * sx]; for (let i = 0; i < nx; i++) { d[k + i * sx] = s / (2 * r + 1); s += o[k + Math.min(nx - 1, i + r + 1) * sx] - o[k + Math.max(0, i - r) * sx] } } };
  for (let v = 0; v < 3; v++) { paso(a, b, MW, MH, 1, MW); paso(b, a, MH, MW, MW, 1) }
  const w = new Float32Array(alt.length), pie = new Uint8Array(alt.length), R = 8, m = Math.ceil(R / dx); for (let i = 0; i < curvas.length; i += 4) { const [x, z] = curvas[i], ci = Math.round((x / LX + .5) * (MW - 1)), cj = Math.round((z / LZ + .5) * (MH - 1)); for (let q = -m; q <= m; q++) for (let p = -m; p <= m; p++) { const I = ci + p, J = cj + q; if (I < 0 || J < 0 || I >= MW || J >= MH) continue; const d = Math.hypot(p, q) * dx, v = 1 - suave((d - 4) / (R - 4)); if (v > w[J * MW + I]) w[J * MW + I] = v; if (d < 1.5) pie[J * MW + I] = 1 } }
  const suelo = new Float32Array(alt.length); for (let i = 0; i < alt.length; i++) { suelo[i] = alt[i] + (a[i] - alt[i]) * w[i]; if (pie[i] || !esAgua(((i % MW) / (MW - 1) - .5) * LX, ((i / MW | 0) / (MH - 1) - .5) * LZ)) alt[i] = suelo[i] }
  return suelo;
}
// Apoya las cuatro ruedas: altura, cabeceo y rolido del plano, y lo que sube o baja cada rueda por la suspensión.
export function apoyar(e, alto) {
  const c = Math.cos(e.rumbo), s = Math.sin(e.rumbo), h = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => alto(e.x + c * EJE * a - s * TROCHA * b, e.z + s * EJE * a + c * TROCHA * b)), y = (h[0] + h[1] + h[2] + h[3]) / 4, pc = (h[0] + h[1] - h[2] - h[3]) / (4 * EJE), pr = (h[0] - h[1] + h[2] - h[3]) / (4 * TROCHA);
  return { y, cabeceo: Math.atan(pc), rolido: Math.atan(pr), susp: h.map((v, i) => v - (y + pc * EJE * (i < 2 ? 1 : -1) + pr * TROCHA * (i % 2 ? -1 : 1))), h };
}
