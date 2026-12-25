import numpy as np, pickle, sys
import model as M0
from model import V,ell,cone,smin,E,C,mix,ss,noise,hx,smooth_fur
from skimage.measure import marching_cubes
import fast_simplification as fs
B=M0.B;N=M0.N;IX=M0.IX;FL=M0.FL;HL=M0.HL
nz=lambda v:np.array(v,float)/np.linalg.norm(v)
P_=[('chest',5,E((11,0,44.6),(18,10,13))),('chest',5,E((20,0,48),(10,8.4,9.6))),('chest',4,E((24,0,44.5),(7,7.8,9.6))),('chest',3,E((26,0,42.5),(3.4,4.4,5.5))),
('spine',5,C((8,0,47),(-12,0,48.4),10.4,9.2,.94)),('spine',4,E((-3,0,43),(14,7.9,8.2))),
('root',5,E((-20,0,48.8),(11,8.2,8.8))),('root',4,C((-26,0,51.4),(-30,0,52.6),5,3)),
('neck',5,C((22,0,50),(31,0,60),10.3,8.6,.92)),('neck',4,C((31,0,60),(36.5,0,67.2),8.3,7.3,.97)),
# hlava: lebka, líce, stop, tlama
('head',2.6,E((39.6,0,70.4),(6.8,6.9,5.4))),('head',2.6,E((41,3.9,67.3),(5.2,3.6,4.3))),('head',2.6,E((41,-3.9,67.3),(5.2,3.6,4.3))),('head',2,E((36.2,0,71.6),(3.6,3.6,3.4))),
('head',2.4,C((44.6,0,69.2),(53.6,0,67.3),4.75,3.35,.95)),('head',1.6,E((49.5,2.1,66.5),(5.6,1.95,2.2))),('head',1.6,E((49.5,-2.1,66.5),(5.6,1.95,2.2))),('head',1.2,E((54.2,0,66.2),(2.4,2.75,2.1))),
('head',1.4,E((44.4,3.2,73.0),(1.9,1.5,.7))),('head',1.4,E((44.4,-3.2,73.0),(1.9,1.5,.7))),
('tail1',3,C((-28,0,52.8),(-38,0,51),3,3.3)),('tail2',3,C((-38,0,50.8),(-47.5,0,52.6),3.3,3.6,.9)),('tail3',3,C((-47.5,0,52.6),(-53.4,0,60),3.6,3.1,.9)),('tail4',3,C((-53.4,0,60),(-52,0,69),3.1,2,.9)),('tail4',2,C((-52,0,69),(-49,0,73),1.7,.6,.9))]
DR=[]
for s,S in((1,'L'),(-1,'R')):
    m=lambda q:(q[0],q[1]*s,q[2]);a,b,c,d=[m(q) for q in FL]
    P_+=[('f1'+S,4,C(m((21,5.4,48)),b,6.6,4.3,.72)),('f1'+S,3,E(m((13.6,7,39)),(4.6,2.7,6))),('f1'+S,3,E(m((23,6,42)),(4,3.2,5.4))),
     ('f2'+S,2.5,C(b,c,4.5,2.55)),('f2'+S,1.5,E(m((12,6.4,34)),(2.2,1.7,2.6))),('f2'+S,2,E(m((16.6,6.5,28)),(2.9,2.6,6))),('f3'+S,2,C(c,d,2.55,2.35)),('f3'+S,1.2,E(m((16.7,6,16.4)),(2.6,2.6,3.6))),('f4'+S,1.4,E(m((19.2,6,3)),(3.5,2.75,2.5)))]
    for o in(-2.05,-.7,.7,2.05):
        l=1-abs(o)*.24;t0=m((20.4,6+o,3.3));t1=m((21.9+l,6+o*1.12,2.7));t2=m((23.4+l*.8,6+o*1.15,1.5));P_+=[('f4'+S,.55,C(t0,t1,1.15,1.12)),('f4'+S,.55,C(t1,t2,1.12,.98))];DR.append(('f4'+S,(t2[0]+.55,t2[1],1.75),(t2[0]+1.75,t2[1],.75)))
    a,b,c,d=[m(q) for q in HL]
    P_+=[('h1'+S,5,C(m((-20,4.6,45.5)),m((-15.8,6.1,33)),10.6,6.9,.62)),('h1'+S,3,E(m((-23,5,37.5)),(7,4,9.6))),('h1'+S,3,E(m((-15,6,38)),(4.6,3.6,7.6))),('h2'+S,3,C(b,c,5.1,2.6,.72)),('h2'+S,2,E(m((-19.6,6.3,26)),(3.6,2.7,5.4))),('h2'+S,1.4,C(m((-23,6.1,25)),m((-29,6,18.6)),1.8,1,.75)),
     ('h3'+S,1.8,C(c,d,2.4,2.2)),('h3'+S,1,E(m((-27.7,6,17)),(2.1,1.8,2.4))),('h4'+S,1.4,E(m((-22,6,3)),(3.5,2.6,2.4)))]
    for o in(-1.95,-.66,.66,1.95):
        l=1-abs(o)*.24;t0=m((-20.8,6+o,3.2));t1=m((-19.2+l,6+o*1.12,2.6));t2=m((-17.8+l*.8,6+o*1.15,1.45));P_+=[('h4'+S,.55,C(t0,t1,1.1,1.07)),('h4'+S,.55,C(t1,t2,1.07,.94))];DR.append(('h4'+S,(t2[0]+.55,t2[1],1.7),(t2[0]+1.7,t2[1],.7)))
