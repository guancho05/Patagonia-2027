import numpy as np,json,math
from scipy.ndimage import gaussian_filter1d as g
D=np.load('campo.npz');R=D['R'];C0=int(D['C0']);S=np.stack([g(R[:,k],s) for k,s in((0,7),(1,7),(2,40))],1);v=19.;N=312
at=lambda s:np.array([np.interp(C0+s/2,np.arange(len(S)),S[:,k]) for k in range(3)])
for n,alto,le,mz,ad in(('pc',14,22.5,17.5,75),('cel',15,32,14.,70)):
    c=[]
    for f in range(N):
        s=-330+f*v/24;p=at(s);q=at(s+ad);d=at(s+14)-at(s-14);d/=np.linalg.norm(d);m=np.array([-d[1],d[0],0]);c.append(dict(p=(p+[0,0,alto]+m*.6).tolist(),m=[q[0],q[1],q[2]+mz],lente=le))
    d=np.array(c[0]['m'])-c[0]['p'];az=math.degrees(math.atan2(d[0],d[1]));json.dump(dict(sol=[az+SOL if (SOL:=-108) else 0,14],v=v,autos=[[-330+(70 if n=='pc' else 52),-1.8,.8],[-330+(96 if n=='pc' else 78),-1.8,1.4]],viento=math.radians(-az+25),cam=c),open(f'cam-{n}.json','w'));print(n,'rumbo',az)
