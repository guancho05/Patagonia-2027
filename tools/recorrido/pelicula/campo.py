# python3 campo.py km0  -> campo.npz : relieve, ruta, bosque y agua en metros alrededor del punto km0
import sys,json,numpy as np
from scipy import ndimage as nd
from scipy.interpolate import splprep,splev
from PIL import Image,ImageDraw
K0=float(sys.argv[1]);W,S,E,N=-71.85,-40.68,-71.25,-40.25;KY=111130;KX=111320*np.cos(np.radians(-40.46))
dem=np.load('dem.npy').astype(np.float32);cob=np.load('cob.npy');o=json.load(open('osm.json'));r=np.load('ruta.npy')
xy=(r-[W,N])*[KX,KY];s=np.r_[0,np.cumsum(np.hypot(*np.diff(xy,axis=0).T))];ok=np.r_[True,np.diff(s)>1];xy,s=xy[ok],s[ok]
q=np.arange(0,s[-1],4.);R=np.stack([np.interp(q,s,xy[:,i]) for i in(0,1)],1);R=nd.gaussian_filter1d(R,7,axis=0)   # curvas suaves
O=R[int(K0*1000/4)];R=R-O
esc=(E-W)*KX/dem.shape[1]
def mue(a,x,y,o=1):
    k=a.shape[1]/((E-W)*KX);return nd.map_coordinates(a,[-(y+O[1])*k-.5,(x+O[0])*k-.5],order=o,mode='nearest')
def malla(L,p,cx=0,cy=0):
    v=np.arange(-L,L+p/2,p,dtype=np.float32);return np.meshgrid(cx+v,cy+v)
def agua(X,Y,p):
    n=X.shape[0];im=Image.new('L',(n,n));D=ImageDraw.Draw(im);f=lambda g:[(float(((a-W)*KX-O[0]-X[0,0])/p),float(((b-N)*KY-O[1]-Y[0,0])/p)) for a,b in g]
    for nm,g in o['agua']:
        if not g or not nm or not('Villarino' in nm or 'Falkner' in nm) or 'Río' in nm: continue
        if isinstance(g[0][0],list):
            seg=[list(x) for x in g if len(x)>1]
            while seg:                               # une los tramos en anillos
                c=seg.pop(0)
                while c[0]!=c[-1]:
                    k=next((i for i,x in enumerate(seg) if x[0]==c[-1] or x[-1]==c[-1]),None)
                    if k is None: break
                    x=seg.pop(k);c+=x[1:] if x[0]==c[-1] else x[::-1][1:]
                if len(c)>8: D.polygon(f(c),fill=255)
        elif len(g)>3: D.polygon(f(g),fill=255)
    return np.asarray(im)>127
rz=nd.gaussian_filter1d(mue(dem,R[:,0],R[:,1]),16);LAGO=float(np.median(mue(dem,*( (np.array(P)-[W,N])*[KX,KY]-O).T)) if (P:=[(-71.57,-40.449)]) else 0);rz=np.maximum(rz,LAGO+3.5);rz=nd.gaussian_filter1d(rz,14);print('lago',LAGO,'ruta',rz[int(K0*250)-300:int(K0*250)+300:60])
rng=np.random.default_rng(4)
def ruido(n,oc,seed):
    g=np.random.default_rng(seed);a=np.zeros((n,n),np.float32)
    for k,amp in oc: m=max(4,int(n/k)+3);z=nd.zoom(g.normal(size=(m,m)).astype(np.float32),(n+k)/m+.05,order=3)[:n,:n];a+=z*amp
    return a
