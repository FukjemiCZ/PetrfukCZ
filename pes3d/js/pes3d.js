import {AmbientLight,AnimationMixer,BufferAttribute,BufferGeometry,DirectionalLight,DoubleSide,HemisphereLight,MeshStandardMaterial,OrthographicCamera,PCFSoftShadowMap,PerspectiveCamera,Scene,SkinnedMesh,SRGBColorSpace,Vector3,WebGLRenderer,NoToneMapping} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const HL=8;   // alfa barvy vrcholu × 8 = délka chlupu v cm
// chlupy: každý je zúžený ohnutý proužek, který vyrůstá z povrchu ve směru srsti a hýbe se s kostrou
function chlupy(g,N){
 const P=g.attributes.position,Q=g.attributes.normal,C=g.attributes.color,F=g.attributes._flow,J=g.attributes.skinIndex,W=g.attributes.skinWeight,I=g.index.array,T=I.length/3;
 let sd=7;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
 const cum=new Float32Array(T),a=new Vector3(),b=new Vector3(),c=new Vector3(),e=new Vector3(),f=new Vector3();let sum=0;
 for(let t=0;t<T;t++){a.fromBufferAttribute(P,I[t*3]);b.fromBufferAttribute(P,I[t*3+1]).sub(a);c.fromBufferAttribute(P,I[t*3+2]).sub(a);
  const l=(C.getW(I[t*3])+C.getW(I[t*3+1])+C.getW(I[t*3+2]))/3*HL;sum+=l<.12?0:b.cross(c).length()/Math.pow(Math.max(.35,l),1.0)*(P.getY(I[t*3])>.6?2.6:1);cum[t]=sum}
 const p=new Float32Array(N*15),n=new Float32Array(N*15),k=new Float32Array(N*15),j=new Uint8Array(N*20),w=new Uint8Array(N*20),x=new Uint32Array(N*9),h=new Float32Array(N*5);
 const A=new Vector3(),NN=new Vector3(),FL=new Vector3(),D=new Vector3(),S=new Vector3(),O=new Vector3(),R=new Vector3();let ti=0;
 for(let s=0;s<N;s++){const u=(s+rnd())/N*sum;while(ti<T-1&&cum[ti]<u)ti++;
  let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2}const r0=1-r1-r2,i0=I[ti*3],i1=I[ti*3+1],i2=I[ti*3+2],mm=(at,o)=>o.set(at.getX(i0)*r0+at.getX(i1)*r1+at.getX(i2)*r2,at.getY(i0)*r0+at.getY(i1)*r1+at.getY(i2)*r2,at.getZ(i0)*r0+at.getZ(i1)*r1+at.getZ(i2)*r2);
  mm(P,A);mm(Q,NN).normalize();mm(F,FL);const len=(C.getW(i0)*r0+C.getW(i1)*r1+C.getW(i2)*r2)*HL*(.6+rnd()*.65);
  // pramínky: chlupy blízko sebe se sbíhají podobným směrem
  const q1=Math.sin(A.x*91+A.y*57)*Math.cos(A.z*83+A.y*39),q2=Math.sin(A.y*103-A.z*61+A.x*37);
  S.crossVectors(NN,FL).normalize();FL.addScaledVector(S,q1*.42+(rnd()-.5)*.36).normalize();const lift=.3+rnd()*.3+(len<1?.12:0)+q2*.07;
  D.copy(FL).addScaledVector(NN,lift).normalize();R.copy(FL).addScaledVector(NN,lift*.12-.04).normalize();S.crossVectors(D,NN).normalize();const rol=(rnd()-.5)*2.2;S.multiplyScalar(Math.cos(rol)).addScaledVector(NN,Math.sin(rol)*.8).normalize();
  const wd=(.026+.017*Math.min(3,len))*(.75+rnd()*.5)*.01,L=len*.01,v=s*5,jas=(.8+rnd()*.34)*(1+q1*.13+q2*.06),tep=(rnd()-.5)*.09,kk=(C.getX(i0)*r0+C.getX(i1)*r1+C.getX(i2)*r2),kg=(C.getY(i0)*r0+C.getY(i1)*r1+C.getY(i2)*r2),kb=(C.getZ(i0)*r0+C.getZ(i1)*r1+C.getZ(i2)*r2);
  O.copy(A).addScaledVector(NN,-Math.min(.0008,len*.0006));const dm=W.getX(i0)*r0>=Math.max(W.getX(i1)*r1,W.getX(i2)*r2)?i0:W.getX(i1)*r1>=W.getX(i2)*r2?i1:i2;
  for(let m=0;m<5;m++){const z=(v+m)*3,q=m<2?0:m<4?.5:1,sg=m===4?0:(m%2?1:-1)*(q?.72:1)*wd;
   const px=O.x+D.x*L*Math.min(q,.5)+(q>.5?R.x*L*.5:0),py=O.y+D.y*L*Math.min(q,.5)+(q>.5?R.y*L*.5:0),pz=O.z+D.z*L*Math.min(q,.5)+(q>.5?R.z*L*.5:0);
   p[z]=px+S.x*sg;p[z+1]=py+S.y*sg;p[z+2]=pz+S.z*sg;const t=.25+q*.1;n[z]=NN.x+D.x*t+S.x*sg/wd*.25;n[z+1]=NN.y+D.y*t+S.y*sg/wd*.25;n[z+2]=NN.z+D.z*t+S.z*sg/wd*.25;
   const br=jas*(.52+.62*q);k[z]=kk*br*(1+tep);k[z+1]=kg*br;k[z+2]=kb*br*(1-tep);h[v+m]=q;
   for(let o=0;o<4;o++){j[(v+m)*4+o]=J.getComponent(dm,o);w[(v+m)*4+o]=Math.round(W.getComponent(dm,o)*255)}}
  x.set([v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4],s*9)}
 const G=new BufferGeometry();G.setAttribute('position',new BufferAttribute(p,3));G.setAttribute('normal',new BufferAttribute(n,3));G.setAttribute('color',new BufferAttribute(k,3));G.setAttribute('skinIndex',new BufferAttribute(j,4));G.setAttribute('skinWeight',new BufferAttribute(w,4,true));G.setIndex(new BufferAttribute(x,1));return G}