M0.P_=P_
EYE=[dict(c=V(46.25,3.65*s,71.1),d=nz((.80,.60*s,.10)),s=s) for s in(1,-1)]
for e in EYE:
    e['u']=nz(np.cross(e['d'],nz(np.cross((0,0,1),e['d'])))*1.0);e['h']=nz(np.cross(e['u'],e['d']))   # h vodorovně
    t=.32*e['s'];h,u=e['h'],e['u'];e['h'],e['u']=h*np.cos(t)+u*np.sin(t),-h*np.sin(t)+u*np.cos(t)
def almond(P,e,g=0):
    q=P-e['c'];a=q@e['h'];b=q@e['u'];r=1.66
    return np.maximum(np.hypot(a,b-.86)-r,np.hypot(a,b+.92)-r)-g,q@e['d']
JAW=[('jaw',2,C((41.5,0,65.3),(52,0,64.9),3.1,1.95,1)),('jaw',1,E((52.4,0,64.7),(1.7,1.8,1.45)))]
def full(P,prims):
    r=M0.sdf(P,prims)
    if any(b=='head' for b,_,_ in prims):
        for e in EYE:
            r=smin(r,np.linalg.norm(P-e['c'],axis=-1)-1.6,.6);a,f=almond(P,e);r=np.maximum(r,-np.maximum(a,-f))
        r=np.maximum(r,-(np.hypot((P[...,1])/1.0,(P[...,0]-57.0)/1.4)-.16*0-.22)*1.0) if 0 else r
    return r
def mesh(prims,lo,hi,h,n,f0=full,keep=None,agg=3):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];v=np.empty([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),24):v[i:i+24]=f0(np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1),prims)
    p,f,_,_=marching_cubes(v,0,spacing=(h,)*3);p=p+np.array(lo);f=f[:,::-1]
    if keep is not None:f=f[keep(p)[f].all(1)]
    p,f=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_reduction=max(0,1-n/len(f)),agg=agg);p=p.astype(float);e=.04
    for _ in range(2):
        g=np.stack([f0(p+V(*d)*e,prims)-f0(p-V(*d)*e,prims) for d in np.eye(3)],-1)/(2*e);g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6);p-=g*np.clip(f0(p,prims),-.15,.15)[:,None]
    a=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    if (a*g[f[:,0]]).sum()<0:f=f[:,::-1]
    return p,g,f
FT=dict(RUST='#a4744a',GOLD='#c49462',TAN='#d0a878',CREAM='#e6d6ba',WHITE='#f3ece0',DARK='#1d1512')
def load(): 
    g=globals()
    for k,v in FT.items():g[k]=hx(v)
