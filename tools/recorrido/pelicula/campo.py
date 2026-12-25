# relieve, ruta y plantas alrededor del km K0 de la RN40, en metros. Lo real: cerros, lago, traza y bosque. Licencia: curvas algo más marcadas, roca con más filo.
import json,numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
K0=21.65;W,S,E,N=-71.85,-40.68,-71.25,-40.25;KY=111130;KX=111320*np.cos(np.radians(-40.46))
dem=np.load('dem.npy').astype(np.float32);cob=np.load('cob.npy');o=json.load(open('osm.json'));r=np.load('ruta.npy')
xy=(r-[W,N])*[KX,KY];s=np.r_[0,np.cumsum(np.hypot(*np.diff(xy,axis=0).T))];ok=np.r_[True,np.diff(s)>1];xy,s=xy[ok],s[ok]
q=np.arange(0,s[-1],2.);R=np.stack([np.interp(q,s,xy[:,i]) for i in(0,1)],1);R=nd.gaussian_filter1d(R,22,axis=0);i0=int(K0*500);O=R[i0].copy();R=R-O;R=R[i0-900:i0+900]
t=np.gradient(R,axis=0);t/=np.hypot(*t.T)[:,None];nr=np.c_[-t[:,1],t[:,0]];u=(np.arange(1800)-900)*2.;env=np.exp(-(u/900)**4);R=R+nr*((np.sin(u/46)*8+np.sin(u/27+1)*1.6)*env)[:,None];d=np.r_[0,np.cumsum(np.hypot(*np.diff(R,axis=0).T))];g=np.arange(0,d[-1],2.);R=np.stack([np.interp(g,d,R[:,k]) for k in(0,1)],1);C0=int(np.argmin(np.hypot(*R.T)))
def mue(a,x,y,o=1):
    k=a.shape[1]/((E-W)*KX);return nd.map_coordinates(a,[-(y+O[1])*k-.5,(x+O[0])*k-.5],order=o,mode='nearest')
def malla(L,p): v=np.arange(-L,L+p/2,p,dtype=np.float32);return np.meshgrid(v,v)
def agua(X,Y,p):
    n=X.shape[0];im=Image.new('L',(n,n));D=ImageDraw.Draw(im);f=lambda g:[(float(((a-W)*KX-O[0]-X[0,0])/p),float(((b-N)*KY-O[1]-Y[0,0])/p)) for a,b in g]
    for nm,g in o['agua']:
        if not g or not nm or 'Río' in nm or 'Arroyo' in nm: continue
        if isinstance(g[0][0],list):
            seg=[list(x) for x in g if len(x)>1]
            while seg:
                c=seg.pop(0)
                while c[0]!=c[-1]:
                    k=next((i for i,x in enumerate(seg) if x[0]==c[-1] or x[-1]==c[-1]),None)
                    if k is None: break
                    x=seg.pop(k);c+=x[1:] if x[0]==c[-1] else x[::-1][1:]
                if len(c)>8: D.polygon(f(c),fill=255)
        elif len(g)>3: D.polygon(f(g),fill=255)
    return np.asarray(im)>127
X,Y=malla(2100,4);a=agua(X,Y,4);zz=mue(dem,X,Y);LAGO=float(np.median(zz[a]));print('lago',LAGO,'agua cerca',a.mean())
def ruido(n,oc,seed):
    g=np.random.default_rng(seed);a=np.zeros((n,n),np.float32)
    for k,amp in oc: m=max(4,int(n/k)+3);z=nd.zoom(g.normal(size=(m,m)).astype(np.float32),(n+k)/m+.05,order=3 if m<900 else 1)[:n,:n];a+=z*amp
    return a
def filo(n,oc,seed):                                   # crestas: |ruido| dado vuelta
    g=np.random.default_rng(seed);a=np.zeros((n,n),np.float32);w=1
    for k,amp in oc: m=max(4,int(n/k)+3);z=nd.zoom(g.normal(size=(m,m)).astype(np.float32),(n+k)/m+.05,order=3 if m<900 else 1)[:n,:n];z=1-np.minimum(abs(z)*1.5,1.6);a+=z*amp*w;w=np.clip(z+.2,.2,1)
    return a
