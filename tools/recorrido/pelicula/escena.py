# python3.13 escena.py SALIDA ancho alto muestras cam.json f0 f1 paso   (cam.json: lista de cuadros {p:[x,y,z], m:[x,y,z], lente})
import bpy,sys,json,math,time,os,numpy as np
from mathutils import Vector
OUT,WI,HE,SP,CAM,F0,F1,PA=sys.argv[1:9];WI,HE,SP,F0,F1,PA=map(int,(WI,HE,SP,F0,F1,PA));B=os.path.dirname(os.path.abspath(__file__));PH=os.path.join(os.path.dirname(B),'ph')
C=json.load(open(CAM));D=np.load(B+'/campo.npz');LAGO=float(D['LAGO']);AZ,EL=C['sol'];C=C['cam'];T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';cy=sc.cycles
def img(p,dato=False):
    i=bpy.data.images.load(p,check_existing=True)
    if dato: i.colorspace_settings.name='Non-Color'
    return i
class Mat:
    def __init__(s,n): s.m=bpy.data.materials.new(n);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear();s.L=s.t.links
    def n(s,k,**a):
        x=s.t.nodes.new('ShaderNode'+k);e=a.pop('e',{})
        for q,v in a.items(): setattr(x,q,v)
        for q,v in e.items():
            i=x.inputs[q]
            if hasattr(v,'node'): s.L.new(v,i)
            else: i.default_value=v
        return x
    def mix(s,f,a,b,modo='MIX'):
        x=s.t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=modo
        for i,v in zip((x.inputs[0],x.inputs[6],x.inputs[7]),(f,a,b)):
            if hasattr(v,'node'): s.L.new(v,i)
            else: i.default_value=v
        return x.outputs[2]
    def rampa(s,v,a,b):
        x=s.n('MapRange',interpolation_type='SMOOTHSTEP',e={'Value':v,'From Min':a,'From Max':b});return x.outputs[0]
    def mat(s,o,*v):
        x=s.n('Math',operation=o)
        for i,q in enumerate(v):
            if hasattr(q,'node'): s.L.new(q,x.inputs[i])
            else: x.inputs[i].default_value=q
        return x.outputs[0]
    def fin(s,sh):                                   # bruma: a más distancia, más aire
        d=s.n('CameraData').outputs['View Distance'];lp=s.n('LightPath').outputs['Is Camera Ray'];f=s.mat('MULTIPLY',s.mat('SUBTRACT',1,s.mat('EXPONENT',s.mat('DIVIDE',d,-15000.))),lp)
        e=s.n('Emission',e={'Color':(.52,.66,.86,1),'Strength':BRUMA});s.L.new(s.n('MixShader',e={0:f,1:sh,2:e.outputs[0]}).outputs[0],s.n('OutputMaterial').inputs[0]);s.m.cycles.emission_sampling='NONE';return s.m
BRUMA=.5
def tex(m,arch,esc,dato=False):
    g=m.n('NewGeometry').outputs['Position'];return m.n('TexImage',image=img(f'{PH}/tex/{arch}.jpg',dato),projection='BOX',projection_blend=.3,e={'Vector':m.n('Mapping',e={'Vector':g,'Scale':(1/esc,1/esc,1/esc)}).outputs[0]}).outputs[0]
