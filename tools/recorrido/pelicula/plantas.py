# Plantas andinas armadas a mano: hojas como rombos, sin texturas. Devuelve (vértices, caras, material por cara, tono por vértice), con alto 1.
import numpy as np
def tubo(P,r,n=6):
    P=np.asarray(P,float);k=len(P);t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;a=np.cross(t,[.31,.95,.05]);a/=np.linalg.norm(a,axis=1)[:,None]+1e-9;b=np.cross(t,a);w=np.linspace(0,2*np.pi,n,endpoint=False);v=(P[:,None]+np.asarray(r)[:,None,None]*(np.cos(w)[None,:,None]*a[:,None]+np.sin(w)[None,:,None]*b[:,None])).reshape(-1,3);i=np.arange(k-1)[:,None]*n+np.arange(n);j=np.arange(k-1)[:,None]*n+(np.arange(n)+1)%n
    return v,np.stack([i,j,j+n,i+n],-1).reshape(-1,4)
def rombos(c,nor,dir_,la,an):                          # hojas: centro, normal, dirección, largo y ancho
    nor=nor/(np.linalg.norm(nor,axis=1)[:,None]+1e-9);d=dir_-(dir_*nor).sum(1)[:,None]*nor;d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;s=np.cross(nor,d);la=np.broadcast_to(la,len(c))[:,None];an=np.broadcast_to(an,len(c))[:,None]
    v=np.stack([c-d*la*.5,c+s*an*.5+nor*an*.12,c+d*la*.5,c-s*an*.5+nor*an*.12],1).reshape(-1,3);return v,np.arange(len(c)*4).reshape(-1,4)
class Junta:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.c=[];s.n=0
    def mas(s,v,f,m,c): s.v.append(v);s.f.append(f+s.n);s.m.append(np.full(len(f),m));s.c.append(np.broadcast_to(c,len(v)).astype(np.float32));s.n+=len(v)
    def fin(s): return np.concatenate(s.v).astype(np.float32),np.concatenate(s.f),np.concatenate(s.m),np.concatenate(s.c)
def curvada(p0,p1,g,cae=0,n=6,am=.04):
    t=np.linspace(0,1,n)[:,None];L=np.linalg.norm(np.subtract(p1,p0));P=np.asarray(p0)*(1-t)+np.asarray(p1)*t+np.cumsum(g.normal(0,am*L/n,(n,3)),0)*t;P[:,2]+=(-cae*(t[:,0]**2)+cae*.5*t[:,0])*L;return P
def haya(se,H,lenga=0,hojas=1.,seco=False):            # coihue y lenga: pisos horizontales de ramas, con aire entre ellos
    g=np.random.default_rng(se);J=Junta();ld=g.normal(0,.035,2)*H;tr=curvada([0,0,0],[ld[0],ld[1],H*.93],g,0,14,.05);r=np.linspace(H*.0145,H*.003,14);r[0]*=1.35;J.mas(*tubo(tr,r,8),1,.5)
    n=int((30 if lenga else 36)*(1 if not seco else .7));base=.12 if lenga else .17
    for i in range(n):
        u=base+(1-base)*((i+g.uniform(0,.8))/n)**.92;p=np.array([np.interp(u*.93*H,tr[:,2],tr[:,k]) for k in range(3)]);w=i*2.4+g.uniform(-.5,.5);co=(1-((u-.50)/.62)**2) if not lenga else (1-((u-.45)/.66)**2);L=H*(.24 if lenga else .235)*max(.20,co)*g.uniform(.6,1.3);el=np.radians(g.uniform(14,52))*(1-.2*u)
        e=p+[np.cos(w)*np.cos(el)*L,np.sin(w)*np.cos(el)*L,np.sin(el)*L];rm=curvada(p,e,g,-.12,6,.18);J.mas(*tubo(rm,np.linspace(H*.0065*(1.15-u*.5),H*.0014,6),5),1,.45)
        for j in range(int(g.integers(4,7)*(1 if not seco else .7))):
            f=g.uniform(.35,1.02);q=np.array([np.interp(f,np.linspace(0,1,6),rm[:,k]) for k in range(3)]);w2=w+g.choice([-1,1])*g.uniform(.4,1.3);l=L*g.uniform(.25,.5);e2=q+[np.cos(w2)*l,np.sin(w2)*l,l*g.uniform(-.05,.28)];J.mas(*tubo(curvada(q,e2,g,.05,4,.2),np.linspace(H*.0022,H*.0007,4),4),1,.4)
            if seco: continue
            m=int(500*hojas);R=H*g.uniform(.046,.082);x=g.normal(0,1,(m,3));x/=np.linalg.norm(x,axis=1)[:,None];x*=g.random((m,1))**.45;c=q*.25+e2*.75+x*[R*1.12,R*1.12,R*.50];c[:,2]-=((c[:,:2]-(q*.25+e2*.75)[:2])**2).sum(1)/R*.16
            no=np.c_[g.normal(0,.55,(m,2))*1.5,np.ones(m)];tam=H*g.uniform(.0048,.0078,m)*(1 if hojas>=1 else hojas**-.5);J.mas(*rombos(c,no,g.normal(0,1,(m,3)),tam*1.5,tam),0,np.repeat(np.clip(g.uniform(.25,.75)+x[:,2]*.35+g.normal(0,.10,m),0,1),4))
    return J.fin()