rz=nd.gaussian_filter1d(mue(dem,R[:,0],R[:,1]),30);rz=np.maximum(rz,LAGO+5.5);rz=nd.gaussian_filter1d(rz,25);print('ruta sobre el lago',(rz[C0-250:C0+250:50]-LAGO).round(1))
def capa(L,p):
    X,Y=malla(L,p);n=X.shape[0];z=mue(nd.gaussian_filter(dem,1.2),X,Y,3 if L<8000 else 1);ag=agua(X,Y,p)
    e=nd.distance_transform_edt(~ag)*p;z=np.where(z<LAGO+500,np.clip(z,LAGO+.5,LAGO+.5+np.maximum(e-2,0)*.8),z)
    if p>=5: am=np.clip((z-1230)/380,0,1);z=z+am*(filo(n,[(760/p,85),(330/p,85),(150/p,60),(70/p,32)]+([(32/p,15)] if p<11 else []),7)-75)*np.clip((L*1.4-np.hypot(X,Y))/L,0,1)
    dr=np.full_like(z,999)
    if p<5:
        z=z+ruido(n,[(26/p,1.),(11/p,.4)]+([(4/p,.12)] if p<2 else []),2 if p<2 else 3);im=np.ones((n,n),bool);ii=nd.zoom(R,(4,1),order=1);g=np.round((ii-[X[0,0],Y[0,0]])/p).astype(int);hz=nd.zoom(rz,4,order=1);v=(g>=0).all(1)&(g<n).all(1);im[g[v,1],g[v,0]]=False
        dr,(jy,jx)=nd.distance_transform_edt(im,return_indices=True);H=np.zeros((n,n),np.float32);H[g[v,1],g[v,0]]=hz[v];zr=nd.gaussian_filter(H[jy,jx],3/p);dr=nd.gaussian_filter(dr*p,1/p)
        t=np.clip((dr-7)/22,0,1);t=t*t*(3-2*t);z=(zr-.16-np.clip(dr-4.4,0,4)*.10+ruido(n,[(5/p,.05)],8)*np.clip(dr-4.5,0,1))*(1-t)+z*t;ag=ag&(dr>14)
        dw=nd.distance_transform_edt(ag)*p;e=nd.distance_transform_edt(~ag)*p;z=np.where(ag,LAGO-.2-np.minimum(dw*.15,14),np.maximum(np.minimum(z,LAGO+.1+e*.62+np.maximum(e-6,0)*.4),LAGO+np.minimum(e*.10,.5)+.03))
    else: z=np.where(ag,LAGO-8,z)
    mk=lambda c:nd.gaussian_filter(mue((cob==c).astype(np.float32),X,Y),1)
    return dict(z=z.astype(np.float32),a=ag,d=dr.astype(np.float32),b=mk(10),p=mk(60)+mk(70))
P=[(520,1.),(2100,4.),(7000,10.),(24000,80.)];Z=[capa(*p) for p in P]
for i in range(3):                                     # cose cada capa con la de afuera
    L,p=P[i];Lo,po=P[i+1];X,Y=malla(L,p);m=[30,150,400][i];w=np.clip((np.maximum(abs(X),abs(Y))-(L-m-20))/m,0,1);w=w*w*(3-2*w);f=nd.map_coordinates(Z[i+1]['z'],[(Y+Lo)/po,(X+Lo)/po],order=1);z=Z[i]['z'];Z[i]['z']=np.where(Z[i]['a'],z,z*(1-w)+np.maximum(f,LAGO+.1)*w).astype(np.float32)
rng=np.random.default_rng(4)
def leer(k,c,x,y,i=None): i=i if i is not None else (0 if max(abs(x).max(),abs(y).max())<519 else 1);L,p=P[i];return nd.map_coordinates(Z[i][c].astype(np.float32),[(y+L)/p,(x+L)/p],order=1,mode='nearest')
def grilla(L,paso,exc=0):
    v=np.arange(-L,L,paso);X,Y=np.meshgrid(v,v);X=(X+rng.uniform(-.5,.5,X.shape)*paso).ravel();Y=(Y+rng.uniform(-.5,.5,Y.shape)*paso).ravel();m=np.maximum(abs(X),abs(Y))>=exc;return X[m],Y[m]
