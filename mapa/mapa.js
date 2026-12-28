// Maqueta 3D: terreno pintado, agua, árboles, ruta, pines, auto, cámara y desenfoque tilt-shift.
import * as THREE from 'three';
import { azar, cipres, copa, piedra, coiron, casita, pin, auto, entorno, conBrillo, ROJO } from './modelos.js';
import { fila } from '../viaje/caminante.js';
import { aeropuerto, avion, lejosDe, TERMINAL, CENTRO, aLocal } from './aeropuerto.js';
import { crearCarril, banquina, apoyar, RADIO } from './coche.js';

const SOL = new THREE.Vector3(.62, .56, -.52).normalize();      // tarde de verano: noroeste, arriba a la derecha
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

export const AGUA = `
uniform sampler2D tRuido; uniform float tiempo;
vec3 aguaColor(vec2 p, float orilla){                          // orilla: km hasta la costa
  float t=tiempo; vec2 w=(texture2D(tRuido,p*.011+vec2(t*.0011,-t*.0008)).rg-.5)*2., w2=(texture2D(tRuido,p*.031-vec2(t*.0016,t*.0007)).gb-.5)*2.;
  float a=texture2D(tRuido,p*.0065+w*.05).r, b=texture2D(tRuido,p*vec2(.022,.030)+w*.10).g, c=texture2D(tRuido,p*vec2(.10,.14)+w2*.12).b;
  vec3 col=mix(vec3(.022,.135,.50),vec3(.050,.270,.80),smoothstep(.30,.66,a*.6+b*.4)); col=mix(col,vec3(.15,.47,.93),smoothstep(.52,.78,b*.6+c*.4)*.55); col*=.90+.22*c;
  vec2 q=p*.034+w*.13+w2*.050; float r1=abs(texture2D(tRuido,q).r-.5), r2=abs(texture2D(tRuido,q*1.9+.37).g-.5);
  float zona=smoothstep(.44,.60,texture2D(tRuido,p*.019+vec2(-t*.0012,.3)).b+.10*w2.x), corte=smoothstep(.45,.55,texture2D(tRuido,p*.13+w*.2).r);
  float tr=max(smoothstep(.034,.012,r1)*zona, smoothstep(.040,.014,r2)*zona*.85)*corte;
  float cr=smoothstep(.40,.15,orilla)*smoothstep(.03,.12,orilla)*smoothstep(.42,.60,texture2D(tRuido,p*.16+t*.004).g);
  return mix(col,vec3(.93,.96,1.),clamp(tr*.95+cr*.42,0.,1.)); }
`;

