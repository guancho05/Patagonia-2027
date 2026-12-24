// Modelos de la maqueta: árboles, piedras, matas, pines y los dos autos. Toda la geometría es propia y se arma en el navegador.
import * as THREE from 'three';

export function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const mezcla = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

/* Junta varias mallas en una sola, con el color de cada material por vértice: menos llamadas de dibujo */
export function unir(mallas, op = {}) {
  const P = [], N = [], K = [], I = []; let b = 0; const nm = new THREE.Matrix3(), v = V(0, 0, 0);
  for (const m of mallas) { m.updateMatrix(); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = m.material.color, M = m.userData.mat ? m.userData.mat.clone().multiply(m.matrix) : m.matrix; nm.getNormalMatrix(M); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b) } const x = g.index; if (x) for (let i = 0; i < x.count; i++) I.push(b + x.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); b += p.count }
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
const curva = pts => { const c = pts.slice().sort((a, b) => a[0] - b[0]); return x => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const a = c[i - 1], b = c[i]; let t = (x - a[0]) / (b[0] - a[0]); const m0 = i > 1 ? (b[1] - c[i - 2][1]) / (b[0] - c[i - 2][0]) : (b[1] - a[1]) / (b[0] - a[0]), m1 = i < c.length - 1 ? (c[i + 1][1] - a[1]) / (c[i + 1][0] - a[0]) : (b[1] - a[1]) / (b[0] - a[0]), h = b[0] - a[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * m1 } return c[c.length - 1][1] } };
const FICHA = {   // metros; el frente mira a +x. Medidas generales de cada modelo, perfil propio
  cronos: { largo: 4.36, ancho: 1.73, ejes: [1.32, -1.20], rueda: .315, piso: .19,
    cintura: [[-2.18, .92], [-2.0, 1.02], [-1.5, 1.05], [-.6, .98], [.6, .94], [.95, .93], [1.6, .87], [2.0, .80], [2.18, .74]],
    techo: [[-1.72, 1.045], [-1.42, 1.17], [-.92, 1.38], [-.3, 1.485], [.1, 1.485], [.36, 1.42], [.78, 1.17], [1.14, .915]], vidrioAtras: -.90, parabrisas: .34, ventana: [-1.28, .80], parante: -.18,
    color: '#e9e6dc', techoColor: '#1d1c1b', plastico: 0, llanta: '#c9ccd0' },
  basalt: { largo: 4.35, ancho: 1.765, ejes: [1.36, -1.28], rueda: .355, piso: .25,
    cintura: [[-2.17, 1.05], [-2.0, 1.16], [-1.6, 1.18], [-.6, 1.09], [.6, 1.06], [.95, 1.05], [1.6, 1.02], [2.0, .97], [2.17, .92]],
    techo: [[-1.98, 1.17], [-1.60, 1.33], [-1.05, 1.50], [-.4, 1.595], [.05, 1.595], [.34, 1.53], [.76, 1.29], [1.12, 1.04]], vidrioAtras: -1.02, parabrisas: .32, ventana: [-1.42, .78], parante: -.20,
    color: '#ece4d0', techoColor: '#23201e', plastico: .30, llanta: '#8d9094' }
};
const PIEZAS = (mat, glsl, u) => { const m = mat.clone(); m.onBeforeCompile = sh => {
  for (const k in u) sh.uniforms[k] = { value: u[k] };
  const un = Object.keys(u).map(k => `uniform ${typeof u[k] === 'number' ? 'float' : 'vec2'} ${k};`).join('');
  sh.vertexShader = 'attribute float dato; varying float vD; varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=dato; vO=position;');
  sh.fragmentShader = 'varying float vD; varying vec3 vO;' + un + `
    float caja(float v,float a,float b){ float w=fwidth(v)+.0008; return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v)); }
    float max3(float a,float b,float c){ return max(a,max(b,c)); }
    vec4 kNeg, kVid, kFaro, kCola;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float mNeg=0.,mVid=0.,mFaro=0.,mCola=0.; { ${glsl} }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.019,.017),mNeg); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.018,.032),mVid); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.90,.84),mFaro); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.008,.004),mCola);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.8,mNeg),.08,max3(mVid,mFaro,mCola));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.5,.43,.3)*mFaro+vec3(.16,.0,.0)*mCola;');
  }; m.customProgramCacheKey = () => glsl; return m };
function pintura(mat, f, L, W, Rar, bas) {
  const g = `float x=vO.x,y=vO.y,z=abs(vO.z),bajo=vD-y,del=step(L-.55,x),atr=step(x,-L+.55); vec2 rA=vec2(x-ejes.x,y-rueda),rB=vec2(x-ejes.y,y-rueda); float arco=min(length(rA),length(rB))-Rar;` + (bas ? `
    mFaro=del*max(caja(bajo,.075,.120)*caja(z,.20,2.), caja(bajo,.19,.30)*caja(z,.50,.80)*step(L-.30,x));                       // luz diurna arriba, faro abajo
    mNeg=max(del*step(L-.16,x)*caja(y,.36,.70)*caja(z,-1.,.50-(.70-y)*.25), step(y,piso+.15));
    mNeg=max(mNeg,step(arco,.085)*step(W*.72,z)); mNeg=max(mNeg,del*caja(bajo,.120,.185)*caja(z,.42,2.)*step(L-.30,x)); mNeg=max(mNeg,step(y,.52)*step(x,-L+.20));
    mCola=atr*caja(bajo,.13,.27)*caja(z,.50,2.)*step(x,-L+.38);` : `
    float fino=clamp((x-(L-.52))/.52,0.,1.);
    mFaro=del*caja(bajo,.10-.02*fino,.115+.085*fino)*caja(z,.46,2.);
    mNeg=max(del*step(L-.14,x)*max(caja(bajo,.085,.150)*caja(z,-1.,.455), caja(y,.27,.46)*caja(z,-1.,.60-(.46-y)*.4)), step(y,piso+.035)); mNeg=max(mNeg,del*step(L-.22,x)*caja(y,.30,.40)*caja(z,.66,.80));
    mNeg=max(mNeg,step(y,.33)*step(x,-L+.16));
    mCola=atr*caja(bajo,.10,.235)*caja(z,.40,2.)*step(x,-L+.42);`) + ` mNeg*=1.-max(mFaro,mCola); mNeg=max(mNeg,step(arco,.012)); mVid=0.;`;
  return PIEZAS(mat, g, { L, W, Rar, rueda: f.rueda, piso: f.piso, ejes: new THREE.Vector2(...f.ejes) });
}
function vidrios(mat, f, x0, x1) {
  return PIEZAS(mat, `float x=vO.x,t=vD,l=min(t,1.-t)/.3,u=abs((t-.3)/.4*2.-1.);
    if(l<=1.){ float al=caja(l,.10,.88); mVid=al*caja(x,ven.x,ven.y); mNeg=max(al*caja(x,ven.x-.05,ven.y+.03),caja(l,.02,.10)*caja(x,ven.x-.05,ven.y+.2))*(1.-mVid); float pa=caja(x,par-.045,par+.045)*al; mNeg=max(mNeg,pa); mVid*=1.-pa; }
    else { mVid=caja(u,-1.,.88)*max(caja(x,luna.y,x1-.03),caja(x,x0+.10,luna.x)); }`, { x0, x1, par: f.parante, ven: new THREE.Vector2(...f.ventana), luna: new THREE.Vector2(f.vidrioAtras, f.parabrisas) });
}
export function auto(cual, liviano) {
  const f = FICHA[cual], L = f.largo / 2, W = f.ancho / 2, cin = curva(f.cintura), tec = curva(f.techo), gr = new THREE.Group();
  const M = { car: new THREE.MeshPhysicalMaterial({ color: f.color, roughness: .38, clearcoat: .7, clearcoatRoughness: .22 }), vid: new THREE.MeshPhysicalMaterial({ color: '#141b26', roughness: .10, metalness: .1, clearcoat: 1 }), neg: new THREE.MeshStandardMaterial({ color: '#25221f', roughness: .75 }),
    faro: new THREE.MeshPhysicalMaterial({ color: '#f3f1e8', roughness: .12, clearcoat: 1, emissive: '#fff2cf', emissiveIntensity: .25 }), cola: new THREE.MeshPhysicalMaterial({ color: '#c0160f', roughness: .2, clearcoat: 1, emissive: '#7a0500', emissiveIntensity: .5 }), crom: new THREE.MeshStandardMaterial({ color: f.llanta, roughness: .3, metalness: .55 }), goma: new THREE.MeshStandardMaterial({ color: '#191817', roughness: .9 }), goma2: new THREE.MeshBasicMaterial({ color: '#0b0a09', side: THREE.DoubleSide }), pat: new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: .6 }) };
  M.techo = f.techoColor ? new THREE.MeshPhysicalMaterial({ color: f.techoColor, roughness: .3, clearcoat: .8 }) : M.car;
  // malla por secciones: filas de puntos -> triángulos repartidos por material según la posición
  const armar = (filas, mat, dato) => {
    const nf = filas.length, np = filas[0].length, pos = [], idx = []; const ex = []; filas.forEach((q, i) => q.forEach((p, j) => { pos.push(...p); ex.push(dato(p, i, j)) }));
    for (let i = 0; i < nf - 1; i++) for (let j = 0; j < np - 1; j++) { const a = i * np + j, b = a + 1, c = a + np, d = c + 1; idx.push(a, c, b, b, c, d) }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const nn = g.attributes.normal; for (let i = 0; i < nf; i++) { const a = i * np, b = a + np - 1; const v = V(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(b, v.x, v.y, v.z) }
    const grupos = {}; for (let k = 0; k < idx.length; k += 6) { const i = Math.floor(k / 6 / (np - 1)), j = (k / 6) % (np - 1), s = [idx[k], idx[k + 1], idx[k + 2], idx[k + 5]], c = [0, 1, 2].map(e => s.reduce((t, v) => t + pos[v * 3 + e], 0) / 4); (grupos[mat(c, i, j)] ||= []).push(...idx.slice(k, k + 6)) }
    for (const n in grupos) { const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.setAttribute('normal', g.attributes.normal); h.setAttribute('dato', new THREE.Float32BufferAttribute(ex, 1)); h.setIndex(grupos[n]); const m = new THREE.Mesh(h, M[n]); gr.add(m) }
  };
  const NP = liviano ? 44 : 72, NX = liviano ? 62 : 104, sup = (t, n) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);
  // --- carrocería baja
  const Rar = f.rueda + .075, filas = [], xs = [];
  for (let i = 0; i <= 10; i++) xs.push([-L, i / 10 * .86]); for (let i = 0; i <= 8; i++) xs.push([-L + .16 * (1 - Math.cos(i / 8 * 1.5708)), .86 + .14 * Math.sin(i / 8 * 1.5708)]);
  for (let i = 1; i < NX; i++) xs.push([-L + .16 + (2 * L - .32) * i / NX, 1]);
  for (let i = 8; i >= 0; i--) xs.push([L - .16 * (1 - Math.cos(i / 8 * 1.5708)), .86 + .14 * Math.sin(i / 8 * 1.5708)]); for (let i = 10; i >= 0; i--) xs.push([L, i / 10 * .86]);
  const anchoEn = x => W * (1 - .13 * Math.pow(Math.max(0, x - .9) / (L - .9), 2.2) - .09 * Math.pow(Math.max(0, -x - 1.0) / (L - 1.0), 2.2));
  const costado = (x, y) => { const yt = cin(x), yb = f.piso, v = Math.min(1, Math.max(0, (y - yb) / (yt - yb))); return anchoEn(x) * (1 - .10 * v * v * v - .035 * (1 - v)) };
  for (const [x, k] of xs) {
    const yt = cin(x), yb = f.piso + .10 * Math.pow(Math.max(0, Math.abs(x) - 1.7) / .48, 2), yc = (yt + yb) / 2, h = (yt - yb) / 2, w = anchoEn(x), fila = [];
    for (let j = 0; j <= NP; j++) {
      const a = -Math.PI / 2 + j / NP * 6.2832; let z = sup(Math.cos(a), 7) * w * k, y = yc + sup(Math.sin(a), 6) * h * k; const v = (y - yb) / (2 * h);
      z *= 1 - .10 * v * v * v - .035 * (1 - v); z *= 1 + .014 * Math.exp(-Math.pow((v - .70) / .06, 2)); y += .035 * Math.max(0, v - .85) / .15 * (1 - Math.pow(z / w, 2));
      let xx = x; if (k < .87) xx += Math.sign(x) * (.05 * (1 - (k / .86) ** 2) - .07 * Math.max(0, v - .5));
      for (const e of f.ejes) { const d = Math.abs(x - e); if (d < Rar && Math.abs(z) > w * .5) y = Math.max(y, f.rueda + Math.sqrt(Rar * Rar - d * d)) }
      fila.push([xx, y, z]);
    }
    filas.push(fila);
  }
  const bas = cual === 'basalt'; M.chapa = pintura(M.car, f, L, W, Rar, bas);
  armar(filas, () => 'chapa', p => cin(p[0]));
  // --- habitáculo
  const [x0, x1] = [f.techo[0][0], f.techo[f.techo.length - 1][0]], cab = [], NC = 40, N2 = liviano ? 46 : 84;
  for (let i = 0; i <= N2; i++) {
    const x = x0 + (x1 - x0) * i / N2, yb = cin(x) - .03, yt = Math.max(yb + .004, tec(x)), h = yt - yb, fila = [], wb = anchoEn(x) * .895, wt = Math.min(wb, W * .70 * (1 - .06 * Math.pow(Math.max(0, Math.abs(x + .2) - .6), 2))), q = Math.min(1, h / .45);
    for (let j = 0; j <= NC; j++) {
      const t = j / NC, lado = t < .3 ? t / .3 : t > .7 ? (1 - t) / .3 : 1, s = t < .5 ? 1 : -1;
      if (t < .3 || t > .7) { const e = Math.pow(lado, 1.15); fila.push([x, yb + h * (.90 * lado), s * (wb + (wt - wb) * e * q - .0 * lado)]) }
      else { const u = (t - .3) / .4 * 2 - 1, w2 = wb + (wt - wb) * q; fila.push([x, yb + h * (.90 + .10 * Math.pow(1 - Math.pow(Math.abs(u), 3.2), .7)), -u * w2]) }
    }
    cab.push(fila);
  }
  M.cabina = vidrios(M.techo, f, x0, x1);
  armar(cab, () => 'cabina', (p, i, j) => j / NC);
  // --- juntas, manijas, espejos, patente
  const tubo = (pts, r, m) => gr.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5), m));
  for (const s of [1, -1]) {
    for (const x of [.80, f.parante, -1.02]) tubo([0, .25, .5, .75, 1].map(t => { const y = f.piso + .12 + t * (cin(x) - f.piso - .15), xx = x === -1.02 ? x + (y < .75 ? .0 : -.10 * (y - .75)) : x; return V(xx, y, s * (costado(xx, y) + .002)) }), .0075, M.neg);
    for (const x of [.02, -.92]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.017, .15, 3, 6), M.car); m.rotation.z = Math.PI / 2; const y = cin(x) - .15; m.position.set(x, y, s * (costado(x, y) + .017)); gr.add(m) }
    const e = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), bas ? M.neg : M.car); e.scale.set(.62, .68, .95); e.position.set(.74, cin(.74) + .10, s * (W + .045)); gr.add(e);
    for (const xe of f.ejes) {
      const g = new THREE.Group(), R = f.rueda, perfil = [[R * .60, -.10], [R * .92, -.105], [R, -.07], [R, .07], [R * .92, .105], [R * .60, .10]].map(p => new THREE.Vector2(...p));
      const n = new THREE.Mesh(new THREE.LatheGeometry(perfil, 30), M.goma); n.rotation.x = Math.PI / 2; g.add(n);
      const fo = new THREE.Mesh(new THREE.CylinderGeometry(R * .64, R * .64, .10, 24), M.neg); fo.rotation.x = Math.PI / 2; g.add(fo);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(R * .64, .018, 6, 28), M.crom); aro.position.z = s * .095; g.add(aro);
      for (let k = 0; k < 5; k++) for (const o of [-.13, .13]) { const b = new THREE.Mesh(new THREE.BoxGeometry(R * .62, .034, .03), M.crom); const a = k * 1.2566 + o; b.position.set(Math.cos(a) * R * .33, Math.sin(a) * R * .33, s * .078); b.rotation.z = a; g.add(b) }
      const cu = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .03, 12), M.crom); cu.rotation.x = Math.PI / 2; cu.position.z = s * .09; g.add(cu);
      g.position.set(xe, R, s * (W - .125)); g.userData = { rueda: true, delantera: xe > 0, lado: s, radio: R }; gr.add(g);
      const hu = new THREE.Mesh(new THREE.CylinderGeometry(Rar, Rar, .40, 24, 1, true, Math.PI / 2, Math.PI), M.goma2); hu.rotation.x = Math.PI / 2; hu.position.set(xe, R + .01, s * (W - .32)); gr.add(hu);
    }
  }
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.015, .11, .40), M.pat); p.position.set(s * (L + .052), s > 0 ? .40 : bas ? .74 : .56, 0); gr.add(p) }
  if (bas) for (const k of [0, 1]) for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .11), M.crom); c.position.set(L + .02, .805 + k * .045, s * .042); c.rotation.x = s * .62; gr.add(c) }
  const an = new THREE.Mesh(new THREE.ConeGeometry(.035, .16, 8), M.neg); an.scale.z = .4; an.position.set(-.75, tec(-.75) + .05, 0); an.rotation.z = .7; gr.add(an);
  // cuatro ruedas sueltas y una sola carrocería: así dobla, gira y se inclina con pocas llamadas
  const mU = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .35, side: THREE.DoubleSide }), sal = new THREE.Group(), caja = new THREE.Group(), sueltas = []; sal.add(caja); sal.userData.caja = caja;
  for (const o of gr.children.slice()) { if (o.userData.rueda) { const m = new THREE.Mesh(unir(o.children), mU); m.position.copy(o.position); m.rotation.order = 'YZX'; m.userData = o.userData; sal.add(m) } else if (o.material === M.chapa || o.material === M.cabina) caja.add(o); else sueltas.push(o) }
  caja.add(new THREE.Mesh(unir(sueltas), mU)); sal.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); return sal;
}

/* Cielo simple para los reflejos de la chapa y los vidrios */
export function entorno(render) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 24), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50, c = y > 0 ? mezcla(C('#f7e6c2'), C('#7fa6d6'), Math.pow(y, .55)) : mezcla(C('#b59a66'), C('#4a4024'), -y * 1.6); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sol = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.4, 5) })); sol.position.set(28, 24, -26); s.add(sol);
  const pm = new THREE.PMREMGenerator(render), t = pm.fromScene(s, .03).texture; pm.dispose(); return t;
}
