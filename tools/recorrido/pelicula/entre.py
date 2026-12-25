# Cuadros intermedios: reproyecta los cuadros clave con su profundidad. entre.py CLAVES cam.json paso SALIDA f0 f1 [ritmo] [--prueba]
import sys,json,numpy as np,cv2,OpenEXR,functools
cv2.setNumThreads(1);K,CAM,PA,OUT,F0,F1=sys.argv[1:7];PA,F0,F1=int(PA),int(F0),int(F1);C=json.load(open(CAM))['cam']
def en(t):                                            # cámara en un avance con decimales
    a=int(t);b=min(a+1,len(C)-1);w=t-a;return {k:(np.array(C[a][k])*(1-w)+np.array(C[b][k])*w) for k in('p','m','lente')}
def base(c):
    p=np.array(c['p']);d=np.array(c['m'])-p;d/=np.linalg.norm(d);r=np.cross(d,[0,0,1]);r/=np.linalg.norm(r);return p,np.stack([r,-np.cross(r,d),d])
@functools.lru_cache(5)
def clave(i):
    im=cv2.imread(f'{K}{i:04d}.png',-1)[:,:,:3].astype(np.float32);z=[c.pixels for q in OpenEXR.File(f'{K}{i:04d}.exr',separate_channels=True).parts for k,c in q.channels.items() if 'Depth' in k][0]
    return im,np.minimum(z[...,0] if z.ndim==3 else z,1e5).astype(np.float32)
def f_(H,W,c): return c['lente']/36*max(W,H)
def cuadro(t,claves):                                 # claves: [(archivo, cuadro)]
    c0=en(t);p,M=base(c0);im,_=clave(claves[0][0]);H,W=im.shape[:2];f=f_(H,W,c0);u,v=np.meshgrid(np.arange(W)+.5-W/2,np.arange(H)+.5-H/2);Z=np.full(H*W,1e9,np.float32)
    for a,k in claves:
        _,z=clave(a);q,N=base(C[k]);X=np.stack([u/f*z,v/f*z,z],-1)@N+q-p;X=X@M.T;x=np.floor(X[...,0]/X[...,2]*f+W/2).astype(int);y=np.floor(X[...,1]/X[...,2]*f+H/2).astype(int);o=(X[...,2]>1)&(x>=0)&(x<W)&(y>=0)&(y<H);np.minimum.at(Z,y[o]*W+x[o],X[...,2][o].astype(np.float32))
    Z=Z.reshape(H,W);h=Z>9e8;Zm=cv2.erode(Z,np.ones((3,3)));Z=np.where(h,cv2.erode(np.where(h,1e9,Z).astype(np.float32),np.ones((5,5))),Z);Z=np.where(Z>9e8,1e5,Z)
    P=np.stack([u/f*Z,v/f*Z,Z],-1)@M+p;s=np.zeros((H,W,3));sw=np.zeros((H,W,1));alt=np.zeros((H,W,3));aw=0
    for a,k in claves:
        im,z=clave(a);q,N=base(C[k]);X=(P-q)@N.T;x=(X[...,0]/X[...,2]*f+W/2-.5).astype(np.float32);y=(X[...,1]/X[...,2]*f+H/2-.5).astype(np.float32);g=cv2.remap(im,x,y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);d=cv2.remap(z,x,y,cv2.INTER_NEAREST,borderValue=0);w=np.exp(-((t-k)/(PA*.62))**2)+1e-3
        c=np.exp(-(np.abs(d-X[...,2])/(.012*X[...,2]+1.2))**2);dentro=(x>-1)&(x<W)&(y>-1)&(y<H);c=(c*dentro)[...,None]*w;s+=g*c;sw+=c;e=w*(dentro[...,None]*1.+1e-4);alt+=g*e;aw=aw+e
    return np.where(sw>.02,s/np.maximum(sw,1e-6),alt/aw)
if __name__=='__main__':
    if '--prueba' in sys.argv:
        r=cuadro(1,[(0,0),(2,2)]) ;b=clave(1)[0];print('dif media',np.abs(r-b).mean()/257,'misma imagen',np.abs(clave(0)[0]-b).mean()/257,'exacta',np.abs(cuadro(1,[(1,1)])-b).mean()/257);cv2.imwrite('p/pr.jpg',np.vstack([np.clip(r,0,65535)/257,b/257])[:, :]);sys.exit()
    n=(len(C)-1)//PA
    R=float(sys.argv[7]) if len(sys.argv)>7 else 1        # R<1: vuelo más lento
    for n_ in range(F0,F1):
        t=n_*R;k=round(t/PA);ks=[j for j in range(k-1,k+2) if 0<=j<=n];ks=[j for j in ks if abs(j*PA-t)<=PA*1.2];cv2.imwrite(f'{OUT}{n_:04d}.png',np.clip(cuadro(t,[(j*PA,j*PA) for j in ks]),0,65535).astype(np.uint16));print(n_,flush=True)
