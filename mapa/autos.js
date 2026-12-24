// Fiat Cronos y Citroën Basalt. La chapa es una sola superficie continua (costado que da la vuelta, capó, habitáculo y techo);
// faros, parrilla, molduras, juntas y vidrios se dibujan en una textura propia que se arma en el navegador. El frente mira a +x. Medidas en metros.
import * as THREE from 'three';
import { unir, curva } from './modelos.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mz = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t) }, V = (x, y, z) => new THREE.Vector3(x, y, z);

const FICHA = {
  cronos: { L: 2.18, W: .863, H: 1.508, ejes: [1.31, -1.21], rueda: .312, piso: .20, n: 4.3, color: '#f1eee6', techo: '#f1eee6', aletas: .014, falda: 0,
    cintura: [[-2.18, .985], [-2.02, 1.035], [-1.6, 1.05], [-.7, .995], [.4, .955], [.95, .945], [1.5, .905], [1.9, .845], [2.18, .775]],
    frente: [[.20, .13], [.28, .03], [.42, 0], [.55, .012], [.68, .035], [.80, .085]], cola: [[.20, .10], [.36, .015], [.55, 0], [.68, .03], [.80, .055], [.97, .035], [1.05, .05]],
    ancho: [[.2, .93], [.32, .972], [.55, 1], [.78, .992], [.92, .965], [1.05, .94]], capo: .085, baul: .016,
    vid: { ini: 1.06, fin: -1.80, a: .775, tIni: .26, tFin: -.80, aT: .555, yT: [[-.80, 1.415], [-.45, 1.468], [-.1, 1.473], [.26, 1.425]], comba: .035 } },
  basalt: { L: 2.165, W: .882, H: 1.585, ejes: [1.35, -1.29], rueda: .348, piso: .245, n: 4.8, color: '#f0ece2', techo: '#1b1c20', aletas: .034, falda: 1,
    cintura: [[-2.165, 1.115], [-2.02, 1.16], [-1.6, 1.15], [-.7, 1.085], [.4, 1.055], [.95, 1.05], [1.5, 1.025], [1.9, .985], [2.165, .915]],
    frente: [[.24, .13], [.33, .03], [.48, 0], [.68, .01], [.82, .03], [.93, .07]], cola: [[.24, .12], [.40, .01], [.62, 0], [.74, .045], [.92, .045], [1.08, .015], [1.16, .0]],
    ancho: [[.24, .945], [.38, .98], [.6, 1], [.85, .99], [1.0, .965], [1.16, .93]], capo: .075, baul: .02,
    vid: { ini: 1.04, fin: -1.93, a: .79, tIni: .25, tFin: -.86, aT: .585, yT: [[-.86, 1.475], [-.45, 1.545], [-.05, 1.553], [.25, 1.505]], comba: .034 } }
};
const NEG = '#17161a', PLA = '#232226', GOMA = '#141313';

/* Medio contorno en planta: puntos a distancias iguales, con su normal. X va de 1 (adelante) a -1; Z, de 0 a 1 y a 0 */
function contorno(Lx, W, n, cant, extra = []) {
  const P = [], m = 4000; let s = 0, a = null; for (let i = 0; i <= m; i++) { const t = i / m * Math.PI, c = Math.cos(t), z = Math.pow(Math.max(0, Math.sin(t)), 2 / n), x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), q = [x * Lx, z * W]; if (a) s += Math.hypot(q[0] - a[0], q[1] - a[1]); P.push([x, z, s]); a = q }
  const S = s, en = d => { let lo = 0, hi = m; while (hi - lo > 1) { const k = (lo + hi) >> 1; P[k][2] < d ? lo = k : hi = k } const f = lim((d - P[lo][2]) / (P[hi][2] - P[lo][2] || 1)); return [mz(P[lo][0], P[hi][0], f), mz(P[lo][1], P[hi][1], f)] };
  const deX = x => { let lo = 0, hi = S; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; en(k)[0] * Lx > x ? lo = k : hi = k } return lo };
  const D = Array.from({ length: cant + 1 }, (_, i) => i / cant * S); extra.forEach(x => D.push(deX(x))); D.sort((a, b) => a - b); const F = D.filter((d, i) => !i || d - D[i - 1] > .004);
  return { S, en, deX, m: F.map(d => { const p = en(d), a = en(Math.max(0, d - .01)), b = en(Math.min(S, d + .01)), tx = (b[0] - a[0]) * Lx, tz = (b[1] - a[1]) * W, l = Math.hypot(tx, tz) || 1; let nx = tz / l, nz = -tx / l; if (d < 1e-6) { nx = 1; nz = 0 } if (d > S - 1e-6) { nx = -1; nz = 0 } return { s: d, X: p[0], Z: p[1], nx, nz } }) };
}