def campo(L,p,cerca):
    X,Y=malla(L,p);z=mue(nd.gaussian_filter(dem,1.6 if cerca else .8),X,Y,3 if cerca else 1);n=X.shape[0];ag=agua(X,Y,p)
    if cerca:
        d=nd.distance_transform_edt(ag)*p;e=nd.distance_transform_edt(~ag)*p;z=z+ruido(n,[(24,1.1),(9,.35),(4,.1)],2);z=np.where(ag,LAGO-.25-np.minimum(d*.16,12),np.maximum(np.minimum(z,LAGO+.3+e*.10+np.maximum(e-14,0)*.62+ruido(n,[(14,1.2)],5)*np.clip(e/20,0,1)),LAGO+np.minimum(e*.07,1.6)+.05))
        im=np.ones((n,n),bool);ii=((R-[X[0,0],Y[0,0]])/p);g=np.round(ii).astype(int);v=(g>=0).all(1)&(g<n).all(1);im[g[v,1],g[v,0]]=False
        # rellena entre puntos
        dr,(jy,jx)=nd.distance_transform_edt(im,return_indices=True);H=np.zeros((n,n),np.float32);H[g[v,1],g[v,0]]=rz[v];zr=nd.gaussian_filter(H[jy,jx],2);dr*=p;t=np.clip((dr-7)/26,0,1);t=t*t*(3-2*t);z=np.where(ag&(dr>9),z,(zr-.12-np.clip(dr-3.6,0,3)*.12)*(1-t)+z*t)
    else: z=np.where(ag&(z<LAGO+200),LAGO-6,z);dr=np.full_like(z,999)
    if not cerca: e=nd.distance_transform_edt(~ag)*p;z=np.where(ag,z,np.where(z<LAGO+500,np.clip(z,LAGO+1,LAGO+1+e*.62),z))
    return z.astype(np.float32),ag,dr.astype(np.float32),nd.gaussian_filter(mue((cob==10).astype(np.float32),X,Y),1),nd.gaussian_filter(mue((cob==60).astype(np.float32),X,Y),1),nd.gaussian_filter(mue((cob==70).astype(np.float32),X,Y),1)
z1,a1,d1,b1,p1,n1=campo(2100,3,True);z2,a2,d2,b2,p2,n2=campo(7000,20,False);z3,a3,d3,b3,p3,n3=campo(24000,80,False)
X,Y=malla(2100,3);w=np.clip((np.maximum(abs(X),abs(Y))-1900)/170,0,1);w=w*w*(3-2*w);zz=nd.map_coordinates(z2,[(Y+7000)/20,(X+7000)/20],order=1);z1=np.where(a1,z1,z1*(1-w)+np.maximum(zz,LAGO+.3)*w).astype(np.float32)
# árboles: grilla con desorden, dentro del bosque real y fuera de la banquina
def arboles(L,paso,z,pz,Lz,ag,dr,excl):
    v=np.arange(-L,L,paso);X,Y=np.meshgrid(v,v);X=X+rng.uniform(-.48,.48,X.shape)*paso;Y=Y+rng.uniform(-.48,.48,Y.shape)*paso;X,Y=X.ravel(),Y.ravel()
    m=np.maximum(abs(X),abs(Y))>=excl;X,Y=X[m],Y[m];g=[(Y+Lz)/pz,(X+Lz)/pz];f=mue((cob==10).astype(np.float32),X,Y);m=(f>rng.uniform(.25,.75,f.shape))&(nd.map_coordinates(ag.astype(np.float32),g,order=1)<.02)&(nd.map_coordinates(dr,g,order=1)>rng.uniform(13,30,f.shape));X,Y=X[m],Y[m];return np.stack([X,Y,nd.map_coordinates(z,[(Y+Lz)/pz,(X+Lz)/pz],order=1)],1)
def matas():
    v=np.arange(-1500,1500,3.6);X,Y=np.meshgrid(v,v);X=(X+rng.uniform(-1.7,1.7,X.shape)).ravel();Y=(Y+rng.uniform(-1.7,1.7,Y.shape)).ravel();g=[(Y+2100)/3,(X+2100)/3];dr=nd.map_coordinates(d1,g,order=1);b=nd.map_coordinates(ruido(1401,[(12,1.)],9),g,order=1);m=(dr>6.8)&(dr<34)&(b>rng.uniform(-1.3,.7,b.shape))&(nd.map_coordinates(a1.astype(np.float32),g,order=1)<.02);X,Y,dr=X[m],Y[m],dr[m];return np.stack([X,Y,nd.map_coordinates(z1,[(Y+2100)/3,(X+2100)/3],order=1),dr],1)
T1=arboles(2080,6.5,z1,3,2100,a1,d1,0);T3=matas();print('matas',len(T3));T2=arboles(5200,11,z2,20,7000,a2,d2,2080);print('árboles',len(T1),len(T2),'altura',z3.min(),z3.max())
i=int(K0*250);np.savez('campo.npz',z1=z1,z2=z2,z3=z3,a1=a1,b1=b1,b2=b2,b3=b3,p1=p1,p2=p2,p3=p3,n1=n1,n2=n2,n3=n3,d1=d1,R=np.c_[R,rz][i-700:i+700],T1=T1.astype(np.float32),T2=T2.astype(np.float32),T3=T3.astype(np.float32),LAGO=LAGO)
