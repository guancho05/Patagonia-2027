// Movimiento del auto. Módulo puro (sin three.js): lo usan el mapa, la miniatura y la prueba tools/recorrido/medir-auto.mjs.
//  - el auto va por un carril: la misma curva con la que se dibuja la ruta. El centro del auto está siempre sobre ella;
//  - rumbo por dos ejes: la dirección entre el punto de la ruta donde iría el eje trasero y el del delantero;
//  - viajes con perfil de velocidad (aceleración y giro limitados); arrastre e inercia proporcionales a la velocidad del gesto;
//  - todo avanza en pasos fijos de 1/240 s: da lo mismo a 30 que a 60 cuadros por segundo.
export const EJE = 3.1, TROCHA = 1.81, RADIO = .77;                 // medio entre ejes, media trocha y radio de rueda, en unidades del mapa
// Arrastre: hasta CALMA (unidades por segundo) el auto pasea; con gestos más rápidos el movimiento entero se acelera, hasta `prisa` veces.
const CALMA = 34;
const DS = .15, GIRO = 95 * Math.PI / 180, PI2 = Math.PI * 2;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t) }, ang = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---- curvas: listas de [x, z, t] ---- */
const remuestrear = (p, ds) => { const o = [p[0].slice()]; let r = ds; for (let i = 1; i < p.length; i++) { let a = p[i - 1], d = Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d < 1e-9) continue; let u = r; while (u <= d) { const k = u / d; o.push(a.map((v, j) => v + (p[i][j] - v) * k)); u += ds } r = u - d } return o };
function gauss(p, s, ds) {                                          // suaviza y conserva las puntas (relleno por reflexión)
  const w = s / ds, m = Math.ceil(w * 2.6), n = p.length - 1; if (n < 2 || m < 1) return p; const g = []; let t = 0; for (let j = -m; j <= m; j++) { const v = Math.exp(-.5 * (j / w) ** 2); g.push(v); t += v }
  const q = (i, c) => i < 0 ? 2 * p[0][c] - p[Math.min(n, -i)][c] : i > n ? 2 * p[n][c] - p[Math.max(0, 2 * n - i)][c] : p[i][c];
  return p.map((_, i) => { let x = 0, z = 0; for (let j = -m; j <= m; j++) { x += q(i + j, 0) * g[j + m]; z += q(i + j, 1) * g[j + m] } return [x / t, z / t, p[i][2]] });
}

/* Carril: el auto va siempre sobre la ruta, en el mapa y en el tramo en 3D.
   - La línea que se dibuja sale de esta misma curva (`linea`), así el auto no puede separarse de ella.
   - Para cambiar de sentido frena suave, gira sobre su centro sin correrse de lugar y arranca suave. Si es muy poco (`retro`), retrocede.
   - Donde la ruta vuelve sobre sí misma (Traful, Catedral) llega a la punta, gira y sigue. Los viajes largos saltean esos desvíos.
   esc: tamaño del auto. */
