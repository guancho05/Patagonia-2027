import json,subprocess,os,concurrent.futures as cf
def j(u): return json.loads(subprocess.run(['curl','-s','-m','40','-A','mapa-3d/1.0',u],capture_output=True).stdout)
T=[]
for a in ['tree_small_02','island_tree_02','island_tree_01','fir_sapling_medium','shrub_04','shrub_03']:
    b=j('https://api.polyhaven.com/files/'+a)['blend']['1k']['blend'];d=f'ph/{a}';T.append((b['url'],f'{d}/{a}.blend'))
    for p,x in b['include'].items(): T.append((x['url'],f'{d}/{p}'))
for a in ['asphalt_02','aerial_rocks_02','forrest_ground_01','coast_sand_rocks_02','aerial_grass_rock']:
    f=j('https://api.polyhaven.com/files/'+a)
    for k in ('Diffuse','nor_gl'):
        if k in f: T.append((f[k]['2k']['jpg']['url'],f'ph/tex/{a}_{k}.jpg'))
        else: print(a,'sin',k,list(f)[:8])
f=j('https://api.polyhaven.com/files/kloofendal_48d_partly_cloudy_puresky');T.append((f['hdri']['4k']['hdr']['url'],'ph/cielo.hdr'))
def baja(t):
    u,p=t;os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): subprocess.run(['curl','-s','-m','90','-A','mapa-3d/1.0','-o',p,u])
    return os.path.getsize(p)
with cf.ThreadPoolExecutor(3) as e: print(len(T),sum(e.map(baja,T))/1e6,'MB')
