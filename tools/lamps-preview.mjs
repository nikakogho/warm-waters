// Military and compact lamps, without the game. node tools/lamps-preview.mjs [out.jpg]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'shots/veh-017/preview.jpg';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://cars.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{sedan}=await import('./src/vehicles/sedan.js'),{fleetGeometry}=await import('./src/vehicles/fleet.js'),{trafficLamps}=await import('./src/vehicles/traffic-lamps.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1.6,.05,60),w=640,h=400;r.setSize(w,h);
  r.toneMapping=T.ACESFilmicToneMapping;scene.background=new T.Color(0x10141c);scene.add(new T.HemisphereLight(0x8fa2c0,0x2a2a30,.9));
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x44464b}));road.rotation.x=-Math.PI/2;scene.add(road);
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),kinds=['apc','shuttle','compact'];sheet.width=w*3;sheet.height=h*3;
  const bendy={step:1,length:80,pts:Array.from({length:80},(_,i)=>i<20?{x:0,z:i}:{x:i-20,z:20})};
  kinds.forEach((k,row)=>{const m=new T.Mesh(k==='compact'?sedan(0x8b4341,k):fleetGeometry(k,'near'),new T.MeshStandardMaterial({vertexColors:true,roughness:.74}));scene.add(m);const l=trafficLamps(m,k==='compact'?undefined:k),a={s:2,speed:8};
   const go=(n,o,road)=>{for(let i=0;i<n;i++)l.sync(1/60,a,{daylight:0,road,...o})};
   const shot=(i,e,t)=>{cam.position.set(...e);cam.lookAt(...t);r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h)};
   go(60);shot(0,[3.6,1.9,7.4],[0,1,1]);go(8,{},bendy);shot(1,[-3.2,1.7,7],[0,1,1]);a.speed=0;go(40);shot(2,[3.4,1.9,-7.4],[0,1,-1]);scene.remove(m)});
  return {jpg:sheet.toDataURL('image/jpeg',.9).split(',')[1],info:'ok'}
 });
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(jpg,'base64'));console.log(JSON.stringify(info),out)
}finally{await browser.close()}
