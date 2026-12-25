# python3.13 escena2.py SALIDA ancho alto muestras cam.json f0 f1 paso
import bpy,sys,json,math,time,os,numpy as np
from mathutils import Vector
from scipy import ndimage as nd
import plantas
OUT,WI,HE,SP,CAM,F0,F1,PA=sys.argv[1:9];WI,HE,SP,F0,F1,PA=map(int,(WI,HE,SP,F0,F1,PA));B=os.path.dirname(os.path.abspath(__file__));PH=os.path.join(os.path.dirname(B),'ph');T0=time.time()
CF=json.load(open(CAM));C=CF['cam'];D=np.load(B+'/campo.npz');LAGO=float(D['LAGO']);AZ,EL=CF['sol']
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
    def fin(s,sh,k=1.):                              # bruma: se junta abajo, entre los cerros, y se entibia hacia el sol
        if k:
            d=s.n('CameraData').outputs['View Distance'];lp=s.n('LightPath').outputs['Is Camera Ray'];g=s.n('NewGeometry');z=s.n('SeparateXYZ',e={0:g.outputs['Position']}).outputs[2];den=s.mat('ADD',.42,s.mat('MULTIPLY',s.mat('EXPONENT',s.mat('DIVIDE',s.mat('SUBTRACT',LAGO,z),260.)),1.0))
            f=s.mat('MULTIPLY',s.mat('SUBTRACT',1,s.mat('EXPONENT',s.mat('MULTIPLY',s.mat('DIVIDE',d,-BRUMA),den))),lp);h=s.n('VectorMath',operation='DOT_PRODUCT',e={0:g.outputs['Incoming'],1:tuple(-x for x in SOL)}).outputs['Value'];co=s.mix(s.mat('POWER',s.mat('MAXIMUM',h,0.),3.),(.36,.48,.64,1),(1.05,.80,.55,1))
            sh=s.n('MixShader',e={0:f,1:sh,2:s.n('Emission',e={'Color':co,'Strength':.62}).outputs[0]}).outputs[0]
        s.L.new(sh,s.n('OutputMaterial').inputs[0]);s.m.cycles.emission_sampling='NONE';return s.m
BRUMA=7600.
a_,b_=math.radians(AZ),math.radians(EL);SOL=(math.sin(a_)*math.cos(b_),math.cos(a_)*math.cos(b_),math.sin(b_))
def tex(m,arch,esc,dato=False):
    g=m.n('NewGeometry').outputs['Position'];return m.n('TexImage',image=img(f'{PH}/tex/{arch}.jpg',dato),projection='BOX',projection_blend=.3,e={'Vector':m.n('Mapping',e={'Vector':g,'Scale':(1/esc,1/esc,1/esc)}).outputs[0]}).outputs[0]
def objeto(n,v,f,m,at={},uv=None):
    me=bpy.data.meshes.new(n);nv,nf=len(v),len(f);me.vertices.add(nv);me.vertices.foreach_set('co',v.astype(np.float32).ravel());k=f.shape[1];me.loops.add(nf*k);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel());me.polygons.add(nf);me.polygons.foreach_set('loop_start',np.arange(0,nf*k,k,dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(nf,bool))
    for q,a in at.items(): me.attributes.new(q,'FLOAT','POINT').data.foreach_set('value',a.astype(np.float32).ravel())
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv[f.ravel()].astype(np.float32).ravel())
    me.update(calc_edges=True);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m);return o
def malla(z,L,hueco=0,sal=1):
    z=z[::sal,::sal];n=z.shape[0];v=np.linspace(-L,L,n);X,Y=np.meshgrid(v,v);i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1)
    if hueco: cx=(X[:-1,:-1]+X[1:,1:])/2;cy_=(Y[:-1,:-1]+Y[1:,1:])/2;f=f[(abs(cx)>hueco)|(abs(cy_)>hueco)]
    return np.stack([X,Y,z],-1).reshape(-1,3),f.reshape(-1,4)