load()
def ao(p,n,f0,prims):
    r=np.zeros(len(p))
    for d,w in((1.5,.3),(4,.35),(8,.35)):r+=w*np.clip(f0(p+n*d,prims)/d,0,1)
    return .5+.5*r
def coat(p,n,o):
    x,y,z=p.T;nzz=n[:,2];ay=abs(y);bone=np.array(N)[o[:,0]];is_=lambda *a:np.array([b.startswith(a) for b in bone])
    k=noise(p,V(.1,.22,.18))-.5;k2=noise(p,V(.35,.9,.8))-.5;c=np.repeat(GOLD[None],len(p),0)
    leg=is_('f2','f3','f4','h2','h3','h4');body=is_('root','spine','chest','neck','f1','h1');h=is_('head');t=is_('tail');nk=is_('neck')
    c=mix(c,RUST,ss(-.05,.8,nzz+k*.6)*body*.8);c=mix(c,TAN,ss(.15,-.35,nzz+k*.5)*body*.6);c=mix(c,CREAM,ss(.05,-.6,nzz+k*.4)*body*ss(18,10,x)*.9)
    c=mix(c,TAN,np.exp(-((x-20-(z-45)*.3)/3)**2)*ss(38,52,z)*body*.8);c=mix(c,CREAM,ss(26,32,x)*ss(57,44,z)*body*.6)
    c=mix(c,CREAM,ss(-19,-29,x-(z-40)*.15)*ss(52,42,z)*is_('h1','root')*.9);c=mix(c,CREAM,is_('h1','h2')*ss(45,37,z+k*8)*ss(22,29,z)*.8)
    c=mix(c,TAN,leg*.6);c=mix(c,GOLD,leg*ss(.1,.9,n[:,0])*.35);c=mix(c,CREAM,leg*ss(-.2,-.9,n[:,0])*.5);c=mix(c,WHITE,ss(8.4,4.6,z+k*3)*.95*is_('f4','h4','f3','h3'))
    c=mix(c,RUST,t*ss(-.5,.4,nzz+k*.4+.5*(x<-49)*-n[:,0]+.6*(z>66))*.9);c=mix(c,CREAM,t*ss(.1,-.6,nzz+k*.3)*.85)
    # obličej
    c=mix(c,GOLD,h*1.);c=mix(c,TAN,h*ss(.2,.9,nzz)*ss(47,42,x)*.55);c=mix(c,TAN,h*ss(3,5.5,ay)*.5);c=mix(c,RUST,h*np.exp(-(ay/1.7)**2)*ss(43,47,x)*ss(56,50,x)*.5);c=mix(c,CREAM,h*ss(67.2,65,z)*.55)
    c=mix(c,CREAM,h*np.exp(-(((x-46)/1.5)**2+((ay-2.4)/1.3)**2+((z-74)/1)**2))*.45);c=mix(c,RUST*.72,h*np.exp(-(((x-46.8)/1.6)**2+((ay-1.8)/.8)**2+((z-70.2)/1.6)**2))*.5)
    c=mix(c,hx('#6b5342'),h*ss(52.4,55.4,x+(z-67)*.25)*.85);c=mix(c,hx('#cbb596'),h*ss(1.4,2.6,ay)*ss(66.8,65.4,z)*ss(50,54,x)*.5)
    j=M0.sdf(p,JAW);c=mix(c,DARK,h*ss(.55,.12,j)*(x>43.5)*.95)                       # černé pysky
    c=mix(c,DARK,h*ss(.3,.12,ay)*(x>54.5)*(z<66.6)*.8)
    ed=np.full(len(p),9.)
    for e in EYE:
        a,f=almond(p,e);ed=np.minimum(ed,np.where(f>-.2,np.maximum(a,0),9))
    c=mix(c,DARK,h*ss(.44,.14,ed)*.96);c=mix(c,CREAM,nk*ss(.0,-.8,nzz)*.45);c=mix(c,RUST,h*ss(.1,.5,k)*.3);c=mix(c,CREAM,h*ss(3.6,6,ay)*ss(66,71,z)*ss(45,40,x)*.35);c=mix(c,RUST*.9,h*ss(69,66,z)*ss(43,39,x)*ss(2.5,5,ay)*.5);c=mix(c,RUST*.88,nk*ss(-.1,-.7,nzz)*ss(27,33,x)*.75);c=mix(c,CREAM,(nk|is_('chest','f1'))*np.exp(-((x-18+(z-50)*.55)/3.6)**2)*ss(42,50,z)*.65);c=mix(c,RUST*.86,body*ss(.35,.95,nzz)*ss(18,10,x)*.55);c=mix(c,CREAM,h*ss(2.2,3.4,ay)*ss(68.5,66.5,z)*ss(46,50,x)*ss(55,53,x)*.5);c=c*(1+.2*k2[:,None])
    F=np.full(len(p),2.3)
    F=np.where(body&(nzz<-.3),2.7,F);F=np.where(is_('chest')&(x>24),3.6,F);F=np.where(nk,3.9,F);F=np.where(is_('h1','root')&(x<-22)&(z<48),4.2,F)
    F=np.where(leg,1.05+1.3*ss(20,32,z),F);F=np.where(is_('f2')&(n[:,0]<-.4)&(z>17),2.5,F);F=np.where(is_('h2')&(n[:,0]<-.4)&(z>18),2.8,F);F=np.where(is_('f4','h4'),.6,F)
    F=np.where(t,np.where(nzz<.1,7.6,5.6),F);F=np.where(h,np.clip(.62+(46-x)*.14,.62,2.1),F);F=np.where(h&(ay>3.5)&(z<69)&(x<42),3.2,F)
    F=np.where(h&(ed<.4),0,F);F=np.where(h&(j<.25)&(x>43.5),0,F)
    # směr srsti
    fl=np.zeros_like(p);S=lambda m,v:fl.__setitem__(m,v);sy=np.sign(y)
    S(slice(None),(-1,0,-.45));fl[h]=(-1,0,-.1);fl[h&(z<69)&(x<44)]=(-1,0,-.75);fl[nk]=(-.75,0,-.75);fl[is_('chest')&(x>25)]=(-.15,0,-1);fl[leg]=(-.12,0,-1);fl[is_('f1')]=(-.55,0,-.85);fl[is_('h1')]=(-.6,0,-.85)
    fl[is_('f4','h4')]=(1,0,-.35);fl[is_('tail1')]=(-1,0,-.35);fl[is_('tail2')]=(-1,0,-.1);fl[is_('tail3')]=(-.75,0,.45);fl[is_('tail4')]=(-.25,0,.95);fl[t]+=np.where((nzz<.1)[t][:,None],V(-.25,0,-.55),0)
    fl[h&(x>50)]=(-.9,0,-.35)
    return np.clip(c,0,1),F,fl
