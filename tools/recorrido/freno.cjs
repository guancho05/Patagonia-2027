// Freno del auto en la página, con el mapa y el tramo en 3D: node tools/recorrido/freno.cjs pc|cel   (BASE=http://localhost:8123)
// Usa los eventos y el código de verdad, pero con un reloj propio de 60 cuadros por segundo y sin dibujar: así los segundos son exactos aunque la máquina no tenga placa de video.
const {chromium}=require('playwright');const caso=process.argv[2]||'pc',cel=caso==='cel';(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:cel?{width:390,height:844}:{width:1200,height:640},isMobile:cel,hasTouch:cel}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
const w=(f,t=70000)=>p.waitForFunction(f,null,{timeout:t,polling:100});let mal=0;const ok=(n,v)=>{if(!v)mal++;console.log(caso,v?'✓':'✗',n)};
await p.addInitScript(()=>{const rn=performance.now.bind(performance),rr=window.requestAnimationFrame.bind(window);let q=[],vt=null;window.RELOJ={on(){vt=rn()},off(){vt=null;q.splice(0).forEach(f=>rr(f))},t:()=>vt,paso(ms){vt+=ms;const l=q;q=[];l.forEach(f=>f(vt))}};performance.now=()=>vt??rn();window.requestAnimationFrame=f=>vt===null?rr(t=>vt===null?f(t):q.push(f)):(q.push(f),0)});
await p.goto(`${process.env.BASE||'http://localhost:8123'}/index.html?nosw&dpr=.12#mapa`);await w("window.listo&&window.VIAJE_UI?.pantalla==='mapa'&&window.M");await p.waitForTimeout(1500);
const tanda=(donde,t0)=>p.evaluate(async([donde,t0,cel])=>{
 const mini=donde==='tramo',U=VIAJE_UI,A=mini?U.mini.andar:M.andar,L=document.querySelector(mini?'.m3 canvas':'#lienzo'),R=mini?U.mini.renderer:M.renderer,dib=R.render;const cam=()=>mini?U.mini.foco:M.est.foco;R.render=()=>{};const F=1000/60,sal=[],e=A.est;
 const bola=L.getBoundingClientRect(),X=bola.left+bola.width/2,Y=bola.top+bola.height*.72,d1=(n,x)=>punt(n,x,Y);const ev=(o,t)=>{Object.defineProperty(o,'timeStamp',{value:t});return o};
 const rueda=d=>L.dispatchEvent(ev(new WheelEvent('wheel',{deltaY:d,bubbles:true,cancelable:true}),performance.now())),punt=(n,x,y)=>L.dispatchEvent(new PointerEvent(n,{clientX:x,clientY:y,pointerId:1,pointerType:cel?'touch':'mouse',button:0,bubbles:true})),tecla=n=>L.dispatchEvent(new KeyboardEvent(n,{key:'ArrowLeft',bubbles:true,cancelable:true}));
 if(!mini){M.acercar(1);M.saltar(t0);for(let i=0;i<30;i++)M.cuadro(.1)}const caso=(n,max,ms,gesto,fin,sigue)=>{if(mini){U.mini.solo(false);A.poner(t0);U.mini.saltar()}else M.saltar(t0);const H=[];const T0=performance.now();let i=0,cuadros=Math.round(ms/F);const foto=()=>H.push([e.t*A.LARGO,cam().x,cam().z,e.modo]);foto();
  for(i=0;i<cuadros;i++){gesto(i*F,F);RELOJ.paso(F);foto()}const k=H.length-1;fin?.();for(let j=0;j<150;j++){sigue?.(j*F,F);RELOJ.paso(F);foto()}
  const u=H[H.length-1],g=Math.sign(H[k][0]-H[0][0]);let s=0,ks=0,at=0;for(let j=k;j<H.length;j++){if(Math.abs(H[j][0]-u[0])>.02)s=(j+1-k)*F/1000;if(Math.hypot(H[j][1]-u[1],H[j][2]-u[2])>.15)ks=(j+1-k)*F/1000;if(j>k)at=Math.max(at,(H[j-1][0]-H[j][0])*g)}
  const v=Math.abs(H[k][0]-H[k-4][0])/(4*F/1000),lejos=Math.hypot(u[1]-e.x,u[2]-e.z);sal.push([`${donde} ${n}: a ${v.toFixed(0)} u/s, para en ${s.toFixed(2)} s y ${Math.abs(u[0]-H[k][0]).toFixed(1)} u; cámara ${ks.toFixed(2)} s, a ${lejos.toFixed(0)} u del auto; retrocede ${at.toFixed(2)}`,g>0&&s>0&&s<=max&&ks<=max+.2&&at<.03&&e.modo==='quieto'])};
 const cola=px=>(k,f)=>{const d=Math.round(px*f/1000*Math.exp(-k/325));if(d)rueda(d)};
 RELOJ.on();await new Promise(r=>setTimeout(r,900));RELOJ.paso(F);      // el cuadro que estaba pedido pasa a la cola del reloj
 for(const[n,px,ms,max]of[['lento',250,800,.3],['medio',900,700,.6],['rápido',2600,mini?300:450,.6]]){const g=(k,f)=>rueda(Math.round(px*f/1000));caso('rueda '+n,max,ms,g);caso('trackpad con inercia '+n,max+.03,ms,g,null,cola(px))}
 if(!(cel&&donde==='mapa'))for(const[n,v,ms,max]of[['lento',50,900,cel?.4:.3],['medio',170,700,cel?.6:.4],['rápido',650,350,cel?1:.6]]){let x=X-120;d1('pointermove',x);caso('dedo '+n,max,ms,(k,f)=>{if(!k)d1('pointerdown',x);x+=v*f/1000;d1('pointermove',x)},()=>d1('pointerup',x))}
 caso('teclado',.4,700,k=>k||tecla('keydown'),()=>tecla('keyup'));
 caso('tocar mientras anda',.6,700,(k,f)=>rueda(Math.round(900*f/1000)),()=>{punt('pointerdown',X,Y);punt('pointerup',X,Y)},cola(900));
 // con el dedo: el envión sigue después de levantarlo, y tocar lo corta
 if(cel&&donde!=='mapa'){const env=(n,max,toca,min)=>{let x=X-120;d1('pointermove',x);caso(n,max,250,(k,f)=>{if(!k)d1('pointerdown',x);x+=900*f/1000;d1('pointermove',x)},()=>d1('pointerup',x),k=>{if(toca&&Math.abs(k-100)<9){punt('pointerdown',X,Y);punt('pointerup',X,Y)}});const r=sal[sal.length-1],u=+/ y ([\d.]+) u;/.exec(r[0])[1];r[1]=r[1]&&(!min||u>=min)};env('envión del dedo',1.05,false,8);env('tocar corta el envión',.5,true)}
 // para el otro lado: cuánto sigue hacia adelante
 {if(mini){A.poner(t0);U.mini.saltar()}else M.saltar(t0);for(let k=0;k<40;k++){rueda(15);RELOJ.paso(F)}const a=e.t*A.LARGO;let m=a,q=0;for(let k=0;k<60;k++){if(k<20)rueda(-6);RELOJ.paso(F);const z=e.t*A.LARGO;if(z>m+.01){m=z;q=(k+1)*F/1000}}sal.push([`${donde} para el otro lado: sigue ${(m-a).toFixed(1)} u durante ${q.toFixed(2)} s`,q<=.5])}
 for(let k=0;k<30;k++)RELOJ.paso(F);if(mini){U.mini.solo(true);const a=e.t;for(let k=0;k<90;k++)RELOJ.paso(F);const v=(e.t-a)*A.LARGO/1.5;U.mini.solo(false);const h=e.t*A.LARGO;for(let k=0;k<60;k++)RELOJ.paso(F);sal.push([`tramo «Andar» solo: ${v.toFixed(1)} u/s; con «Parar» sigue ${(e.t*A.LARGO-h).toFixed(1)} u`,v>3&&e.modo==='quieto'])}
 RELOJ.off();R.render=dib;return sal},[donde,t0,cel]);
for(const [n,v] of await tanda('mapa',.3))ok(n,v);
await p.evaluate("VIAJE_UI.ir('angostura')");await w("VIAJE_UI.pantalla==='destino'&&document.querySelector('.fin .v3')");await p.waitForTimeout(500);await p.evaluate("document.querySelector('.fin .v3').click()");await w("VIAJE_UI.pantalla==='mini'&&VIAJE_UI.mini",90000);await p.waitForTimeout(1500);
for(const [n,v] of await tanda('tramo',.2))ok(n,v);
ok('sin errores '+er.join(' | '),!er.length);await b.close();process.exit(mal?1:0)})();