export function crearCarril({ ruta, sigma = 3.4, retro = 16, esc = 1, prisa = 4.6, agua = () => -9, sale }) {
  let ac = 0; const crudo = remuestrear(ruta.map((p, i) => { if (i) ac += Math.hypot(p[0] - ruta[i - 1][0], p[1] - ruta[i - 1][1]); return [p[0], p[1], ac] }), .3), LARGO = ac, N = crudo.length - 1; crudo.forEach(p => p[2] /= LARGO);
  const inicio = sale ? crudo[crudo.findLastIndex((p, i) => i < N * .2 && Math.hypot(p[0] - sale.de[0], p[1] - sale.de[1]) < sale.lejos)][2] : 0;      // desde dónde arranca: al salir del aeropuerto, no encima
  const eje = EJE * esc, m = Math.max(1, Math.round(eje / DS)), ACE = 34, PASO = 1 / 240;
  const puntas = []; for (let i = 14; i < N - 14; i++) { let k = 0; while (i - k - 1 >= 0 && i + k + 1 <= N && Math.hypot(crudo[i - k - 1][0] - crudo[i + k + 1][0], crudo[i - k - 1][1] - crudo[i + k + 1][1]) < .75) k++; const u = puntas[puntas.length - 1]; if (k > 14 && (!u || i - u.i > 30)) puntas.push({ i, k }); else if (k > 14 && k > u.k) puntas[puntas.length - 1] = { i, k } }
  // la línea que se dibuja: suavizada entre punta y punta. Las curvas que saltean un desvío usan estos mismos puntos
  const fina = (() => { const o = []; let a = 0; for (const b of [...puntas.map(c => c.i), N]) { const g = gauss(crudo.slice(a, b + 1), sigma, .3); for (let i = a ? 1 : 0; i < g.length; i++) o.push(g[i]); a = b } return o })();
  const hechas = {}, via = saltea => hechas[saltea.map(Number).join('')] ||= (() => {
    // partes de la ruta entre punta y punta, sin los desvíos que se saltean
    const S = [[]]; for (let i = 0; i <= N; i++) { const q = puntas.findIndex(c => i >= c.i - c.k && i < c.i + c.k); if (q >= 0 && saltea[q]) { i = puntas[q].i + puntas[q].k; if (i > N) break } S[S.length - 1].push(fina[i]); if (puntas.some((c, j) => c.i === i && !saltea[j])) S.push([fina[i]]) }
    const p = [], c = [], r = [], w = [], ida = [], vuelta = [], corte = [], linea = [];
    for (const s of S) {
      const l = s, a = remuestrear(l, DS), n = a.length - 1, o = p.length, ru = (i, d) => { const x = a[Math.max(0, i - d)], y = a[Math.min(n, i + d)]; return Math.atan2(y[1] - x[1], y[0] - x[0]) }; linea.push(...l);
      const pt = i => { if (i >= 0 && i <= n) return a[i]; const f = i < 0, q = a[f ? 0 : n], h = ru(f ? 2 : n - 2, 2), d = (f ? i : i - n) * DS; return [q[0] + Math.cos(h) * d, q[1] + Math.sin(h) * d] };
      const cc = a, rr = [], ww = [], I = new Array(n + 1), V = new Array(n + 1);
      for (let i = 0; i <= n; i++) { const x = pt(i - m), y = pt(i + m), q = Math.atan2(y[1] - x[1], y[0] - x[0]), d = cc[Math.max(0, i - 3)], f = cc[Math.min(n, i + 3)]; rr[i] = q + ang(Math.atan2(f[1] - d[1], f[0] - d[0]) - q) * .6; if (i) rr[i] = rr[i - 1] + ang(rr[i] - rr[i - 1]) }
      { const g = gauss(rr.map(v => [v, 0, 0]), 1.1 * esc, DS); g.forEach((v, i) => rr[i] = v[0]) }      // el rumbo no copia cada curva chica: el auto es más largo que ellas
      const tope = rr.map((_, i) => { const x = Math.max(0, i - 3), y = Math.min(n, i + 3); ww[i] = (rr[y] - rr[x]) / ((y - x) * DS); const d = ru(i, 3) - rr[i]; return Math.min(90, GIRO / (Math.abs(ww[i]) + 1e-6)) * lim(Math.cos(d), .3, 1) });      // en las curvas cerradas va más despacio
      I[n] = V[0] = 1.5; for (let i = n - 1; i >= 0; i--) I[i] = Math.min(tope[i], Math.sqrt(I[i + 1] ** 2 + 2 * ACE * DS)); for (let i = 1; i <= n; i++) V[i] = Math.min(tope[i], Math.sqrt(V[i - 1] ** 2 + 2 * ACE * DS));
      if (o) corte.push(o); p.push(...a); c.push(...cc); r.push(...rr); w.push(...ww); ida.push(...I); vuelta.push(...V)
    }
    return { p, c, r, w, ida, vuelta, corte, linea, n: p.length - 1, max: (p.length - 1) * DS };
  })();
  const entera = via(puntas.map(() => false)), e = { x: 0, z: 0, rumbo: 0, eje: 0, v: 0, t: 0, s: 0, doblar: 0, giro: 0, dist: 0, cabeceo: 0, rolido: 0, vCab: 0, vRol: 0, modo: 'quieto', lado: 1, acel: 0 };
  let G = entera, meta = 0, vel = 0, mira = 1, vuelta = null, ancla = 0, tapa = 58, resto = 0, ritmo = 1, arranque = 9, ox = 0, oz = 0, oh = 0, gesto = 0, visto = null;   // gesto: velocidad del dedo o la rueda; visto: rumbo que se muestra; mira: 1 hacia el destino, -1 hacia el origen; o*: resto que se absorbe al cambiar de curva
  const aS = (t, q = G) => { let a = 0, b = q.n; t = lim(t, 0, 1); while (b - a > 1) { const k = a + b >> 1; q.p[k][2] <= t ? a = k : b = k } const d = q.p[b][2] - q.p[a][2]; return lim(a + (d ? (t - q.p[a][2]) / d : 0), 0, q.n) * DS };
  // con un gesto rápido no entra a los desvíos sin salida (Traful, Catedral): sigue de largo, como en los viajes. Despacio, sí
  const atajo = salta => { const t = vuelta ? vuelta.t1 : e.t; if (puntas.some(c => { const a = crudo[Math.max(0, c.i - c.k)][2], b = crudo[Math.min(N, c.i + c.k)][2]; return Math.max(t, e.t) > a - 1.2 * eje / LARGO && Math.min(t, e.t) < b + 1.2 * eje / LARGO })) return; cambiar(salta ? via(puntas.map(() => true)) : entera) };
  const parte = i => { let k = 0; while (k < G.corte.length && i >= G.corte[k]) k++; return k };
  const en = s => { const f = lim(s / DS, 0, G.n - 1e-6), i = f | 0, k = G.corte.includes(i + 1) ? 0 : f - i, a = G.c[i], b = G.c[i + 1]; return { i, x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, r: G.r[i] + (G.r[i + 1] - G.r[i]) * k, t: G.p[i][2] + (G.p[i + 1][2] - G.p[i][2]) * k } };
  const cara = () => mira < 0 ? Math.PI : 0;
  const leer = () => {
    const q = en(e.s); e.t = q.t; e.eje = q.r; e.v = Math.abs(vel); e.giro = vuelta ? 0 : G.w[q.i];
    if (vuelta) { const u = vuelta, k = u.k / u.T; e.x = q.x + ox; e.z = q.z + oz; e.rumbo = u.h0 + u.dh * suave(k); e.doblar = Math.sign(u.dh) * .6 * Math.min(1, k * 8, (1 - k) * 8) }
    else { e.x = q.x + ox; e.z = q.z + oz; e.rumbo = q.r + cara() + oh; const a = parte(q.i), j = lim(q.i + mira * m, a ? G.corte[a - 1] : 0, (G.corte[a] ?? G.n + 1) - 1), g = lim(j - 3, 0, G.n), h = lim(j + 3, 0, G.n); e.doblar = parte(g) === parte(h) ? lim(ang(Math.atan2(G.p[h][1] - G.p[g][1], G.p[h][0] - G.p[g][0]) - q.r), -.6, .6) * mira : 0 }
    e.lado = Math.cos(e.rumbo - e.eje);
  };
  const absorber = () => { const q = en(e.s); ox = e.x - q.x; oz = e.z - q.z; oh = ang(e.rumbo - q.r - cara()) };
  const cambiar = q => { if (q === G) return; const a = G; leer(); const t = e.t, tm = a.p[Math.round(lim(meta / DS, 0, a.n))][2]; G = q; e.s = ancla = aS(t); meta = aS(tm); if (!vuelta) absorber() };
  // gira sobre su centro, quieto en su punto de la ruta, y termina mirando para el otro lado
  const girar = (hacia, s1, h1) => { leer(); let dh = ang(h1 - e.rumbo); if (Math.abs(dh) > 2.4) { const d2 = dh > 0 ? dh - PI2 : dh + PI2, moja = d => agua(e.x + Math.cos(e.rumbo + d / 2) * eje, e.z + Math.sin(e.rumbo + d / 2) * eje); if (moja(d2) < moja(dh) - .3) dh = d2 } vuelta = { h0: e.rumbo, dh, k: 0, T: .5 + 1.2 * Math.abs(dh) / Math.PI, hacia, t1: en(s1).t }; e.s = s1; vel = 0; const q = en(s1); ox = e.x - q.x; oz = e.z - q.z };
  // si el destino está en la punta de un desvío, se para justo antes de ella, del lado por el que llega
  const enPunta = (t, desde) => { for (const c of puntas) { const q = crudo[c.i][2]; if (Math.abs(t - q) * LARGO < eje * 1.5) return q + (desde <= q ? -.5 : .5) / LARGO } return t };
  // cuánto tarda en recorrer de s0 a s1 con los topes de velocidad
  const tarda = (s0, s1) => { const a = Math.round(Math.min(s0, s1) / DS), b = Math.round(Math.max(s0, s1) / DS), l = s1 > s0 ? G.ida : G.vuelta; let t = 0; for (let i = a; i < b; i++) t += DS / Math.min(tapa, l[i]); return t + 1.2 };
  const paso = () => {
    const v0 = vel, s0 = e.s;
    if (vuelta) { vuelta.k += PASO; if (vuelta.k >= vuelta.T) { vuelta.k = vuelta.T; leer(); ancla = e.s; mira = vuelta.hacia; vuelta = null; arranque = 0; absorber() } }
    else {
      const falta = meta - e.s, q = Math.sign(falta), d = Math.abs(falta), i = lim(Math.round(e.s / DS), 0, G.n); let quiere = 0; if (q === mira) ancla = e.s;
      const pegar = q && q !== mira && d > .3 && (e.modo === 'viaje' ? d > 2 : Math.abs(meta - ancla) > retro);
      if (pegar) { if (Math.abs(vel) < .05) girar(q, e.s, en(e.s).r + (q < 0 ? Math.PI : 0)) }
      else if (d > .05) quiere = q * Math.min(q === mira ? tapa : 16, (q > 0 ? G.ida : G.vuelta)[i] * (e.modo === 'arrastre' ? 1 + (ritmo - 1) * .55 : 1), Math.sqrt(2 * 30 * d) * suave(d / 5 + .12), d * 5);
      if (!vuelta) {
        arranque += PASO; const fr = Math.abs(quiere) < Math.abs(vel) || quiere * vel < 0 ? pegar ? 12 + 48 * suave(Math.abs(vel) / 14) : 60 : ACE * (.12 + .88 * suave(arranque / .7)); vel += lim(quiere - vel, -fr * PASO, fr * PASO); e.s = lim(e.s + vel * PASO, 0, G.max); if (e.s === s0 && (e.s === 0 || e.s === G.max)) vel = 0; e.dist += (e.s - s0) * mira;
        const f = Math.exp(-PASO * (.15 + Math.abs(vel) * .3)); ox *= f; oz *= f; oh *= f;
        // llegó a la punta de un desvío: la ruta sigue por donde vino
        const a = parte(Math.floor(s0 / DS + 1e-6)), b = parte(Math.floor(e.s / DS + 1e-6)); if (a !== b) { const s2 = b > a ? G.corte[a] * DS : (G.corte[b] - 1) * DS; e.s = s0; girar(mira, s2, en(s2).r + cara()) }
        if (d < .06 && Math.abs(vel) < .4 && !vuelta) { vel = 0; e.modo = 'quieto' }
      }
    }
    e.acel = (vel - v0) / PASO * mira; const wi = G.w[lim(Math.round(e.s / DS), 0, G.n)], oC = lim(-e.acel * .0011, -.045, .045), oR = lim(vel * vel * wi * .0011, -.05, .05) * mira; e.vCab += ((oC - e.cabeceo) * 130 - e.vCab * 15) * PASO; e.vRol += ((oR - e.rolido) * 130 - e.vRol * 15) * PASO; e.cabeceo += e.vCab * PASO; e.rolido += e.vRol * PASO;
  };
  return {
    est: e, LARGO, inicio, puntas: puntas.map(c => c.i / N), get meta() { return en(meta).t }, get gira() { return !!vuelta }, curvas: () => entera.linea,
    poner(t, hacia = t + 1) { t = enPunta(t, hacia < t ? 1 : 0); G = entera; ritmo = 1; e.s = meta = ancla = aS(t); vel = ox = oz = oh = 0; vuelta = null; gesto = 0; visto = null; mira = hacia < t ? -1 : 1; tapa = 58; e.modo = 'quieto'; e.cabeceo = e.rolido = e.vCab = e.vRol = 0; leer() },
    // d: avance pedido (0 a 1 = toda la ruta); v: velocidad del gesto en la misma medida por segundo. Cuanto más rápido el gesto, más adelanto y más velocidad
    arrastrar(d, v = 0) { gesto = Math.abs(v * LARGO); if (e.modo !== 'arrastre') { if (G !== entera) { const g = G; atajo(false); if (G === g && !vuelta) cambiar(entera) } meta = e.s; ancla = e.s; ritmo = lim(ritmo, 1, prisa) } if (gesto > 110) atajo(true); else if (gesto < 60) atajo(false); if (d * (meta - e.s) < 0 && gesto > CALMA) meta = e.s; const q = 26 + gesto * .55; meta = lim(lim(meta + d * LARGO, e.s - q, e.s + q), aS(inicio), G.max); e.modo = 'arrastre' },
    // al soltar sigue de largo según lo fuerte que venía el gesto y frena solo
    soltar(v = 0) { if (e.modo === 'arrastre') { const f = meta - e.s, u = Math.abs(v) * LARGO, s = u > 8 ? Math.sign(v) : Math.sign(f), a = Math.max(u * (.18 + .4 * suave(u / 260)), s === Math.sign(f) ? Math.min(Math.abs(f), 5 + Math.abs(vel) * ritmo * .18) : 0); gesto = 0; meta = lim(e.s + s * a, aS(inicio), G.max) } },
    ir(t) { leer(); t = enPunta(lim(t, inicio, 1), e.t); const u = vuelta ? vuelta.t1 : e.t, a = Math.min(t, e.t, u), b = Math.max(t, e.t, u); cambiar(via(puntas.map(c => a < crudo[Math.max(0, c.i - c.k)][2] && b > crudo[Math.min(N, c.i + c.k)][2]))); meta = aS(t); ancla = e.s; const L = Math.abs(meta - e.s), da = L > 2 && Math.sign(meta - e.s) !== mira; tapa = lim(L / 2.6, 20, 90); e.modo = 'viaje'; const T = tarda(e.s, meta) + (da ? 1.7 : 0); ritmo = lim(T / 5.5, 1, 1.7); return T / ritmo },
    frente() { if (mira < 0 && !vuelta) girar(1, e.s, en(e.s).r) },
    mover(dt) {
      dt = Math.min(.25, Math.max(0, dt)); if (e.modo === 'arrastre') { const q = lim(Math.max(Math.abs(meta - e.s) * 3.2, gesto) / CALMA / 1.5, 1, prisa); ritmo += (q - ritmo) * (1 - Math.exp(-dt * (q > ritmo ? 5 : 2))); tapa = 58 + (ritmo - 1) * 7; gesto *= Math.exp(-dt * 6) } else if (e.modo === 'quieto') ritmo = 1;
      const r = vuelta && e.modo !== 'viaje' ? Math.min(ritmo, 2.1) : ritmo; resto += dt * r; let k = Math.floor(resto / PASO + 1e-9); resto -= k * PASO; while (k-- > 0) paso(); leer(); e.v *= r;
      // yendo rápido, el rumbo dibujado acompaña la curva sin sacudones
      if (visto === null || dt === 0) visto = e.rumbo; else { const f = ang(e.rumbo - visto), t = e.modo === 'arrastre' ? 260 * Math.PI / 180 * dt : 9; visto += lim(f * (1 - Math.exp(-dt * (vuelta || r < 1.15 || e.modo !== 'arrastre' ? 60 : 13))), -t, t) } e.rumbo = visto; return e
    }
  };
}

