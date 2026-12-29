// Tail, brake and reversing lamps by night and by day, near and far, without the game.
// node tools/signals-preview.mjs [out.jpg]   rows: night 8 m, night 40 m, day 15 m; columns per car: tail, brake, reverse
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'shots/veh-028/preview.jpg';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(200000);p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://signals.invalid/');
 const {jpg,seen}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js'),{createLamps,carLamps,TAIL}=await import('./src/vehicles/lamps.js'),{hatchLamps}=await import('./src/vehicles/hatch.js'),{militaryLamps}=await import('./src/vehicles/military.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1.5,.05,120),w=300,h=200;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;
  const sky=new T.HemisphereLight(0x8fa2c0,0x2a2a30,.9);scene.add(sky);const road=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x44464b}));road.rotation.x=-Math.PI/2;scene.add(road);
  const kinds=['sedan','compact','bus','shuttle','apc','bike','sand'],sheet=document.createElement('canvas'),c=sheet.getContext('2d'),seen={};sheet.width=w*9;sheet.height=h*7;
  kinds.forEach((kind,row)=>{
   const kit=variants[kind],v=buildCar({},kind),b=new Body({},kit);b.place(new T.Vector3(0,.62,0),0);b.wheels.forEach(q=>q.y=-.24);scene.add(v.root);v.sync(b,1);
   const l=createLamps(kit?.military?militaryLamps(kind):kit?.hatch?hatchLamps():carLamps(kind,kit),-.62);v.root.add(l.mesh);
   [[8,0],[40,0],[15,1]].forEach(([d,day],k)=>{sky.intensity=day?3.2:.9;scene.background=new T.Color(day?0xaeb7bf:0x10141c);cam.fov=d===40?14:40;cam.updateProjectionMatrix();cam.position.set(d*.15,1.7,d);cam.lookAt(0,.8,0);
    const lum=[];[{head:1-day,rear:(1-day)*TAIL},{head:1-day,rear:1},{head:1-day,rear:(1-day)*TAIL,back:1}].forEach((o,i)=>{l.set(o);r.render(scene,cam);const x=(k*3+i)*w;c.drawImage(r.domElement,x,row*h);const px=c.getImageData(x,row*h,w,h).data;let q=0;for(let j=0;j<px.length;j+=4)q+=px[j]+px[j+1]+px[j+2];lum.push(Math.round(q/1000))});(seen[kind]??=[]).push(lum)});
   scene.remove(v.root)});
  return {jpg:sheet.toDataURL('image/jpeg',.92).split(',')[1],seen}
 });
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(jpg,'base64'));for(const [k,v] of Object.entries(seen))console.log(k,JSON.stringify(v))
}finally{await browser.close()}