def liso(n,c,r=.8): m=Mat(n);return m.fin(m.n('BsdfPrincipled',e={'Base Color':(*c,1),'Roughness':r}).outputs[0])
def suelo():
    m=Mat('suelo');at=lambda n:m.n('Attribute',attribute_name=n).outputs['Fac'];g=m.n('NewGeometry');P=g.outputs['Position'];z=m.n('SeparateXYZ',e={0:P}).outputs[2];ny=m.n('SeparateXYZ',e={0:g.outputs['Normal']}).outputs[2];nz=lambda e,d=4:m.n('TexNoise',e={'Vector':P,'Scale':e,'Detail':float(d)}).outputs[0];M=m.mat;dr=at('d')
    # cerca: pasto seco, hojarasca y pedregullo; banquina de ripio
    seco=m.mix(m.rampa(nz(.09,6),.38,.62),(.105,.088,.036,1),(.25,.185,.085,1));seco=m.mix(.6,seco,m.mix(1,tex(m,'aerial_grass_rock_Diffuse',5),(1.5,1.25,.8,1),'MULTIPLY'));monte=m.mix(m.rampa(nz(.05,6),.35,.65),(.030,.026,.014,1),(.085,.066,.034,1));c=m.mix(m.rampa(M('ADD',dr,M('MULTIPLY',nz(.12),14)),17,30),seco,monte)
    ripio=m.mix(1,tex(m,'coast_sand_rocks_02_Diffuse',3),(.95,.86,.74,1),'MULTIPLY');c=m.mix(m.rampa(M('ADD',dr,M('MULTIPLY',nz(.5),2.4)),7.4,5.9),c,ripio)
    # lejos: dosel del bosque visto de arriba
    vor=m.n('TexVoronoi',e={'Vector':P,'Scale':.11});dosel=m.mix(M('MULTIPLY',vor.outputs['Distance'],1.3),(.050,.066,.026,1),(.014,.020,.009,1));dosel=m.mix(m.rampa(nz(.004,6),.4,.66),dosel,(.030,.026,.013,1));lej=m.n('CameraData').outputs['View Distance'];c=m.mix(m.rampa(dr,150,400),c,m.mix(m.rampa(at('b'),.12,.4),m.mix(m.rampa(nz(.01),.35,.65),(.07,.06,.03,1),(.15,.12,.06,1)),dosel))
    # roca con vetas y nieve en las cumbres
    ve=m.n('TexNoise',e={'Vector':m.n('Mapping',e={'Vector':P,'Scale':(1,1,3.5),'Rotation':(.25,.12,0)}).outputs[0],'Scale':.012,'Detail':11.,'Roughness':.66}).outputs[0];roca=m.mix(m.rampa(ve,.36,.64),(.060,.056,.054,1),(.25,.215,.185,1));roca=m.mix(.35,roca,m.mix(1,tex(m,'aerial_rocks_02_Diffuse',90),(1.1,1.02,.95,1),'MULTIPLY'))
    za=M('ADD',z,M('MULTIPLY',nz(.004,8),420.));c=m.mix(m.rampa(za,1510,1630),c,roca);c=m.mix(m.rampa(M('SUBTRACT',1,ny),.20,.36),c,roca)
    ni=M('MULTIPLY',m.rampa(M('ADD',za,M('MULTIPLY',nz(.02,9),260.)),1690,1800),m.rampa(M('ADD',ny,M('ADD',M('MULTIPLY',M('SUBTRACT',ve,.5),1.5),M('MULTIPLY',M('SUBTRACT',nz(.035,8),.5),.9))),.70,.84));c=m.mix(ni,c,(.80,.84,.90,1))
    h=M('ADD',M('MULTIPLY',nz(.05,10),6.),M('MULTIPLY',m.rampa(dr,150,300),M('MULTIPLY',vor.outputs['Distance'],-1.2)));h2=M('ADD',M('MULTIPLY',nz(2.2,6),.10),M('MULTIPLY',nz(9.,3),.02));b=m.n('Bump',e={'Strength':.85,'Distance':1.,'Height':m.mix(m.rampa(dr,60,150),h2,h)});return m.fin(m.n('BsdfDiffuse',e={'Color':c,'Normal':b.outputs[0]}).outputs[0])
