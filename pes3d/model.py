import numpy as np, json, struct, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
# kosti: jméno -> (rodič, kloub v klidu); x dopředu, y do strany, z nahoru (cm)
B={'root':(None,(-16,0,48)),'spine':('root',(-4,0,48)),'chest':('spine',(9,0,48)),'neck':('chest',(24,0,51)),'head':('neck',(36.5,0,67)),'jaw':('head',(43,0,66)),
'earL':('head',(38.5,4.6,74)),'earR':('head',(38.5,-4.6,74)),'tail1':('root',(-28,0,53)),'tail2':('tail1',(-38,0,51)),'tail3':('tail2',(-47.5,0,53)),'tail4':('tail3',(-53,0,60))}
FL=[(19,5.6,45),(13.5,6.3,33),(16.5,6,16),(18,6,4.5)]; HL=[(-20,5,47),(-13,6.6,30.5),(-27,6,17),(-23.5,6,4.5)]
for s,S in((1,'L'),(-1,'R')):
    for n,L,p in(('f',FL,'chest'),('h',HL,'root')):
        for k,q in enumerate(L):
            B[f'{n}{k+1}{S}']=(p if k==0 else f'{n}{k}{S}',(q[0],q[1]*s,q[2]))
N=list(B);IX={n:i for i,n in enumerate(N)}
def ell(P,c,r):
    q=(P-V(*c))/V(*r);l=np.linalg.norm(q,axis=-1);return (l-1)*np.minimum.reduce(r)*(1) if 0 else l*(l-1)/np.maximum(np.linalg.norm((P-V(*c))/(V(*r)**2),axis=-1),1e-6)
def cone(P,a,b,ra,rb,sy=1):
    a=V(*a);b=V(*b);P=P*V(1,1/sy,1);a=a*V(1,1/sy,1);b=b*V(1,1/sy,1);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
E=lambda *a:('e',)+a
C=lambda *a:('c',)+a
P_=[ # (kost, k, tvar)
('chest',5,E((13,0,44),(18,8.6,12.3))),('chest',5,E((20,0,48),(10,7.6,9.5))),('chest',4,E((26.5,0,43),(7,6.6,9))),
('spine',5,C((8,0,46.5),(-12,0,48.5),9.6,8,.86)),('spine',4,E((-2,0,43),(13,6.6,7.5))),
('root',5,E((-20,0,48.5),(11,7.6,9))),('root',4,C((-26,0,51),(-30,0,52.5),5,3.2)),
('neck',5,C((22,0,49),(31,0,60),9.4,7.4,.84)),('neck',4,C((31,0,60),(37,0,67.5),7.2,6,.9)),
('head',3,E((40.5,0,70.6),(6.8,5.9,5.5))),('head',3,E((41.5,3,67.6),(4.8,3.1,4.2))),('head',3,E((41.5,-3,67.6),(4.8,3.1,4.2))),
('head',3,C((44.5,0,68.8),(54,0,67),4.5,3.05,.86)),('head',2,E((52.8,0,66),(3.4,2.75,2.1))),
('head',1.4,E((45.6,2.7,72.9),(1.9,1.4,1))),('head',1.4,E((45.6,-2.7,72.9),(1.9,1.4,1))),
('tail1',3,C((-28,0,52.6),(-38,0,51),2.7,3.4)),('tail2',3,C((-38,0,50.8),(-47.5,0,52.6),3.1,3.9,.85)),('tail3',3,C((-47.5,0,52.6),(-53.4,0,60),3.9,3.7,.8)),('tail4',3,C((-53.4,0,60),(-52,0,69),3.6,1.9,.75)),('tail4',2,C((-52,0,69),(-48,0,73.5),2.2,.6,.75))]
for s,S in((1,'L'),(-1,'R')):
    m=lambda q:(q[0],q[1]*s,q[2])
    a,b,c,d=[m(q) for q in FL]
    P_+=[('f1'+S,4,C(m((20.5,4.6,47)),b,6.3,4.1,.7)),('f2'+S,2.5,C(b,c,4.2,2.5)),('f2'+S,1.5,E(m((12.6,6.3,33.8)),(2.2,1.8,2.4))),('f3'+S,2,C(c,d,2.4,2.3)),('f3'+S,1,E(m((16.6,6,16)),(2.5,2.4,2.6)))]
    P_+=[('f4'+S,1.5,E(m((19.6,6,2.8)),(3.7,2.7,2.5)))]+[('f4'+S,.7,C(m((20.5,6+o,2.7)),m((22.8-abs(o)*.45,6+o*1.12,1.6)),1.25,1.2)) for o in(-1.9,-.65,.65,1.9)]
    a,b,c,d=[m(q) for q in HL]
    P_+=[('h1'+S,5,C(m((-20,4.2,45)),m((-15,5.8,32.5)),10,7,.6)),('h1'+S,3,E(m((-22.5,4.6,37)),(7,3.6,9))),('h2'+S,3,C(b,c,5.2,2.4,.7)),('h2'+S,1.6,C(m((-19,6.2,27)),m((-28,6,18.5)),3,1.2,.7)),('h3'+S,1.8,C(c,d,2.3,2.2)),('h3'+S,1,E(m((-27.4,6,16.8)),(2.2,1.9,2.4)))]
    P_+=[('h4'+S,1.5,E(m((-21.6,6,2.8)),(3.8,2.6,2.4)))]+[('h4'+S,.7,C(m((-21,6+o,2.7)),m((-18.4-abs(o)*.45,6+o*1.12,1.6)),1.2,1.15)) for o in(-1.8,-.6,.6,1.8)]