const jedna=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};
export async function vytvor(canvas,data,{chlupu=110000,ortho=false,dpr=2,stin=true}={}){
 const r=new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(dpr);r.toneMapping=NoToneMapping;r.outputColorSpace=SRGBColorSpace;r.shadowMap.enabled=stin;r.shadowMap.type=PCFSoftShadowMap;
 const sc=new Scene(),cam=ortho?new OrthographicCamera(-1,1,1,-1,.1,20):new PerspectiveCamera(24,1,.1,20);
 sc.add(new HemisphereLight('#f6f8ff','#a08a72',1.6));const l=new DirectionalLight('#fff1dc',3.1);l.position.set(1.3,2.6,1.7);l.castShadow=stin;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-.9,right:.9,top:.9,bottom:-.9,near:.5,far:6});l.shadow.normalBias=.012;l.shadow.bias=-.0006;l.shadow.radius=3;l.target.position.set(0,.4,0);sc.add(l,l.target);
 const z=new DirectionalLight('#dfe8ff',.7);z.position.set(-1.5,1.2,-1.6);sc.add(z);
 const g=await new GLTFLoader().parseAsync(data,'');sc.add(g.scene);
 const M=[];g.scene.traverse(o=>{o.frustumCulled=false;if(o.isSkinnedMesh)M.push(o)});
 for(const o of M){o.castShadow=true;o.receiveShadow=true;const n=o.material.name;
  if(n==='srst'){const m=o.material=new MeshStandardMaterial({vertexColors:true,roughness:.95});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb*mix(1.,.62,smoothstep(.02,.14,vColor.a));diffuseColor.a=1.;')};
   const h=new SkinnedMesh(chlupy(o.geometry,chlupu),jedna(new MeshStandardMaterial({vertexColors:true,roughness:.72,side:DoubleSide})));h.bind(o.skeleton,o.bindMatrix);h.frustumCulled=false;h.receiveShadow=true;o.parent.add(h)}
  else if(n==='svit'){o.material=new MeshStandardMaterial({color:'#000',emissive:'#dfe6ee'});o.castShadow=false}
  else o.material=new MeshStandardMaterial({vertexColors:true,roughness:{vlhke:.46,oko:.05,latka:.95}[n],metalness:0})}
 // odlesk v oku
 const mx=new AnimationMixer(g.scene),A={};for(const c of g.animations)A[c.name]=mx.clipAction(c);let ted=null;
 return{r,sc,cam,A,mx,obj:g.scene,
  hraj(n,f=.35){if(ted===A[n])return;const a=A[n].reset().play();if(ted)a.crossFadeFrom(ted,f);ted=a},
  poza(n,t){mx.stopAllAction();A[n].reset().play();mx.setTime(t*A[n].getClip().duration*.9999);ted=A[n]},
  kamera(yaw,pitch,h,cy,d=5){const v=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d);cam.position.set(v.x,v.y+cy,v.z);cam.lookAt(0,cy,0);const s=r.domElement,a=s.clientWidth/s.clientHeight||s.width/s.height;if(ortho){cam.top=h/2;cam.bottom=-h/2;cam.left=-h*a/2;cam.right=h*a/2}else{cam.fov=2*Math.atan(h/2/d)*57.2958;cam.aspect=a}cam.updateProjectionMatrix()},
  kresli(){r.render(sc,cam)}}}
