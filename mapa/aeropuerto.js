// Aeropuerto Chapelco en la maqueta: pista, plataforma, terminal y un avión sin marcas. Geometría propia.
// La terminal está en su punto real (-40.0814, -71.1433) y la pista, con su orientación real. Todo agrandado 6,5 veces desde la terminal, como los autos y los pines, para que se vea.
import * as THREE from 'three';
import { unir, conBrillo } from './modelos.js';
const C = h => new THREE.Color(h), malla = (g, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, { color: C(c) }); m.position.set(x, y, z); return m }, caja = (w, h, l, c, x, y, z) => malla(new THREE.BoxGeometry(w, h, l), c, x, y + h / 2, z);
export const TERMINAL = [59.80, 40.77], RUMBO = Math.atan2(3.11, 1.24), PISTA = { x0: -3.49, x1: 13.2, z: -3.0 }, ZONA = { x0: -6, x1: 15.6, z0: -5.6, z1: 3 };
const co = Math.cos(RUMBO), se = Math.sin(RUMBO), K = 1.3;
export const aMundo = (x, z) => [TERMINAL[0] + (x * co - z * se) * K, TERMINAL[1] + (x * se + z * co) * K];
export const aLocal = (X, Z) => { const a = (X - TERMINAL[0]) / K, b = (Z - TERMINAL[1]) / K; return [a * co + b * se, -a * se + b * co] };
export const CENTRO = aMundo(4.4, -1.8);
// distancia a la zona del aeropuerto (0 adentro)
export const lejosDe = (X, Z) => { const [x, z] = aLocal(X, Z); return Math.hypot(Math.max(ZONA.x0 - x, 0, x - ZONA.x1), Math.max(ZONA.z0 - z, 0, z - ZONA.z1)) * K };

/* Avión de línea chico: nariz hacia +X, ruedas en y = 0, 4,4 de largo */
export function avion(liviano) {
  const n = liviano ? 12 : 20, B = '#f6f1e2', R = '#a62a1e', G = '#3b332c', l = [], perfil = [[0, -2.2], [.10, -2.12], [.20, -1.6], [.27, -.9], [.29, -.2], [.29, .95], [.265, 1.45], [.20, 1.82], [.11, 2.05], [0, 2.16]].map(p => new THREE.Vector2(...p));
  const f = malla(new THREE.LatheGeometry(perfil, n), B, 0, .62, 0); f.rotation.z = -Math.PI / 2; l.push(f);
  const ala = (p, e) => { const s = new THREE.Shape(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g };
  for (const s of [1, -1]) {
    const a = malla(ala([[.62, 0], [-.32, 0], [-.92, 2.15 * s], [-.62, 2.2 * s]], .06), '#ded7c4', 0, .56, 0); a.rotation.x = -s * .07; l.push(a);
    const p = caja(.34, .26, .03, R, -.78, .70, 2.17 * s); p.rotation.z = -.35; l.push(p);
    const t = malla(ala([[-1.52, 0], [-1.95, 0], [-2.22, .82 * s], [-2.02, .84 * s]], .045), '#ded7c4', 0, .74, 0); l.push(t);
    const m = malla(new THREE.CylinderGeometry(.135, .10, .56, n), R, .22, .36, .78 * s); m.rotation.z = -Math.PI / 2; l.push(m); const b = malla(new THREE.CylinderGeometry(.10, .10, .02, n), G, .505, .36, .78 * s); b.rotation.z = -Math.PI / 2; l.push(b);
    l.push(caja(2.5, .055, .02, G, -.05, .66, .283 * s), caja(.05, .24, .05, G, -.35, .1, .3 * s)); const r = malla(new THREE.CylinderGeometry(.1, .1, .08, 10), G, -.35, .1, .3 * s); r.rotation.x = Math.PI / 2; l.push(r);
  }
  const c = new THREE.Shape(); [[-1.30, 0], [-2.16, 0], [-2.38, .92], [-2.05, .92]].forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); const cola = new THREE.ExtrudeGeometry(c, { depth: .06, bevelEnabled: false }); cola.translate(0, 0, -.03); l.push(malla(cola, R, 0, .78, 0));
  const v = caja(.20, .10, .30, G, 1.70, .70, 0); v.rotation.z = -.45; l.push(v); l.push(caja(.05, .3, .05, G, 1.45, .08, 0)); const r = malla(new THREE.CylinderGeometry(.09, .09, .1, 10), G, 1.45, .09, 0); r.rotation.x = Math.PI / 2; l.push(r);
  return new THREE.Mesh(unir(l), conBrillo(.16, { roughness: .5 }));
}

