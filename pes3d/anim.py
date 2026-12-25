import numpy as np, json, struct, pickle
from model import B,N,IX,FL,HL
R0={n:np.array(q,float) for n,(p,q) in B.items()}
def qy(t):return np.array([0,np.sin(t/2),0,np.cos(t/2)])
def qz(t):return np.array([0,0,np.sin(t/2),np.cos(t/2)])
def qx(t):return np.array([np.sin(t/2),0,0,np.cos(t/2)])
def mul(a,b):
    v=a[3]*b[:3]+b[3]*a[:3]+np.cross(a[:3],b[:3]);return np.append(v,a[3]*b[3]-a[:3]@b[:3])
def rot(t,v):c,s=np.cos(t),np.sin(t);return np.array([v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c])
ang=lambda v:np.arctan2(v[2],v[0])
D=np.pi/180
class Pose:
    """world = náklon kosti ve svislé rovině (kladný = čumákem dolů); extra = přídavné otočení"""
    def __init__(s,z=0,x=0,**w):
        s.t=np.array([x,0,z],float);s.w={k:v*D for k,v in w.items()};s.ex={};s.pos={}
        for n in N:
            p=B[n][0]
            if n not in s.w:s.w[n]=s.w[p] if p else 0
        s.fk()
    def fk(s,names=None):
        for n in N:
            p=B[n][0];s.pos[n]=R0[n]+s.t if p is None else s.pos[p]+rot(s.w[p],R0[n]-R0[p])
    def leg(s,k,S,x,z,foot,toe=0):
        """x,z = cíl kloubu tlapky ve světě, foot = náklon záprstí proti klidu, toe = náklon tlapky"""
        n=[f'{k}{i}{S}' for i in(1,2,3,4)];r=[R0[i] for i in n];s.fk();A=s.pos[n[0]]
        T=np.array([x,0,z],float);f=foot*D;Cc=T-rot(f,r[3]-r[2]);d=Cc-A;d[1]=0
        v1=r[1]-r[0];v2=r[2]-r[1];l1=np.hypot(v1[0],v1[2]);l2=np.hypot(v2[0],v2[2]);L=np.hypot(d[0],d[2]);L=min(max(L,abs(l1-l2)+.5),(l1+l2)*.995)
        a=ang(d);al=np.arccos((l1*l1+L*L-l2*l2)/(2*l1*L));sg=-1 if k=='f' else 1
        g=a+sg*al;E=np.array([np.cos(g),0,np.sin(g)])*l1;Cx=np.array([np.cos(a),0,np.sin(a)])*L
        s.w[n[0]]=ang(v1)-g;s.w[n[1]]=ang(v2)-ang(Cx-E);s.w[n[2]]=f;s.w[n[3]]=toe*D;s.fk()
    def local(s):
        o=[]
        for n in N:
            p=B[n][0];q=qy(s.w[n]-(s.w[p] if p else 0));q=mul(q,s.ex[n]) if n in s.ex else q;o.append(q)
        return np.array(o)
def tail(P,a,wag=0):
    for i,(k,v) in enumerate(zip(('tail1','tail2','tail3','tail4'),a)):P.w[k]=v*D;P.ex[k]=qz(wag*D*(.6 if i==0 else 1))
def ears(P,l,r=None):
    P.ex['earL']=qx(-l*D);P.ex['earR']=qx((l if r is None else r)*D)
def stand(t=0,wag=16):
    P=Pose(z=.22*np.sin(6*np.pi*t)-.5,neck=3+.8*np.sin(6*np.pi*t),head=3+.8*np.sin(2*np.pi*t));tail(P,(-40,-70,-108,-140),wag*.6*np.sin(6*np.pi*t));ears(P,2*np.sin(2*np.pi*t));P.w['jaw']=P.w['head']+(1.5+1*np.sin(12*np.pi*t))*D
    for S in'LR':P.leg('f',S,18,4.5,0);P.leg('h',S,-23.5,4.5,0)
    P.ex['neck']=qz(2*D*np.sin(2*np.pi*t));P.ex['head']=qz(2.5*D*np.sin(2*np.pi*t-.5));return P
def foot(p,duty,S,h,c,fl):
    """dráha tlapky: opora dozadu, švih obloukem dopředu; vrací x, z, náklon nohy, náklon tlapky"""
    if p<duty:u=p/duty;return c+S*(.5-u),4.5+3*max(0,u-.8)/.2,-14+48*u*u,max(0,u-.8)*180
    u=(p-duty)/(1-duty);e=u*u*(3-2*u);return c+S*(e-.5),4.5+h*np.sin(np.pi*u)**.8+3*(1-u)**4,34-48*u+fl*np.sin(np.pi*u),36*(1-u)+(fl+15)*np.sin(np.pi*u)