def cipres(se,H,hojas=1.):
    g=np.random.default_rng(se);J=Junta();J.mas(*tubo(curvada([0,0,0],[0,0,H*.96],g,0,8,.02),np.linspace(H*.018,H*.002,8),6),1,.4)
    n=int(520*hojas**.5);u=g.random(n)**.85;w=g.random(n)*6.28;R=H*.35*(1-u)**.95*(np.minimum(u/.07,1)*.5+.5)*g.uniform(.50,1.15,n)*(1+.16*np.sin(w*3+se)+.12*np.sin(u*17+w))
    for i in range(n):
        z=H*(.06+.92*u[i]);m=int(70*hojas**.5);d=np.array([np.cos(w[i]),np.sin(w[i]),0]);c0=np.array([0,0,z])+d*R[i]*.80;l=H*.058*g.uniform(.6,1.4)
        t=g.random((m,1));c=c0+(d*.38+[0,0,1])*l*(t-.3)+g.normal(0,H*.0085,(m,3))*(1.3-t);tam=H*.0072*(1 if hojas>=1 else hojas**-.5);J.mas(*rombos(c,d+g.normal(0,.6,(m,3)),d*.9+[0,0,.8]+g.normal(0,.35,(m,3)),tam*2.0,tam*.8),0,np.repeat(np.clip(.18+t[:,0]*.55+g.normal(0,.10,m),0,1),4))
    return J.fin()
def mata(se,H,n,ancho,la,fl=0,cf=2,tupida=1.):          # arbustos y notro (fl: ramilletes de flor)
    g=np.random.default_rng(se);J=Junta()
    for i in range(n):
        w=g.random()*6.28;a=g.random()**.6*ancho;e=np.array([np.cos(w)*a,np.sin(w)*a,H*g.uniform(.45,1)*(1-.35*(a/ancho)**2)]);P=curvada([np.cos(w)*a*.18,np.sin(w)*a*.18,0],e,g,-.1,5,.2);J.mas(*tubo(P,np.linspace(H*.012,H*.003,5),4),1,.35)
        for f in (.45,.65,.82,1.):
            q=np.array([np.interp(f,np.linspace(0,1,5),P[:,k]) for k in range(3)]);m=int(26*tupida);c=q+g.normal(0,1,(m,3))*[H*.072,H*.072,H*.055];c[:,2]=np.maximum(c[:,2],.02*H);J.mas(*rombos(c,g.normal(0,.7,(m,3))+[0,0,.8],g.normal(0,1,(m,3))+[0,0,.5],la*1.9,la*.75),0,np.repeat(np.clip(.25+.5*f+g.normal(0,.12,m),0,1),4))
            if fl and f>.6 and g.random()<fl:
                m=34;x=g.normal(0,1,(m,3));x/=np.linalg.norm(x,axis=1)[:,None];J.mas(*rombos(q+[0,0,H*.035]+x*H*.034,x,x+g.normal(0,.3,(m,3)),H*.034,H*.013),cf,np.repeat(g.uniform(.2,1,m),4))
    return J.fin()