const terminal = () => {
  const l = [], piedra = '#8d8172', crema = '#f0e4c6', techo = '#5b3a2a', vid = '#35566b';
  const aguas = (w, h, d, x, y, z, c = techo) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0); return malla(g, c, x, y, z) };
  l.push(caja(4.6, .26, 1.7, piedra, 0, 0, 0), caja(4.5, .62, 1.6, crema, 0, .26, 0), aguas(4.95, .62, 2.15, 0, .88, 0));
  l.push(caja(1.5, 1.25, 2.0, crema, -.2, 0, 0), aguas(1.75, .74, 2.5, -.2, 1.25, 0));
  for (const s of [1, -1]) { l.push(caja(4.0, .34, .03, vid, 0, .42, .81 * s), caja(1.1, .62, .03, vid, -.2, .3, 1.01 * s)); for (let i = -4; i <= 4; i++) l.push(caja(.06, .36, .05, techo, i * .5, .41, .82 * s)) }
  l.push(caja(.62, 1.9, .62, piedra, 2.75, 0, -.1), caja(.86, .42, .86, vid, 2.75, 1.9, -.1), caja(.98, .12, .98, techo, 2.75, 2.32, -.1));      // torre de control
  l.push(caja(1.5, .8, 1.3, '#b9b09a', -4.2, 0, -.2), aguas(1.6, .4, 1.5, -4.2, .8, -.2, '#8e4a34'));                                         // hangar
  for (const [x, c] of [[-1.6, '#e9e2cf'], [-1.05, '#a62a1e'], [.4, '#e9e2cf'], [.95, '#4d5a63'], [1.6, '#e9e2cf']]) l.push(caja(.36, .16, .56, c, x, .05, 1.95), caja(.32, .12, .3, '#2f3a40', x, .21, 1.95));
  return new THREE.Mesh(unir(l), conBrillo(.12, { roughness: .8 }));
};

// piso pintado: tierra que se funde en la estepa, pista con sus marcas, calle de rodaje y plataforma
const pisoPintado = () => {
  const k = 48, W = (ZONA.x1 - ZONA.x0) * k, H = (ZONA.z1 - ZONA.z0) * k, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.scale(k, k); x.translate(-ZONA.x0, -ZONA.z0);
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h) }, { x0, x1, z } = PISTA, an = 1.7;
  x.filter = `blur(${.42 * k}px)`; r(-5, -4.7, 19.6, 3.2, '#b58a58'); r(-5, -3, 9.6, 5.1, '#b58a58'); x.filter = 'none';
  r(-1.6, -2.4, 4.4, 1.6, '#7b756c'); r(x0 + .1, z + .2, .8, 2.5, '#6d675f'); r(5.2, z + .2, .8, 1.7, '#6d675f'); r(-3.4, -1.62, 9.4, .82, '#6d675f'); r(-2.3, 1.45, 4.6, 1.0, '#7b756c');
  r(x0, z - an / 2, x1 - x0, an, '#4f4b47'); r(x0, z - an / 2 + .07, x1 - x0, .06, '#efe7d2'); r(x0, z + an / 2 - .13, x1 - x0, .06, '#efe7d2');
  for (let i = x0 + 1.9; i < x1 - 1.8; i += 1.1) r(i, z - .05, .62, .1, '#efe7d2');
  for (const [a, w] of [[x0 + .22, .8], [x1 - 1.02, .8]]) for (let i = 0; i < 6; i++) r(a, z - .6 + i * .215, w, .11, '#efe7d2');
  x.strokeStyle = '#e8b93f'; x.lineWidth = .06; x.beginPath(); x.moveTo(5.6, z + .8); x.lineTo(5.6, -1.2); x.lineTo(x0 + .5, -1.2); x.lineTo(x0 + .5, z + .8); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.PlaneGeometry(ZONA.x1 - ZONA.x0, ZONA.z1 - ZONA.z0); g.rotateX(-Math.PI / 2); g.translate((ZONA.x0 + ZONA.x1) / 2, 0, (ZONA.z0 + ZONA.z1) / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true; m.renderOrder = 1; return m;
};

export function aeropuerto(y, liviano) {
  const g = new THREE.Group(), piso = pisoPintado(), t = terminal(), a = avion(liviano), eje = new THREE.Group(), X0 = PISTA.x0 + 2.5; g.position.set(TERMINAL[0], y, TERMINAL[1]); g.rotation.y = -RUMBO; g.scale.setScalar(K); piso.position.y = .07; t.position.y = .07; t.castShadow = t.receiveShadow = true;
  // sombra propia del avión: se corre y se aclara cuando levanta vuelo
  const cs = document.createElement('canvas'); cs.width = cs.height = 128; const x = cs.getContext('2d'); x.filter = 'blur(5px)'; x.fillStyle = '#000'; x.fillRect(14, 56, 100, 16); x.beginPath(); x.moveTo(78, 64); x.lineTo(40, 8); x.lineTo(52, 8); x.lineTo(96, 64); x.lineTo(52, 120); x.lineTo(40, 120); x.fill();
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 4.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false, opacity: .55, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); s.renderOrder = 2;
  eje.add(a); g.add(piso, t, s, eje); let t0 = -1;
  const poner = q => { const d = q * q * 13.5, h = Math.max(0, q - .62), alto = h * h * 26; eje.position.set(X0 + d, .08 + alto, PISTA.z); eje.rotation.z = Math.min(.30, h * 1.3); s.position.set(X0 + d - .12 + alto * .3, .1, PISTA.z + .12 + alto * .45); s.material.opacity = .55 / (1 + alto * .5) };
  poner(0);
  return { g, mover(dt) { if (t0 < 0) return; t0 += dt; poner(t0) }, despegar() { t0 = 0 }, quieto() { t0 = -1; poner(0) } };
}
