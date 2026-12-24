import subprocess,json,numpy as np,rasterio,concurrent.futures as cf,xml.etree.ElementTree as ET
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
W,S,E,N=-71.85,-40.68,-71.25,-40.25
def osm(b):
    f='osm_%.3f_%.3f.xml'%(b[0],b[1]); 
    import os
    if not(os.path.exists(f) and os.path.getsize(f)>500): subprocess.run(['curl','-s','-m','60','-A','mapa-3d/1.0','-o',f,'https://api.openstreetmap.org/api/0.6/map?bbox=%f,%f,%f,%f'%b])
    return f
xs=np.arange(-71.68,-71.40,.07);ys=np.arange(-40.52,-40.36,.055)
B=[(x,y,x+.07,y+.055) for x in xs for y in ys]
with cf.ThreadPoolExecutor(2) as ex: F=list(ex.map(osm,B))
nod={};way={};rel={}
for f in F:
    try:r=ET.parse(f).getroot()
    except Exception as e: print(f,open(f).read()[:100]);continue
    for n in r.iter('node'): nod[n.get('id')]=(float(n.get('lon')),float(n.get('lat')))
    for w in r.iter('way'): way[w.get('id')]=({t.get('k'):t.get('v') for t in w.iter('tag')},[x.get('ref') for x in w.iter('nd')])
    for w in r.iter('relation'): rel[w.get('id')]=({t.get('k'):t.get('v') for t in w.iter('tag')},[(m.get('type'),m.get('ref'),m.get('role')) for m in w.iter('member')])
ruta=[[nod[i] for i in n if i in nod] for t,n in way.values() if t.get('ref')=='RN40' or 'Nacional 40' in t.get('name','')]
agua=[(t.get('name'),[nod[i] for i in n if i in nod]) for t,n in way.values() if t.get('natural')=='water']
for t,m in rel.values():
    if t.get('natural')=='water': agua.append((t.get('name')+'*' if t.get('name') else '*',[[nod[i] for i in way[r][1] if i in nod] for ty,r,ro in m if ty=='way' and r in way]))
json.dump(dict(ruta=ruta,agua=agua,rios=[[nod[i] for i in n if i in nod] for t,n in way.values() if t.get('waterway')in('river','stream')]),open('osm.json','w'))
print(len(ruta),sum(map(len,ruta)),[(a,len(b)) for a,b in agua if a])