def suelo():
    m=Mat('suelo');at=lambda n:m.n('Attribute',attribute_name=n).outputs['Fac'];g=m.n('NewGeometry');z=m.n('SeparateXYZ',e={0:g.outputs['Position']}).outputs[2];ny=m.n('SeparateXYZ',e={0:g.outputs['Normal']}).outputs[2]
    nz=lambda e,d=4:m.n('TexNoise',e={'Vector':g.outputs['Position'],'Scale':e,'Detail':d}).outputs[0]
    pasto=m.mix(m.rampa(nz(.012),.4,.62),(.13,.125,.035,1),(.235,.18,.075,1));pasto=m.mix(.55,pasto,m.mix(1,tex(m,'aerial_grass_rock_Diffuse',14),(1.5,1.35,.8,1),'MULTIPLY'))
    bosque=m.mix(m.rampa(nz(.03,6),.35,.68),(.022,.026,.010,1),(.085,.082,.032,1));roca=m.mix(.7,m.mix(m.rampa(nz(.004,8),.35,.65),(.14,.12,.10,1),(.30,.265,.225,1)),m.mix(1,tex(m,'aerial_rocks_02_Diffuse',60),(1.6,1.5,1.4,1),'MULTIPLY'))
    c=m.mix(m.rampa(at('bosque'),.3,.7),pasto,bosque);pel=m.mat('MAXIMUM',m.rampa(at('pelado'),.35,.75),m.rampa(m.mat('SUBTRACT',1,ny),.24,.42));c=m.mix(pel,c,roca);c=m.mix(m.rampa(m.mat('ADD',z,m.mat('MULTIPLY',nz(.006),500)),1750,1950),c,roca)
    nieve=m.mat('MAXIMUM',m.mat('MULTIPLY',m.rampa(m.mat('ADD',z,m.mat('MULTIPLY',nz(.009,8),900)),2210,2290),m.rampa(ny,.6,.8)),0);c=m.mix(nieve,c,(.86,.89,.93,1))
    ripio=m.mix(m.rampa(nz(.6),.3,.7),(.20,.165,.12,1),(.33,.28,.21,1));c=m.mix(m.rampa(m.mat('ADD',at('dr'),m.mat('MULTIPLY',nz(.22),5)),9.5,6.5),c,ripio);c=m.mix(m.rampa(m.mat('ADD',z,m.mat('MULTIPLY',nz(.1),1.5)),LAGO+2.1,LAGO+1.1),c,(.27,.24,.20,1))
    b=m.n('Bump',e={'Strength':.6,'Distance':6.,'Height':m.mat('ADD',nz(.05,9),m.mat('MULTIPLY',nz(.9,4),.12))});p=m.n('BsdfDiffuse',e={'Color':c,'Normal':b.outputs[0]});return m.fin(p.outputs[0])
def lago():
    m=Mat('agua');g=m.n('NewGeometry').outputs['Position'];d=m.n('CameraData').outputs['View Distance'];q=m.n('Mapping',e={'Vector':g,'Scale':(1,.55,1),'Rotation':(0,0,.5)}).outputs[0]
    h=m.mat('ADD',m.n('TexNoise',e={'Vector':q,'Scale':.09,'Detail':5.,'Roughness':.62}).outputs[0],m.mat('MULTIPLY',m.n('TexNoise',e={'Vector':q,'Scale':.6,'Detail':3.}).outputs[0],.22));b=m.n('Bump',e={'Strength':1.,'Distance':.55,'Height':h}).outputs[0]
    fo=m.n('Attribute',attribute_name='orilla').outputs['Fac'];v=m.rampa(m.n('TexNoise',e={'Vector':g,'Scale':.0025,'Detail':3.}).outputs[0],.35,.65);c=m.mix(v,(.004,.045,.10,1),(.006,.065,.125,1));c=m.mix(m.rampa(fo,30,2),c,(.03,.20,.20,1))
    p=m.n('BsdfPrincipled',e={'Base Color':c,'Roughness':.07,'IOR':1.33,'Normal':b});return m.fin(p.outputs[0])
def asfalto():
    m=Mat('ruta');u=m.n('UVMap');s=m.n('SeparateXYZ',e={0:u.outputs[0]});x,y=s.outputs[0],s.outputs[1];g=m.n('NewGeometry').outputs['Position'];ax=m.mat('ABSOLUTE',x);nz=lambda e:m.n('TexNoise',e={'Vector':g,'Scale':e,'Detail':5.}).outputs[0]
    c=m.mix(.5,m.mix(m.rampa(nz(.25),.3,.7),(.055,.055,.058,1),(.095,.092,.088,1)),m.mix(1,tex(m,'asphalt_02_Diffuse',5),(.55,.55,.56,1),'MULTIPLY'));hu=m.mat('MULTIPLY',m.rampa(m.mat('ABSOLUTE',m.mat('SUBTRACT',m.mat('ABSOLUTE',m.mat('SUBTRACT',ax,1.75)),.75)),.45,.05),.35);c=m.mix(hu,c,(.04,.04,.042,1))
    ra=lambda v,a,b:m.mat('MULTIPLY',m.mat('GREATER_THAN',v,a),m.mat('LESS_THAN',v,b));gas=m.rampa(nz(2.5),.30,.42);am=m.mat('MULTIPLY',ra(ax,.09,.23),gas);bl=m.mat('MULTIPLY',ra(ax,3.12,3.26),gas);c=m.mix(am,c,(.72,.42,.03,1));c=m.mix(bl,c,(.72,.71,.67,1))
    p=m.n('BsdfPrincipled',e={'Base Color':c,'Roughness':.72});return m.fin(p.outputs[0])