f_=lambda P,t:(ell if t[0]=='e' else cone)(P,*t[1:])
def sdf(P,prims):
    # nohy se slévají uvnitř sebe a pak s tělem, levá s pravou nikdy
    G={}
    for b,k,t in prims:
        g=b[0]+b[2] if b[:2] in('f1','f2','f3','f4','h1','h2','h3','h4') else 'body'
        d=f_(P,t);G[g]=d if g not in G else smin(G[g],d,k)
    r=G.pop('body') if 'body' in G else None
    for g in G.values(): r=g if r is None else smin(r,g,3.2)
    return r
def mesh(prims,lo,hi,h,n):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];shp=[len(a) for a in ax];v=np.empty(shp,np.float32)
    for i in range(0,shp[0],24):
        P=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1);v[i:i+24]=sdf(P,prims)
    p,f,_,_=marching_cubes(v,0,spacing=(h,)*3);p=p+np.array(lo);f=f[:,::-1]
    p,f=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_reduction=max(0,1-n/len(f)),agg=3)
    p=p.astype(float);e=.05
    for _ in range(2):
        g=np.stack([sdf(p+V(*d)*e,prims)-sdf(p-V(*d)*e,prims) for d in np.eye(3)],-1)/(2*e);g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6);p-=g*np.clip(sdf(p,prims),-.3,.3)[:,None]
    a=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    if ((a*g[f[:,0]]).sum(1)).mean()<0:f=f[:,::-1]
    return p,g,f
def weights(p,prims):
    D=np.full((len(p),len(N)),99.)
    for b,k,t in prims:D[:,IX[b]]=np.minimum(D[:,IX[b]],f_(p,t))
    W=np.exp(-(D-D.min(1,keepdims=True))/1.5);o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w[w<.02]=0;return o,w/w.sum(1,keepdims=True)