def lupino(se,H):
    g=np.random.default_rng(se);J=Junta();
    for i in range(g.integers(5,9)):
        w=g.random()*6.28;a=g.random()*.32*H;h=H*g.uniform(.62,1);b=np.array([np.cos(w)*a,np.sin(w)*a,0]);e=b*1.25+[0,0,h];J.mas(*tubo([b,e],[H*.008,H*.004],4),0,.5);m=70;t=np.sort(g.random(m));an=g.random(m)*6.28;x=np.c_[np.cos(an),np.sin(an),np.full(m,.25)];c=b*1.2+(e-b*1.2)*(.42+.58*t)[:,None]+x*(H*.050*(1.12-t))[:,None];J.mas(*rombos(c,x+[0,0,.6],x,H*.055*(1.15-t*.6),H*.040*(1.1-t*.6)),2,np.repeat(t*.6+g.uniform(0,.4),4))
    m=90;w=g.random(m)*6.28;a=g.random(m)**.5*.40*H;c=np.c_[np.cos(w)*a,np.sin(w)*a,H*g.uniform(.06,.42,m)];J.mas(*rombos(c,g.normal(0,.4,(m,3))+[0,0,1],np.c_[np.cos(w),np.sin(w),np.zeros(m)],H*.17,H*.05),0,np.repeat(g.random(m),4));return J.fin()
def pasto(se,H,n,abre,an):
    g=np.random.default_rng(se);w=g.random(n)*6.28;a=g.random(n)*.10*H;d=np.c_[np.cos(w),np.sin(w)];l=H*g.uniform(.55,1.05,n);ab=abre*g.uniform(.25,1.,n)*l;p0=np.c_[d*a[:,None],np.zeros(n)];p1=p0+np.c_[d*(ab*.38)[:,None],l*.62];p2=p0+np.c_[d*ab[:,None],l*np.sqrt(np.clip(1-(ab/l)**2*.7,.2,1))];s=np.c_[-d[:,1],d[:,0],np.zeros(n)]*(an*H);v=np.stack([p0-s,p0+s,p1+s*.8,p1-s*.8,p2+s*.12,p2-s*.12],1).reshape(-1,3);i=np.arange(n)[:,None]*6;f=np.concatenate([i+[0,1,2,3],i+[3,2,4,5]]);c=np.tile([0,0,.55,.55,1,1],n)*.7+np.repeat(g.random(n),6)*.3;return v.astype(np.float32),f,np.zeros(len(f),int),c.astype(np.float32)
def piedra(se):
    g=np.random.default_rng(se);n=22;u=np.linspace(0,np.pi,n//2+1);w=np.linspace(0,2*np.pi,n,endpoint=False);U,Q=np.meshgrid(u,w,indexing='ij');x=np.stack([np.sin(U)*np.cos(Q),np.sin(U)*np.sin(Q),np.cos(U)],-1);k=np.ones(U.shape)
    for _ in range(12): d=g.normal(size=3);d/=np.linalg.norm(d);k=np.minimum(k,g.uniform(.62,.95)/np.maximum(x@d,.2))
    x=x*k[...,None]*[.8,.62,.55];a=len(u);i=np.arange(a-1)[:,None]*n+np.arange(n);j=np.arange(a-1)[:,None]*n+(np.arange(n)+1)%n;return x.reshape(-1,3).astype(np.float32),np.stack([i,i+n,j+n,j],-1).reshape(-1,4),np.zeros((a-1)*n,int),np.full(a*n,.5,np.float32)
def todas(lejos=False):
    h=.12 if lejos else 1.;H=1.;return [haya(1,H,0,h),haya(2,H,0,h),haya(3,H,0,h),haya(4,H,1,h),haya(5,H,1,h),cipres(6,H,h),cipres(7,H,h),haya(8,H,0,1,True),haya(9,H,1,1,True)]+([] if lejos else [mata(10,1,26,.55,.030,.75),mata(11,1,30,.62,.028,.6),mata(12,1,26,.75,.045,0,2,1.4),mata(13,1,22,.6,.05,0,2,1.6),lupino(14,1),lupino(15,1),pasto(16,1,230,.75,.0055),pasto(17,1,260,.85,.005),pasto(18,1,170,.42,.007),pasto(19,1,190,.5,.006),piedra(20),piedra(21)])
if __name__=='__main__':
    for i,t in enumerate(todas()): print(i,len(t[0]),len(t[1]))