def walk(t):
    s=np.sin;T=2*np.pi*t;P=Pose(z=-1.3+.5*s(2*T),root=1*s(2*T),neck=8+1.2*s(2*T+1),head=6+.6*s(2*T));tail(P,(4,10,14,4),13*s(T));ears(P,3*s(2*T));P.w['jaw']=P.w['head']+5*D
    P.ex['root']=qx(2*D*s(T));P.ex['chest']=qx(-3*D*s(T))
    for S,o in(('L',0),('R',.5)):
        x,z,f,k=foot((t+o)%1,.62,25,5,-23,26);P.leg('h',S,x,z,f*.8,k)
        x,z,f,k=foot((t+o+.25)%1,.62,25,6,18,48);P.leg('f',S,x,z,f*.8,k)
    return P
def run(t):
    s=np.sin;c=np.cos;T=2*np.pi*t;fx=s(T-.6)     # + = skrčení hřbetu
    P=Pose(z=-1+2.4*s(T*1+2.2),root=13*fx+3,spine=2,chest=-9*fx+1,neck=17+5*s(T+.5),head=11+3*s(T));tail(P,(-8+9*s(T+2),-2+13*s(T+1.2),6+12*s(T+.6),14+14*s(T)),0);ears(P,-10+16*s(T+1));P.w['jaw']=(19+3*s(T))*D+P.w['head']-11*D
    for S,o in(('L',0),('R',-.1)):
        x,z,f,k=foot((t+.0+o)%1,.3,54,13,-19,30);P.leg('h',S,x,z,f,k)
        x,z,f,k=foot((t+.5+o*1.2)%1,.3,54,14,21,72);P.leg('f',S,x,z,f,k)
    return P
def sit(t,w=9):
    s=np.sin;T=2*np.pi*t;P=Pose(z=-29.6,x=-2,root=-54,spine=-46+.6*s(3*T),chest=-44+.8*s(3*T),neck=-17,head=1+1*s(T));tail(P,(-30,-14,-50,-96),w*s(4*T)*1.3);ears(P,3*s(T),-5*s(T));P.w['jaw']=P.w['head']+(2+1.2*s(8*T))*D
    fx=P.pos['f1L'][0]+2
    for S in'LR':P.leg('f',S,fx,4.5,0);P.leg('h',S,-8,4.2,-66,0)
    for S,k in(('L',1),('R',-1)):P.ex['h1'+S]=qz(16*k*D)
    P.ex['neck']=qz(2.5*D*s(T));P.ex['head']=mul(qz(3*D*s(T-.5)),qx(2*D*s(T+1)));return P
def lie(t):
    s=np.sin;T=2*np.pi*t;P=Pose(z=-29.6,root=-3,spine=-5+.5*s(3*T),chest=-10+.6*s(3*T),neck=4+.8*s(T),head=6+.8*s(T-.4));tail(P,(-48,-30,-52,-98),24+10*s(2*T));ears(P,3*s(T),-3*s(T))
    for S,k in(('L',1),('R',-1)):
        x=P.pos['f1'+S][0];P.leg('f',S,x+24,3.6 if S=='L' else 6.2,-70,-6);P.leg('h',S,-9,4,-66,0);P.ex['h1'+S]=qz(20*k*D);P.ex['f2'+S]=qz(-24*k*D)
    P.ex['neck']=qz(2.5*D*s(T));P.ex['head']=mul(qz(3*D*s(T-.5)),qx(1.5*D*s(T+1)));return P