/* Textura: dos lienzos iguales, uno de color y otro de brillo (verde: rugosidad; azul: metal) */
function lamina(ancho, alto) {
  const c = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: ancho, height: alto })), x = c.map(k => k.getContext('2d')); let T = p => p;
  const mat = (r, m) => `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`, trazo = (k, p, cierra) => { k.beginPath(); p.forEach((q, i) => k[i ? 'lineTo' : 'moveTo'](...T(q))); cierra && k.closePath() };
  const densa = p => p.flatMap((q, i) => i ? Array.from({ length: 6 }, (_, j) => [mz(p[i - 1][0], q[0], (j + 1) / 6), mz(p[i - 1][1], q[1], (j + 1) / 6)]) : [q]);
  const L = {
    c, x, a(f) { T = f }, T: p => T(p),
    poli(p, col, r = .35, m = 0, borde = 0) { const q = densa([...p, p[0]]); x.forEach((k, i) => { trazo(k, q, true); k.fillStyle = i ? mat(r, m) : col; k.fill(); if (borde) { k.lineJoin = 'round'; k.lineWidth = borde; k.strokeStyle = k.fillStyle; k.stroke() } }) },
    linea(p, w, col, r = .5, m = 0) { x.forEach((k, i) => { trazo(k, densa(p)); k.lineCap = k.lineJoin = 'round'; k.lineWidth = w; k.strokeStyle = i ? mat(r, m) : col; k.stroke() }) },
    punto(p, rad, col, r = .1, m = 0) { x.forEach((k, i) => { k.beginPath(); k.arc(...T(p), rad, 0, 7); k.fillStyle = i ? mat(r, m) : col; k.fill() }) },
    grad(a, b, ...cs) { const g = x[0].createLinearGradient(...T(a), ...T(b)); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g },
    rect(X, Y, w, h, col, r = .35, m = 0) { x.forEach((k, i) => { k.fillStyle = i ? mat(r, m) : col; k.fillRect(X, Y, w, h) }) },
    recorte(p, f) { const q = densa([...p, p[0]]); x.forEach(k => { k.save(); trazo(k, q, true); k.clip() }); f(); x.forEach(k => k.restore()) }
  }; return L;
}