def diff(p,f,a,n):
    for _ in range(n):
        s=np.zeros_like(a);k=np.zeros(len(p))
        for i,j in((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)):np.add.at(s,f[:,i],a[f[:,j]]);np.add.at(k,f[:,i],1)
        a=.4*a+.6*s/np.maximum(k,1)[:,None]
    return a
PR=[]
def add(name,p,n,f,c,fur,fl,o,w,mat):
    fl=np.broadcast_to(np.asarray(fl,float),p.shape);fl=fl-n*(fl*n).sum(1,keepdims=True);fl=fl/np.maximum(np.linalg.norm(fl,axis=1,keepdims=True),1e-6)
    PR.append(dict(name=name,p=p,n=n,f=f,c=np.clip(c,0,1),fur=fur,fl=fl,o=o,w=w,mat=mat))
def one(k,b):return np.tile([IX[b],0,0,0],(k,1)),np.tile([1.,0,0,0],(k,1))
if __name__=='__main__':
    ax=nz((5,0,6.2));CE=V(31,0,60.1);hh=lambda p:(p-CE)@ax
    for lo,hi,h,n,keep in(((-59,-14,-1),(45,14,72),.5,15000,lambda p:(hh(p)<.7)|(p[:,0]<20)),((25,-10,47),(59,10,79),.24,17000,lambda p:hh(p)>-.7)):
        p,nn,f=mesh(P_,lo,hi,h,n,keep=keep,agg=7);o,w=M0.weights(p,P_);c,F,fl=coat(p,nn,o);zero=F==0;F=smooth_fur(p,f,F);F=np.where(zero,0,F)*np.where((p[:,0]>20)&(p[:,0]<42),ss(.9,2.4,abs(hh(p))),1);fl=diff(p,f,fl,12);c*=ao(p,nn,full,P_)[:,None]*np.where((p[:,0]>20)&(p[:,0]<42),.42+.58*ss(.8,2.2,abs(hh(p))),1)[:,None];add('telo',p,nn,f,c,F,fl,o,w,'srst')
    p,n,f=mesh(JAW,(37,-5,60),(56,5,69),.25,2600);up=M0.sdf(p,[q for q in P_ if q[0]=='head']);c=np.repeat(mix(TAN[None],CREAM[None],np.array([.5])),len(p),0);c=mix(c,hx('#6b5342'),ss(50.5,53,p[:,0])*.6);inn=ss(.3,.7,n[:,2]);c=mix(c,DARK,np.maximum(inn,ss(.5,.1,up)));add('celist',p,n,f,c*.92,np.where((n[:,2]>.15)|(up<.35),0,np.clip(.35+(50-p[:,0])*.07,.3,.9)),(-1,0,-.3),*one(len(p),'jaw'),'srst')
    T=[('jaw',1,E((48.5,0,66.4),(5.4,1.5,.5)))];p,n,f=mesh(T,(41,-3,64),(56,3,68),.25,600);add('jazyk',p,n,f,np.repeat(hx('#b8606a')[None],len(p),0),np.zeros(len(p)),(-1,0,0),*one(len(p),'jaw'),'vlhke')
    # čumák s nozdrami
    T=[('head',.8,E((55.9,0,68.4),(1.75,2.25,1.35))),('head',.7,E((56.1,1.15,67.8),(1.5,1.15,1.35))),('head',.7,E((56.1,-1.15,67.8),(1.5,1.15,1.35))),('head',.6,E((56.5,0,66.9),(1,1,1.3)))]
    def nos(P,q):
        r=M0.sdf(P,q)
        for s in(1,-1):
            a=cone(P,(58.0,1.02*s,68.0),(57.1,1.15*s,67.95),.5,.36);b=cone(P,(57.5,1.3*s,67.75),(56.9,2.3*s,67.25),.22,.15);r=-smin(-r,smin(a,b,.25),.18) if 0 else np.maximum(r,-smin(a,b,.25))
        return np.maximum(r,-(np.hypot(P[...,1],(P[...,0]-57.75)*.9)-.13))+.035*(noise(P.reshape(-1,3),V(5,5,5)).reshape(r.shape)-.5)
    p,n,f=mesh(T,(53,-4,64),(59.5,4,71),.13,5200,f0=nos);dn=np.minimum(*[cone(p,(58.4,1.02*s,68),(57,1.2*s,67.9),.5,.4) for s in(1,-1)]);c=np.repeat(hx('#271d1c')[None],len(p),0);c=mix(c,hx('#4a3733'),ss(.2,.9,n[:,2])*.6);c=mix(c,hx('#060404'),ss(.3,.06,dn));add('nos',p,n,f,c,np.zeros(len(p)),(-1,0,0),*one(len(p),'head'),'vlhke')
    for b,a_,b_ in DR:
        T=[(b,.1,C(a_,b_,.36,.12))];lo=np.minimum(a_,b_)-1;hi=np.maximum(a_,b_)+1;p,n,f=mesh(T,lo,hi,.16,90);add('drap',p,n,f,np.repeat(hx('#3a2d27')[None],len(p),0),np.zeros(len(p)),(1,0,0),*one(len(p),b),'vlhke')
    for e in EYE:
        s=e['s'];T=[('head',1,E(tuple(e['c']),(1.5,)*3))];p,n,f=mesh(T,e['c']-2,e['c']+2,.14,2400,f0=M0.sdf);d2=nz(e['d']+V(.3,-.12*s,-.02));q=n@d2;c=mix(np.repeat(hx('#d9cdbd')[None]*.55,len(p),0),hx('#2a150b'),ss(.60,.66,q));c=mix(c,hx('#3f2312'),ss(.70,.80,q)*.9);c=mix(c,hx('#050303'),ss(.885,.905,q));a,_=almond(p,e);c=c*(1-.65*ss(-.45,.05,a))[:,None];add('oko',p,n,f,c,np.zeros(len(p)),(1,0,0),*one(len(p),'head'),'oko')
        g=nz(d2+V(.12,.28,.42));T=[('head',1,E(tuple(e['c']+g*1.45),(.17,)*3))];p,n,f=mesh(T,e['c']+g*1.45-.4,e['c']+g*1.45+.4,.06,120,f0=M0.sdf);add('odlesk',p,n,f,np.ones_like(p),np.zeros(len(p)),(1,0,0),*one(len(p),'head'),'svit')
        T=[('head',1,E((57.3,1.06*s,67.95),(.3,.46,.38)))];p,n,f=mesh(T,(56.5,1.06*s-1,67),(58,1.06*s+1,69),.1,200,f0=M0.sdf);add('nozdra',p,n,f,np.zeros_like(p)+.01,np.zeros(len(p)),(1,0,0),*one(len(p),'head'),'latka')
        # ucho
        K=[V(37.6,4.9,71.6),V(37.1,7.4,74.9),V(37,9.4,77.2),V(38.4,12.2,77.2),V(40.6,14.2,74.6)] if s>0 else [V(37.6,4.9,71.6),V(37.1,7,75.2),V(36.9,8.6,78.6),V(38.1,11.2,79.4),V(40.2,13.6,77.2)]
        nu,nv=30,19;W0=nz((-2.2,3.6,-5));W1=nz((-.55,.35,-.75));pp=[]
        bz=lambda t:sum(k*v for k,v in zip([(1-t)**4,4*t*(1-t)**3,6*t*t*(1-t)**2,4*t**3*(1-t),t**4],K));ac=None
        for side in(1,-1):
            ac=W0
            for i in range(nu):
                t=i/(nu-1);q=bz(t);tg=nz(bz(min(1,t+.01))-bz(max(0,t-.01)));ac=nz(ac-tg*(ac@tg));nr=nz(np.cross(ac,tg));nr=nr if nr[0]>0 or i else -nr
                if i==0:sg=1 if np.cross(ac,tg)[0]>0 else -1
                nr=nz(np.cross(ac,tg))*sg;wd=(3.2+.6*np.sin(np.pi*min(1,t*1.6)))*max(0,1-t**2.6)**.5*(1-.22*t)*(.62+.38*ss(0,.2,t))+.05
                for j in range(nv):
                    v=j/(nv-1)*2-1;pp.append(q+ac*wd*v+nr*((v*v)*1.35*max(0,1-t*1.2)+.12*np.sin(v*5+t*4)*t)+nr*side*.17*(1-v**6))
        p=np.array(pp);f=[]
        for sd in(0,1):
            i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij');a=(sd*nu*nv+i*nv+j).ravel();q=np.concatenate([np.stack([a,a+1,a+nv],1),np.stack([a+1,a+nv+1,a+nv],1)]);f.append(q if sd else q[:,::-1])
        f=np.concatenate(f);p=p*V(1,s,1);f=f[:,::-1] if s<0 else f;fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);n=np.zeros_like(p);[np.add.at(n,f[:,k],fn) for k in range(3)]
        if ((p[:nu*nv]-p[nu*nv:])*n[:nu*nv]).sum()<0:f=f[:,::-1];n=-n
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6);t=np.tile(np.repeat(np.arange(nu)/(nu-1),nv),2);v=np.tile(np.tile(np.arange(nv)/(nv-1)*2-1,nu),2);front=np.arange(len(p))<nu*nv
        k=noise(p,V(.6,.6,.6))-.5;c=mix(np.repeat(GOLD[None],len(p),0),hx('#80502c'),.2+t*.45);ci=mix(np.repeat(hx('#9a7a63')[None],len(p),0),hx('#b98a5a'),abs(v)**2.5*.9);ci=mix(ci,hx('#5f463a'),ss(.35,0,t)*(1-abs(v))*.8);c=np.where(front[:,None],ci,c)*(1+.2*k[:,None])
        fur=np.where(front,.45+2.2*ss(.5,0,t)*abs(v)**.7,1.05-.45*t)*1.;tgv=np.tile(np.repeat(np.array([nz(bz(min(1,i/(nu-1)+.01))-bz(max(0,i/(nu-1)-.01))) for i in range(nu)]),nv,0),(2,1))*V(1,s,1)
        b='earL' if s>0 else 'earR';ww=ss(0,.2,t);oo=np.tile([IX[b],IX['head'],0,0],(len(p),1));add('ucho',p,n,f,c,fur,tgv,oo,np.stack([ww,1-ww,ww*0,ww*0],1),'srst')
    # hmatové vousy
    rg=np.random.default_rng(4);pp=[];ff=[];nn=[]
    for s in(1,-1):
        for i in range(9):
            a=V(51.5+rg.random()*3.6,2.4*s,65.2+rg.random()*2.6);d=nz(V(.25-rg.random()*.55,1*s,-.35+rg.random()*.55));L=3.5+rg.random()*4;u=nz(np.cross(d,V(1,0,.3)));v=np.cross(d,u)
            while M0.sdf(a[None],[q for q in P_ if q[0]=='head'])[0]<-.1:a=a+V(0,.1*s,0)
            for k in range(5):
                t=k/4;q=a+d*L*t+V(-.9,0,-1.3)*t*t*L*.22;b0=len(pp)
                for j in range(3):
                    o=u*np.cos(j*2.094)+v*np.sin(j*2.094);pp.append(q+o*.024*(1-t*.85));nn.append(o)
                    if k<4:j2=(j+1)%3;ff+=[[b0+j,b0+j2,b0+3+j],[b0+j2,b0+3+j2,b0+3+j]]
    p=np.array(pp);add('vousy',p,np.array(nn),np.array(ff),np.repeat(hx('#cdbfa9')[None],len(p),0),np.zeros(len(p)),(1,0,0),*one(len(p),'head'),'latka')
    # obojek se sponou
    e2=np.cross(V(0,1,0),ax);U=64;pp=[];nn=[];f=[];Q=[q for q in P_ if q[0] in('neck','chest','head')];rad=[]
    for i in range(U):
        t=i/U*2*np.pi;d=V(0,1,0)*np.cos(t)+e2*np.sin(t);lo,hi=0,16.
        for _ in range(24):
            m=(lo+hi)/2;lo,hi=(m,hi) if M0.sdf((CE+d*m)[None],Q)[0]<0 else (lo,m)
        rad.append(lo+.55)
    prof=[(-1,-3.6),(-1,.02),(-.8,.2),(.8,.2),(1,.02),(1,-3.6)]
    for i in range(U):
        t=i/U*2*np.pi;d=V(0,1,0)*np.cos(t)+e2*np.sin(t)
        for h,r in prof:pp.append(CE+ax*h+d*(rad[i]+r));nn.append(nz(d+ax*(h*.5 if abs(h)>1.1 else 0)))
    for i in range(U):
        for j in range(5):a=i*6+j;b=((i+1)%U)*6+j;f+=[[a,b,a+1],[b,b+1,a+1]]
    p=np.array(pp);n=np.array(nn);f=np.array(f);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    if (fn*n[f[:,0]]).sum()<0:f=f[:,::-1]
    o,w=M0.weights(p,[q for q in P_ if q[0]=='neck']);c=np.repeat(hx('#1b1d21')[None],len(p),0)*(1+.5*(noise(p,V(4,4,4))-.5))[:,None];add('obojek',p,n,f,c,np.zeros(len(p)),(0,1,0),o,w,'latka')
    pickle.dump(PR,open('mesh.pkl','wb'));from collections import Counter;print(sum(len(q['p']) for q in PR),sum(len(q['f']) for q in PR),Counter(q['name'] for q in PR))