def lago():
    m=Mat('agua');P=m.n('NewGeometry').outputs['Position'];M=m.mat;w=m.n('Value');w.label='t';global TAGUA;TAGUA=w.outputs[0]
    mv=lambda e,vx,vy,rot,sc:m.n('Mapping',e={'Vector':m.n('VectorMath',operation='ADD',e={0:P,1:m.n('CombineXYZ',e={0:M('MULTIPLY',w.outputs[0],vx),1:M('MULTIPLY',w.outputs[0],vy)}).outputs[0]}).outputs[0],'Scale':sc,'Rotation':(0,0,rot)}).outputs[0]
    n1=m.n('TexNoise',e={'Vector':mv(0,1.8,.7,.5,(1,.36,1)),'Scale':.16,'Detail':7.,'Roughness':.60}).outputs[0];n2=m.n('TexNoise',e={'Vector':mv(0,1.1,-.5,.7,(1,.5,1)),'Scale':1.1,'Detail':4.}).outputs[0]
    raf=m.rampa(m.n('TexNoise',e={'Vector':mv(0,2.5,1.,.5,(.3,1,1)),'Scale':.012,'Detail':4.}).outputs[0],.35,.65);h=M('MULTIPLY',M('ADD',M('MULTIPLY',n1,1.),M('MULTIPLY',n2,.20)),M('ADD',.55,M('MULTIPLY',raf,.8)));b=m.n('Bump',e={'Strength':1.,'Distance':.85,'Height':h}).outputs[0]
    fo=m.n('Attribute',attribute_name='orilla').outputs['Fac'];c=m.mix(raf,(.004,.024,.060,1),(.006,.036,.084,1));c=m.mix(m.rampa(fo,9,1),c,(.020,.050,.055,1));es=M('MULTIPLY',m.rampa(n1,.66,.74),M('MULTIPLY',raf,.35));c=m.mix(es,c,(.45,.52,.58,1))
    return m.fin(m.n('BsdfPrincipled',e={'Base Color':c,'Roughness':m.mix(raf,(.10,)*3+(1,),(.20,)*3+(1,)),'IOR':1.33,'Normal':b}).outputs[0])
def asfalto():
    m=Mat('ruta');s=m.n('SeparateXYZ',e={0:m.n('UVMap').outputs[0]});x,y=s.outputs[0],s.outputs[1];P=m.n('NewGeometry').outputs['Position'];M=m.mat;ax=M('ABSOLUTE',x);nz=lambda e,d=5:m.n('TexNoise',e={'Vector':P,'Scale':e,'Detail':float(d)}).outputs[0]
    c=m.mix(.55,m.mix(m.rampa(nz(.22),.3,.7),(.062,.060,.060,1),(.105,.100,.094,1)),m.mix(1,tex(m,'asphalt_02_Diffuse',3.2),(.62,.61,.60,1),'MULTIPLY'));hu=M('MULTIPLY',m.rampa(M('ABSOLUTE',M('SUBTRACT',M('ABSOLUTE',M('SUBTRACT',ax,1.75)),.78)),.42,.05),.30);c=m.mix(hu,c,(.045,.044,.044,1))
    gr=M('LESS_THAN',M('ABSOLUTE',M('SUBTRACT',nz(.16,8),.5)),.0035);c=m.mix(M('MULTIPLY',gr,.8),c,(.02,.02,.02,1));ra=lambda a,b:M('MULTIPLY',M('GREATER_THAN',ax,a),M('LESS_THAN',ax,b));gas=m.rampa(nz(5.),.28,.42);c=m.mix(M('MULTIPLY',ra(.07,.20),gas),c,(.60,.33,.035,1));c=m.mix(M('MULTIPLY',ra(3.10,3.24),gas),c,(.62,.60,.55,1))
    bo=M('ADD',ax,M('MULTIPLY',nz(1.3),.55));c=m.mix(m.rampa(bo,3.72,3.95),c,(.23,.195,.15,1));return m.fin(m.n('BsdfPrincipled',e={'Base Color':c,'Roughness':.78,'Normal':m.n('Bump',e={'Strength':.4,'Distance':.02,'Height':nz(24.,3)}).outputs[0]}).outputs[0])
def hoja(n,a,b,tr=(1.0,1.05,.35,1),k=.55,var=.25):       # a: hoja en sombra; b: hoja al sol
    m=Mat(n);t=m.n('Attribute',attribute_name='c').outputs['Fac'];r=m.n('ObjectInfo').outputs['Random'];c=m.mix(t,(*a,1),(*b,1));c=m.mix(1,c,m.mix(r,(1-var,1-var*.8,1-var,1),(1+var,1+var*.7,1+var*.4,1)),'MULTIPLY');tl=m.n('BsdfTranslucent',e={'Color':m.mix(1,c,tr,'MULTIPLY')}).outputs[0];df=m.n('BsdfDiffuse',e={'Color':c}).outputs[0];return m.fin(m.n('MixShader',e={0:k*.6,1:df,2:tl}).outputs[0])