const chapas = {};
export function auto(cual, liviano) {
  const f = FICHA[cual], bas = cual === 'basalt', { L, W, piso, rueda } = f, cin = curva(f.cintura), fr = curva(f.frente), co = curva(f.cola), an = curva(f.ancho), Rar = rueda + (bas ? .062 : .05), g0 = f.vid, yT = curva(g0.yT);
  const arcos = f.ejes.flatMap(e => Array.from({ length: 13 }, (_, i) => e + Math.cos(i / 12 * Math.PI) * Rar)), C = contorno(L, W, f.n, liviano ? 84 : 150, arcos);
  // ---- textura
  const TW = liviano ? 1536 : 2048, TH = TW / 2, K = TW / 5.9, y0T = 1.22, Y1 = 1.10 * K, SV = contorno(1, g0.a / ((g0.ini - g0.fin) / 2), 7, liviano ? 60 : 96), LV = (g0.ini - g0.fin) / 2, CV = (g0.ini + g0.fin) / 2, sv = LV, KV = TW / 2 / (SV.S * sv), HV = TH * .27, Y2 = Y1 + HV + 8;
  const uvC = (s, y) => [s * K, (y0T - y) * K + 4], uvV = (s, v) => [s * sv * KV, Y1 + 4 + (1 - v) * (HV - 8)], uvT = (x, z) => [(L - x) * K * .78, Y2 + Math.abs(z) * K * .78 + 4];
  // el habitáculo: del contorno de abajo al del techo, con una curva que llega horizontal arriba
  const cab = (X, Z, v) => { const d = X > 0, B = [CV + X * LV, 0, Z * g0.a]; B[1] = cin(B[0]) - .025; const tc = (g0.tIni + g0.tFin) / 2, tl = (g0.tIni - g0.tFin) / 2, p = Math.pow(Math.abs(X), .8) * Math.sign(X), A = [tc + p * tl, 0, Z * g0.aT * (1 - .05 * Math.abs(X))]; A[1] = yT(A[0]) - g0.comba * .6; const q = [mz(B[0], A[0], d ? .70 : .60), mz(B[1], A[1], d ? .93 : .97), mz(B[2], A[2], .52)], w = 1.7, a = (1 - v) ** 2, b = 2 * v * (1 - v) * w, c = v * v, t = a + b + c; return [0, 1, 2].map(i => (a * B[i] + b * q[i] + c * A[i]) / t) };
  const gx = (x, v) => { let lo = 0, hi = SV.S; for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2, p = SV.en(k); cab(p[0], p[1], v)[0] > x ? lo = k : hi = k } return lo };
  if (!chapas[cual + liviano]) {
    const l = lamina(TW, TH), sx = x => C.deX(x), S = C.S, pint = f.color, mm = K / 1000; l.rect(0, 0, TW, TH, pint, .30); l.rect(0, Y1, TW / 2 + 4, HV, f.techo, .22); l.rect(TW / 2 + 12, Y1 + 8, 60, 60, f.techo, .2);
    l.a(p => uvC(...p)); const at = (z, y) => [S - z, y], junta = p => l.linea(p, 7 * mm, '#8f8a80', .7), negro = (p, r = .6) => l.poli(p, NEG, r);
    // sombra suave hacia abajo, para que la chapa tenga volumen
    l.x[0].fillStyle = l.grad([0, .62], [0, .2], '#0000', '#3a2c1a33'); l.x[0].fillRect(0, (y0T - .62) * K, S * K, .5 * K);
    const vidrioFaro = (p, a, b) => { l.poli(p, NEG, .1, 0, 3); l.recorte(p, () => l.poli(p, l.grad(a, b, '#3b3f45', '#c9ced2', '#6d7378', '#e4e7e8', '#4a4e54'), .06, .35)) };
    if (!bas) {
      // ---- Cronos: parrilla con tres barras, faros largos que dan la vuelta, línea cromada en el paragolpes
      l.poli([[0, .79], [.44, .775], [.50, .70], [.42, .625], [0, .61]], NEG, .5, 0, 3); for (const y of [.655, .70, .745]) l.linea([[0, y], [.455 - Math.abs(y - .70) * .5, y + .004]], 11 * mm, '#5a5b5f', .25, .6); l.linea([[0, .614], [.42, .628], [.505, .70]], 8 * mm, '#c3c6c9', .2, .8);
      const F = [[.475, .665], [.525, .765], [.72, .80], [1.02, .855], [1.36, .905], [1.22, .815], [1.0, .725], [.78, .672], [.60, .652]]; vidrioFaro(F, [.5, .8], [1.25, .72]);
      l.recorte(F, () => { l.poli([[.47, .64], [.60, .64], [.70, .70], [.62, .80], [.47, .80]], '#15161a', .15); for (const [x, y, r] of [[.70, .727, .040], [.86, .757, .036]]) { l.punto([x, y], r * K * 1.25, '#1c1e23', .1); l.punto([x, y], r * K, '#dfe6ea', .05, .3); l.punto([x + .008, y + .008], r * K * .5, '#ffffff', .05) } l.linea([[.56, .775], [.74, .805], [1.03, .862], [1.34, .905]], 13 * mm, '#ffffff', .1); l.poli([[1.02, .80], [1.12, .84], [1.24, .862], [1.12, .79]], '#e8912c', .15) });
      l.poli([[0, .37], [.60, .37], [.55, .275], [0, .262]], NEG, .7, 0, 3); for (let y = .285; y < .37; y += .024) l.linea([[0, y], [.565, y]], 4 * mm, '#4b4a4d', .6); l.linea([[0, .378], [.60, .380], [.74, .425], [.98, .475]], 13 * mm, '#cfd2d4', .16, .9);
      l.poli([[.60, .445], [.66, .51], [.90, .56], [.97, .53], [.92, .485], [.72, .432]], NEG, .55, 0, 3); l.punto([.775, .494], .040 * K, '#c8ccce', .1, .6); l.punto([.775, .494], .029 * K, '#fff6de', .05); negro([[0, .235], [.8, .235], [1.0, .262], [1.0, .1], [0, .1]]);
      junta([[0, .80], [.45, .786], [.53, .775], [.74, .812], [1.05, .872], [1.38, .915]]); junta([[.62, .648], [.90, .69], [1.06, .72], [sx(1.31 + Rar * .8), .60]]);
      l.linea([[sx(.62), .392], [sx(-.80), .412]], 22 * mm, '#b9bcbe', .2, .85); l.linea([[sx(.62), .378], [sx(-.80), .398]], 6 * mm, '#76726a', .6);
      // cola: faros partidos entre la tapa y el costado
      const T = [at(.40, .855), at(.44, .915), at(.74, .955), at(1.02, .985), at(1.20, .985), at(1.02, .905), at(.80, .815), at(.52, .80)]; l.poli(T, '#4a0503', .08, 0, 4); l.recorte(T, () => { l.poli([at(.38, .79), at(1.3, .85), at(1.3, 1), at(.38, .92)], l.grad(at(.5, .8), at(.62, .98), '#8c0d08', '#d8231a', '#7c0a06'), .06); l.linea([at(.46, .895), at(.76, .930), at(1.10, .966)], 15 * mm, '#ff6a52', .1); l.linea([at(.46, .835), at(.78, .853), at(.96, .902)], 15 * mm, '#ff5a44', .1); l.poli([at(.40, .853), at(.61, .866), at(.60, .884), at(.42, .878)], '#f3e9df', .1); l.linea([at(.665, .78), at(.70, 1)], 7 * mm, '#2b0503', .5) });
      junta([at(0, 1.02), at(.60, 1.005), at(.68, .97), at(.66, .80), at(.56, .60), at(.42, .575), at(0, .575)]); l.linea([at(0, .845), at(.33, .855)], 20 * mm, '#c5c8ca', .16, .9);
      l.poli([at(0, .355), at(.62, .355), at(.78, .30), at(.82, .1), at(0, .1)], NEG, .65, 0, 3); l.poli([at(.60, .43), at(.78, .445), at(.78, .415), at(.60, .40)], '#a3140d', .1); l.poli([at(0, .565), at(.27, .565), at(.24, .42), at(0, .42)], '#cbc7bd', .4);
    } else {
      // ---- Basalt: doble barra que une las luces altas, faro abajo, plástico negro en arcos y zócalo
      l.poli([[0, .905], [.50, .885], [.56, .85], [.50, .825], [0, .825]], NEG, .25, 0, 3); for (const y of [.848, .884]) l.linea([[0, y], [.53, y - .004]], 10 * mm, '#8d9195', .2, .85);
      const D = [[.50, .885], [.80, .93], [1.22, .985], [1.10, .935], [.82, .885], [.54, .842]]; l.poli(D, NEG, .1, 0, 5); l.linea([[.545, .872], [.80, .912], [1.12, .958]], 19 * mm, '#ffffff', .08);
      l.poli([[0, .775], [.50, .765], [.47, .665], [0, .655]], NEG, .6, 0, 4); for (const y of [.69, .725]) l.linea([[0, y], [.46, y]], 7 * mm, '#4d4d51', .5); for (let z = .05; z < .47; z += .075) l.linea([[z, .665], [z, .765]], 5 * mm, '#39393c', .6);
      const F = [[.55, .80], [.66, .665], [.88, .652], [1.02, .69], [1.04, .775], [.86, .815]]; vidrioFaro(F, [.56, .8], [1.0, .68]); l.recorte(F, () => { l.punto([.86, .735], .056 * K, '#17181c', .1); l.punto([.86, .735], .046 * K, '#e3e9ec', .05, .3); l.punto([.87, .745], .022 * K, '#fff', .05); l.linea([[.57, .81], [.685, .66]], 34 * mm, '#ffffff', .1) });
      l.poli([[0, .585], [.60, .575], [.74, .52], [.72, .40], [.60, .365], [0, .365]], NEG, .7, 0, 4); for (const y of [.41, .455, .50, .545]) l.linea([[0, y], [.62, y]], 6 * mm, '#424246', .6); l.linea([[.655, .52], [.665, .40]], 13 * mm, '#d2341f', .3); l.poli([[.72, .53], [.90, .56], [.92, .44], [.74, .42]], NEG, .6, 0, 4); l.punto([.82, .49], .036 * K, '#d5d9db', .1, .5); l.punto([.82, .49], .024 * K, '#fff8e6', .05);
      l.poli([[0, .352], [.62, .352], [.74, .315], [.56, .262], [0, .262]], '#aeb0b0', .35, .5, 3); negro([[0, .255], [1.2, .30], [1.2, .1], [0, .1]]);
      junta([[0, .915], [.52, .90], [.82, .945], [1.26, 1.0]]);
      negro([[sx(1.35 - Rar), .1], [sx(1.35 - Rar), .37], [sx(-1.29 + Rar), .37], [sx(-1.29 + Rar), .1]]); l.linea([[sx(.68), .335], [sx(-.70), .335]], 26 * mm, '#9da0a1', .3, .6);
      for (const e of f.ejes) { const c = [sx(e), rueda], n = 30, R2 = Rar + .066; l.poli([...Array.from({ length: n + 1 }, (_, i) => [c[0] + Math.cos(i / n * Math.PI) * R2, c[1] + Math.sin(i / n * Math.PI) * R2 * .99]), [c[0] - R2, .1], [c[0] + R2, .1]], NEG, .6, 0, 2) }
      const T = [at(.42, 1.065), at(.80, 1.09), at(1.24, 1.095), at(1.08, 1.035), at(1.22, .975), at(1.02, .925), at(.74, .895), at(.44, .895)]; l.poli(T, '#1a0c0d', .08, 0, 6); for (const [a, b, c, d] of [[.45, 1.0, .055, .062], [.45, .915, .055, .062]]) l.poli([at(a, b), at(a, b + c), at(a + .36, b + c + .016), at(a + .36, b + d - .055)], l.grad(at(a, b), at(a + .36, b), '#ff4a35', '#c51b12', '#e5281b'), .06); l.linea([at(.84, 1.045), at(1.15, 1.075)], 20 * mm, '#e02a1c', .08); l.linea([at(.84, .945), at(1.12, .965)], 20 * mm, '#e02a1c', .08); l.linea([at(.46, .985), at(.80, .985)], 9 * mm, '#f1e4da', .1);
      junta([at(0, 1.135), at(.70, 1.125)]); junta([at(.68, .89), at(.60, .70), at(0, .69)]);
      l.poli([at(0, .665), at(.62, .665), at(.86, .60), at(1.10, .61), at(1.10, .1), at(0, .1)], NEG, .6, 0, 3); l.poli([at(0, .665), at(.27, .665), at(.24, .47), at(0, .47)], '#2c2b2f', .5); l.poli([at(0, .43), at(.48, .43), at(.66, .37), at(.60, .29), at(0, .27)], '#aeb0b0', .35, .5, 3); l.poli([at(.66, .47), at(.80, .485), at(.80, .455), at(.66, .44)], '#b51a10', .1); l.linea([at(.26, .77), at(.36, .772)], 12 * mm, '#8b8d8f', .3, .8);
    }
    // costado: puertas, tapa de nafta y sombra de las manijas
    const e1 = f.ejes[1], b0 = piso + .06; junta([[sx(.74), cin(.74)], [sx(.72), .62], [sx(.70), b0 + .08], [sx(.62), b0]]); junta([[sx(-.21), cin(-.21)], [sx(-.215), .6], [sx(-.19), b0]]); junta([[sx(-1.02), cin(-1.02)], [sx(-1.08), .92], [sx(e1 + Rar * .98 + .03), rueda + .26], [sx(e1 + Rar + .075), rueda + .02], [sx(-.80), b0]]); junta([[sx(.70), b0], [sx(-.80), b0]]);
    for (const x of [-.02, -.88]) l.poli([[sx(x + .10), cin(x) - .145], [sx(x - .10), cin(x) - .145], [sx(x - .09), cin(x) - .195], [sx(x + .09), cin(x) - .195]], '#cdc7ba', .5, 0, 5); if (!bas) l.linea([[sx(1.05), .70], [sx(.2), .765], [sx(-1.2), .835], [sx(-1.75), .87]], 5 * mm, '#fffdf6', .3);
    // ---- vidrios: se dibujan en vista lateral y se llevan a la superficie
    const cielo = (a, b) => l.grad(a, b, '#0b1119', '#1a2734', '#42586c', '#1c2936', '#0d141c'), brillo = (a, b, w, v0, v1) => { const k = l.x[0]; k.save(); k.globalAlpha = .20; l.poli([[a, v0], [a + w, v0], [b + w, v1], [b, v1]], '#a9c4d8', .05); k.restore() };
    l.a(p => uvV(...p)); const zS = z => { let lo = 0, hi = SV.S / 2; for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2; SV.en(k)[1] < z ? lo = k : hi = k } return lo }, a0 = zS(bas ? .93 : .88), r0 = SV.S - zS(bas ? .90 : .85);
    const pb = [[0, .0], [a0, .0], [a0 - .012, .84], [0, .87]]; l.poli(pb, '#0c0d10', .15, 0, 5); l.recorte(pb, () => { l.poli([[0, .05], [a0 - .02, .05], [a0 - .035, .78], [0, .81]], cielo([0, 0], [0, 1]), .05); brillo(.16, .04, .20, .05, .81); brillo(.42, .30, .05, .05, .81) });
    const lu = [[SV.S, .10], [r0 + .02, .10], [r0 + .03, .82], [SV.S, .85]]; l.poli(lu, '#0c0d10', .15, 0, 5); l.recorte(lu, () => { l.poli([[SV.S, .15], [r0 + .035, .15], [r0 + .045, .76], [SV.S, .79]], cielo([0, 0], [0, 1]), .05); brillo(SV.S - .30, SV.S - .20, .14, .15, .79); for (let v = .24; v < .8; v += .09) l.linea([[SV.S, v], [r0 + .06, v]], 1.2, '#33404c', .1) });
    l.a(([x, v]) => uvV(gx(x, v), v)); const q = bas ? { a: .80, b: .12, m: -.17, n: -.27, c: -1.17, d: -.90, o: -1.40, s: .76 } : { a: .74, b: .14, m: -.16, n: -.26, c: -1.10, d: -.80, o: -1.32, s: .73 };
    const v1 = [[q.a, .07], [q.b + .13, q.s - .08], [q.b, q.s], [q.m, q.s + .02], [q.m - .02, .07]], v2 = [[q.n - .02, .07], [q.n, q.s + .02], [q.d + .22, q.s + .01], [q.d, q.s - .06], [q.c - .06, .42], [q.o, .10], [q.o + .05, .07]];
    l.poli([[q.a + .04, .02], [q.b + .12, q.s], [q.b - .03, q.s + .05], [q.d + .18, q.s + .045], [q.d - .03, q.s - .02], [q.c - .10, .42], [q.o - .04, .06], [q.o, .02]], NEG, .3, 0, 4);
    for (const p of [v1, v2]) { l.poli(p, cielo([0, 0], [0, 1]), .05, 0, 2); l.recorte(p, () => { const c = (p[0][0] + p[p.length - 1][0]) / 2; brillo(c + .10, c - .08, .16, 0, 1) }) } l.linea([[q.c + .10, .07], [q.d - .02, q.s - .06]], 9 * mm * KV / K * 1.6, NEG, .4); l.linea([[q.a + .06, .015], [q.o - .06, .03]], 9 * mm, bas ? '#3a3a3e' : '#8d8f91', .2, .7);
    if (bas) l.poli([[-1.60, .20], [-1.46, .22], [-1.45, .15], [-1.60, .14]], '#c8341f', .3);
    // ---- capó y tapa del baúl, vistos de arriba
    l.a(p => uvT(...p)); l.linea([[g0.ini + .03, 0], [g0.ini + .01, .45], [g0.ini - .10, .72]], 26 * mm, '#1d1d20', .7); l.linea([[1.98, .52], [1.3, .665], [g0.ini - .05, .70]], 5 * mm, '#8f8a80', .7);
    const tx = l.c.map((c, i) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t });
    chapas[cual + liviano] = new THREE.MeshPhysicalMaterial({ map: tx[0], roughnessMap: tx[1], metalnessMap: tx[1], roughness: 1, metalness: 1, clearcoat: .75, clearcoatRoughness: .10, envMapIntensity: 1.25 });
  }
  // ---- malla
  const P = [], UV = [], I = [], pone = (p, q) => { P.push(...p); UV.push(q[0] / TW, 1 - q[1] / TH); return P.length / 3 - 1 }, tira = (A, B, inv) => { for (let i = 0; i < A.length - 1; i++) { const [a, b, c, d] = [A[i], A[i + 1], B[i], B[i + 1]]; inv ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c) } };
  const NV = liviano ? 13 : 20, RR = .055, ladoY = (c, y) => { let x = c.X * L - Math.sign(c.X) * (c.X > 0 ? fr(y) : co(y)) * ss(.72, 1, Math.abs(c.X)), z = c.Z * W * an(y); let o = 0; for (const e of f.ejes) { const d = Math.hypot(x - e, y - rueda) - Rar; if (bas) o = Math.max(o, f.aletas * (1 - ss(.050, .078, d)) * ss(.26, .46, y)); else o = Math.max(o, f.aletas * (1 - ss(0, .15, d))) } const yl = mz(.70, .87, lim((1.05 - x) / 2.8)), en = ss(.55, .8, Math.abs(c.nz)); o += en * (bas ? .012 * Math.exp(-(((y - .88) / .09) ** 2)) - .016 * Math.exp(-(((y - .55) / .13) ** 2)) * ss(1.0, .5, Math.abs(x + .2)) : .013 * Math.exp(-(((y - yl) / .035) ** 2)) - .014 * Math.exp(-(((y - .52) / .10) ** 2)) * ss(1.0, .6, Math.abs(x + .1))); if (bas && y < .40 && Math.abs(x) < 1) o += .018 * en * ss(.40, .36, y); return [x + c.nx * o, y, z + c.nz * o] };
  const bajo = x => { let y = piso + .06 * ss(1.75, 2.15, Math.abs(x)); for (const e of f.ejes) { const d = Math.abs(x - e); if (d < Rar) y = Math.max(y, rueda + Math.sqrt(Rar * Rar - d * d)) } return y };
  const crear = s => {                                                         // s: 1 lado +z, -1 lado -z
    const e = p => [p[0], p[1], p[2] * s], filas = [], topes = []; for (let j = 0; j <= NV; j++) filas.push(C.m.map(c => { const xb = c.X * L, a = bajo(xb), b = cin(xb) - RR, y = mz(a, b, Math.pow(j / NV, .92)); return pone(e(ladoY(c, y)), uvC(c.s, y)) }));
    for (let j = 1; j <= 5; j++) filas.push(C.m.map((c, i) => { const xb = c.X * L, b = cin(xb) - RR, p = ladoY(c, b), t = j / 5 * 1.5708, q = RR * (1 - Math.cos(t)); p[0] -= c.nx * q; p[2] = Math.max(0, p[2] - c.nz * q); p[1] = b + RR * Math.sin(t); if (j === 5) topes[i] = p; return pone(e(p), uvC(c.s, Math.min(p[1], y0T - .01))) }));
    for (let j = 0; j < filas.length - 1; j++) tira(filas[j], filas[j + 1], s > 0);
    const NK = liviano ? 6 : 10, xF = L - fr(cin(L)), top = []; for (let k = 0; k <= NK; k++) top.push(topes.map(p => { const q = k / NK, z = p[2] * (1 - q), d = p[0] > 0, cr = (d ? f.capo * Math.pow(ss(-.02, .85, xF - p[0]), .7) : f.baul * ss(0, .3, p[0] + L)); let y = p[1] + cr * (1 - Math.pow(1 - q, 2.6)); if (d) y -= .012 * ss(0, .06, z - mz(.62, .36, lim((p[0] - .9) / 1.25))) * ss(0, .3, xF - p[0]) * (1 - Math.pow(1 - q, 6)); return pone(e([p[0], y, z]), uvT(p[0], z)) })); for (let k = 0; k < NK; k++) tira(top[k], top[k + 1], s > 0);
    const NG = liviano ? 10 : 16, G = []; for (let j = 0; j <= NG; j++) G.push(SV.m.map(c => pone(e(cab(c.X, c.Z, j / NG)), uvV(c.s, j / NG)))); for (let j = 0; j < NG; j++) tira(G[j], G[j + 1], s > 0);
    const NT = 7, U = []; for (let k = 0; k <= NT; k++) U.push(SV.m.map(c => { const p = cab(c.X, c.Z, 1), q = k / NT; const u = [40 + (p[0] + 1) * 10, Y1 + 6 + 0]; const yy = yT(p[0]) - g0.comba * .6; return pone(e([p[0], yy + g0.comba * (1 - Math.pow(1 - q, 2.2)) * Math.sqrt(lim(1.0001 - Math.pow(Math.abs(c.X), 3))), p[2] * (1 - q)]), [TW / 2 + 42, Y1 + 38]) })); for (let k = 0; k < NT; k++) tira(U[k], U[k + 1], s > 0);
  }; crear(1); crear(-1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal, M = new Map(), k = i => Math.round(P[i * 3] * 2000) + '_' + Math.round(P[i * 3 + 1] * 2000) + '_' + Math.round(P[i * 3 + 2] * 2000); for (let i = 0; i < n.count; i++) { const q = k(i), a = M.get(q) || M.set(q, [0, 0, 0]).get(q); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i) } for (let i = 0; i < n.count; i++) { const a = M.get(k(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l) } }
  const chapa = new THREE.Mesh(g, chapas[cual + liviano]);

  // ---- piezas sueltas: manijas, espejos, bajos, pasarruedas, limpiaparabrisas, antena
  const col = h => ({ color: new THREE.Color(h) }), piezas = [], pieza = (geo, h, x, y, z, rx = 0, ry = 0, rz = 0, ex = 1, ey = 1, ez = 1) => { const m = new THREE.Mesh(geo); m.material = col(h); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(ex, ey, ez); piezas.push(m); return m }, caja = (a, b, c) => new THREE.BoxGeometry(a, b, c), esf = new THREE.SphereGeometry(1, liviano ? 12 : 20, liviano ? 8 : 14);
  const zEn = (x, y) => { const s = C.deX(x), p = C.en(s); return ladoY({ X: p[0], Z: p[1], nx: 0, nz: 1 }, y)[2] };
  for (const s of [1, -1]) {
    for (const x of [-.02, -.88]) { const y = cin(x) - .165; pieza(new THREE.CapsuleGeometry(.0135, .15, 3, 8), bas ? '#e9e5da' : '#c9cbcc', x, y, s * (zEn(x, y) + .020), 0, 0, Math.PI / 2 + .03) }
    const xm = .70, ym = cin(xm) + .085, zm = s * (W + .075); pieza(esf, bas ? NEG : f.color, xm, ym + .008, zm, 0, s * .16, 0, .062, .068, .118); pieza(esf, NEG, xm + .004, ym - .020, zm, 0, s * .16, 0, .060, .048, .112); pieza(caja(.02, .092, .175), '#7f93a3', xm - .052, ym + .004, zm, 0, s * .16, 0); pieza(caja(.075, .03, .12), NEG, xm + .01, ym - .045, s * (W - .035), s * -.25, 0, 0); if (bas) pieza(caja(.02, .010, .15), '#c9cbcc', xm + .058, ym - .012, zm, 0, s * .16, 0); else pieza(caja(.02, .010, .11), '#e8a04a', xm + .058, ym - .002, zm + s * .02, 0, s * .16, 0);
    for (const e of f.ejes) { const h = new THREE.Mesh(new THREE.CylinderGeometry(Rar + .004, Rar + .004, .34, 26, 1, true, Math.PI / 2 - .25, Math.PI + .5)); h.material = col('#0b0a0a'); h.rotation.x = Math.PI / 2; h.position.set(e, rueda, s * (W - .20)); piezas.push(h); const t = new THREE.Mesh(new THREE.CircleGeometry(Rar + .01, 26, 0, Math.PI)); t.material = col('#0b0a0a'); t.position.set(e, rueda, s * (W - .36)); if (s < 0) t.rotation.y = Math.PI; piezas.push(t); }
    pieza(caja(.52, .010, .016), '#101012', g0.ini - .21, cin(g0.ini - .2) + .115, s * .30 + .10, 0, .55, -.62); 
  }
  pieza(caja(3.5, .12, W * 1.5), '#0d0c0c', 0, piso + .10, 0); pieza(new THREE.CylinderGeometry(.003, .007, .26, 6), '#111', bas ? .10 : -.62, yT(bas ? .10 : -.62) + .14, 0, 0, 0, .75);
  if (bas) { pieza(caja(.16, .018, 1.02), NEG, g0.tFin - .10, yT(g0.tFin) + .012, 0, 0, 0, .10); pieza(caja(.010, .012, .96), '#c8341f', g0.tFin - .183, yT(g0.tFin) + .002, 0) }
  for (const [x, y] of [[L - fr(.86) + .012, .842], [-L + co(1.0) - .008, 1.0]]) if (bas) for (const k of [0, 1]) for (const s of [1, -1]) pieza(caja(.016, .017, .105), '#d3d6d8', x, y + k * .042 + .010, s * .042, s * .56, 0, 0);
  // ---- patente y letras
  const pl = (w, h, dib, x, y, ry, incl = 0) => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); dib(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, transparent: true })); m.position.set(x, y, 0); m.rotation.set(0, ry, 0); m.rotateX(incl); return m };
  const pat = (x, w, h) => { x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7f5ee'; x.fillRect(4, 4, w - 8, h - 8); x.fillStyle = '#22408f'; x.fillRect(4, 4, w - 8, h * .24); x.fillStyle = '#111'; x.font = `800 ${h * .60}px Numero,Barlow,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(bas ? 'BASALT' : 'CRONOS', w / 2, h * .635) }, H = Math.PI / 2, hijos = [];
  hijos.push(pl(.40, .13, pat, L + (bas ? .004 : .010), bas ? .615 : .50, H), pl(.40, .13, pat, -L - (bas ? .012 : .006), bas ? .565 : .49, -H)); if (!bas) hijos.push(pl(.21, .105, (x, w, h) => { x.fillStyle = '#eef0f1'; x.font = `800 ${h * 1.05}px Numero,Barlow,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FIAT', w / 2, h * .56) }, L - fr(.70) + .012, .705, H), pl(.15, .05, (x, w, h) => { x.fillStyle = '#9b1b1b'; x.font = `800 ${h}px Numero,Barlow,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FIAT', w / 2, h * .56) }, -L + co(.93) - .008, .93, -H));

  // ---- ruedas
  const mU = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .35, side: THREE.DoubleSide }), sal = new THREE.Group(), cj = new THREE.Group(); sal.add(cj); sal.userData.caja = cj; cj.add(chapa, new THREE.Mesh(unir(piezas), mU), ...hijos);
  const R = rueda, rad = R * .70, claro = bas ? '#8e9194' : '#d2d4d6', osc = bas ? '#26272a' : '#4b4d50', per = [[rad * .97, -.09], [R * .80, -.104], [R * .93, -.100], [R * .985, -.080], [R, -.055], [R, .055], [R * .985, .080], [R * .93, .100], [R * .80, .104], [rad * .97, .09]].map(p => new THREE.Vector2(...p));
  const rayo = (a, b, w0, w1, z0, z1) => { const s = new THREE.Shape(); s.moveTo(a, -w0); s.lineTo(b, -w1); s.lineTo(b, w1); s.lineTo(a, w0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelThickness: .005, bevelSize: .004, bevelSegments: 1 }); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + mz(z0, z1, lim((p.getX(i) - a) / (b - a)))); g.computeVertexNormals(); return g };
  const rG = {}; for (const s of [1, -1]) {
    const q = [], m = (g, h, z = 0, rz = 0) => { const o = new THREE.Mesh(g); o.material = col(h); o.position.z = z * s; o.rotation.z = rz; if (s < 0) { o.rotation.order = 'ZYX'; o.rotation.set(0, Math.PI, 0); o.userData.mat = new THREE.Matrix4().makeRotationZ(rz) } q.push(o); return o };
    const n = new THREE.Mesh(new THREE.LatheGeometry(per, liviano ? 28 : 44)); n.material = col(GOMA); n.rotation.x = H; q.push(n); m(new THREE.CircleGeometry(rad, 32), '#121214', .015); m(new THREE.CircleGeometry(rad * .60, 24), '#6d6a66', .020); m(new THREE.RingGeometry(rad * .90, rad * 1.0, 36), osc, .075); m(new THREE.TorusGeometry(rad * .985, .011, 8, 40), claro, .092); m(new THREE.CylinderGeometry(rad * .97, rad * .97, .09, 32, 1, true).rotateX(H), osc, .045);
    const N = bas ? 6 : 5; for (let k = 0; k < N; k++) for (const o of bas ? [-.17, .17] : [-.19, .19]) { const a = k / N * 6.2832 + o + H; m(rayo(.045, rad * .95, bas ? .020 : .015, bas ? .017 : .020, .062, .070), osc, 0, a); m(rayo(.06, rad * .94, bas ? .010 : .009, bas ? .009 : .014, .070, .078), claro, 0, a) }
    m(new THREE.CylinderGeometry(.055, .062, .03, 20).rotateX(H), osc, .082); m(new THREE.CylinderGeometry(.034, .034, .012, 18).rotateX(H), bas ? '#c9cbcc' : '#8f1c1c', .100); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + .3; const t = m(new THREE.CylinderGeometry(.007, .007, .02, 6).rotateX(H), '#2b2b2d', .097); t.position.x = Math.cos(a) * .045; t.position.y = Math.sin(a) * .045 }
    rG[s] = unir(q) }
  for (const s of [1, -1]) for (const e of f.ejes) { const r = new THREE.Mesh(rG[s], mU); r.position.set(e, R, s * (W - .118)); r.rotation.order = 'YZX'; r.userData = { rueda: true, delantera: e > 0, lado: s, radio: R }; sal.add(r) }
  sal.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); return sal;
}