def hoja(n,carp,dif,alfa,tinte,tr):
    m=Mat(n);t=m.n('TexImage',image=img(f'{PH}/{carp}/textures/{dif}')).outputs[0];r=m.n('ObjectInfo').outputs['Random'];c=m.mix(1,t,m.mix(r,tinte[0],tinte[1]),'MULTIPLY');s=m.n('AddShader',e={0:m.n('BsdfDiffuse',e={'Color':c}).outputs[0],1:m.n('BsdfTranslucent',e={'Color':m.mix(1,c,tr,'MULTIPLY')}).outputs[0]}).outputs[0]
    if alfa: a=m.mat('GREATER_THAN',m.n('TexImage',image=img(f'{PH}/{carp}/textures/{alfa}',True)).outputs[0],.4);s=m.n('MixShader',e={0:a,1:m.n('BsdfTransparent').outputs[0],2:s}).outputs[0]
    return m.fin(s)
def liso(n,c): m=Mat(n);return m.fin(m.n('BsdfDiffuse',e={'Color':(*c,1)}).outputs[0])
def objeto(n,v,f,m,at={},uv=None):
    me=bpy.data.meshes.new(n);nv,nf=len(v),len(f);me.vertices.add(nv);me.vertices.foreach_set('co',v.astype(np.float32).ravel());k=f.shape[1];me.loops.add(nf*k);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel());me.polygons.add(nf);me.polygons.foreach_set('loop_start',np.arange(0,nf*k,k,dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(nf,bool))
    for q,a in at.items(): me.attributes.new(q,'FLOAT','POINT').data.foreach_set('value',a.astype(np.float32).ravel())
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv[f.ravel()].astype(np.float32).ravel())
    me.update(calc_edges=True);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m);return o
def malla(z,L,hueco=0,sal=1):
    z=z[::sal,::sal];n=z.shape[0];v=np.linspace(-L,L,n);X,Y=np.meshgrid(v,v);i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1)
    if hueco: cx=(X[:-1,:-1]+X[1:,1:])/2;cy_=(Y[:-1,:-1]+Y[1:,1:])/2;f=f[(abs(cx)>hueco)|(abs(cy_)>hueco)]
    return np.stack([X,Y,z],-1).reshape(-1,3),f.reshape(-1,4)
S=suelo()
for k,L,h in((1,2100,0),(2,7000,2060),(3,24000,6960)):
    v,f=malla(D[f'z{k}'],L,h);objeto(f't{k}',v,f,S,dict(bosque=D[f'b{k}'],pelado=D[f'p{k}'],dr=D['d1'] if k==1 else np.full(len(v),999.)))