T=[]                                                     # x y z tipo altura
def suma(x,y,z,tipo,alto): T.append(np.c_[x,y,z,np.full(len(x),tipo) if np.isscalar(tipo) else tipo,alto])
manchas=lambda x,y,esc,sd:nd.map_coordinates(ruido(700,[(20,1.),(8,.5)],sd),[(y/esc)%690,(x/esc)%690],order=1)
# tipos: 0-2 coihue, 3-4 lenga, 5-6 ciprés, 7-8 seco, 9-10 notro, 11-12 arbusto, 13-14 lupino, 15-16 coirón, 17-18 pasto, 19-20 piedra
def lado(x,y): return leer(0,'z',x,y,1)                # sirve para saber si está del lado del lago
from scipy.spatial import cKDTree
ARB=cKDTree(R);NR=np.gradient(R,axis=0);NR/=np.hypot(*NR.T)[:,None];NR=np.c_[-NR[:,1],NR[:,0]];k_=np.arange(C0-150,C0+100,10);LADO=1 if leer(0,'a',*(R[k_]+NR[k_]*70).T,1).mean()>leer(0,'a',*(R[k_]-NR[k_]*70).T,1).mean() else -1;print('lago a',LADO)
def bosque(L,paso,capa_,exc):
    x,y=grilla(L,paso,exc);i=capa_;z=leer(0,'z',x,y,i);d=leer(0,'d',x,y,i) if i<2 else np.full(len(x),999.);ag=leer(0,'a',x,y,i);f=mue((cob==10).astype(np.float32),x,y);
    _,j=ARB.query(np.c_[x,y]);izq=((np.c_[x,y]-R[j])*NR[j]).sum(1)*LADO>0;hacia=izq&(z<LAGO+16)&(d<90);ralo=~izq&(d<55)&(rng.random(len(x))<.50);m=(ag<.02)&(z>LAGO+.8)&(z<1430+rng.normal(0,45,len(x)))
    m&=(f>rng.uniform(.1,.7,len(x)))|((d<240)&(rng.random(len(x))<.86));m&=d>np.where(rng.random(len(x))<.35,rng.uniform(9.5,13,len(x)),rng.uniform(13,24,len(x)));m&=~ralo;m&=~(hacia&(rng.random(len(x))<np.where((d<17)&(manchas(x,y,3.,11)>.1),.62,.955)))
    x,y,z,d=x[m],y[m],z[m],d[m];n=len(x);u=rng.random(n);c=manchas(x,y,6.,12);tipo=np.where(u<.50,rng.integers(0,3,n),np.where(u<.72,rng.integers(3,5,n),np.where(u<.86+0*c,rng.integers(5,7,n),np.where(u<.955,rng.integers(0,5,n),rng.integers(7,9,n)))));tipo=np.where((c>.9)&(u<.35),rng.integers(5,7,n),tipo)
    h=np.select([tipo<3,tipo<5,tipo<7],[rng.uniform(17,28,n),rng.uniform(12,19,n),rng.uniform(9,17,n)],rng.uniform(8,16,n))*np.where(rng.random(n)<.18,.55,1);h*=np.clip((1520-z)/380,.3,1);h=np.where(d<24,h*np.clip(d/24,.62,1),h);suma(x,y,z-.3,tipo,h);return n
print('bosque',bosque(515,4.6,0,0),bosque(2080,6.4,1,515),bosque(6800,13.,2,2080))
def chicas(paso,d0,d1,prob,tipos,h0,h1,sd=None,um=0,L=430):
    x,y=grilla(L,paso);d=leer(0,'d',x,y,0);m=(d>d0)&(d<d1);x,y,d=x[m],y[m],d[m];m=(rng.random(len(x))<prob)&(leer(0,'a',x,y,0)<.02)&(leer(0,'z',x,y,0)>LAGO+.4)
    if sd: m&=manchas(x,y,1.1,sd)>um
    x,y=x[m],y[m];n=len(x);suma(x,y,leer(0,'z',x,y,0)-.03,rng.integers(tipos[0],tipos[1]+1,n),rng.uniform(h0,h1,n));return n
print('chicas',chicas(6,9,20,.30,(9,10),2.,4.4,21,.35),chicas(3.0,9,170,.45,(11,12),.9,2.4),chicas(.8,5.4,10.5,.5,(13,14),.7,1.15,22,.95),chicas(1.1,6,150,.55,(15,16),.55,1.05,23,-.9),chicas(.62,4.9,22,.60,(17,18),.25,.6),chicas(3,5.2,60,.10,(19,20),.25,1.3))
T=np.concatenate(T).astype(np.float32);np.savez('campo.npz',T=T,LAGO=LAGO,R=np.c_[R,rz],C0=C0,**{f'{c}{i}':Z[i][c] for i in range(4) for c in 'zadbp'});print(len(T),'plantas')