def flor(n,*cs):
    m=Mat(n);r=m.n('ObjectInfo').outputs['Random'];ra=m.n('ValToRGB',e={0:r});e=ra.color_ramp;e.interpolation='CONSTANT'
    while len(e.elements)<len(cs): e.elements.new(.5)
    for i,c in enumerate(cs): e.elements[i].position=i/len(cs);e.elements[i].color=(*c,1)
    c=m.mix(m.n('Attribute',attribute_name='c').outputs['Fac'],m.mix(1,ra.outputs[0],(.55,.55,.6,1),'MULTIPLY'),ra.outputs[0]);return m.fin(m.n('MixShader',e={0:.35,1:m.n('BsdfDiffuse',e={'Color':c}).outputs[0],2:m.n('BsdfTranslucent',e={'Color':c}).outputs[0]}).outputs[0])
def malla(z,L,hueco=0):
    n=z.shape[0];v=np.linspace(-L,L,n);X,Y=np.meshgrid(v,v);i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1)
    if hueco: cx=(X[:-1,:-1]+X[1:,1:])/2;cy_=(Y[:-1,:-1]+Y[1:,1:])/2;f=f[(abs(cx)>hueco)|(abs(cy_)>hueco)]
    return np.stack([X,Y,z],-1).reshape(-1,3),f.reshape(-1,4)
S=suelo();PL=[(520,0),(2100,516),(7000,2088),(24000,6960)]
for k,(L,h) in enumerate(PL): v,f=malla(D[f'z{k}'],L,h);objeto(f't{k}',v,f,S,dict(b=D[f'b{k}'],p=D[f'p{k}'],d=D[f'd{k}']))
A=lago()
for L,h,st,k in((520,0,1,0),(2100,519,2,1),(7000,2096,7,2)):
    a=D[f'a{k}'];p=2*L/(a.shape[0]-1);o1=(nd.distance_transform_edt(a)*p)[::st,::st];v,f=malla(np.full(o1.shape,LAGO),L,h);objeto(f'l{k}',v,f,A,dict(orilla=o1))
R=D['R'];C0=int(D['C0']);R4=nd.zoom(R,(2,1),order=3);t_=np.gradient(R4[:,:2],axis=0);t_/=np.hypot(*t_.T)[:,None];nr=np.c_[-t_[:,1],t_[:,0]];us=np.array([-4.1,-3.4,-1.8,0,1.8,3.4,4.1]);V=np.concatenate([np.c_[R4[:,:2]+nr*q,R4[:,2]+.07-abs(q)*.02-(abs(q)>4)*.10] for q in us]);mm=len(R4);ac=np.arange(mm)*1.;uv=np.concatenate([np.c_[np.full(mm,q),ac] for q in us]);objeto('ruta',V,np.concatenate([np.stack([np.arange(mm-1)+a*mm,np.arange(1,mm)+a*mm,np.arange(1,mm)+(a+1)*mm,np.arange(mm-1)+(a+1)*mm],1)[:,::-1] for a in range(len(us)-1)]),asfalto(),uv=uv)
# ---- plantas
TR=liso('tronco',(.115,.098,.080),.9);GR=liso('gris',(.27,.245,.215),.9);PI=(lambda m:m.fin(m.n('BsdfDiffuse',e={'Color':m.mix(m.n('TexNoise',e={'Scale':3.,'Detail':8.}).outputs[0],(.09,.08,.072,1),(.30,.27,.235,1))}).outputs[0]))(Mat('piedra'))
CO=hoja('coihue',(.022,.040,.014),(.080,.112,.034));LE=hoja('lenga',(.030,.050,.014),(.120,.150,.042));CI=hoja('cipres',(.022,.036,.018),(.074,.092,.040),k=.3);NO=hoja('notroh',(.020,.034,.014),(.070,.092,.034));AR=hoja('arb',(.034,.046,.017),(.125,.140,.050),var=.4);LU=hoja('luph',(.03,.05,.018),(.08,.12,.045));CR=hoja('coiron',(.17,.130,.060),(.52,.42,.22),(1.1,.95,.5,1),.7);PA_=hoja('pasto',(.075,.080,.028),(.29,.26,.110),(1.1,1.,.4,1),.7,.4)
RO=flor('notrof',(.62,.022,.012));MO=flor('lupf',(.20,.075,.42),(.13,.09,.46),(.46,.12,.36),(.24,.10,.50),(.60,.42,.55))
MT=[(CO,TR)]*3+[(LE,TR)]*2+[(CI,TR)]*2+[(GR,GR)]*2+[(NO,TR,RO)]*2+[(AR,TR)]*2+[(LU,LU,MO)]*2+[(CR,)]*2+[(PA_,)]*2+[(PI,)]*2
def coleccion(nom,ps):
    k=bpy.data.collections.new(nom)
    for i,(v,f,mi,c) in enumerate(ps):
        ob=objeto(f'{i:02d}_{nom}',v,f,MT[i][0],dict(c=c));sc.collection.objects.unlink(ob);k.objects.link(ob)
        for q in MT[i][1:]: ob.data.materials.append(q)
        ob.data.polygons.foreach_set('material_index',mi.astype(np.int32));ob.data.polygons.foreach_set('use_smooth',np.zeros(len(f),bool))
    return k