hx=lambda s:V(*[int(s[i:i+2],16)/255 for i in(1,3,5)])
mix=lambda a,b,t:a+(b-a)*np.clip(t,0,1)[:,None]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(P,s):
    q=P*s;i=np.floor(q).astype(int);u=q-i;u=u*u*(3-2*u);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                n=(i[:,0]+a)*374761393+(i[:,1]+b)*668265263+(i[:,2]+c)*2147483647;n=(n^(n>>13))*1274126177;n=((n^(n>>16))&1023)/1023
                r=r+n*(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
    return r
RUST,GOLD,TAN,CREAM,WHITE,DARK=map(hx,('#ad7238','#cd985a','#dcb27c','#efdcba','#fbf4e6','#2a1d18'))
def coat(p,n,w,o):
    """barvy podle fotek: rezavý hřbet, světlejší boky a břicho, krémové kalhoty, bílé tlapky"""
    x,y,z=p.T;nz=n[:,2];ay=abs(y);bone=np.array(N)[o[:,0]];is_=lambda *a:np.array([b.startswith(a) for b in bone])
    c=np.repeat(GOLD[None],len(p),0);nn=noise(p,V(.12,.3,.22))-.5
    leg=is_('f2','f3','f4','h2','h3','h4');body=is_('root','spine','chest','neck','f1','h1')
    top=ss(-.1,.85,nz+nn*.7)*body;c=mix(c,RUST,top*.85)
    c=mix(c,CREAM,ss(.15,-.75,nz+nn*.5)*body*.95)
    c=mix(c,TAN,np.exp(-((x-20-(z-45)*.25)/3.2)**2)*ss(38,50,z)*body*.75)          # světlý pruh za lopatkou
    c=mix(c,CREAM,ss(25,31,x)*ss(56,46,z)*body*.7)                                # hruď
    c=mix(c,CREAM,ss(-19,-29,x-(z-40)*.15)*ss(50,40,z)*is_('h1','root')*.95)       # kalhoty
    c=mix(c,TAN,leg*.75);c=mix(c,GOLD,leg*ss(-.2,.8,abs(n[:,1]))*.35*(z>14))
    c=mix(c,WHITE,ss(8.5,4.5,z+nn*3)*leg)
    t=is_('tail');c=mix(c,RUST,t*ss(-.5,.6,nz+nn*.4+.25*(x<-50)*n[:,0]*-1)*.9);c=mix(c,CREAM,t*ss(.1,-.7,nz+nn*.3)*.8);c=mix(c,CREAM,t*ss(70,74,z)*.35)
    h=is_('head');c=mix(c,GOLD,h*1.);c=mix(c,TAN,h*ss(1.5,5,ay)*.7);c=mix(c,RUST,h*np.exp(-(ay/1.5)**2)*ss(43,47,x)*ss(55,50,x)*.45)
    c=mix(c,CREAM,h*ss(68.3,66,z)*ss(43,48,x)*.85);c=mix(c,hx('#8d6b4d'),h*ss(53.2,56,x)*.75)
    c=mix(c,CREAM,h*np.exp(-(((x-45.5)/2)**2+((ay-2.6)/1.4)**2+((z-74)/1.1)**2))*.7)
    ed=np.sqrt(((x-47.2)/1.25)**2+(ay-3.55)**2+((z-71)/.95)**2);c=mix(c,DARK,h*ss(2.05,1.35,ed)*.95)
    c=mix(c,CREAM,is_('neck')*ss(.1,-.8,nz)*.4)
    c=c*(1+.16*nn[:,None]);
    fur=np.full(len(p),1.);fur[leg]=(.42+.6*ss(23,33,z))[leg];fur[is_('f4','h4')]=.22;fur[h]=.3;fur[is_('neck')]=1.45;fur[t]=2.1;fur[is_('h1')&(x<-22)]=1.9;fur=np.where(h&(x>47),.1,fur);fur=np.where(h&(ed<2.1),0,fur)
    return np.clip(c,0,1),fur
PR=[]
def add(name,p,n,f,c,fur,o,w,mat):PR.append(dict(name=name,p=p,n=n,f=f,c=c,fur=fur,o=o,w=w,mat=mat))
one=lambda k,b:(np.tile([IX[b],0,0,0],(k,1)),np.tile([1.,0,0,0],(k,1)))
def smooth_fur(p,f,fur):
    for _ in range(6):
        a=np.zeros(len(p));k=np.zeros(len(p))
        for i,j in((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)):np.add.at(a,f[:,i],fur[f[:,j]]);np.add.at(k,f[:,i],1)
        fur=.4*fur+.6*a/np.maximum(k,1)
    return fur
if __name__=='__main__':
    hb=[q for q in P_];p,n,f=mesh(hb,(-61,-15,-1),(60,15,79),.55,24000)
    o,w=weights(p,P_);c,fur=coat(p,n,w,o);fur=smooth_fur(p,f,fur);_a=V(5,0,6.2)/np.linalg.norm(V(5,0,6.2));_h=abs((p-V(31,0,60.1))@_a);fur*=np.where((p[:,0]>20)&(p[:,0]<42),ss(1.3,3.2,_h),1);add('telo',p,n,f,c,fur,o,w,'srst')
    J=[('jaw',2,C((42,0,65.2),(52.6,0,64.6),3,1.75,1))];p,n,f=mesh(J,(38,-5,60),(56,5,69),.35,1300);c=np.repeat(mix(TAN[None],CREAM[None],np.array([.6])),len(p),0);c=mix(c,DARK,ss(.35,.75,n[:,2]));c=mix(c,hx('#8d6b4d'),ss(51.5,54,p[:,0])*.5);add('celist',p,n,f,c,np.where(n[:,2]>.2,0,.2),*one(len(p),'jaw'),'srst')
    T=[('jaw',1,E((49,0,65.8),(5.2,1.35,.55)))];p,n,f=mesh(T,(42,-3,64),(56,3,68),.25,500);add('jazyk',p,n,f,np.repeat(hx('#d9727a')[None],len(p),0),np.zeros(len(p)),*one(len(p),'jaw'),'leskle')
    T=[('head',.7,E((56.6,0,68),(1.75,2.05,1.45))),('head',.7,E((56.4,0,66.9),(1.2,1.2,1.3)))];p,n,f=mesh(T,(53,-4,64),(60,4,71),.2,900)
    c=np.repeat(hx('#2b2222')[None],len(p),0);c=mix(c,hx('#050303'),np.exp(-(((abs(p[:,1])-1.05)/.55)**2+((p[:,2]-67.5)/.5)**2)*1.)*(p[:,0]>57));add('nos',p,n,f,c,np.zeros(len(p)),*one(len(p),'head'),'leskle')
    for s in(1,-1):
        T=[('head',1,E((46.9,3.35*s,71),(1.25,1.25,1.25)))];p,n,f=mesh(T,(44,3.35*s-2.5,68.5),(50,3.35*s+2.5,73.5),.2,700)
        d=V(.8,.6*s,.05);d/=np.linalg.norm(d);q=n@d;c=mix(np.repeat(hx('#20120c')[None],len(p),0),hx('#522a12'),ss(.72,.8,q));c=mix(c,hx('#050303'),ss(.9,.93,q));add('oko',p,n,f,c,np.zeros(len(p)),*one(len(p),'head'),'leskle')
        # ucho: list podél křivky, špička se láme dopředu a ven
        K=[V(38.4,3.9,72.6),V(37.3,5.4,75.6),V(37,7.6,79),V(40.2,9.7,79.8),V(41.8,10.9,75.8)];nu,nv=22,13;pp=[];fr=[]
        for side in(1,-1):
            for i in range(nu):
                t=i/(nu-1);bz=lambda t:sum(k*v for k,v in zip([(1-t)**4,4*t*(1-t)**3,6*t*t*(1-t)**2,4*t**3*(1-t),t**4],K));q=bz(t);tg=bz(min(1,t+.01))-bz(max(0,t-.01));tg/=np.linalg.norm(tg)
                ac=V(.62,.62,-.5) if i==0 else ac;ac=ac-tg*(ac@tg);ac/=np.linalg.norm(ac);nr=-np.cross(tg,ac);wd=3.25*(1-t)**.75*(1+.8*t)+.1
                for j in range(nv):
                    v=j/(nv-1)*2-1;cup=(v*v)*1.5*max(0,1-t*1.5);pt=q+ac*wd*v+nr*(-cup*np.sign(nr@V(1,.3,0)) if 0 else cup)+nr*side*.24*(1-v**4)*(1-t**6);pp.append(pt)
        p=np.array(pp);f=[]
        for sd in(0,1):
            for i in range(nu-1):
                for j in range(nv-1):
                    a=sd*nu*nv+i*nv+j;q=[[a,a+1,a+nv],[a+1,a+nv+1,a+nv]];f+=q if sd else [r[::-1] for r in q]
        f=np.array(f);p=p*V(1,s,1);
        fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
        cen=p[:nu*nv].mean(0);inner_side=0
        if s<0:f=f[:,::-1];fn=-fn
        n=np.zeros_like(p);[np.add.at(n,f[:,k],fn) for k in range(3)]
        if ((p[:nu*nv]-p[nu*nv:])*n[:nu*nv]).sum()<0:f=f[:,::-1];n=-n
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
        t=np.tile(np.repeat(np.arange(nu)/(nu-1),nv),2);v=np.tile(np.tile(np.arange(nv)/(nv-1)*2-1,nu),2)
        front=np.zeros(len(p),bool);a=n[:nu*nv]@V(1,0,0);front[:nu*nv]=a.mean()>0;front[nu*nv:]=a.mean()<=0
        # vnitřek: na spodní polovině míří dopředu, po zlomu dolů
        c=mix(np.repeat(GOLD[None],len(p),0),RUST,.35+t*.55);ci=mix(np.repeat(hx('#b98a68')[None],len(p),0),hx('#c08c55'),abs(v)**2)
        c=np.where(front[:,None],ci,c);b='earL' if s>0 else 'earR';ww=ss(0,.22,t);oo=np.tile([IX[b],IX['head'],0,0],(len(p),1));add('ucho',p,n,f,c,np.where(front,.12,.28)*(1-abs(v)**6*.6),oo,np.stack([ww,1-ww,ww*0,ww*0],1),'srst')
    # obojek kolem krku
    a,b=V(28.5,0,57),V(33.5,0,63.2);ax=(b-a)/np.linalg.norm(b-a);ce=(a+b)/2;e2=np.cross(V(0,1,0),ax);pp=[];nn=[];M=48
    prof=[(-1.35,0),(-1.35,.55),(1.35,.55),(1.35,0)]
    f=[];sec=[((-1.35,0),(-1.35,.6)),((-1.35,.6),(1.35,.6)),((1.35,.6),(1.35,0))]
    for (h0,r0),(h1,r1) in sec:
        k0=len(pp)
        for i in range(M):
            t=i/M*2*np.pi;d=V(0,1,0)*np.cos(t)+e2*np.sin(t)
            for h,r in((h0,r0),(h1,r1)):
                lo,hi=0,16.
                for _ in range(24):
                    m=(lo+hi)/2
                    if sdf((ce+ax*h+d*m)[None],[q for q in P_ if q[0] in('neck','chest','head')])[0]<0:lo=m
                    else:hi=m
                pp.append(ce+ax*h+d*(lo+.15+r));nn.append(d if r0==r1 else ax*np.sign(h))
        for i in range(M):
            a=k0+2*i;b=k0+2*((i+1)%M);f+=[[a,b,a+1],[b,b+1,a+1]]
    p=np.array(pp);n=np.array(nn);f=np.array(f);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);bad=(fn*n[f[:,0]]).sum(1)<0;f[bad]=f[bad][:,::-1]
    o,w=weights(p,[q for q in P_ if q[0] in('neck',)]);add('obojek',p,n,f,np.repeat(hx('#22252b')[None],len(p),0),np.zeros(len(p)),o,w,'leskle')
    import pickle;pickle.dump(PR,open('mesh.pkl','wb'));print([(q['name'],len(q['p']),len(q['f'])) for q in PR])
