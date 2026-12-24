import json,numpy as np

W,S,E,N=-71.85,-40.68,-71.25,-40.25;KY=111130;KX=111320*np.cos(np.radians(-40.46))
o=json.load(open('osm.json'))
# une los tramos
L=[l for l in o['ruta'] if len(l)>1];c=L.pop(0)
while L:
    b=min(((np.hypot((q[0]-e[0])*KX,(q[1]-e[1])*KY),i,j,k) for i,l in enumerate(L) for j,e in enumerate((c[0],c[-1])) for k,q in enumerate((l[0],l[-1]))));l=L.pop(b[1])
    if b[0]>60: print('hueco',b[0]);continue
    if b[2]==1: c=c+(l if b[3]==0 else l[::-1])
    else: c=(l if b[3]==1 else l[::-1])+c
if c[0][1]<c[-1][1]: c=c[::-1]
r=np.array(c);xy=(r-[-71.53,-40.46])*[KX,KY];s=np.r_[0,np.cumsum(np.hypot(*np.diff(xy,axis=0).T))];print('largo km',s[-1]/1000,r[0],r[-1]);np.save('ruta.npy',r)