KC,KL=coleccion('cerca',plantas.todas()),coleccion('lejos',plantas.todas(True))
Q=D['T'];ve=np.zeros(len(Q),bool);di=np.full(len(Q),1e9)
for c in C[F0:F1:max(1,(F1-F0)//10)]+[C[F1-1]]:
    a=np.array(c['p']);d=np.array(c['m'])-a;d/=np.linalg.norm(d);r=np.cross(d,[0,0,1]);r/=np.linalg.norm(r);q=Q[:,:3]-a;z=q@d;tx=18/c['lente']*(1 if WI>=HE else WI/HE);ve|=(z>-45)&(abs(q@r)<np.maximum(z,0)*tx*1.06+48);di=np.minimum(di,np.linalg.norm(q,axis=1))
ve&=(Q[:,3]<9)|(di<np.where(Q[:,3]<13,420,np.where(Q[:,3]<15,220,260)));ve&=~((Q[:,3]>=17)&(Q[:,3]<19)&(di>150));Q=Q[ve];di=di[ve];print('plantas a la vista',len(Q),flush=True)
ng=bpy.data.node_groups.new('ins','GeometryNodeTree');ng.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');ng.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
N=lambda k,**a:[(x:=ng.nodes.new(k)),[setattr(x,q,v) for q,v in a.items()]][0];l=ng.links.new;gi,go,ip,ci=N('NodeGroupInput'),N('NodeGroupOutput'),N('GeometryNodeInstanceOnPoints'),N('GeometryNodeCollectionInfo');ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True
def atr(nm,ty): x=N('GeometryNodeInputNamedAttribute',data_type=ty);x.inputs['Name'].default_value=nm;return x.outputs['Attribute']
l(gi.outputs[0],ip.inputs['Points']);l(ci.outputs[0],ip.inputs['Instance']);ip.inputs['Pick Instance'].default_value=True;l(atr('k','INT'),ip.inputs['Instance Index']);l(atr('rot','FLOAT_VECTOR'),ip.inputs['Rotation']);l(atr('h','FLOAT'),ip.inputs['Scale']);l(ip.outputs[0],go.inputs[0]);rng=np.random.default_rng(1)
def puntos(nom,q,col):
    n=len(q);me=bpy.data.meshes.new(nom);me.vertices.add(n);me.vertices.foreach_set('co',q[:,:3].astype(np.float32).ravel());me.attributes.new('h','FLOAT','POINT').data.foreach_set('value',q[:,4].astype(np.float32));me.attributes.new('k','INT','POINT').data.foreach_set('value',q[:,3].astype(np.int32));rot=np.c_[np.zeros((n,2)),rng.uniform(0,6.28,n)].astype(np.float32);me.attributes.new('rot','FLOAT_VECTOR','POINT').data.foreach_set('vector',rot.ravel());ob=bpy.data.objects.new(nom,me);sc.collection.objects.link(ob);g2=ng.copy();next(x for x in g2.nodes if x.bl_idname=='GeometryNodeCollectionInfo').inputs['Collection'].default_value=col;ob.modifiers.new('i','NODES').node_group=g2;return me,rot
le=(di>330)&(Q[:,3]<9);puntos('lejanas',Q[le],KL);viva=(di<230)&(Q[:,3]<19);puntos('quietas',Q[~le&~viva],KC);QV=Q[viva];MV,RV=puntos('vivas',QV,KC);print('cerca',(~le).sum(),'con viento',len(QV),flush=True)
amp=np.array([.010]*3+[.012]*2+[.007]*2+[.002]*2+[.03]*2+[.035]*2+[.07]*2+[.13]*2+[.15]*2)[QV[:,3].astype(int)];vel=np.array([1.5]*5+[1.3]*2+[1.]*2+[2.4]*4+[3.1]*2+[3.6]*4)[QV[:,3].astype(int)];fa=rng.uniform(0,6.28,len(QV))
def viento(t):                                          # ráfagas que cruzan de a poco, inclinadas hacia el mismo lado
    ra=.55+.45*np.sin(QV[:,0]*.035+QV[:,1]*.022-t*1.5);a=amp*ra*(1.0+.8*np.sin(t*vel+fa)+.35*np.sin(t*vel*2.3+fa*2));w=.6-RV[:,2];r=RV.copy();r[:,0]=-a*np.sin(w)*1.;r[:,1]=a*np.cos(w);MV.attributes['rot'].data.foreach_set('vector',r.astype(np.float32).ravel());MV.update()
# ---- autos y polvo
def carga(arch):
    antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{B}/{arch}.glb');nu=[x for x in bpy.data.objects if x not in antes];e=bpy.data.objects.new(arch,None);sc.collection.objects.link(e)
    for x in nu:
        if x.parent is None: x.parent=e
    return e
AUTO=[(carga('cronos'),CF['autos'][0]),(carga('basalt'),CF['autos'][1])]
def en(s,lat=0.):                                       # s: metros desde C0, sobre la ruta
    f=np.clip(C0+s/2,2,len(R)-3);g=lambda j:np.array([np.interp(j,np.arange(len(R)),R[:,k]) for k in range(3)]);p=g(f);d=g(f+1)-g(f-1);d/=np.linalg.norm(d);return p+np.array([-d[1],d[0],0])*lat+[0,0,.10],d
mp=Mat('polvo');u=mp.n('TexCoord').outputs['Object'];rr=mp.n('VectorMath',operation='LENGTH',e={0:u}).outputs['Value'];nn=mp.n('TexNoise',e={'Vector':mp.n('VectorMath',operation='ADD',e={0:u,1:mp.n('CombineXYZ',e={0:mp.mat('MULTIPLY',mp.n('ObjectInfo').outputs['Random'],50.)}).outputs[0]}).outputs[0],'Scale':1.6,'Detail':5.}).outputs[0];al=mp.mat('MULTIPLY',mp.mat('MULTIPLY',mp.rampa(rr,1.,.1),mp.rampa(nn,.32,.72)),mp.n('ObjectInfo').outputs['Alpha']);mp.fin(mp.n('MixShader',e={0:al,1:mp.n('BsdfTransparent').outputs[0],2:mp.n('MixShader',e={0:.5,1:mp.n('BsdfDiffuse',e={'Color':(.62,.50,.36,1)}).outputs[0],2:mp.n('BsdfTranslucent',e={'Color':(.62,.50,.36,1)}).outputs[0]}).outputs[0]}).outputs[0],0);PV=[]
for i in range(54): o_=objeto(f'pv{i}',np.array([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],float),np.array([[0,1,2,3]]),mp.m);o_.visible_shadow=False;o_.visible_glossy=False;PV.append(o_)
def mover(i):
    t=i/24.;TAGUA.default_value=t;viento(t);co_=np.array(C[i]['p']);PVs=[]
    for j,(e,s0) in enumerate(AUTO):
        s=s0[0]+CF['v']*t+s0[2]*math.sin(t*.5+j);p,d=en(s,s0[1]);e.location=p;e.rotation_euler=(0,-math.asin(d[2]),math.atan2(d[1],d[0]))
        for w in(-1,):
            for q in range(27):
                k0=math.floor(t/.075)-q;ed=t-k0*.075;g=np.random.default_rng(int(k0+5000)*4+j*2+(w>0));ss=s0[0]+CF['v']*(k0*.075)+s0[2]*math.sin(k0*.075*.5+j)-1.7;pp,dd=en(ss,s0[1]+w*.75-1.75);PVs.append((pp+[g.normal(0,.3)+ed*1.1,g.normal(0,.3)+ed*.5,.15+ed*.55+g.random()*.25],.35+ed*1.15,(.75 if w<0 else .30)*min(1,ed*7)*max(0,1-ed/2.05)**1.6))
    for o_,z in zip(PV,PVs): o_.location=z[0];o_.scale=(z[1],)*3;o_.color=(1,1,1,z[2]);o_.rotation_euler=(Vector(co_)-Vector(z[0])).to_track_quat('Z','Y').to_euler()
# ---- luz: sol bajo y cielo con nubes estiradas por el viento
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;W_=Mat.__new__(Mat);W_.t=w.node_tree;W_.L=W_.t.links;m=W_;W_.t.nodes.clear();M=m.mat;v=m.n('TexCoord').outputs['Generated'];x=m.n('SeparateXYZ',e={0:v});zz=M('MAXIMUM',x.outputs[2],.015);sd=M('MAXIMUM',m.n('VectorMath',operation='DOT_PRODUCT',e={0:v,1:SOL}).outputs['Value'],0.)
c=m.mix(m.rampa(zz,0,.42),(.50,.60,.70,1),(.10,.21,.40,1));c=m.mix(M('MULTIPLY',M('POWER',sd,2.5),m.rampa(zz,.62,0)),c,(1.25,.86,.52,1))
pl=m.n('CombineXYZ',e={0:M('DIVIDE',x.outputs[0],M('ADD',zz,.10)),1:M('DIVIDE',x.outputs[1],M('ADD',zz,.10))}).outputs[0];mn=lambda rot,sc_,e,d,dx=0.:m.n('TexNoise',e={'Vector':m.n('Mapping',e={'Vector':pl,'Rotation':(0,0,rot),'Scale':sc_,'Location':(dx,0,0)}).outputs[0],'Scale':e,'Detail':float(d),'Roughness':.58,'Distortion':.35}).outputs[0];VR=CF.get('viento',.4)
n1=mn(VR,(.16,1.,1),1.15,8);n2=mn(VR+.12,(.30,1.6,1),2.6,9,3.);nu=M('MAXIMUM',m.rampa(M('ADD',M('MULTIPLY',n1,.78),M('MULTIPLY',n2,.26)),.50,.66),0.);lu=m.mix(M('POWER',sd,2.),m.mix(m.rampa(n2,.3,.7),(.50,.52,.58,1),(1.02,.92,.82,1)),(1.75,1.28,.82,1));c=m.mix(M('MULTIPLY',nu,m.rampa(zz,.0,.10)),c,lu)
bg=m.n('Background',e={'Color':c,'Strength':.95});m.L.new(bg.outputs[0],m.n('OutputWorld').inputs[0]);w.cycles.sampling_method='MANUAL';w.cycles.sample_map_resolution=512
su=bpy.data.lights.new('sol','SUN');su.energy=6.4;su.angle=.012;su.color=(1,.70,.41);so=bpy.data.objects.new('sol',su);sc.collection.objects.link(so);so.rotation_euler=(-Vector(SOL)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.clip_end=60000;cam.clip_start=.5;cam.sensor_fit='HORIZONTAL' if WI>=HE else 'VERTICAL';cam.sensor_height=36
cy.samples=SP;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.04;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=4;cy.diffuse_bounces=2;cy.glossy_bounces=2;cy.transmission_bounces=2;cy.transparent_max_bounces=40;cy.caustics_reflective=cy.caustics_refractive=False;cy.sample_clamp_indirect=3
sc.render.use_persistent_data=True;sc.render.use_motion_blur=False;sc.render.resolution_x,sc.render.resolution_y=WI,HE;sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.85;IS=sc.render.image_settings;IS.file_format='PNG';IS.color_depth='16'
print('armada',round(time.time()-T0,1),flush=True)
for i in range(F0,F1,PA):
    c=C[i];p=f'{OUT}{i:04d}.png'
    if os.path.exists(p) and '--todo' not in sys.argv: continue
    mover(i);co.location=c['p'];co.rotation_euler=(Vector(c['m'])-Vector(c['p'])).to_track_quat('-Z','Y').to_euler();cam.lens=c['lente'];t1=time.time();sc.render.filepath=p;bpy.ops.render.render(write_still=True);print('cuadro',i,round(time.time()-t1,1),flush=True)
