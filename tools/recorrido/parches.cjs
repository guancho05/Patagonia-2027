// Escribe viaje/parches.js: el dibujo de cada parche como línea SVG, a partir de los íconos 3D de mapa/modelos.js. Así Días y los destinos no esperan a Three.js.
// Con el repo servido en http://localhost:8123: node tools/recorrido/parches.cjs. Correrlo si cambia ICONOS.
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto((process.env.BASE||'http://localhost:8123')+'/index.html?nosw#dias');
const r=await p.evaluate(async()=>{const {ICONOS}=await import('./mapa/modelos.js');return Object.fromEntries(Object.keys(ICONOS).map(k=>[k,ICONOS[k]().map(s=>[s.getPoints(8),...s.holes.map(h=>h.getPoints(8))].map(l=>'M'+l.map(p=>p.x.toFixed(3)+' '+(-p.y).toFixed(3)).join('L')+'Z').join('')).join('')]))});
fs.writeFileSync('viaje/parches.js','// Lo escribe tools/recorrido/parches.cjs a partir de ICONOS (mapa/modelos.js). No editar a mano.\nexport const DIBUJOS = '+JSON.stringify(r,null,1)+';\n');await b.close()})()
