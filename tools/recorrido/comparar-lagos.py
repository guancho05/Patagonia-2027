# agua dibujada (máscara + franja de la ruta) contra el satélite (WorldCover 2021, 10 m), lago por lago; y contra el contorno de OpenStreetMap
import json,math,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import sys
G='geo/';ESC=1.35;KY=111.13;KX=111.32*math.cos(math.radians(-40.48));N,S,W,E=-39.,-42.,-73.,-70.3
def carga(dirr):
    D=json.load(open(dirr+'/maqueta.json'));im=Image.open(dirr+'/dist.png');a=np.asarray(im)[...,0];x0=D.get('x0',-D['lx']/2);return D,a,x0
def dibujado(dirr,ancho,ruta):
    D,a,x0=carga(dirr);h,w=a.shape;s=(a/127.5-1)*D['rangoAgua'];k=w/D['lx']
    im=Image.new('L',(w*2,h*2));d=ImageDraw.Draw(im)
    for l,an in ruta(D): d.line([((p[0]-x0)*k*2,(p[1]+D['lz']/2)*k*2) for p in l],fill=255,width=max(1,int(an*k*2)),joint='curve')
    f=np.asarray(im.resize((w,h),Image.BOX))>127
    return D,x0,k,(s>0)&~f
import subprocess
def curva(sig): return json.loads(subprocess.run(['node','--input-type=module','-e',f"import fs from 'fs';import {{crearCarril}} from '{ '/tmp/claude-0/s/969399437955/scratchpad/c/mapa/coche.js' }';const D=JSON.parse(fs.readFileSync('c/mapa/datos/maqueta.json'));console.log(JSON.stringify(crearCarril({{ruta:D.ruta,sigma:{sig},esc:.8}}).curvas().map(p=>[p[0],p[1]])))"],capture_output=True,text=True).stdout)
c0,c1=curva(2.8),curva(.6)
A=[('antes',dibujado('d4/datos-antes',2.5,lambda D:[(c0,2.35)])),('después',dibujado('c/mapa/datos',1.1,lambda D:[(c1,1.04)]))]
cob=np.load(G+'cob-g.npy',mmap_mode='r');PX=(1.92*KY)/4096
ag=json.load(open(G+'agua.json'))['elements'];L=['Lago Nahuel Huapi','Lago Moreno','Lago Gutiérrez','Lago Mascardi','Lago Lácar','Lago Traful','Lago Correntoso','Lago Espejo']
def pol(n):
    o=[]
    for e in ag:
        if n not in e.get('tags',{}).get('name',''): continue
        for m in (e['members'] if e['type']=='relation' else [dict(role='outer',geometry=e.get('geometry'))]):
            if m.get('geometry'): o.append((m.get('role') or 'outer',[(p['lon'],p['lat']) for p in m['geometry']]))
    return o
def anillos(ls):
    seg=[list(l) for l in ls];R=[]
    while seg:
        r=seg.pop()
        while r[0]!=r[-1]:
            for i,s in enumerate(seg):
                if s[0]==r[-1]: r=r+s[1:];seg.pop(i);break
                if s[-1]==r[-1]: r=r+s[::-1][1:];seg.pop(i);break
            else: break
        R.append(r)
    return R
for n in L:
    P=pol(n)
    if not P: print(n,'sin polígono');continue
    ext,inn=anillos([p for r,p in P if r=='outer']),anillos([p for r,p in P if r=='inner']);fila=[n]
    for nom,(D,x0,k,m) in A:
        h,w=m.shape;im=Image.new('L',(w*4,h*4));d=ImageDraw.Draw(im);xy=lambda p:(((((p[1]-S)*KY-1.52*KY)*ESC)-x0)*k*4,((((p[0]-W)*KX-1.5*KX)*ESC)+D['lz']/2)*k*4)
        for r in ext: d.polygon([xy(p) for p in r],fill=255)
        for r in inn: d.polygon([xy(p) for p in r],fill=0)
        o=np.asarray(im.resize((w,h),Image.BOX))>127;cerca=nd.binary_dilation(o,iterations=4);q=m&cerca;lab,c=nd.label(cerca)
        # satélite, llevado a la misma grilla
        jj,ii=np.mgrid[0:h,0:w];X=(ii+.5)/k+x0;Z=(jj+.5)/k-D['lz']/2;pi=((X/ESC+1.52*KY)/PX).astype(int).clip(0,cob.shape[1]-1);pj=((Z/ESC+1.5*KX)/PX).astype(int).clip(0,cob.shape[0]-1);sat=(np.asarray(cob)[pj,pi]==80)&cerca
        km=1/(k*ESC)**2;isl=nd.label(nd.binary_fill_holes(q)&~q)[1];fila.append(f'{nom}: km2 mapa {q.sum()*km:.1f} OSM {o.sum()*km:.1f} sat {sat.sum()*km:.1f} | coincide OSM {100*(q&o).sum()/(q|o).sum():.1f}% sat {100*(q&sat).sum()/(q|sat).sum():.1f}%')
    print(' || '.join(fila),'islas OSM',sum(1 for r in inn))