from scipy import ndimage as nd
G=60;n=2*7000//40+1;w=np.linspace(-7000,7000,n);X,Y=np.meshgrid(w,w);i=np.arange(n*n).reshape(n,n);o1=nd.distance_transform_edt(D['a1'])*3;fi=np.clip((X+2100)/3,0,1400);fj=np.clip((Y+2100)/3,0,1400);ori=np.where((abs(X)<2100)&(abs(Y)<2100),nd.map_coordinates(o1,[fj,fi],order=1),99)
n1=701;w1=np.linspace(-2100,2100,n1);X1,Y1=np.meshgrid(w1,w1);i1=np.arange(n1*n1).reshape(n1,n1);A=lago();objeto('l1',np.stack([X1,Y1,np.full_like(X1,LAGO)],-1).reshape(-1,3),np.stack([i1[:-1,:-1],i1[:-1,1:],i1[1:,1:],i1[1:,:-1]],-1).reshape(-1,4),A,dict(orilla=o1[::2,::2]))
v,f=malla(np.full((351,351),LAGO-.06),7000,2040);objeto('l2',v,f,A,dict(orilla=np.full(len(v),99.)))
R=D['R'];t=np.gradient(R[:,:2],axis=0);t/=np.hypot(*t.T)[:,None];nr=np.c_[-t[:,1],t[:,0]];u=np.array([-3.65,-1.8,0,1.8,3.65]);V=np.concatenate([np.c_[R[:,:2]+nr*q,R[:,2]+.10-abs(q)*.02] for q in u]);m_=len(R);ac=np.arange(m_)*4.;uv=np.concatenate([np.c_[np.full(m_,q),ac] for q in u]);F=np.concatenate([np.stack([np.arange(m_-1)+a*m_,np.arange(1,m_)+a*m_,np.arange(1,m_)+(a+1)*m_,np.arange(m_-1)+(a+1)*m_],1)[:,::-1] for a in range(4)]);objeto('ruta',V,F,asfalto(),uv=uv)
# árboles
arb=bpy.data.collections.new('arb');TR=liso('tronco',(.12,.09,.065))
def trae(carp,nom,hojas,alto,mats):
    with bpy.data.libraries.load(f'{PH}/{carp}/{carp}.blend') as (a,b): b.objects=[nom]
    o=b.objects[0];me=o.data
    for i,m in enumerate(me.materials): me.materials[i]=mats if any(h in m.name for h in hojas) else TR
    co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);k=alto/np.ptp(co[:,2]);co=(co-[np.median(co[:,0]),np.median(co[:,1]),co[:,2].min()])*k;me.vertices.foreach_set('co',co.astype(np.float32).ravel());me.update();o.matrix_world.identity();o.parent=None;o.name=f'{len(arb.objects)}_{nom}';arb.objects.link(o)
