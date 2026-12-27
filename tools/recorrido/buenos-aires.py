import json,math,numpy as np,rasterio
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
from scipy import ndimage as nd
from PIL import Image
W='/tmp/claude-0/s/969399437955/scratchpad/c/';B='/tmp/claude-0/s/969399437955/scratchpad/ba/'
def rec(f,sal,r,w,q=78,al=.5,ax=.5):
    im=Image.open(B+f).convert('RGB');a,b=im.size
    if a/b>r: n=int(b*r);x=int((a-n)*ax);im=im.crop((x,0,x+n,b))
    else: n=int(a/r);y=int((b-n)*al);im=im.crop((0,y,a,y+n))
    im=im.resize((w,round(w/r)),Image.LANCZOS);im.save(W+sal,quality=q,method=6);print(sal,im.size)
P='g20798699.jpg'
rec(P,'viaje/fotos/ba.webp',1.5,2000);rec(P,'viaje/fotos/ba-m.webp',1.5,900);rec(P,'mapa/fotos/ba.webp',1.5,760)
for f,n,al in ((P,'ba-puente',.5),('g35994477.jpg','ba-diques',.9),('g19176072.jpg','ba-atardecer',.62),('g32784075.jpg','ba-avion',.98)):
    rec(f,f'viaje/fotos/act/{n}.webp',4/3,640,72,al)
rec('g35994477.jpg','viaje/fotos/act/g/ba-diques.webp',1.5,1400)
# recorrido real de la terminal a Ezeiza (OSRM, OpenStreetMap)
c=json.load(open(B+'osrm.json'))['routes'][0]['geometry']['coordinates'];KY=111.13;KX=111.32*math.cos(math.radians(34.7));o=[c[0]]
for p in c[1:]:
    if math.hypot((p[0]-o[-1][0])*KX,(p[1]-o[-1][1])*KY)>.18:o.append(p)
o.append(c[-1]);json.dump([[round(x,5),round(y,5)] for x,y in o],open(W+'viaje/datos/tramo-ba.json','w'),separators=(',',':'));print('tramo',len(o),o[0],o[-1])
# costa real del Río de la Plata (ESA WorldCover 2021, agua=80)
lo0,lo1=-58.66,-58.06;an=640;la0=-34.44;la1=la0-(lo1-lo0)*KX/1.4/KY;al=457
with rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_S36W060_Map.tif') as f:
    m=f.read(1,window=from_bounds(lo0,la1,lo1,la0,f.transform),out_shape=(al*2,an*2),resampling=Resampling.nearest)
a=nd.binary_opening(m==80,iterations=1);km=(lo1-lo0)*KX/(an*2);s=(nd.distance_transform_edt(~a)-nd.distance_transform_edt(a))*km
s=np.asarray(Image.fromarray(s.astype(np.float32)).resize((an,al),Image.BOX));q=s/(np.abs(s)+2.6)*127.5+127.5
Image.fromarray(q.astype(np.uint8)).convert('RGB').save(W+'viaje/datos/costa-ba.webp',quality=88,method=6);print('agua',a.mean())
