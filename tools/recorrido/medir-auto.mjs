// Recorre los viajes del mapa sin pantalla y mide cuánto se aparta el auto de la línea, el giro, el deslizamiento y la duración.
import fs from 'fs';import {crearCarril,EJE} from '../../mapa/coche.js';
const D=JSON.parse(fs.readFileSync(new URL('../../mapa/datos/maqueta.json',import.meta.url))),G=180/Math.PI,ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),TA=.8;
const mk=()=>crearCarril({ruta:D.ruta,sigma:+(process.argv[2]||2.8),retro:13,esc:TA});const A=mk(),L=A.curvas();
const dl=(x,z)=>{let m=1e9;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dz=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(a[0]+dx*k-x,a[1]+dz*k-z))}return m};
const cerca=k=>{const q=D.paradas[k];let m=1e9,r=0;L.forEach(p=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<m-1e-6){m=d;r=p[2]}});return r};
const T=Object.fromEntries(['sma','falkner','traful','angostura','catedral','bariloche'].map(k=>[k,cerca(k)]));T.ini=0;console.log('LARGO',A.LARGO.toFixed(0),A.puntas,T);
function corre(n,A,seg,f){let r={c:0,tr:0,giro:0,desl:0,salto:0,gir:0},a={...A.est};for(let i=0;i<seg*60;i++){f?.(i/60,A);const e=A.mover(1/60);const d=Math.hypot(e.x-a.x,e.z-a.z);if(!A.gira){const q=dl(e.x,e.z);if(q>r.c){r.c=q;r.en=e.t}}const tx=e.x-Math.cos(e.rumbo)*EJE*TA,tz=e.z-Math.sin(e.rumbo)*EJE*TA;r.tr=Math.max(r.tr,dl(tx,tz));if(A.gira)r.gir++;r.giro=Math.max(r.giro,Math.abs(ang(e.rumbo-a.rumbo))*60*G);if(d*60>2.5&&!A.gira){const h=Math.abs(ang(Math.atan2(e.z-a.z,e.x-a.x)-a.rumbo))*G;r.desl=Math.max(r.desl,h>90?0:h);if(h>90)r.rev=(r.rev||0)+1}r.salto=Math.max(r.salto,d);if(A.est.modo=='quieto'&&!r.fin&&!A.gira)r.fin=i/60;else if(A.est.modo!='quieto')r.fin=0;a={...e}}
 console.log(n.padEnd(22),'fin s',(r.fin||0).toFixed(1),'centro',r.c.toFixed(2),'@',(r.en||0).toFixed(3),'eje tras',r.tr.toFixed(2),'giro°/s',r.giro.toFixed(0),'desliz',r.desl.toFixed(1),'salto',r.salto.toFixed(2),'rev',r.rev||0,'girando',(r.gir/60).toFixed(1),'t',A.est.t.toFixed(3))}
for(const [a,b] of [['ini','sma'],['sma','falkner'],['falkner','traful'],['traful','angostura'],['angostura','catedral'],['catedral','bariloche'],['bariloche','ini'],['ini','bariloche'],['angostura','sma'],['traful','falkner']]){const A=mk();A.poner(T[a]);A.ir(T[b]);corre(a+'→'+b,A,9)}
{const A=mk();A.poner(0);corre('rueda ida',A,40,(t,A)=>t<38&&A.arrastrar(20*.06/A.LARGO))}
{const A=mk();A.poner(1);corre('rueda vuelta',A,40,(t,A)=>t<38&&A.arrastrar(-20*.06/A.LARGO))}
{const A=mk();A.poner(.4);corre('vaivén',A,30,(t,A)=>A.arrastrar(Math.sin(t*1.3)*30*.06/A.LARGO))}
{const A=mk();A.poner(.2);let i=0;corre('viajes interrumpidos',A,30,(t,A)=>{if(t>=i*1.3){A.ir([.8,.1,.55,.3,.9,.0][i++%6])}})}