V1=((.80,.84,.52,1),(1.35,1.18,.62,1));V2=((.62,.72,.55,1),(1.05,1.02,.62,1));H1=hoja('h1','tree_small_02','tree_small_02_leaves_diff_1k.png','tree_small_02_leaves_alpha_1k.png',V1,(.9,1.1,.4,1));H2=hoja('h2','island_tree_02','island_tree_02_leaves_diff_1k.png','island_tree_02_leaves_alpha_1k.png',V2,(.8,1.,.4,1))
trae('tree_small_02','tree_small_02_LOD1',('leaves',),1.0,H1);trae('island_tree_02','island_tree_02_LOD1',('leaves',),.9,H2)
P=np.concatenate([np.c_[D['T1'],np.zeros(len(D['T1']))],np.c_[D['T2'],np.ones(len(D['T2']))],np.c_[D['T3'][:,:3],-D['T3'][:,3]]]);qu=np.zeros(len(P),bool)
for c in C[F0:F1:max(1,(F1-F0)//6)]+[C[F1-1]]:                     # solo lo que la cámara ve en estos cuadros (más un margen, por las sombras)
    a=np.array(c['p']);d=np.array(c['m'])-a;d/=np.linalg.norm(d);r=np.cross(d,[0,0,1]);r/=np.linalg.norm(r);up=np.cross(r,d);q=P[:,:3]-a;z=q@d;tx=18/c['lente']*(1 if WI>=HE else WI/HE);ty=tx*HE/WI;qu|=(z>-20)&(abs(q@r)<z*tx+90)&(q@up<z*ty+60)&(q@up>-z*ty-60)
P=P[qu];P=P[:int(float(os.environ.get('NARB','1e9')))];rng=np.random.default_rng(1);n=len(P);h=np.where(P[:,3]>0,rng.uniform(17,27,n),rng.uniform(9,22,n))*rng.choice([.55,1,1.12],n,p=[.2,.6,.2]);h=np.where(P[:,3]<0,rng.uniform(1.,2.2,n)+np.clip(-P[:,3]-9,0,14)*rng.uniform(.05,.28,n),h);print('árboles a la vista',n,flush=True)
me=bpy.data.meshes.new('pts');me.vertices.add(n);me.vertices.foreach_set('co',(P[:,:3]-[0,0,.4]).astype(np.float32).ravel());me.attributes.new('h','FLOAT','POINT').data.foreach_set('value',h.astype(np.float32));me.attributes.new('g','FLOAT','POINT').data.foreach_set('value',rng.uniform(0,6.28,n).astype(np.float32));me.attributes.new('k','INT','POINT').data.foreach_set('value',rng.integers(0,2,n).astype(np.int32));po=bpy.data.objects.new('pts',me);sc.collection.objects.link(po)
ng=bpy.data.node_groups.new('ins','GeometryNodeTree');ng.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');ng.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry');N=lambda k:ng.nodes.new(k);gi,go,ip,ci=N('NodeGroupInput'),N('NodeGroupOutput'),N('GeometryNodeInstanceOnPoints'),N('GeometryNodeCollectionInfo');ci.inputs['Collection'].default_value=arb;ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True;l=ng.links.new
def atr(nm,ty): x=N('GeometryNodeInputNamedAttribute');x.data_type=ty;x.inputs['Name'].default_value=nm;return x.outputs['Attribute']
cx=N('ShaderNodeCombineXYZ');l(atr('g','FLOAT'),cx.inputs[2]);l(gi.outputs[0],ip.inputs['Points']);l(ci.outputs[0],ip.inputs['Instance']);ip.inputs['Pick Instance'].default_value=True;l(atr('k','INT'),ip.inputs['Instance Index']);l(cx.outputs[0],ip.inputs['Rotation']);l(atr('h','FLOAT'),ip.inputs['Scale']);l(ip.outputs[0],go.inputs[0]);po.modifiers.new('i','NODES').node_group=ng
# luz
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];e=t.nodes.new('ShaderNodeTexEnvironment');e.image=img(PH+'/cielo.hdr');mp=t.nodes.new('ShaderNodeMapping');tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Generated'],mp.inputs[0]);mp.inputs['Rotation'].default_value[2]=GIRO=math.radians(json.load(open(CAM)).get('cielo',0));t.links.new(mp.outputs[0],e.inputs[0]);mn=t.nodes.new('ShaderNodeMix');mn.data_type='RGBA';mn.blend_type='DARKEN';mn.inputs[0].default_value=1;mn.inputs[7].default_value=(2.2,2.1,2.0,1);t.links.new(e.outputs[0],mn.inputs[6]);t.links.new(mn.outputs[2],bg.inputs[0]);bg.inputs[1].default_value=.8
su=bpy.data.lights.new('sol','SUN');su.energy=4.6;su.angle=.009;su.color=(1,.83,.62);so=bpy.data.objects.new('sol',su);sc.collection.objects.link(so);a,b=math.radians(AZ),math.radians(EL);so.rotation_euler=(-Vector((math.sin(a)*math.cos(b),math.cos(a)*math.cos(b),math.sin(b)))).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.clip_end=60000;cam.clip_start=1;cam.sensor_fit='HORIZONTAL' if WI>=HE else 'VERTICAL';cam.sensor_height=36
cy.samples=SP;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=3;cy.diffuse_bounces=1;cy.glossy_bounces=2;cy.transmission_bounces=1;cy.transparent_max_bounces=6;cy.caustics_reflective=cy.caustics_refractive=False;cy.sample_clamp_indirect=3
sc.render.use_persistent_data=True;sc.render.resolution_x,sc.render.resolution_y=WI,HE;sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.95;sc.view_layers[0].use_pass_z=True;IS=sc.render.image_settings
print('armada',round(time.time()-T0,1),flush=True)
for i in range(F0,F1,PA):
    c=C[i];p=f'{OUT}{i:04d}.png'
    if os.path.exists(p) and '--todo' not in sys.argv: continue
    co.location=c['p'];co.rotation_euler=(Vector(c['m'])-Vector(c['p'])).to_track_quat('-Z','Y').to_euler();cam.lens=c['lente'];t1=time.time();bpy.ops.render.render();r=bpy.data.images['Render Result']
    IS.media_type='MULTI_LAYER_IMAGE';IS.file_format='OPEN_EXR_MULTILAYER';IS.color_depth='32';IS.exr_codec='ZIP';r.save_render(p[:-4]+'.exr',scene=sc);IS.media_type='IMAGE';IS.file_format='PNG';IS.color_depth='16';r.save_render(p,scene=sc);print('cuadro',i,round(time.time()-t1,1),flush=True)
