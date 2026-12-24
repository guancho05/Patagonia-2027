import numpy as np,json
from scipy.ndimage import gaussian_filter1d as g
D=np.load('campo.npz');R=D['R'];S=np.stack([g(R[:,k],s) for k,s in((0,28),(1,28),(2,45))],1);N=221;u0,vel=588,26/4/24
at=lambda A,u:np.array([np.interp(u,np.arange(len(A)),A[:,k]) for k in range(3)])
for n,alto,ade,lat,sube,le in(('pc',66,88,-26,30,23),('cel',70,80,-24,2,27)):
    c=[]
    for f in range(N):
        u=u0+f*vel;p=at(S,u);q=at(S,u+ade);d=(q-p)[:2]/np.hypot(*(q-p)[:2]);m=np.array([-d[1],d[0]]);c.append(dict(p=[p[0],p[1],p[2]+alto],m=[q[0]+m[0]*lat,q[1]+m[1]*lat,q[2]+sube],lente=le))
    json.dump(dict(sol=[50,30],cielo=0,cam=c),open(f'cam-{n}.json','w'))