export function ruidoTex() {   // ruido suave que se repite, en 3 canales
  const n = 256, d = new Uint8Array(n * n * 4), r = azar(5);
  for (let c = 0; c < 3; c++) {
    const out = new Float32Array(n * n); let amp = 1;
    for (let f = 8; f <= 64; f *= 2) { const g = Float32Array.from({ length: f * f }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0, s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), G = (p, q) => g[(q % f) * f + p % f]; out[y * n + x] += amp * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b) } amp *= .5 }
    let m = 0, q = 0; for (const v of out) m += v; m /= out.length; for (const v of out) q += (v - m) ** 2; q = Math.sqrt(q / out.length);
    out.forEach((v, i) => d[i * 4 + c] = lim(127.5 + (v - m) / q * 42, 0, 255));
  }
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Último paso de la imagen: desenfoque de maqueta, tono cálido y viñeta. Lo usan el mapa y las miniaturas.
export const materialSalida = (t, celular) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: t }, px: { value: new THREE.Vector2() }, radio: { value: 1 }, foco: { value: .5 }, banda: { value: .2 }, uGan: { value: 1.76 }, uSat: { value: .885 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float radio,foco,banda,uGan,uSat; varying vec2 v; const int N=${celular ? 16 : 40};
    void main(){ float d=v.y-foco; float r=radio*smoothstep(banda,banda+.40,abs(d))*(d>0.?1.:.86); vec3 c=texture2D(t,v).rgb; if(!(abs(c.r)<20.&&abs(c.g)<20.&&abs(c.b)<20.)) c=vec3(.10,.12,.04);
      if(r>.4){ vec3 s=c; float w=1.; float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283*${celular ? '1.' : '.15'};
        for(int i=0;i<N;i++){ float k=sqrt((float(i)+.5)/float(N)), a=float(i)*2.39996+g; vec3 q=texture2D(t,v+vec2(cos(a),sin(a))*k*r*px).rgb; if(!(abs(q.r)<20.&&abs(q.g)<20.&&abs(q.b)<20.)) continue; q=max(q,vec3(0.)); q=min(q,vec3(1.6)); float l=dot(q,vec3(.3,.6,.1)); float p=1.+smoothstep(.45,1.1,l)*3.2; s+=q*p; w+=p; } c=s/w; }
      c=clamp(c,0.,20.)*uGan; float L=dot(c,vec3(.3,.59,.11)); float ro=smoothstep(.25,.6,(c.r-max(c.g,c.b)*1.9)/(c.r+.02)); c=mix(vec3(L),c,mix(uSat,1.,ro)); c*=mix(1.,.62,ro); c=c/(1.+c*.16); c*=vec3(1.04,1.0,.93);                                // tono cálido
      vec2 q=v-.5; c*=1.-smoothstep(.28,.86,length(q*vec2(.95,1.05)))*.42; c=mix(c,c*vec3(.80,.78,.86)+vec3(.012,.010,.012),smoothstep(.30,.0,v.y)*.55);
      c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),.16)+vec3(.020,.015,.004); gl_FragColor=vec4(c,1.); }` });
// resorte con amortiguación crítica, resuelto exacto: no depende de los cuadros por segundo
export const resorte = w0 => { let x = null, v = 0, vf = null; return (meta, dt, w = w0, freno = null, tope = 1e9) => { if (x === null || dt > .5) { x = meta; v = 0; vf = null; return x }
  // freno (1 a 0): pierde velocidad junto con el auto y se queda donde está; solo corrige si quedó a más de `tope`
  if (freno !== null) { vf ??= v; const d = x - meta; v = vf * freno; x += v * dt - (d - lim(d, -tope, tope)) * (1 - Math.exp(-10 * dt)); return x } vf = null;
  const d = x - meta, k = Math.exp(-w * dt), t = (v + w * d) * dt; x = meta + (d + t) * k; v = (v - w * t) * k; return x } };

export async function crearMapa({ lienzo, base, destinos, desvios, primeros = desvios, alCargar = () => { }, celular = false, quieto = false, calidad }) {
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false });
  R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  let dpr = Math.min(devicePixelRatio || 1, celular ? 1.6 : 2); if (calidad) dpr = calidad;
  // ---------- carga con avance real
  const suf = celular ? '-m' : ''; let hechos = 0; const total = 10, paso = v => { alCargar(++hechos / total); return v };
  const tex = (n, srgb) => new THREE.TextureLoader().loadAsync(base + n).then(t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = celular ? 4 : 8; return paso(t) });
  const [D, tColor, tNormal, tDist, bmp, bmpL, tLejos, tLejosN, tLejosD] = await Promise.all([fetch(base + 'maqueta.json').then(r => r.json()).then(paso), tex(`color${suf}.webp`, true), tex(`normal${suf}.webp`), tex('dist.png'), ...['alturas', 'lejos-a'].map(n => fetch(base + n + '.png').then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(paso)), tex('lejos.webp', true), tex('lejos-n.webp'), tex('lejos-d.webp')]);
  const [MW, MH] = D.malla, LX = D.lx, LZ = D.lz, X0 = D.x0, XM = X0 + LX / 2, G = D.lejos, leerAlt = (b, w, h) => { const o = new Float32Array(w * h), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, w, h).data; for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * D.altMax; return o };
  const bil = (A, w, h, U, V) => { const u = lim(U * (w - 1), 0, w - 1.001), v = lim(V * (h - 1), 0, h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * w + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + w] * (1 - a) + A[k + w + 1] * a) * b };
  // centro con detalle y, alrededor, el mismo relieve con menos puntos: en el borde las dos alturas coinciden
  const alt = leerAlt(bmp, MW, MH), altL = leerAlt(bmpL, ...G.malla), lejosY = (x, z) => bil(altL, ...G.malla, (x - G.x0) / G.lx, (z - G.z0) / G.lz), dentro = (x, z) => Math.min(LX / 2 - Math.abs(x - XM), LZ / 2 - Math.abs(z));
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const x = X0 + i / (MW - 1) * LX, z = (j / (MH - 1) - .5) * LZ, d = dentro(x, z); if (d < 6) { const k = suave(0, 6, d); alt[j * MW + i] = alt[j * MW + i] * k + lejosY(x, z) * (1 - k) } }
  // el aeropuerto va sobre terreno llano, que se funde con el de alrededor
  const yAero = bil(alt, MW, MH, (CENTRO[0] - X0) / LX, CENTRO[1] / LZ + .5); for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const x = X0 + i / (MW - 1) * LX, z = (j / (MH - 1) - .5) * LZ, d = lejosDe(x, z); if (d < 5) { const k = suave(.8, 5, d); alt[j * MW + i] = alt[j * MW + i] * k + yAero * (1 - k) } }
  const alto = (x, z) => dentro(x, z) < 0 ? lejosY(x, z) : bil(alt, MW, MH, (x - X0) / LX, z / LZ + .5);
  const distD = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * LZ / LX); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(tDist.image, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; return (X, Z) => { const i = lim(Math.round((X - X0) / LX * c.width), 0, c.width - 1), j = lim(Math.round((Z / LZ + .5) * c.height), 0, c.height - 1), k = (j * c.width + i) * 4; return [(d[k] / 127.5 - 1) * D.rangoAgua, (d[k + 1] / 127.5 - 1) * D.rangoBorde] } })();

  // ---------- el auto: trayectoria propia y banquina alisada (el terreno que se ve es el mismo que pisan las ruedas)
  const TA = .8, andar = crearCarril({ ruta: D.ruta, sigma: .6, retro: 13, esc: TA, sale: { de: TERMINAL, lejos: 11 }, agua: (x, z) => distD(x, z)[0] }), curvas = andar.curvas(), suelo = banquina(alt, MW, MH, LX, LZ, curvas, (x, z) => distD(x, z)[0] > 0, X0, Object.values(D.cumbres));
  const altoS = (x, z) => { const u = lim((x - X0) / LX * (MW - 1), 0, MW - 1.001), v = lim((z / LZ + .5) * (MH - 1), 0, MH - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * MW + i; return (suelo[k] * (1 - a) + suelo[k + 1] * a) * (1 - b) + (suelo[k + MW] * (1 - a) + suelo[k + MW + 1] * a) * b };

  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(17, 2, 60, 1600), reloj = { value: 0 }, tR = ruidoTex();
  E.background = new THREE.Color('#6d6a3c'); E.environment = entorno(R); E.environmentIntensity = .42;
  const sol = new THREE.DirectionalLight('#ffdca6', 3.55), cielo = new THREE.HemisphereLight('#a9c1ea', '#7a5a34', 1.18);
  sol.position.copy(SOL).multiplyScalar(260); sol.castShadow = true; const sc = sol.shadow.camera; sol.position.x += XM; sol.target.position.x = XM; E.add(sol.target); Object.assign(sc, { left: -192, right: 192, top: 128, bottom: -128, near: 20, far: 520 }); sol.shadow.mapSize.set(celular ? 2048 : 4096, celular ? 2048 : 4096); sol.shadow.bias = -.0006; sol.shadow.normalBias = .09; sol.shadow.radius = 2.2; sol.shadow.intensity = .90;
  E.add(sol, cielo);

  // ---------- mapa de la faja de la ruta
  const cs = document.createElement('canvas'); cs.width = Math.round(2048 * LX / 288); cs.height = Math.round(cs.width * LZ / LX); const xs = cs.getContext('2d'); xs.fillStyle = '#000'; xs.fillRect(0, 0, cs.width, cs.height); const KP = cs.width / LX, dirS = new THREE.Vector2(-SOL.x, -SOL.z).normalize();
  // canal verde: faja de tierra firme por donde pasa la ruta (le gana al agua en las orillas)
  // es angosta (lo que ocupa el auto), para no taparles forma a los lagos
  const faja = (pts, ancho, blur) => { xs.save(); xs.globalCompositeOperation = 'lighter'; xs.strokeStyle = '#0f0'; xs.lineWidth = ancho * KP; xs.lineJoin = xs.lineCap = 'round'; xs.filter = `blur(${blur * KP}px)`; xs.beginPath(); pts.forEach((p, i) => { const q = [(p[0] - X0) * KP, (p[1] + LZ / 2) * KP]; i ? xs.lineTo(...q) : xs.moveTo(...q) }); xs.stroke(); xs.restore() };
  faja(curvas, 1.1, .16);
  const tSombra = new THREE.CanvasTexture(cs); tSombra.flipY = false; tSombra.generateMipmaps = false; tSombra.minFilter = THREE.LinearFilter;
  const uAuto = { value: new THREE.Vector4(0, 0, 1, 0) }, uTam = { value: TA };

  // ---------- terreno
  const comun = { tDist: { value: tDist }, tRuido: { value: tR }, tiempo: reloj, tSombra: { value: tSombra }, uAuto, uTam, dirS: { value: dirS } };
  const nx = celular ? 376 : 758, nz = Math.round(nx * LZ / LX), gT = new THREE.BufferGeometry();
  { const p = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), id = new Uint32Array(nx * nz * 6); let k = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const n = j * (nx + 1) + i, x = X0 + i / nx * LX, z = (j / nz - .5) * LZ; p[n * 3] = x; p[n * 3 + 1] = alto(x, z); p[n * 3 + 2] = z; uv[n * 2] = i / nx; uv[n * 2 + 1] = j / nz }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; id.set([a, c, b, b, c, c + 1], k); k += 6 }
    gT.setAttribute('position', new THREE.BufferAttribute(p, 3)); gT.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gT.setIndex(new THREE.BufferAttribute(id, 1)); gT.computeVertexNormals() }
  const suelto3 = (tC, tN, tD, centro) => { const mT = new THREE.MeshLambertMaterial({ map: tC }); mT.customProgramCacheKey = () => 'suelo' + centro; mT.onBeforeCompile = s => {
    Object.assign(s.uniforms, comun, { tNor: { value: tN }, tDist: { value: tD } });
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = 'uniform sampler2D tDist,tNor,tSombra; uniform vec4 uAuto; uniform float uTam; uniform vec2 dirS; varying vec3 vP;\n' + AGUA + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 uC=vec2((vP.x-(${X0.toFixed(3)}))/${LX.toFixed(3)},vP.z/${LZ.toFixed(3)}+.5); vec4 di=texture2D(tDist,vMapUv); float sA=(di.r*2.-1.)*${D.rangoAgua.toFixed(3)}; ${centro ? '' : 'if(max(abs(uC.x-.5),abs(uC.y-.5))<.4975) discard;'}
        float faja=texture2D(tSombra,uC).g; sA=min(sA,mix(3.,-1.2,smoothstep(.12,.62,faja))+.5*(texture2D(tRuido,vP.xz*.09).r-.5));
        vec3 fino=texture2D(tRuido,vP.xz*.34).rgb, grueso=texture2D(tRuido,vP.xz*.085).rgb;
        vec4 cT=texture2D(map,vMapUv+(fino.rg-.5)*${centro ? '.0011' : '.0005'}); vec3 tie=cT.rgb*(.80+.40*mix(fino.b,grueso.r,.45));
        float w=max(fwidth(sA),.02), mA=smoothstep(-w,w,sA);
        vec3 ag=aguaColor(vP.xz*1.25,sA); ag=mix(ag,ag*vec3(.35,.42,.55),smoothstep(.55,.0,sA)*.55);       // la barranca le da sombra al agua
        diffuseColor.rgb=mix(tie,ag,mA);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 nO=texture2D(tNor,vMapUv).xyz*2.-1.; nO=normalize(vec3(nO.x+(fino.r-.5)*.22,nO.z,nO.y+(fino.g-.5)*.22)); nO=normalize(mix(nO,vec3(0.,1.,0.),mA)); normal=normalize((viewMatrix*vec4(nO,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `
        vec2 dA=(vP.xz-uAuto.xy)/uTam; float al=dot(dA,uAuto.zw), tr=dot(dA,vec2(-uAuto.w,uAuto.z)); vec2 cx=dA-dirS*1.35; float a2=dot(cx,uAuto.zw), t2=dot(cx,vec2(-uAuto.w,uAuto.z));
        float sAu=max(smoothstep(1.25,.75,pow(pow(abs(al)/5.6,4.)+pow(abs(tr)/2.5,4.),.25)), .85*smoothstep(1.3,.7,pow(pow(abs(a2)/5.2,3.)+pow(abs(t2)/2.7,3.),.333)));
        outgoingLight*=mix(vec3(1.),vec3(.36,.33,.40),sAu*.92);
        #include <opaque_fragment>`);
  }; return mT };
  { const m = new THREE.Mesh(gT, suelto3(tColor, tNormal, tDist, true)); m.receiveShadow = true; E.add(m) }
  // alrededor: el terreno sigue hasta más allá de lo que se llega a ver
  { const n = celular ? 180 : 300, m = Math.round(n * G.lz / G.lx), g = new THREE.PlaneGeometry(G.lx, G.lz, n, m); g.rotateX(-Math.PI / 2); g.translate(G.x0 + G.lx / 2, 0, G.z0 + G.lz / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, lejosY(p.getX(i), p.getZ(i)) - .06); uv.setY(i, 1 - uv.getY(i)) } g.computeVertexNormals(); const q = new THREE.Mesh(g, suelto3(tLejos, tLejosN, tLejosD, false)); q.receiveShadow = true; E.add(q) }

  // ---------- ruta
  const pulir = (p, s, n) => { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), P = []; let L = 0; const ac = [0]; for (let i = 1; i < p.length; i++) { L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); ac.push(L) } let k = 0; for (let i = 0; i <= n; i++) { const d = L * i / n; while (k < ac.length - 2 && ac[k + 1] < d) k++; const t = (d - ac[k]) / (ac[k + 1] - ac[k] || 1); P.push([p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]) }
    const w = s / (L / n), o = P.map((q, i) => { let x = 0, z = 0, t = 0; const m = Math.min(Math.ceil(w * 2.5), i, n - i); for (let j = -m; j <= m; j++) { const g = Math.exp(-.5 * (j / w) ** 2); x += P[i + j][0] * g; z += P[i + j][1] * g; t += g } return [x / t, z / t] }); return o };
  const piso = (x, z, r) => { let h = -9; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, -r * .7], [r * .7, -r * .7], [-r * .7, r * .7]]) h = Math.max(h, alto(x + a, z + b)); return h };
  const cinta = (pts, r, eleva) => { let ys = pts.map(p => piso(p[0], p[1], r * 1.2) + eleva); for (let k = 0; k < 3; k++) ys = ys.map((y, i) => Math.max(y, (ys[Math.max(0, i - 1)] + y + ys[Math.min(ys.length - 1, i + 1)]) / 3)); return pts.map((p, i) => new THREE.Vector3(p[0], ys[i], p[1])) };
  const NR = curvas.length - 1, rutaP = curvas, ruta3 = cinta(rutaP, .42, .12), iR = rutaP.findLastIndex((p, i) => i < NR * .2 && Math.hypot(p[0] - TERMINAL[0], p[1] - TERMINAL[1]) < 4.2), mRuta = new THREE.MeshStandardMaterial({ color: ROJO, roughness: .6, emissive: ROJO, emissiveIntensity: .40, side: THREE.DoubleSide });
  const tubo = (ruta3, iR, an) => { const p = [], id = [], K = celular || an < .3 ? 5 : 8, NR = ruta3.length - 1; ruta3.forEach((v, i) => { const a = ruta3[Math.max(0, i - 1)], b = ruta3[Math.min(NR, i + 1)], t = b.clone().sub(a).setY(0).normalize(), n = new THREE.Vector3(-t.z, 0, t.x); for (let k = 0; k <= K; k++) { const g = k / K * Math.PI; p.push(v.x + n.x * Math.cos(g) * an, v.y - an * .48 + Math.sin(g) * an * .97, v.z + n.z * Math.cos(g) * an) } if (i > iR + 1) for (let k = 0; k < K; k++) { const o = (i - 1) * (K + 1) + k; id.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1) } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, mRuta); m.receiveShadow = true; E.add(m) }; tubo(ruta3, iR, .33);
  // desvíos en auto: la misma línea, más fina, por su camino real
  for (const l of Object.values(D.desvios.auto).flat()) tubo(cinta(l, .2, .08), -1, .17);
  const puntos = (l, paso, r, mat) => { const p = pulir(l, .06, 400), L = p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), n = Math.round(L / paso), m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), mat, n + 1), o = new THREE.Object3D(); for (let i = 0; i <= n; i++) { const q = p[Math.round(i / n * 400)]; o.position.set(q[0], piso(q[0], q[1], r) + r * .4, q[1]); o.scale.set(1, .7, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } E.add(m) };
  puntos(D.frey, .85, .27, mRuta); for (const l of Object.values(D.desvios.pie).flat()) puntos(l, .5, .13, mRuta);      // senderos: a pie, con puntos
  // Pampa Linda, opcional: rayitas claras, para que no se confunda con el recorrido del viaje
  const mClaro = new THREE.MeshStandardMaterial({ color: '#fff1cf', roughness: .7, emissive: '#fff1cf', emissiveIntensity: .35 });
  for (const l of D.desvios.pampa) { const p = pulir(l, .06, 900), L = p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), n = Math.floor(L / .95), m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.15, .34, 3, 7).rotateZ(Math.PI / 2), mClaro, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const k = Math.round((i + .5) / n * 900), a = p[Math.max(0, k - 2)], b = p[Math.min(900, k + 2)], q = p[k]; o.position.set(q[0], piso(q[0], q[1], .2) + .16, q[1]); o.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } E.add(m) }
  // avance (0 a 1) de cada parada sobre la ruta
  // el auto frena en el punto más cercano donde entra entero en tierra (la huella no pisa el agua)
  const moja = i => { const p = rutaP[i], a = rutaP[Math.max(0, i - 6)], b = rutaP[Math.min(NR, i + 6)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; let n = 0; for (const u of [-2.4, 0, 2.4]) for (const v of [-.7, 0, .7]) if (distD(p[0] + c * u - s * v, p[1] + s * u + c * v)[0] > -.12) n++; return n };
  const frenos = {}, cerca = k => k === 'chapelco' ? andar.inicio : frenos[k] ??= (() => { const q = D.paradas[k]; let m = 1e9, r = NR; rutaP.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > 22) return; const c = d + moja(i) * .22; if (c < m) { m = c; r = i } }); return r / NR })();

  // ---------- pines
  // Cada lugar tiene su punto exacto. El cartel va lo más cerca posible sin tapar la ruta ni otro cartel; si se corre, una línea fina lo une al punto.
  // Hay dos acomodos: de lejos (carteles grandes, pocos) y de cerca (chicos, todos). Al acercarse pasa de uno al otro.
  const pines = [], CERCA = .44, tam = k => 1 - (1 - CERCA) * k, nivel1 = new Set(primeros);
  const acomodar = (lista, esc, sitio) => { const ya = []; for (const p of lista) { const [qx, qz] = p.punto, R0 = (p.chico ? 0 : p.id === 'frey' ? 0 : 5) * esc; let m = null;
      for (let r = R0; r < 14 * esc; r += Math.max(.35, esc)) for (let a = 0; a < 24; a++) { const x = qx + r * Math.cos(a * .2618), z = qz + r * Math.sin(a * .2618), [w, b] = distD(x, z); if (b < 1.6 || (R0 && w > -1.1 * esc)) continue; let d = 99, tapa = 0; for (let i = 0; i < curvas.length; i += 4) { const dx = curvas[i][0] - x, dz = curvas[i][1] - z, l = Math.hypot(dx, dz); d = Math.min(d, l); if (Math.abs(dx) < 5 * esc && dz < -1 && dz > -11 * esc) tapa++ }
          for (const q of ya) { const dx = Math.abs(q[0] - x), dz = Math.abs(q[1] - z), ax = (p.chico && q[2] ? 5.2 : p.chico || q[2] ? 6.6 : 7.6) * esc, az = ax * 1.15; if (dx < ax && dz < az) tapa += 40 * (1 - Math.max(dx / ax, dz / az)) + 14 }
          for (const o of lista) if (o !== p && Math.abs(o.punto[0] - x) < 2.4 * esc && z - o.punto[1] > -.6 && z - o.punto[1] < 6 * esc) tapa += 3;
          const c = r / esc * 1.15 + Math.max(0, (p.chico ? 3.6 : 4.6) * esc - d) / esc * (p.chico ? 2 : 6) + tapa * .5 + (z > qz ? 2 : 0); if (!m || c < m[0]) m = [c, x, z]; if (!r) break }
      const s = m ? [m[1], m[2]] : p.punto; ya.push([...s, p.chico]); p[sitio] = s } };
  const poner = (k, chico, i) => { const g = new THREE.Group(), eje = pin(chico ? 'cartel' : k, chico, celular), e = chico ? 5.2 : 7.8; g.add(eje); g.rotation.x = -.62; E.add(g); pines.push({ id: k, chico, g, eje, e0: e, e, punto: D.paradas[k], nivel: chico && !nivel1.has(k) ? 2 : 1, ve: 1, fase: i * 1.37 + (chico ? .4 : 0), sube: 0, objetivo: 0 }) };
  destinos.forEach((k, i) => poner(k, false, i)); desvios.forEach((k, i) => poner(k, true, i));
  acomodar(pines.filter(p => p.nivel === 1), 1, 'lejos'); acomodar(pines, CERCA, 'cerca'); for (const p of pines) p.lejos ??= p.cerca;
  // punto exacto, línea fina y sombra de cada cartel: tres mallas que se mueven con el acercamiento
  const mPunto = new THREE.MeshStandardMaterial({ color: '#fff6e0', roughness: .6, emissive: '#fff6e0', emissiveIntensity: .45 }), ptos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mPunto, pines.length), hilos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mPunto, pines.length * 6);
  const FS_ = 6, gS = new THREE.BufferGeometry(), sP = new Float32Array(pines.length * (FS_ + 1) * 9), sU = new Float32Array(pines.length * (FS_ + 1) * 6), sI = []; for (let n = 0; n < pines.length; n++) for (let i = 0; i <= FS_; i++) for (let k = 0; k < 3; k++) { const v = (n * (FS_ + 1) + i) * 3 + k; sU[v * 2] = i / FS_; sU[v * 2 + 1] = k / 2; if (i < FS_ && k < 2) sI.push(v, v + 3, v + 1, v + 1, v + 3, v + 4) }
  gS.setAttribute('position', new THREE.BufferAttribute(sP, 3)); gS.setAttribute('uv', new THREE.BufferAttribute(sU, 2)); gS.setIndex(sI);
  const mancha = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.filter = 'blur(5px)'; x.fillStyle = `rgb(${[.36, .33, .40].map(v => Math.round(255 * (1 - (1 - v) * .79)))})`; x.beginPath(); x.moveTo(6, 32); x.quadraticCurveTo(40, 12, 80, 12); x.ellipse(82, 32, 34, 20, 0, -Math.PI / 2, Math.PI / 2); x.quadraticCurveTo(40, 52, 6, 32); x.fill(); return new THREE.CanvasTexture(c) })();
  const somP = new THREE.Mesh(gS, new THREE.MeshBasicMaterial({ map: mancha, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); for (const o of [ptos, hilos, somP]) { o.frustumCulled = false; E.add(o) }
  const OP = new THREE.Object3D();
  const situar = k => { pines.forEach((p, n) => { const t = suave(0, 1, k), a = p.nivel === 1 ? 1 : p.id === elegido ? 1 : suave(.22, .62, k); p.ve = a; p.x = p.lejos[0] + (p.cerca[0] - p.lejos[0]) * t; p.z = p.lejos[1] + (p.cerca[1] - p.lejos[1]) * t; p.e = p.e0 * tam(k); p.y0 = piso(p.x, p.z, .3); p.g.visible = a > .02; p.g.position.set(p.x, p.y0, p.z);
      const [qx, qz] = p.punto, r = (.17 + .17 * tam(k)) * a, L = Math.hypot(p.x - qx, p.z - qz); OP.rotation.set(0, 0, 0); OP.position.set(qx, piso(qx, qz, .2) + .14, qz); OP.scale.set(r, r * .7, r).multiplyScalar(L > .5 || !p.chico ? 1 : .001); OP.updateMatrix(); ptos.setMatrixAt(n, OP.matrix);
      const pts = Array.from({ length: 7 }, (_, i) => { const x = qx + (p.x - qx) * i / 6, z = qz + (p.z - qz) * i / 6; return new THREE.Vector3(x, piso(x, z, .35) + .2, z) }); for (let i = 0; i < 6; i++) { const A = pts[i], B = pts[i + 1]; OP.position.copy(A).lerp(B, .5); OP.lookAt(B); const w = L > .5 ? .075 * tam(k) * a : 0; OP.scale.set(w || 1e-4, w || 1e-4, A.distanceTo(B) + w); OP.updateMatrix(); hilos.setMatrixAt(n * 6 + i, OP.matrix) }
      const lar = (p.chico ? 7.4 : 11.4) * tam(k) * a, anc = (p.chico ? 2.5 : 3.9) * tam(k) * a; for (let i = 0; i <= FS_; i++) for (let q = 0; q < 3; q++) { const u = i / FS_ * lar - lar * .05, w = (q - 1) * anc, x = p.x + dirS.x * u - dirS.y * w, z = p.z + dirS.y * u + dirS.x * w; sP.set([x, alto(x, z) + .1, z], ((n * (FS_ + 1) + i) * 3 + q) * 3) } });
    ptos.instanceMatrix.needsUpdate = hilos.instanceMatrix.needsUpdate = gS.attributes.position.needsUpdate = true };
  let elegido = null; situar(0);
  tSombra.needsUpdate = true;

  // ---------- árboles, piedras y matas
  const az = azar(41), puestos = [], cumbres = ['lanin', 'tronador'].map(k => D.cumbres[k]), freyP = pulir(D.frey, .25, 200);
  const lejosRuta = (x, z, m) => { for (let i = 0; i < curvas.length; i += 5) if ((curvas[i][0] - x) ** 2 + (curvas[i][1] - z) ** 2 < m * m) return false; return true };
  const tapa = (x, z, h) => { if (!lejosRuta(x, z, 4.2)) return true;           // ¿un árbol de altura h en (x,z) taparía la ruta, un pin o una cumbre?
    for (let i = 0; i <= NR; i += 6) { const dx = Math.abs(rutaP[i][0] - x), dz = z - rutaP[i][1]; if ((dx < 3 && dz > -3 && dz < h * .85) || (i < 30 && dx < 6 && dz > -5 && dz < 11)) return true }
    for (let i = 0; i <= 200; i += 10) { const dx = Math.abs(freyP[i][0] - x), dz = z - freyP[i][1]; if (dx < 2.6 && dz > -2 && dz < h * .95) return true }
    for (const p of pines) for (const [px, pz, e] of [[...p.lejos, p.nivel === 1 ? p.e0 : 2.4], [...p.cerca, p.e0 * CERCA], [...p.punto, 1.6]]) { const dx = Math.abs(px - x), dz = z - pz; if (dx < e * .62 && dz > -e * .5 && dz < h * .8) return true }
    for (const l of D.desvios.pampa) for (let i = 0; i < l.length; i += 3) { const dx = Math.abs(l[i][0] - x), dz = z - l[i][1]; if (dx < 1.9 && dz > -1.4 && dz < h * .85) return true }
    for (const c of cumbres) if (Math.hypot((c[0] - x) / 11, (z - c[1]) / (z > c[1] ? 13 : 7)) < 1) return true;
    return false };
  const sep = celular ? 5.6 : 4.8, tope0 = celular ? 210 : 380, tipos = { cip: [], coi: [], len: [] };
  for (const [lista, tope] of [[D.arboles, tope0], [D.arbolesS, tope0 * 1.13 | 0]]) for (const [x, z, p, este] of lista) {
    if (puestos.length >= tope) break; const grupo = Math.sin(x * .085 + 1.9) * Math.sin(z * .13 + .4) + .55 * Math.sin(x * .21 + z * .16) - z * .007; if (grupo < .20 + (z < -20 ? .34 : 0) && az() < .93) continue; const s = sep * (grupo > .5 ? .74 : grupo > .1 ? 1 : 1.5); if (puestos.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < s * s)) continue;
    const u = az(), t = u < .46 + este * .25 ? 'cip' : u < .76 ? 'len' : 'coi', h = (t === 'cip' ? 6.2 + az() * 3.6 : 4.6 + az() * 2.0) * (.86 + .22 * p); if (tapa(x, z, h)) continue;
    let ag = 0; for (let d = 1.5; d < h * .9; d += 1.3) if (distD(x, z - d)[0] > 0) ag++; if (ag > 1 && az() < .72) continue;      // que no escondan los lagos
    if (distD(x, z)[1] < 1.6) continue; puestos.push([x, z]); tipos[t].push([x, z, h]);
  }
  D.arbolesL.forEach(([x, z, p, este], i) => { if (celular && i % 2) return; const u = az(), t = u < .46 + este * .25 ? 'cip' : u < .76 ? 'len' : 'coi'; if (tapa(x, z, 5)) return; tipos[t].push([x, z, (t === 'cip' ? 6.2 + az() * 3.6 : 4.6 + az() * 2.0) * (.86 + .22 * p)]) });
  const mA = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), O = new THREE.Object3D(), col = new THREE.Color();
  mA.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal+vec3(0.,1e-4,1e-4));') };   // las dos caras con la misma luz
  // nada de árboles sobre el aeropuerto ni delante de él
  const despeja = l => l.filter(([x, z, h = 1]) => { for (let d = 0; d <= h * .8 + 1; d += 1.5) if (lejosDe(x, z - d) < 1.6) return false; return true }); for (const t in tipos) tipos[t] = despeja(tipos[t]);
  // de cerca, árboles, matas y casitas se achican: si no, taparían los lugares
  const achican = [], achicar = k => { for (const m of achican) { const a = m.instanceMatrix.array, b = m.userData.base, e = 1 - m.userData.crece * suave(0, 1, k); for (let i = 0; i < a.length; i += 16) for (let j = 0; j < 11; j++) a[i + j] = b[i + j] * e; m.instanceMatrix.needsUpdate = true } };
  const sembrar = (geos, lista, f, crece = 0) => geos.forEach((g, k) => { const l = lista.filter((_, i) => i % geos.length === k); if (!l.length) return; const m = new THREE.InstancedMesh(g, mA, l.length); l.forEach((q, i) => { f(q); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const v = .84 + az() * .36; m.setColorAt(i, col.setRGB(v * (1 + (az() - .5) * .16), v, v * .94)) }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; E.add(m); if (crece) { m.userData.base = m.instanceMatrix.array.slice(); m.userData.crece = crece; achican.push(m) } });
  const arbol = q => { O.position.set(q[0], alto(q[0], q[1]) - .12, q[1]); O.rotation.set(-.30 + (az() - .5) * .10, az() * 6.28, (az() - .5) * .10, 'XYZ'); O.scale.set(q[2] * (.95 + az() * .25), q[2], q[2] * (.95 + az() * .25)) };
  const den = celular ? .5 : 1;
  sembrar([cipres(3, 17 * den | 0, 10), cipres(8, 15 * den | 0, 10), cipres(21, 19 * den | 0, 9)], tipos.cip, arbol, .52); sembrar([copa(9, 'coihue', 60 * den | 0), copa(14, 'coihue', 66 * den | 0)], tipos.coi, arbol, .52); sembrar([copa(4, 'lenga', 64 * den | 0), copa(6, 'lenga', 56 * den | 0)], tipos.len, arbol, .52);
  const suelto = (n, f) => { const l = []; for (let i = 0; i < n * 6 && l.length < n; i++) { const x = X0 + az() * LX, z = (az() - .5) * LZ, [a, b] = distD(x, z); if (a > -.7 || b < 1.4 || tapa(x, z, 1)) continue; if (f(x, z)) l.push([x, z]) } return l };
  sembrar([piedra(2), piedra(5), piedra(11)], suelto(celular ? 70 : 150, () => true), q => { O.position.set(q[0], alto(...q) - .05, q[1]); O.rotation.set(0, az() * 6.28, (az() - .5) * .5); O.scale.setScalar(.38 + az() * az() * .85) }, .4);
  sembrar([coiron(3), coiron(7)], suelto(celular ? 110 : 240, (x, z) => z > -12 || az() < .25), q => { O.position.set(q[0], alto(...q) - .05, q[1]); O.rotation.set(0, az() * 6.28, 0); O.scale.setScalar(1.1 + az() * 1.1) }, .4);
  // pueblos: casitas donde hay edificación, con la extensión real
  sembrar([casita('#8c3f2c'), casita('#6b6157'), casita('#7d6a3f')], D.casas.filter(([x, z]) => lejosRuta(x, z, .72) && lejosDe(x, z) > 1), q => { O.position.set(q[0], piso(q[0], q[1], .2) - .06, q[1]); O.rotation.set(0, az() * 3.14, 0); O.scale.setScalar(.54 + az() * .16) }, .22);

  // ---------- aeropuerto
  const aero = aeropuerto(yAero, celular), aeroP = { x: CENTRO[0], y: yAero, z: CENTRO[1] }; E.add(aero.g);

  // ---------- autos
  const autos = { cronos: auto('cronos', celular), basalt: auto('basalt', celular) }, coche = new THREE.Group(); let cual = 'cronos';
  for (const k in autos) { autos[k].scale.setScalar(2.45 * TA); autos[k].visible = k === cual; coche.add(autos[k]) } E.add(coche); coche.rotation.order = 'YZX';
  coche.traverse(o => { if (o.isMesh) o.castShadow = false });
  // polvo: solo donde el suelo es de estepa
  const NPO = celular ? 36 : 64, po = { p: new Float32Array(NPO * 3).fill(-99), v: new Float32Array(NPO * 3), e: new Float32Array(NPO), i: 0, d: 0 }, gPo = new THREE.BufferGeometry(), azP = azar(77);
  gPo.setAttribute('position', new THREE.BufferAttribute(po.p, 3)); gPo.setAttribute('edad', new THREE.BufferAttribute(po.e, 1));
  const mPo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { esc: { value: 1 } }, vertexShader: 'attribute float edad; uniform float esc; varying float vE; void main(){ vE=edad; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=(edad>0.&&edad<1.)?esc*(.9+2.6*edad)/-q.z:0.; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float vE; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d)*.42*(1.-vE)*smoothstep(0.,.12,vE); gl_FragColor=vec4(vec3(.80,.56,.34),a); }' });
  { const m = new THREE.Points(gPo, mPo); m.frustumCulled = false; E.add(m) }
  const polvo = (dt, e) => { po.d += e.v * dt; const seco = suave(8, 20, e.z); while (po.d > .55) { po.d -= .55; if (e.v > 5 && azP() < seco * .9 && distD(e.x, e.z)[0] < 0) { const i = po.i++ % NPO, l = azP() < .5 ? 1 : -1, c = Math.cos(e.rumbo), s = Math.sin(e.rumbo), x = e.x - (c * 3.8 + s * 1.7 * l) * TA, z = e.z - (s * 3.8 - c * 1.7 * l) * TA; po.p.set([x, altoS(x, z) + .15, z], i * 3); po.v.set([-c * e.v * .05 + (azP() - .5) * .9, .55 + azP() * .5, -s * e.v * .05 + (azP() - .5) * .9], i * 3); po.e[i] = .001 } } for (let i = 0; i < NPO; i++) if (po.e[i] > 0) { po.e[i] += dt * 1.05; if (po.e[i] >= 1) po.e[i] = 0; for (let k = 0; k < 3; k++) po.p[i * 3 + k] += po.v[i * 3 + k] * dt } gPo.attributes.position.needsUpdate = gPo.attributes.edad.needsUpdate = true };
  paso();

  // ---------- cámara y avance
  const e0 = andar.est, est = { get avance() { return e0.t }, get meta() { return andar.meta }, zoom: celular ? 1 : 0, zoomMeta: celular ? 1 : 0, w: 1, h: 1, foco: new THREE.Vector3(), auto: e0 };
  const enRuta = t => { const f = lim(t, 0, 1) * NR, i = Math.min(NR - 1, f | 0); return ruta3[i].clone().lerp(ruta3[i + 1], f - i) };
  const vert = () => est.w < est.h, anchos = k => { const [a, b, c] = vert() ? [62, 44, 25] : [282, 104, 48]; return k < 1 ? a + (b - a) * k : b * (c / b) ** (k - 1) }, corre = { x: 0, z: 0, X: 0, Z: 0 }, rCx = resorte(4), rCz = resorte(4), rLx = resorte(16), rLz = resorte(16); let libre = null, mano = 16, fijo = null,      // libre: punto al que mira la cámara cuando se corre el mapa con el dedo
    cambio = false, zPuesto = -1, somHecha = 0;
  const rX = resorte(4.6), rZ = resorte(4.6), rK = resorte(2.4), rAx = resorte(3.2), rAz = resorte(3.2), rV = resorte(2.6), T0 = andar.inicio, LA = andar.LARGO;
  const pisar = e => { const A = apoyar(e, altoS, TA), a = autos[cual], cj = a.userData.caja; const kA = lim(est.zoom - 1, 0, 1); coche.scale.setScalar(1 - .42 * kA); uTam.value = TA * coche.scale.x; coche.position.set(e.x, A.y + .03, e.z); coche.rotation.set(-A.rolido, -e.rumbo, A.cabeceo); cj.rotation.set(-e.rolido, 0, e.cabeceo); cj.position.y = -Math.abs(e.cabeceo) * .3; for (const r of a.children) if (r.userData.rueda) { const i = (r.userData.delantera ? 0 : 2) + (r.userData.lado > 0 ? 0 : 1); r.position.y = r.userData.radio + A.susp[i] / (2.45 * TA); r.rotation.y = r.userData.delantera ? -e.doblar : 0; r.rotation.z = -e.dist / (r.userData.radio * 2.45 * TA) } uAuto.value.set(e.x, e.z, Math.cos(e.rumbo), Math.sin(e.rumbo)) };
  const ubicar = dt => {
    if (libre) andar.seguir(est.foco.x, est.foco.z);
    const e = andar.mover(dt); pisar(e); if (!quieto && dt < .5) polvo(dt, e);
    est.zoom = rK(est.zoomMeta, dt); { const z = lim(est.zoom - 1, 0, 1); if (Math.abs(z - zPuesto) > .004 || cambio) { zPuesto = z; cambio = false; situar(z); achicar(z); if (Math.abs(z - somHecha) > .14 || ((z < .01 || z > .99) && z !== somHecha)) { somHecha = z; R.shadowMap.needsUpdate = true } } }
    // encuadre: toda la maqueta o cerca del auto. Mira un poco hacia adelante y acompaña con un leve retraso
    const asp = est.w / est.h, kz = est.zoom, k = Math.min(1, kz), k2 = lim(kz - 1, 0, 1), vert = asp < 1, fre = e.freno, prisa = rV(libre ? 0 : suave(45, 190, e.v), dt, fre === null ? 2.6 : 4.5), ancho = anchos(kz) * (1 + prisa * (vert ? .55 : .32)), sigue = Math.max(4.6, e.v * (vert ? .34 : .2)), inc = THREE.MathUtils.lerp(vert ? 64 : 63, vert ? 60 : 53, k) * Math.PI / 180;
    const ax = rAx(lim(e.v * .30, 0, 9) * Math.cos(e.rumbo), dt, 3.2, fre), az = rAz(lim(e.v * .30, 0, 9) * Math.sin(e.rumbo), dt, 3.2, fre), px = e.x + ax, pz = e.z + az, alto2 = ancho / asp / Math.sin(inc) / 2;
    const k0 = vert ? 1 - suave(0, 46, (e.t - T0) * LA) : 0;      // al comienzo, en vertical, el encuadre baja para mostrar el aeropuerto
    const tx = 4 * k0 + THREE.MathUtils.lerp(lim(px * .06, -5, 5) - 13, lim(px - (vert ? 0 : 14 * suave(.93, 1, e.t) * (1 - k2)), X0 + ancho * .36, X0 + LX - ancho * .36), vert ? 1 : k), tz = vert ? lim(pz, Math.min(-2, -50 + alto2 * .92), Math.max(-2, 44 + 27 * k0 - alto2 * .74)) : THREE.MathUtils.lerp(4, lim(pz, -26 - 30 * k2, 24 + 30 * k2), k);
    if (fijo && est.base) { corre.X = fijo[0] - est.base[0]; corre.Z = fijo[1] - est.base[1] } corre.x = rCx(corre.X, dt); corre.z = rCz(corre.Z, dt);
    est.foco.set(lim(rX(tx, dt, sigue, fre, vert ? 8 : 12) + corre.x, X0 + 10, X0 + LX - 10), 0, lim(rZ(tz, dt, sigue, fre, vert ? 8 : 12) + corre.z, -LZ / 2 + 4, LZ / 2 - 4)); est.base = [est.foco.x - corre.x, est.foco.z - corre.z];
    if (libre) { est.foco.set(rLx(libre[0], dt, mano), 0, rLz(libre[1], dt, mano)); corre.x = rCx(corre.X = est.foco.x - est.base[0], 1); corre.z = rCz(corre.Z = est.foco.z - est.base[1], 1) }   // más rápido: la cámara se aleja y no se queda atrás
    const dist = ancho / 2 / (Math.tan(cam.fov / 2 * Math.PI / 180) * asp); cam.position.set(est.foco.x, est.foco.y + Math.sin(inc) * dist, est.foco.z + Math.cos(inc) * dist); cam.lookAt(est.foco); cam.updateMatrixWorld();
  };

  // ---------- salida: tilt-shift, tono y viñeta
  const rt = new THREE.WebGLRenderTarget(4, 4, { samples: celular ? 2 : 4, type: THREE.HalfFloatType }), FS = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mF = materialSalida(rt.texture, celular);
  const esc = new THREE.Scene(); esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mF));
  const medir = () => { const w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1; est.w = w; est.h = h; R.setPixelRatio(dpr); R.setSize(w, h, false); rt.setSize(Math.round(w * dpr), Math.round(h * dpr)); cam.aspect = w / h; mPo.uniforms.esc.value = h * dpr / Math.tan(cam.fov / 2 * Math.PI / 180) * .5; cam.updateProjectionMatrix(); mF.uniforms.px.value.set(1 / (w * dpr), 1 / (h * dpr)); mF.uniforms.radio.value = lim(w / 1440, .62, 1.3) * 6.6 * dpr };
  medir(); new ResizeObserver(() => { medir(); if (quieto) cuadro(.016) }).observe(lienzo);
  const V = new THREE.Vector3(), proy = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x * .5 + .5) * est.w, (-V.y * .5 + .5) * est.h] };
  let sobre = null, alCuadro = null;
  const cuadro = dt => {
    dt = Math.max(0, dt);
    reloj.value += quieto ? 0 : dt; ubicar(dt); aero.mover(dt);
    for (const p of pines) { p.objetivo = sobre === p.id ? 1 : 0; const junto = p.chico ? 0 : suave(15, 8, Math.hypot(p.x - e0.x, p.z - e0.z)); p.junto = (p.junto || 0) + (junto - (p.junto || 0)) * (1 - Math.exp(-dt * 5)); p.sube += (p.objetivo - p.sube) * (1 - Math.exp(-dt * 9)); if (!quieto) p.fase += dt * (.62 + (p.chico ? .1 : 0)) * (1 - p.sube); const s = Math.sin(p.fase) * 1.25, frente = 0; p.eje.rotation.y = s * (1 - p.sube) + frente * p.sube; p.g.position.y = p.y0 + p.sube * .9 + p.junto * 1.6 * (p.e / p.e0) + (quieto ? 0 : Math.sin(p.fase * 1.7) * .05); p.g.scale.setScalar(Math.max(.01, p.e * p.ve * (1 + p.sube * .14))) }
    const yF = proy(est.foco.x, 0, est.foco.z)[1] / est.h; mF.uniforms.foco.value = 1 - THREE.MathUtils.lerp(.55, lim(proy(coche.position.x, coche.position.y, coche.position.z)[1] / est.h, .36, .62), Math.min(1, est.zoom)); mF.uniforms.banda.value = est.w < est.h ? .16 : .13;
    R.setRenderTarget(rt); R.render(E, cam); R.setRenderTarget(null); R.render(esc, FS);
    if (alCuadro) alCuadro(pines.filter(p => p.ve > .5).map(p => { const e = p.e, a = proy(p.x, p.g.position.y + e * .58, p.z - e * .41), b = proy(p.x, p.g.position.y + e * 1.02, p.z - e * .73); return { id: p.id, chico: p.chico, x: a[0], y: a[1], r: Math.max(14, (a[1] - b[1]) * 1.06), z: p.z, junto: p.junto, rx: Math.abs(proy(p.x + p.e * .56, p.g.position.y + e * .6, p.z)[0] - a[0]) } }), (() => { const a = proy(aeroP.x, aeroP.y + .5, aeroP.z), u = anchos(est.zoom) / est.w; return { id: 'aero', x: a[0], y: a[1], rx: 7 / u, r: 8.4 / u } })());
  };
  andar.poner(andar.inicio, 1); R.shadowMap.needsUpdate = true; ubicar(1); await R.compileAsync(E, cam).catch(() => { }); cuadro(.016);

  // miniaturas de la interfaz: se dibujan con la misma maqueta
  const mini = (escena, c, w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); t.texture.colorSpace = THREE.SRGBColorSpace; R.setRenderTarget(t); const o = R.getClearAlpha(); R.setClearColor(0, 0); R.clear(); R.render(escena, c); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(t, 0, 0, w, h, b); R.setRenderTarget(null); R.setClearAlpha(o); t.dispose(); const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); return k };
  const lineal = k => { const x = k.getContext('2d'), d = x.getImageData(0, 0, k.width, k.height); for (let i = 0; i < d.data.length; i += 4) for (let c = 0; c < 3; c++) { const v = d.data[i + c] / 255; d.data[i + c] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) } x.putImageData(d, 0, 0); return k };
  return {
    aero, pines, est, D, renderer: R, cerca, andar, proy, alto,
    avanzar(d, v) { libre = fijo = null; corre.X = corre.Z = 0; andar.arrastrar(d, v); if (est.zoomMeta < .6) est.zoomMeta = 1 }, frenar(pronto) { andar.frenar(pronto) }, llevar(k) { libre = fijo = null; corre.X = corre.Z = 0; andar.llevar(k); if (k && est.zoomMeta < .6) est.zoomMeta = 1 }, ir(t) { libre = fijo = null; corre.X = corre.Z = 0; return andar.ir(t) }, acercar(z) { est.zoomMeta = lim(z, 0, 2) },
    kmPorPixel() { return anchos(est.zoom) / est.w },
    // corre el mapa con el dedo. El auto va solo por la ruta hasta la parte que se está mirando
    pasear(dx, dz) { if (!libre) { libre = [est.foco.x, est.foco.z]; rLx(libre[0], 1); rLz(libre[1], 1) } fijo = null; mano = 30; libre[0] = lim(libre[0] + dx, X0 + 10, X0 + LX - 10); libre[1] = lim(libre[1] + dz, -LZ / 2 + 4, LZ / 2 - 4) },
    // al levantar el dedo el mapa se desliza un poco (vx, vz: velocidad); al tocarlo de nuevo, se queda donde está
    deslizar(vx, vz) { if (libre) { this.pasear(vx * .3, vz * .3); mano = 5 } }, agarrar() { if (libre) { libre = [est.foco.x, est.foco.z]; mano = 30 } },
    mirar(id, z = 1.75, der = 0) { libre = null; elegido = id; cambio = true; est.zoomMeta = z; const p = pines.find(p => p.id === id); fijo = p ? [p.punto[0] + der * anchos(z) / est.w, p.punto[1] - 1] : null }, corrido: () => Math.hypot(corre.X, corre.Z) > .5,
    senalar(id) { sobre = id }, alCuadro(f) { alCuadro = f }, cuadro, saltar(t = andar.meta, hacia) { libre = fijo = null; corre.X = corre.Z = 0; andar.poner(t, hacia); ubicar(1); ubicar(1) },
    cambiarAuto(k) { cual = k; for (const n in autos) autos[n].visible = n === k }, autoActual: () => cual,
    girarPines(f) { pines.forEach((p, i) => p.fase = f + i * 1.37) },
    retrato(k, w = 320, h = 200, ang = .62, cam = [4.6, 11.6, .62, 15.5]) { const s = new THREE.Scene(); s.environment = E.environment; s.environmentIntensity = .4; const a = k === 'pie' ? fila() : k === 'avion' ? avion() : auto(k); if (k === 'avion') a.scale.setScalar(.52); a.rotation.y = ang; if (k === 'pie') { const f = ang > 1 ? 1 : 1.35; a.scale.setScalar(f) } s.add(a); const l = new THREE.DirectionalLight('#ffe6bd', 2.1); l.position.set(5, 8, 6); s.add(l, new THREE.HemisphereLight('#dfe8f5', '#8d7a58', .8)); const c = new THREE.PerspectiveCamera(cam[3], w / h, .1, 60); c.position.set(0, cam[0], cam[1]); c.lookAt(0, cam[2], 0); return lineal(mini(s, c, w, h)) },
    vistaChica(t, w = 200, h = 200) { const p = enRuta(t), c = new THREE.PerspectiveCamera(30, w / h, 5, 500); c.position.set(p.x, 58, p.z + 46); c.lookAt(p.x, 0, p.z); const o = andar.est.t; andar.poner(t); pisar(andar.mover(0)); const k = lineal(mini(E, c, w, h)); andar.poner(o); pisar(andar.mover(0)); return k },
    calidad(v) { if (v) { dpr = v; medir() } return dpr }
  };
}