CL={'stoji':(stand,48,6.0),'jde':(walk,24,1.0),'bezi':(run,24,.5),'sedi':(sit,48,7.2),'lezi':(lie,48,8)}
def glb(path):
    PR=pickle.load(open('mesh.pkl','rb'));bin=b'';BV=[];AC=[]
    def acc(a,ct,ty,norm=False,mm=False,tgt=None):
        nonlocal bin
        a=np.ascontiguousarray(a);
        while len(bin)%4:bin+=b'\0'
        v=dict(buffer=0,byteOffset=len(bin),byteLength=a.nbytes);
        if tgt:v['target']=tgt
        st=a.nbytes//len(a)
        BV.append(v);bin+=a.tobytes();x=dict(bufferView=len(BV)-1,componentType=ct,count=len(a),type=ty)
        if norm:x['normalized']=True
        if mm:x['min']=np.atleast_1d(a.min(0)).tolist();x['max']=np.atleast_1d(a.max(0)).tolist()
        AC.append(x);return len(AC)-1
    G=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1)/100
    mats={'srst':dict(roughnessFactor=.9),'vlhke':dict(roughnessFactor=.38),'oko':dict(roughnessFactor=.06),'latka':dict(roughnessFactor=.95),'svit':dict(roughnessFactor=1)};MI={k:i for i,k in enumerate(mats)};prim=[]
    for m in mats:
        q=[r for r in PR if r['mat']==m];k=np.cumsum([0]+[len(r['p']) for r in q]);cat=lambda n:np.concatenate([r[n] for r in q])
        lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
        col=np.concatenate([lin(cat('c')),np.clip(cat('fur')/8,0,1)[:,None]],1);w=np.round(cat('w')*255).astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1)
        g=G(cat('n')*100);g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6)
        prim.append(dict(attributes=dict(POSITION=acc(G(cat('p')).astype('<f4'),5126,'VEC3',mm=True,tgt=34962),NORMAL=acc(np.pad(np.round(g*127).astype('i1'),((0,0),(0,1))),5120,'VEC3',True),
          COLOR_0=acc(np.round(col*65535).astype('<u2'),5123,'VEC4',True),JOINTS_0=acc(cat('o').astype('u1'),5121,'VEC4'),WEIGHTS_0=acc(w.astype('u1'),5121,'VEC4',True)),
          indices=acc(np.concatenate([r['f']+a for r,a in zip(q,k)]).astype('<u4').ravel(),5125,'SCALAR',tgt=34963),material=MI[m]))
        if m=='srst':
            fl=G(cat('fl')*100);prim[-1]['attributes']['_FLOW']=acc(np.pad(np.round(fl*127).astype('i1'),((0,0),(0,1))),5120,'VEC3',True);BV[AC[prim[-1]['attributes']['_FLOW']]['bufferView']].update(byteStride=4,target=34962)
        BV[AC[prim[-1]['attributes']['NORMAL']]['bufferView']].update(byteStride=4,target=34962)
    nodes=[]
    for n in N:
        p=B[n][0];t=G(R0[n]-(R0[p] if p else 0));d=dict(name=n,translation=t.tolist());c=[IX[k] for k in N if B[k][0]==n]
        if c:d['children']=c
        if n=='head':d['scale']=[1.08]*3;d['translation']=(t*.86).tolist()   # hlava v poměru k tělu podle fotek
        nodes.append(d)
    ib=np.tile(np.eye(4),(len(N),1,1))
    for i,n in enumerate(N):ib[i,3,:3]=-G(R0[n])
    ibm=acc(ib.astype('<f4').reshape(-1,16),5126,'MAT4');nodes.append(dict(name='pes',mesh=0,skin=0));an=[]
    for name,(fn,K,T) in CL.items():
        PS=[fn(i/K) for i in range(K+1)];ti=acc(np.linspace(0,T,K+1).astype('<f4'),5126,'SCALAR',mm=True);Q=np.stack([p.local() for p in PS]);Q=np.stack([Q[...,0],Q[...,2],-Q[...,1],Q[...,3]],-1)
        sm=[dict(input=ti,output=acc(G(np.array([p.t+R0['root'] for p in PS])).astype('<f4'),5126,'VEC3'))];ch=[dict(sampler=0,target=dict(node=0,path='translation'))]
        for i in range(len(N)):
            if name!='x':sm.append(dict(input=ti,output=acc(Q[:,i].astype('<f4'),5126,'VEC4')));ch.append(dict(sampler=len(sm)-1,target=dict(node=i,path='rotation')))
        an.append(dict(name=name,samplers=sm,channels=ch))
    J=dict(asset=dict(version='2.0',generator='petrfuk.cz'),scene=0,scenes=[dict(nodes=[0,len(N)])],nodes=nodes,meshes=[dict(name='pes',primitives=prim)],skins=[dict(joints=list(range(len(N))),inverseBindMatrices=ibm,skeleton=0)],
      materials=[dict(name=k,pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,**v)) for k,v in mats.items()],animations=an,accessors=AC,bufferViews=BV,buffers=[dict(byteLength=0)])
    while len(bin)%4:bin+=b'\0'
    J['buffers'][0]['byteLength']=len(bin);j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(bin))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(bin),0x004E4942)+bin);print(path,28+len(j)+len(bin))
if __name__=='__main__':glb('pes.glb')
