const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>/rror/.test(m.text())&&console.log(m.text().slice(0,600)));p.on('pageerror',e=>console.log(''+e));
const J=JSON.parse(process.argv[2]),W=+process.argv[3]||480,H=+process.argv[4]||400,out=process.argv[5]||'o';
await p.setContent(`<canvas id=c style="width:${W}px;height:${H}px"></canvas>`);await p.addScriptTag({path:'js/nahled.bundle.js'});
await p.evaluate(async({d,W,H})=>{const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));window.o=await PES3D(document.getElementById('c'),u.buffer,{ortho:true,dpr:2});o.r.setSize(W,H,false)},{d:fs.readFileSync('pes.glb').toString('base64'),W,H});
let i=0;for(const [n,t,yaw,pitch,h,cy,cx] of J){const s=await p.evaluate(([n,t,yaw,pitch,h,cy,cx])=>{o.poza(n,t);o.obj.position.x=-(cx||0)/100;o.kamera(yaw,pitch,h,cy);o.kresli();return o.r.domElement.toDataURL('image/png')},[n,t,yaw,pitch,h,cy,cx]);fs.writeFileSync(out+String(i++).padStart(2,'0')+'.png',Buffer.from(s.split(',')[1],'base64'))}
await b.close()})();