/* ---- terreno ---- */
// Banquina: alisa el relieve en una faja alrededor de la ruta. El auto anda sobre ese mismo terreno, así nunca flota ni se hunde.
export function banquina(alt, MW, MH, LX, LZ, curvas, esAgua, X0 = -LX / 2, cumbres = []) {
  const dx = LX / (MW - 1), r = Math.round(2.0 / dx); let a = Float32Array.from(alt), b = new Float32Array(alt.length);
  const paso = (o, d, nx, ny, sx, sy) => { for (let j = 0; j < ny; j++) { let s = 0; const k = j * sy; for (let i = -r; i <= r; i++) s += o[k + lim(i, 0, nx - 1) * sx]; for (let i = 0; i < nx; i++) { d[k + i * sx] = s / (2 * r + 1); s += o[k + Math.min(nx - 1, i + r + 1) * sx] - o[k + Math.max(0, i - r) * sx] } } };
  for (let v = 0; v < 3; v++) { paso(a, b, MW, MH, 1, MW); paso(b, a, MH, MW, MW, 1) }
  const w = new Float32Array(alt.length), pie = new Uint8Array(alt.length), R = 3.4, m = Math.ceil(R / dx); for (let i = 0; i < curvas.length; i += 4) { const [x, z] = curvas[i], ci = Math.round((x - X0) / LX * (MW - 1)), cj = Math.round((z / LZ + .5) * (MH - 1)); for (let q = -m; q <= m; q++) for (let p = -m; p <= m; p++) { const I = ci + p, J = cj + q; if (I < 0 || J < 0 || I >= MW || J >= MH) continue; const d = Math.hypot(p, q) * dx, v = 1 - suave((d - 1.6) / (R - 1.6)); if (v > w[J * MW + I]) w[J * MW + I] = v; if (d < 1.5) pie[J * MW + I] = 1 } }
  // las cumbres que están cerca de la ruta conservan su altura
  for (const [x, z] of cumbres) { const ci = Math.round((x - X0) / LX * (MW - 1)), cj = Math.round((z / LZ + .5) * (MH - 1)), n = Math.ceil(1.6 / dx); for (let q = -n; q <= n; q++) for (let p = -n; p <= n; p++) { const k = (cj + q) * MW + ci + p; w[k] *= suave((Math.hypot(p, q) * dx - .5) / 1.1) } }
  const suelo = new Float32Array(alt.length); for (let i = 0; i < alt.length; i++) { suelo[i] = alt[i] + (a[i] - alt[i]) * w[i]; if (pie[i] || !esAgua(X0 + (i % MW) / (MW - 1) * LX, ((i / MW | 0) / (MH - 1) - .5) * LZ)) alt[i] = suelo[i] }
  return suelo;
}
// Apoya las cuatro ruedas: altura, cabeceo y rolido del plano, y lo que sube o baja cada rueda por la suspensión.
export function apoyar(e, alto, esc = 1) {
  const EJE_ = EJE * esc, TROCHA_ = TROCHA * esc;
  const c = Math.cos(e.rumbo), s = Math.sin(e.rumbo), h = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => alto(e.x + c * EJE_ * a - s * TROCHA_ * b, e.z + s * EJE_ * a + c * TROCHA_ * b)), y = (h[0] + h[1] + h[2] + h[3]) / 4, pc = (h[0] + h[1] - h[2] - h[3]) / (4 * EJE_), pr = (h[0] - h[1] + h[2] - h[3]) / (4 * TROCHA_);
  return { y, cabeceo: Math.atan(pc), rolido: Math.atan(pr), susp: h.map((v, i) => v - (y + pc * EJE_ * (i < 2 ? 1 : -1) + pr * TROCHA_ * (i % 2 ? -1 : 1))), h };
}
