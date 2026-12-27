// Modelos de la maqueta: árboles, piedras, matas, pines y los dos autos. Toda la geometría es propia y se arma en el navegador.
import * as THREE from 'three';

export function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const mezcla = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

/* Junta varias mallas en una sola, con el color de cada material por vértice: menos llamadas de dibujo */
export function unir(mallas, op = {}) {
  const P = [], N = [], K = [], I = []; let b = 0; const nm = new THREE.Matrix3(), v = V(0, 0, 0);
  const hojas = []; for (const r of mallas) { r.updateMatrixWorld(true); r.traverse(o => o.isMesh && hojas.push(o)) }
  for (const m of hojas) { const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = m.material.color, M = m.userData.mat ? m.userData.mat.clone().multiply(m.matrix) : m.matrixWorld; nm.getNormalMatrix(M); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b) } const x = g.index; if (x) for (let i = 0; i < x.count; i++) I.push(b + x.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); b += p.count }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
/* Material con color por vértice y un poco de luz propia (los pines y la ruta mantienen su rojo aunque estén en sombra) */
export function conBrillo(e, op) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, ...op }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*${e.toFixed(3)};`) }; m.customProgramCacheKey = () => 'brillo' + e; return m }

class Malla {   // junta triángulos con color y normal por vértice
  constructor() { this.p = []; this.n = []; this.c = [] }
  tri(a, b, c, na, nb, nc, ca, cb, cc) { for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z); for (const v of [na, nb, nc]) this.n.push(v.x, v.y, v.z); for (const v of [ca, cb, cc]) this.c.push(v.r, v.g, v.b) }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g }
  tronco(h, r0, r1, col, x = 0, z = 0, dx = 0, dz = 0, y0 = 0) {
    const k = 6; for (let i = 0; i < k; i++) {
      const a = i / k * 6.283, b = (i + 1) / k * 6.283, n1 = V(Math.cos(a), 0, Math.sin(a)), n2 = V(Math.cos(b), 0, Math.sin(b));
      const p = (n, r, y, f) => V(x + n.x * r + dx * f, y, z + n.z * r + dz * f);
      const A = p(n1, r0, y0, 0), B = p(n2, r0, y0, 0), D = p(n1, r1, y0 + h, 1), E = p(n2, r1, y0 + h, 1);
      this.tri(A, D, B, n1, n1, n2, col, col, col); this.tri(B, D, E, n2, n1, n2, col, col, col);
    }
  }
}

/* Ciprés: ramas caídas en pisos, puntas claras y corazón oscuro. Altura 1 */
export function cipres(semilla, pisos = 17, ramas = 10) {
  const r = azar(semilla), m = new Malla(), osc = C('#0a0f08'), med = C('#2c3d1d'), cla = C('#b4bf62');
  m.tronco(.2, .028, .024, C('#4a2f1c'));
  for (let i = 0; i < pisos; i++) {
    const t = i / (pisos - 1), y = .13 + t * .83, R = (.23 * Math.pow(1 - t, .78) + .016) * (.82 + r() * .34), n = Math.max(5, Math.round(ramas * (1 - t * .45)));
    for (let j = 0; j < n; j++) {
      const a = (j + r() * .7 + i * .5) / n * 6.283, d = V(Math.cos(a), 0, Math.sin(a)), l = V(-d.z, 0, d.x), L = R * (.75 + r() * .45), w = L * (.40 + r() * .14) + .008, cae = L * (.34 + r() * .26);
      const O = V(0, y + .035, 0), P = d.clone().multiplyScalar(L).add(V(0, y - cae, 0)), M = d.clone().multiplyScalar(L * .60).add(V(0, y - cae * .30 + .014, 0));
      const I = M.clone().addScaledVector(l, w * .62).add(V(0, -w * .38, 0)), D = M.clone().addScaledVector(l, -w * .62).add(V(0, -w * .38, 0));
      const N = d.clone().multiplyScalar(.75).add(V(0, .85, 0)).normalize(), NI = N.clone().addScaledVector(l, .55).normalize(), ND = N.clone().addScaledVector(l, -.55).normalize();
      const luz = .30 + t * .45 + r() * .35, cp = mezcla(med, cla, luz), cm = mezcla(osc, med, .55 + t * .4), cl = mezcla(osc, med, .25 + t * .3);
      m.tri(O, I, M, N, NI, N, osc, cl, cm); m.tri(O, M, D, N, N, ND, osc, cm, cl); m.tri(M, I, P, N, NI, N, cm, cl, cp); m.tri(M, P, D, N, N, ND, cm, cp, cl);
    }
  }
  return m.geo();
}

/* Coihue y lenga: copa de almohadillas sobre ramas. forma: 'lenga' (redonda) o 'coihue' (en mesetas) */
export function copa(semilla, forma, cant = 58) {
  const r = azar(semilla), m = new Malla(), osc = C('#0b1008'), med = C(forma === 'lenga' ? '#2f3a17' : '#263316'), cla = C(forma === 'lenga' ? '#b3b25c' : '#95a04e');
  const tr = C('#4b3322'); m.tronco(.36, .036, .026, tr, 0, 0, .02, 0);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(); m.tronco(.22, .020, .009, tr, .02, 0, Math.cos(a) * .2, Math.sin(a) * .2, .30) }
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, cen = V(0, .62, 0);
  for (let i = 0; i < cant; i++) {
    const u = (i + .5) / cant, fi = i * 2.39996 + r() * .5; let c;
    if (forma === 'coihue') { const piso = i % 4, R = [.34, .30, .22, .10][piso] * Math.sqrt(.25 + r() * .8); c = V(Math.cos(fi) * R + (piso % 2 ? .05 : -.04), .43 + piso * .155 + r() * .03, Math.sin(fi) * R) }
    else { const y = 1 - 1.62 * u, q = Math.sqrt(Math.max(0, 1 - y * y)); c = V(Math.cos(fi) * q * .33, .62 + y * .27, Math.sin(fi) * q * .33).add(V((r() - .5) * .05, (r() - .5) * .05, (r() - .5) * .05)) }
    const s = (.078 + r() * .038) * (forma === 'coihue' ? 1.1 : 1), out = c.clone().sub(cen).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out.clone().add(V(0, forma === 'coihue' ? 2.2 : .75, 0)).normalize());
    const h = Math.min(1, Math.max(0, (c.y - .36) / .56)), tono = r() * .3;
    for (let k = 0; k < 60; k += 3) {
      const v = [0, 1, 2].map(j => V(ico.getX(k + j), ico.getY(k + j), ico.getZ(k + j)));
      if (v[0].y + v[1].y + v[2].y < -1.2) continue;
      const pos = v.map(p => p.clone().multiply(V(s * 1.12, s * .50, s * 1.12)).applyQuaternion(q).add(c));
      const nor = v.map(p => p.clone().applyQuaternion(q).multiplyScalar(.8).add(out.clone().multiplyScalar(.55)).add(V(0, .25, 0)).normalize());
      const col = v.map(p => mezcla(osc, mezcla(med, cla, h * .55 + tono), (p.y * .5 + .5) * (.12 + h * .95)));
      m.tri(...pos, ...nor, ...col);
    }
  }
  return m.geo();
}

export function piedra(semilla) {
  const r = azar(semilla), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, e = [1.25, .78, .92].map(v => v * (.85 + r() * .3)), col = [], f = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + .10 * Math.sin(v.x * 2.4 + f[0]) + .09 * Math.sin(v.z * 3 + f[1]) + .07 * Math.sin(v.y * 3.3 + f[2]); v.multiplyScalar(k).multiply(V(...e)); p.setXYZ(i, v.x, v.y + .35, v.z); const c = mezcla(C('#6a4a38'), C('#d9b094'), v.y * .55 + .45); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
export function coiron(semilla) {
  const r = azar(semilla), m = new Malla();
  for (let i = 0; i < 13; i++) {
    const a = r() * 6.283, d = V(Math.cos(a), 0, Math.sin(a)), l = V(-d.z, 0, d.x).multiplyScalar(.055), L = .5 + r() * .6, inc = .35 + r() * .8, N = V(d.x * .3, .95, d.z * .3);
    const b = d.clone().multiplyScalar(.05), M = d.clone().multiplyScalar(inc * .35).add(V(0, L * .72, 0)), P = d.clone().multiplyScalar(inc).add(V(0, L * (.95 - inc * .25), 0)), c0 = C('#3a3512'), c1 = C(r() < .5 ? '#7d7a2c' : '#a89a48'), c2 = C('#d9c46f');
    m.tri(b.clone().add(l), M, b.clone().sub(l), N, N, N, c0, c1, c0); m.tri(b.clone().add(l), M.clone().add(l.clone().multiplyScalar(.6)), M, N, N, N, c0, c1, c1); m.tri(M.clone().add(l.clone().multiplyScalar(.6)), P, M, N, N, N, c1, c2, c1);
  }
  return m.geo();
}

/* ---------- Pines: escudo con bisel e ícono en relieve ---------- */
export const ROJO = '#a62a1e'; const MPIN = [];
const F = (...p) => { const s = new THREE.Shape(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); return s };
const circ = (x, y, r) => F(...Array.from({ length: 22 }, (_, i) => [x + r * Math.cos(i / 22 * 6.2832), y + r * Math.sin(i / 22 * 6.2832)]));
const pino = (x, y, h) => F([x, y + h], [x + h * .24, y + h * .60], [x + h * .13, y + h * .60], [x + h * .34, y + h * .2], [x + .035, y + h * .2], [x + .035, y], [x - .035, y], [x - .035, y + h * .2], [x - h * .34, y + h * .2], [x - h * .13, y + h * .60], [x - h * .24, y + h * .60]);
const onda = y => { const s = new THREE.Shape(), n = 16; for (let i = 0; i <= n; i++) { const x = -.42 + .84 * i / n, v = y + .045 * Math.sin(i / n * 12.57); i ? s.lineTo(x, v + .04) : s.moveTo(x, v + .04) } for (let i = n; i >= 0; i--) s.lineTo(-.42 + .84 * i / n, y + .045 * Math.sin(i / n * 12.57) - .04); s.closePath(); return s };
export const ICONOS = {
  // San Martín: velero en el Lácar · Falkner: carpa · Traful: pinos del bosque sumergido · Angostura: arrayán · Frey: agujas · Bariloche: torre del Centro Cívico
  sma: () => [F([-.02, -.12], [-.02, .46], [-.34, -.12]), F([.05, -.12], [.05, .34], [.30, -.12]), F([-.40, -.18], [.38, -.18], [.24, -.36], [-.26, -.36])],
  falkner: () => { const s = F([0, .40], [.46, -.32], [-.46, -.32]); s.holes.push(F([0, .10], [.17, -.32], [-.17, -.32])); return [s, F([-.02, .36], [.10, .52], [.16, .48], [.05, .33])] },
  traful: () => [pino(-.22, -.12, .50), pino(.20, -.12, .62), onda(-.22), onda(-.36)],
  angostura: () => [circ(-.17, .16, .19), circ(.17, .18, .20), circ(0, .32, .20), circ(.01, .08, .17), F([-.06, -.40], [-.05, -.02], [-.20, .10], [-.14, .14], [0, .03], [.14, .14], [.19, .09], [.05, -.03], [.08, -.40])],
  frey: () => [F([-.46, -.34], [-.30, .08], [-.23, .0], [-.12, .40], [-.05, .20], [.04, .50], [.13, .14], [.21, .28], [.30, -.02], [.46, -.34])],
  bariloche: () => { const s = F([-.17, -.38], [-.17, .16], [-.23, .16], [0, .52], [.23, .16], [.17, .16], [.17, -.38]); s.holes.push(new THREE.Path(circ(0, .04, .085).getPoints(20))); return [s, F([-.44, -.38], [-.44, -.10], [-.34, .04], [-.22, -.08], [-.22, -.38]), F([.22, -.38], [.22, -.08], [.34, .04], [.44, -.10], [.44, -.38])] },
  cartel: () => [F([-.045, -.42], [-.045, .46], [.045, .46], [.045, -.42]), F([-.30, .16], [-.30, .38], [.24, .38], [.36, .27], [.24, .16]), F([.30, -.14], [.30, .08], [-.24, .08], [-.36, -.03], [-.24, -.14])]
};
export function pin(tipo, chico, liviano) {
  const e = new THREE.Shape(), R = .5;               // arriba redondo, abajo en punta
  e.moveTo(0, 0); e.quadraticCurveTo(.05, .03, .12, .10); e.lineTo(.43, .40); e.quadraticCurveTo(.5, .47, R, .62); e.absarc(0, .72, R, -.10, Math.PI + .10); e.quadraticCurveTo(-.5, .47, -.43, .40); e.lineTo(-.12, .10); e.quadraticCurveTo(-.05, .03, 0, 0);
  const g = new THREE.ExtrudeGeometry(e, { depth: .07, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: liviano ? 1 : 3, curveSegments: liviano ? 14 : 28 }); g.translate(0, 0, -.035);
  const base = { color: C(chico ? '#4b3b31' : ROJO) }, rel = { color: C(chico ? '#d9cdb4' : '#fbeecb') }, partes = [new THREE.Mesh(g, base)];
  const ig = new THREE.ExtrudeGeometry((ICONOS[tipo] || ICONOS.cartel)(), { depth: .035, bevelEnabled: true, bevelThickness: .01, bevelSize: .008, bevelSegments: 1, curveSegments: liviano ? 7 : 14 });
  for (const s of [0, Math.PI]) { const i = new THREE.Mesh(ig, rel); i.scale.setScalar(.66); i.position.set(0, .71, 0); i.rotation.y = s; i.translateZ(.058); partes.push(i) }
  return new THREE.Mesh(unir(partes), MPIN[chico ? 1 : 0] ||= conBrillo(chico ? .18 : .40));
}

/* ---------- Autos ---------- */
export const curva = pts => { const c = pts.slice().sort((a, b) => a[0] - b[0]); return x => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const a = c[i - 1], b = c[i]; let t = (x - a[0]) / (b[0] - a[0]); const m0 = i > 1 ? (b[1] - c[i - 2][1]) / (b[0] - c[i - 2][0]) : (b[1] - a[1]) / (b[0] - a[0]), m1 = i < c.length - 1 ? (c[i + 1][1] - a[1]) / (c[i + 1][0] - a[0]) : (b[1] - a[1]) / (b[0] - a[0]), h = b[0] - a[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * m1 } return c[c.length - 1][1] } };
export { auto } from './autos.js';

/* Cielo simple para los reflejos de la chapa y los vidrios */
export function entorno(render) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 24), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50, c = y > 0 ? mezcla(C('#f7e6c2'), C('#7fa6d6'), Math.pow(y, .55)) : mezcla(C('#b59a66'), C('#4a4024'), -y * 1.6); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sol = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.4, 5) })); sol.position.set(28, 24, -26); s.add(sol);
  const pm = new THREE.PMREMGenerator(render), t = pm.fromScene(s, .03).texture; pm.dispose(); return t;
}

// casita de los pueblos: cuatro paredes y techo a dos aguas
export function casita(techo) {
  const g = new THREE.BufferGeometry(), P = [], K = [], a = .5, b = .36, h = .34, c = .62, v = .06, m = new THREE.Color('#e6d6b8'), t = new THREE.Color(techo);
  const cara = (l, k) => { for (const i of l.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { P.push(...l[i]); K.push(k.r, k.g, k.b) } };
  cara([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], m); cara([[a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]], m);
  for (const x of [-a, a]) { cara([[x, 0, -b], [x, 0, b], [x, h, b], [x, h, -b]], m); cara([[x, h, -b], [x, h, b], [x, c, 0]], m) }
  cara([[-a - v, h - .04, b + v], [a + v, h - .04, b + v], [a + v, c, 0], [-a - v, c, 0]], t); cara([[a + v, h - .04, -b - v], [-a - v, h - .04, -b - v], [-a - v, c, 0], [a + v, c, 0]], t);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}
