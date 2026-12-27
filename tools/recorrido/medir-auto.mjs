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

// ---------- frenado: del momento en que termina el gesto hasta que el auto queda quieto. Con otro coche.js: FRENO=ruta node tools/recorrido/medir-auto.mjs
const F=process.env.FRENO?await import(process.env.FRENO):await import('../../mapa/coche.js');let ahora=0;
const med=(ms=90)=>{let l=[];const v=()=>{l=l.filter(q=>ahora-q[1]<ms);return l.reduce((a,q)=>a+q[0],0)/Math.max(l.length?ahora-l[0][1]:0,ms*.6)*1000};return {suma(d){if(l.length&&l.at(-1)[0]*d<0)l=[];l.push([d,ahora]);return v()},v}};      // igual que medidor de viaje/util.js
const frena=(A,v,pronto)=>A.frenar?A.frenar(pronto):A.soltar(v);
function frenado(tipo,vel,t0,dir,fps=60){
  const A=F.crearCarril({ruta:D.ruta,sigma:2.8,retro:13,esc:TA});ahora=0;A.poner(t0,t0+dir);const m=med(tipo==='dedo'?90:130),cae=F.inercia?.(),dt=1/fps;let fin=null,s=0,x0=A.est.x,z0=A.est.z,t9=A.est.t,v=0,marcha=0,atras=0,giro=false,pico=0,az=7;const azar=()=>(az=az*16807%2147483647)/2147483647;
  const DUR=vel>200&&tipo==='dedo'||vel>2000?.45:1.2;for(let i=0;i<fps*7;i++){ahora=i*1000*dt;const t=i*dt,suelto=t>=DUR;let px=0;
    if(!suelto)px=vel*dt*(.85+.3*azar());else if(tipo==='trackpad')px=vel*dt*Math.exp(-(t-DUR)/.325);
    if(suelto&&fin===null){fin=t;marcha=v}
    if(tipo==='dedo'){if(!suelto)A.arrastrar(dir*px/A.LARGO,m.suma(dir*px)/A.LARGO);else if(i===Math.ceil(DUR*fps-1e-6))frena(A,m.v()/A.LARGO)}
    else if(tipo==='teclado'){if(A.llevar){if(!i)A.llevar(dir);if(i===Math.ceil(DUR*fps-1e-6))A.llevar(0)}else{if(!suelto&&i%2===0)A.arrastrar(dir*.02);if(i===Math.ceil((DUR+.26)*fps))A.soltar()}}
    else{px=dir*Math.round(px);if(tipo==='notches')px=!suelto&&i%Math.round(fps*.1)===0?dir*vel*.1:0;if(px){if(cae?.(px,ahora))frena(A,0,true);else{const w=m.suma(px),g=.06*(1+Math.min(2,Math.max(0,Math.abs(w)-500)/1300));A.arrastrar(px*g/A.LARGO,w*g/A.LARGO)}}}
    const e=A.mover(dt),d=Math.hypot(e.x-x0,e.z-z0);if(A.gira)giro=true;const av=(e.t-t9)*dir*A.LARGO;t9=e.t;v=d/dt;x0=e.x;z0=e.z;
    if(fin!==null){if(av<-.004)atras-=av;if(v>.6){s=t+dt-fin}pico=Math.max(pico,v);A.d=(A.d||0)+d}}
  return giro||A.est.t<.012||A.est.t>.988?null:{v:marcha,s,d:A.d,atras,pico}}
const N1={dedo:[15,60,220],trackpad:[250,900,2600],rueda:[250,900,2600],notches:[400,900,2600],teclado:[0]};console.log('\nFRENADO        gesto   venía a u/s   segundos med/máx   distancia med/máx   retrocede');
for(const tipo in N1)N1[tipo].forEach((w,j)=>{const R=[];for(const t0 of [.1,.3,.42,.62,.7,.8])for(const dir of [1,-1])for(const fps of [60,30]){const r=frenado(tipo,w,t0,dir,fps);if(r)R.push(r)}const q=(k,p)=>{const l=R.map(r=>r[k]).sort((a,b)=>a-b);return l[Math.min(l.length-1,Math.floor(l.length*p))]};console.log(tipo.padEnd(14),['lento','medio','rápido'][j].padEnd(9),q('v',.5).toFixed(0).padStart(6),'      ',q('s',.5).toFixed(2),'/',q('s',1).toFixed(2),'       ',q('d',.5).toFixed(1).padStart(5),'/',q('d',1).toFixed(1),'       ',q('atras',1).toFixed(2),'n',R.length)});
