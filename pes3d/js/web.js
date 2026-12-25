// živý pes: jeden canvas se stěhuje do místa, které je zrovna vidět ([data-pes])
import data from '../pes.glb';
import {vytvor} from './pes3d.js';
import {Quaternion,Vector3} from 'three';
(async()=>{
 const S=[...document.querySelectorAll('[data-pes]')];if(!S.length)return;
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,maly=matchMedia('(max-width:820px),(pointer:coarse)').matches,H=1.3,CY=.5,c=document.createElement('canvas');let o;
 try{o=await vytvor(c,data.slice().buffer,{ortho:true,chlupu:maly?24000:(navigator.hardwareConcurrency||8)<5?45000:90000,dpr:Math.min(devicePixelRatio||1,2)})}catch(e){return}
 const POZY=e=>[...new Set([e.dataset.pes,'stoji','sedi','lezi','bezi'])],st=new Map(S.map(e=>[e,{poza:e.dataset.pes,yaw:+e.dataset.yaw,pitch:+e.dataset.pitch,v:0}]));let kde=null,t0=0,vel=0,my=0,mp=0,hy=0,hp=0,beh=0;
 const hlava=o.obj.getObjectByName('head'),krk=o.obj.getObjectByName('neck'),q2=new Quaternion(),osa=new Vector3(),otoc=(k,a,u)=>{k.parent.getWorldQuaternion(q2).invert();k.quaternion.premultiply(q.setFromAxisAngle(osa.copy(a).applyQuaternion(q2),u))};let zakl=null,vy=0,vp=0;const Y=new Vector3(0,1,0),Z=new Vector3(0,0,1),q=new Quaternion();
 const obraz=dt=>{const s=st.get(kde),w=kde.clientWidth;if(!w)return;const cil0=Math.min(900,Math.ceil(w/150)*150);if(cil0!==vel){vel=cil0;o.r.setPixelRatio(maly?1.5:cil0>600?Math.min(devicePixelRatio||1,1.5):2);o.r.setSize(cil0,cil0,false)}
  if(beh&&(beh-=dt)<=0){beh=0;s.poza=kde.dataset.pes;o.hraj(s.poza)}
  // pohyb z animace, potom natočení za kurzorem: krk vezme 45 %, hlava zbytek, vždy kolem svislé osy světa
  if(zakl){krk.quaternion.copy(zakl[0]);hlava.quaternion.copy(zakl[1])}o.mx.update(dt);zakl=[krk.quaternion.clone(),hlava.quaternion.clone()];
  const r=kde.getBoundingClientRect(),front=((s.yaw-1.57+3.14159)%6.28318+6.28318)%6.28318-3.14159,klidny=calm||['bezi','jde'].includes(s.poza),cil=klidny?0:Math.max(-.6,Math.min(.6,front*.4+(mp?(my-(r.left+w/2))/innerWidth*.7:0))),cilP=klidny||!mp?0:Math.max(-.2,Math.min(.2,(mp-(r.top+w*.35))/innerHeight*.35)),k=1-Math.exp(-dt*2.6);
  vy+=(cil-vy)*k;vp+=(cilP-vp)*k;hy+=(vy-hy)*k;hp+=(vp-hp)*k;
  otoc(krk,Y,hy*.45);otoc(krk,Z,-hp*.3);otoc(hlava,Y,hy*.55);otoc(hlava,Z,-hp*.7);
  o.kamera(s.yaw,s.pitch,H,CY);o.kresli()};
 const smycka=t=>{if(!kde)return;const dt=Math.min(.05,(t-t0)/1000||0);t0=t;obraz(dt);requestAnimationFrame(smycka)};
 const klid=()=>{o.mx.stopAllAction();o.poza(st.get(kde).poza,.1);hy=9;hy=0;obraz(0)};
 const sem=e=>{if(kde===e)return;const bezelo=kde;if(kde)kde.classList.remove('zivy');kde=e;if(!e)return;vel=0;beh=0;e.append(c);if(calm)klid();else{o.mx.stopAllAction();o.hraj(st.get(e).poza,0);if(!bezelo){t0=performance.now();requestAnimationFrame(smycka)}}e.classList.add('zivy')};
 const V=new Map(),io=new IntersectionObserver(l=>{l.forEach(e=>V.set(e.target,e.intersectionRatio));let b=null;V.forEach((v,e)=>{if(v>.05&&(!b||v>V.get(b)))b=e});sem(document.hidden?null:b)},{threshold:[0,.05,.3,.6,.9]});S.forEach(e=>io.observe(e));
 const dalsi=(e,p)=>{const s=st.get(e);const l=POZY(e);s.poza=p||l[(l.indexOf(s.poza)+1)%l.length];if(e===kde){if(calm)klid();else{o.hraj(s.poza);beh=s.poza==='bezi'||(e.dataset.pes==='jde'&&s.poza!=='jde')?5:0}}};
 S.forEach(e=>{let x=null,x0=0,tah=false;e.addEventListener('pointerdown',a=>{a.stopPropagation();x=x0=a.clientX;tah=false;e.setPointerCapture(a.pointerId)});
  e.addEventListener('pointermove',a=>{if(x===null)return;if(Math.abs(a.clientX-x0)>5)tah=true;st.get(e).yaw-=(a.clientX-x)*.011;x=a.clientX;if(calm&&e===kde)obraz(0)});
  ['pointerup','pointercancel'].forEach(n=>e.addEventListener(n,()=>{x=null}));e.addEventListener('click',()=>{if(!tah)dalsi(e);tah=false});e.addEventListener('pes',a=>dalsi(e,a.detail))});
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){my=e.clientX;mp=e.clientY}},{passive:true});
 // když telefon grafiku odebere, zůstane místo živého psa jeho obrázek
 c.addEventListener('webglcontextlost',()=>{io.disconnect();sem(null);c.remove()});
 window.PES=o})();
